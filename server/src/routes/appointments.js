import { Router } from 'express'
import db from '../db.js'
import { HttpError } from '../lib/httpError.js'
import { slotEnd, slotId, slotLabel } from '../lib/slots.js'
import { STATUS_LABELS } from '../lib/status.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { findSlot } from '../services/availability.js'

const router = Router()
router.use(requireAuth)

const MAX_TOPIC = 200

const SELECT_APPOINTMENT = `
  SELECT a.*, t.name AS teacher_name, s.name AS student_name
  FROM appointments a
  JOIN users t ON t.id = a.teacher_id
  JOIN users s ON s.id = a.student_id
`
const listForStudent = db.prepare(
  `${SELECT_APPOINTMENT} WHERE a.student_id = ? ORDER BY a.date, a.start_time`
)
const listForTeacher = db.prepare(
  `${SELECT_APPOINTMENT} WHERE a.teacher_id = ? ORDER BY a.date, a.start_time`
)
const findById = db.prepare(`${SELECT_APPOINTMENT} WHERE a.id = ?`)
const findTeacher = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'")
const insert = db.prepare(
  'INSERT INTO appointments (student_id, teacher_id, date, start_time, topic) VALUES (?, ?, ?, ?, ?)'
)

const SLOT_TAKEN = 'Bu dilim az önce başka bir öğrenci tarafından alındı. Lütfen başka bir dilim seçin.'

const toDto = (row) => ({
  id: row.id,
  teacherId: row.teacher_id,
  teacherName: row.teacher_name,
  studentId: row.student_id,
  studentName: row.student_name,
  slotId: slotId(row.teacher_id, row.date, row.start_time),
  date: row.date,
  startTime: row.start_time,
  endTime: slotEnd(row.start_time),
  slotLabel: slotLabel(row.date, row.start_time),
  topic: row.topic,
  status: STATUS_LABELS[row.status],
  rejectReason: row.reject_reason,
  cancelReason: row.cancel_reason,
})

// H3 (H6'da genişleyecek): öğrenci kendi randevularını, öğretim üyesi kendi dilimlerine gelenleri görür.
router.get('/', (req, res) => {
  const rows =
    req.user.role === 'teacher' ? listForTeacher.all(req.user.id) : listForStudent.all(req.user.id)
  res.json(rows.map(toDto))
})

// H3: Randevu alma
router.post('/', requireRole('student'), (req, res) => {
  const body = req.body ?? {}
  const teacherId = Number(body.teacherId)
  const topic = typeof body.topic === 'string' ? body.topic.trim() : ''

  if (!topic) {
    throw new HttpError(400, 'Görüşme konusu zorunludur.')
  }
  if (topic.length > MAX_TOPIC) {
    throw new HttpError(400, `Konu en fazla ${MAX_TOPIC} karakter olabilir.`)
  }
  if (!Number.isInteger(teacherId) || !findTeacher.get(teacherId)) {
    throw new HttpError(404, 'Öğretim üyesi bulunamadı.')
  }

  // Dilim yeniden doğrulanır: öğretim üyesinin ofis saatinde, ileri tarihli ve 14 gün içinde olmalı.
  const slot = typeof body.slotId === 'string' ? findSlot(teacherId, body.slotId) : null
  if (!slot) {
    throw new HttpError(400, 'Seçilen dilim geçersiz ya da artık uygun değil. Lütfen listeyi yenileyin.')
  }
  if (slot.taken) {
    throw new HttpError(409, SLOT_TAKEN)
  }

  let id
  try {
    id = insert.run(req.user.id, teacherId, slot.date, slot.startTime, topic).lastInsertRowid
  } catch (err) {
    // Aynı anda gelen iki istek: kontrolü geçen ikincisini uniq_active_slot indeksi yakalar.
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') throw new HttpError(409, SLOT_TAKEN)
    throw err
  }

  res.status(201).json(toDto(findById.get(id)))
})

export default router
