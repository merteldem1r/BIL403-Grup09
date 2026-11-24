import { Router } from 'express'
import db from '../db.js'
import { HttpError } from '../lib/httpError.js'
import { upcomingSlots } from '../lib/slots.js'
import { nowInIstanbul } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

const listTeachers = db.prepare(
  "SELECT id, name, email FROM users WHERE role = 'teacher' ORDER BY name"
)
const findTeacher = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'")
const rangesOf = db.prepare(
  'SELECT day, start_time AS startTime, end_time AS endTime FROM office_hours WHERE teacher_id = ?'
)
const takenOf = db.prepare(`
  SELECT date, start_time FROM appointments
  WHERE teacher_id = ? AND date >= ? AND status IN ('pending', 'approved')
`)

// H3: Öğretim üyesi listesi
router.get('/', (req, res) => {
  res.json(listTeachers.all())
})

// H2/H3: Önümüzdeki 2 haftanın boş ve ileri tarihli dilimleri
router.get('/:id/slots', requireRole('student'), (req, res) => {
  const teacherId = Number(req.params.id)
  if (!Number.isInteger(teacherId) || !findTeacher.get(teacherId)) {
    throw new HttpError(404, 'Öğretim üyesi bulunamadı.')
  }

  const now = nowInIstanbul()
  const taken = new Set(
    takenOf.all(teacherId, now.date).map((a) => `${a.date}_${a.start_time}`)
  )

  res.json(upcomingSlots({ teacherId, ranges: rangesOf.all(teacherId), taken, now }))
})

export default router
