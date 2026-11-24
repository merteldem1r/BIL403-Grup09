import { Router } from 'express'
import db from '../db.js'
import { HttpError } from '../lib/httpError.js'
import { slotEnd, slotId, slotLabel } from '../lib/slots.js'
import { ACTIVE_STATUSES, CANCEL_MIN_MINUTES, STATUS_LABELS } from '../lib/status.js'
import { hasStarted, minutesUntil, nowInIstanbul } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { findSlot } from '../services/availability.js'

const router = Router()
router.use(requireAuth)

const MAX_TOPIC = 200
const MAX_REASON = 200
const MAX_NOTE = 1000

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

// Durum geçişleri koşullu UPDATE ile yapılır: aynı anda gelen iki istekten yalnız biri başarılı olur.
const decide = db.prepare(`
  UPDATE appointments SET status = @status, reject_reason = @reason
  WHERE id = @id AND teacher_id = @teacherId AND status = 'pending'
`)

const cancelAsStudent = db.prepare(`
  UPDATE appointments SET status = 'cancelled', cancel_reason = @reason
  WHERE id = @id AND student_id = @userId AND status IN ('pending', 'approved')
`)
const cancelAsTeacher = db.prepare(`
  UPDATE appointments SET status = 'cancelled', cancel_reason = @reason
  WHERE id = @id AND teacher_id = @userId AND status = 'approved'
`)

const saveNote = db.prepare(`
  UPDATE appointments SET note = @note
  WHERE id = @id AND teacher_id = @teacherId AND status = 'approved'
`)

const SLOT_TAKEN = 'Bu dilim az önce başka bir öğrenci tarafından alındı. Lütfen başka bir dilim seçin.'
const NOT_FOUND = 'Randevu bulunamadı.'
const NOT_DECIDABLE = 'Yalnız beklemedeki ve henüz başlamamış randevular onaylanabilir ya da reddedilebilir.'
const NOT_CANCELLABLE = 'Yalnız beklemedeki ya da onaylanmış randevular iptal edilebilir.'
const TOO_LATE_TO_CANCEL = `Görüşmeye ${CANCEL_MIN_MINUTES} dakikadan az kaldığı için randevu iptal edilemez.`
const NOT_NOTABLE = 'Not yalnız gerçekleşmiş (geçmiş ve onaylanmış) randevulara eklenebilir.'
const TEACHER_NOT_CANCELLABLE =
  'Yalnız onaylanmış ve henüz başlamamış randevular iptal edilebilir. Beklemedeki randevular için "Reddet" kullanın.'
const STUDENT_CANCEL_REASON = 'Öğrenci tarafından iptal edildi.'

/** H5 kuralı — hem canCancel alanı hem iptal isteği bunu kullanır, ikisi hiçbir zaman ayrışmaz. */
const isCancellable = (row, now) =>
  ACTIVE_STATUSES.includes(row.status) && minutesUntil(row.date, row.start_time, now) > CANCEL_MIN_MINUTES

/** H9: öğretim üyesi onaylanmış ve henüz başlamamış randevuyu gerekçeyle iptal eder (beklemedeki için "reddet" var). */
const isCancellableByTeacher = (row, now) =>
  row.status === 'approved' && !hasStarted(row.date, row.start_time, now)

