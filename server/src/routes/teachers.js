import { Router } from 'express'
import db from '../db.js'
import { HttpError } from '../lib/httpError.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { availableSlots } from '../services/availability.js'

const router = Router()
router.use(requireAuth)

const listTeachers = db.prepare(
  "SELECT id, name, email FROM users WHERE role = 'teacher' ORDER BY name"
)
const findTeacher = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'")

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
  res.json(availableSlots(teacherId))
})

export default router
