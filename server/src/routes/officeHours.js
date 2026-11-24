import { Router } from 'express'
import db from '../db.js'
import { HttpError } from '../lib/httpError.js'
import { splitRange, SLOT_MINUTES } from '../lib/slots.js'
import { dayName, dayNumber, isValidTime, toMinutes } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth, requireRole('teacher'))

const listMine = db.prepare(
  'SELECT * FROM office_hours WHERE teacher_id = ? ORDER BY day, start_time'
)
// Yan yana aralıklar (10:00–11:00 ve 11:00–12:00) çakışma sayılmaz.
const findOverlap = db.prepare(
  'SELECT 1 FROM office_hours WHERE teacher_id = ? AND day = ? AND start_time < ? AND end_time > ?'
)
const insert = db.prepare(
  'INSERT INTO office_hours (teacher_id, day, start_time, end_time) VALUES (?, ?, ?, ?)'
)

const toDto = (row) => ({
  id: row.id,
  teacherId: row.teacher_id,
  day: dayName(row.day),
  startTime: row.start_time,
  endTime: row.end_time,
  slots: splitRange(row.start_time, row.end_time),
})

// H2: Öğretim üyesinin kendi ofis saatleri
router.get('/', (req, res) => {
  res.json(listMine.all(req.user.id).map(toDto))
})

// H2: Yeni ofis saati aralığı
router.post('/', (req, res) => {
  const { day: dayInput, startTime, endTime } = req.body ?? {}

  const day = dayNumber(dayInput)
  if (!day) {
    throw new HttpError(400, 'Geçerli bir gün seçin (Pazartesi–Cuma).')
  }
  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    throw new HttpError(400, 'Başlangıç ve bitiş saati SS:DD biçiminde olmalıdır.')
  }
  if (endTime <= startTime) {
    throw new HttpError(400, 'Bitiş saati başlangıç saatinden sonra olmalıdır.')
  }
  if (toMinutes(endTime) - toMinutes(startTime) < SLOT_MINUTES) {
    throw new HttpError(400, `Ofis saati aralığı en az ${SLOT_MINUTES} dakika olmalıdır.`)
  }

  const create = db.transaction(() => {
    if (findOverlap.get(req.user.id, day, endTime, startTime)) {
      throw new HttpError(409, 'Aynı gün içinde çakışan başka bir ofis saati aralığınız var.')
    }
    const { lastInsertRowid } = insert.run(req.user.id, day, startTime, endTime)
    return db.prepare('SELECT * FROM office_hours WHERE id = ?').get(lastInsertRowid)
  })

  res.status(201).json(toDto(create()))
})

export default router