const baseDto = (row) => ({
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

/**
 * API'deki randevu nesnesi (docs/API.md). `can*` alanları düğmelerin durumunu belirler;
 * frontend kural hesaplamaz. Görene (viewer) göre değişen alanlar burada üretilir.
 */
const toDto = (row, viewer, now = nowInIstanbul()) => {
  const isPast = hasStarted(row.date, row.start_time, now)
  const isTeacher = viewer.role === 'teacher'
  return {
    ...baseDto(row),
    isPast,
    canDecide: isTeacher && row.status === 'pending' && !isPast,
    canCancel: isTeacher ? isCancellableByTeacher(row, now) : isCancellable(row, now),
    canAddNote: isTeacher && row.status === 'approved' && isPast,
    // H8: not yalnız öğretim üyesine döner; öğrenci yanıtında alan hiç yer almaz.
    ...(isTeacher && { note: row.note }),
  }
}


// H3/H6: öğrenci kendi randevularını, öğretim üyesi kendi dilimlerine gelenleri görür (tarih/saat artan).
router.get('/', (req, res) => {
  const rows =
    req.user.role === 'teacher' ? listForTeacher.all(req.user.id) : listForStudent.all(req.user.id)
  const now = nowInIstanbul()
  res.json(rows.map((row) => toDto(row, req.user, now)))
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
  if (slot.closed) {
    throw new HttpError(400, 'Öğretim üyesi bu günü kapattı. Lütfen başka bir gün seçin.')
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

  res.status(201).json(toDto(findById.get(id), req.user))
})

/** Öğretim üyesinin kendi dilimindeki randevuyu bulur; yoksa 404 (randevunun varlığı sızdırılmaz). */
function findOwnAsTeacher(req) {
  const id = Number(req.params.id)
  const row = Number.isInteger(id) ? findById.get(id) : undefined
  if (!row || row.teacher_id !== req.user.id) throw new HttpError(404, NOT_FOUND)
  return row
}

function applyDecision(req, status, reason = null) {
  const row = findOwnAsTeacher(req)
  if (row.status !== 'pending' || hasStarted(row.date, row.start_time)) {
    throw new HttpError(409, NOT_DECIDABLE)
  }
  const { changes } = decide.run({ id: row.id, teacherId: req.user.id, status, reason })
  if (changes !== 1) throw new HttpError(409, NOT_DECIDABLE)
  return toDto(findById.get(row.id), req.user)
}

// H4: Onaylama
router.patch('/:id/approve', requireRole('teacher'), (req, res) => {
  res.json(applyDecision(req, 'approved'))
})

// H4: Reddetme — gerekçe zorunlu. Reddedilen dilim yeniden boş görünür (uniq_active_slot yalnız aktif durumları kapsar).
router.patch('/:id/reject', requireRole('teacher'), (req, res) => {
  findOwnAsTeacher(req) // önce 404, sonra gövde doğrulaması
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : ''
  if (!reason) {
    throw new HttpError(400, 'Ret gerekçesi zorunludur.')
  }
  if (reason.length > MAX_REASON) {
    throw new HttpError(400, `Ret gerekçesi en fazla ${MAX_REASON} karakter olabilir.`)
  }
  res.json(applyDecision(req, 'rejected', reason))
})

export default router

// H5: Öğrenci kendi randevusunu, görüşmeye 30 dakikadan fazla varsa iptal eder.
// H9: Öğretim üyesi kendi dilimindeki onaylanmış randevuyu, başlamadan önce gerekçeyle iptal eder.
// Her iki durumda da dilim yeniden boşalır.
router.patch('/:id/cancel', (req, res) => {
  const isTeacher = req.user.role === 'teacher'
  const id = Number(req.params.id)
  const row = Number.isInteger(id) ? findById.get(id) : undefined
  const ownerId = row && (isTeacher ? row.teacher_id : row.student_id)
  if (!row || ownerId !== req.user.id) throw new HttpError(404, NOT_FOUND)

  let reason = STUDENT_CANCEL_REASON
  if (isTeacher) {
    reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : ''
    if (!reason) throw new HttpError(400, 'İptal gerekçesi zorunludur.')
    if (reason.length > MAX_REASON) {
      throw new HttpError(400, `İptal gerekçesi en fazla ${MAX_REASON} karakter olabilir.`)
    }
    if (!isCancellableByTeacher(row, nowInIstanbul())) throw new HttpError(409, TEACHER_NOT_CANCELLABLE)
  } else {
    if (!ACTIVE_STATUSES.includes(row.status)) throw new HttpError(409, NOT_CANCELLABLE)
    if (!isCancellable(row, nowInIstanbul())) throw new HttpError(409, TOO_LATE_TO_CANCEL)
  }

  const statement = isTeacher ? cancelAsTeacher : cancelAsStudent
  const { changes } = statement.run({ id: row.id, userId: req.user.id, reason })
  if (changes !== 1) throw new HttpError(409, isTeacher ? TEACHER_NOT_CANCELLABLE : NOT_CANCELLABLE)

  res.json(toDto(findById.get(row.id), req.user))
})

// H8: Öğretim üyesi gerçekleşmiş (geçmiş + onaylı) randevuya not ekler ya da notu günceller.
router.put('/:id/note', requireRole('teacher'), (req, res) => {
  const row = findOwnAsTeacher(req)
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : ''
  if (!note) {
    throw new HttpError(400, 'Not boş olamaz.')
  }
  if (note.length > MAX_NOTE) {
    throw new HttpError(400, `Not en fazla ${MAX_NOTE} karakter olabilir.`)
  }
  if (row.status !== 'approved' || !hasStarted(row.date, row.start_time)) {
    throw new HttpError(409, NOT_NOTABLE)
  }
  const { changes } = saveNote.run({ id: row.id, teacherId: req.user.id, note })
  if (changes !== 1) throw new HttpError(409, NOT_NOTABLE)

  res.json(toDto(findById.get(row.id), req.user))
})
