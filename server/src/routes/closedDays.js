import { Router } from 'express'
import db from '../db.js'
import { HttpError } from '../lib/httpError.js'
import { formatDateTr, isValidDate, isoWeekday, nowInIstanbul } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

// H7: Öğretim üyesinin izinli gününü kapatması
const router = Router()
router.use(requireAuth, requireRole('teacher'))

const MAX_REASON = 200

const listUpcoming = db.prepare(
  'SELECT id, date, reason FROM closed_days WHERE teacher_id = ? AND date >= ? ORDER BY date'
)
const insert = db.prepare('INSERT INTO closed_days (teacher_id, date, reason) VALUES (?, ?, ?)')
const findById = db.prepare('SELECT id, date, reason FROM closed_days WHERE id = ?')
const findOwn = db.prepare('SELECT id, date FROM closed_days WHERE id = ? AND teacher_id = ?')
const remove = db.prepare('DELETE FROM closed_days WHERE id = ?')

// O günün henüz başlamamış aktif randevuları iptal edilir. Bugün kapatılıyorsa saati geçmiş
// randevulara dokunulmaz (görüşme yapılmış olabilir; H8 notu onlara eklenir).
const cancelDay = db.prepare(`
  UPDATE appointments SET status = 'cancelled', cancel_reason = @reason
  WHERE teacher_id = @teacherId AND date = @date AND start_time > @afterTime
    AND status IN ('pending', 'approved')
`)

const toDto = (row) => ({ id: row.id, date: row.date, label: formatDateTr(row.date), reason: row.reason })

/** Gün kaydı ve randevu iptalleri tek işlemde: biri başarısız olursa hiçbiri uygulanmaz. */
const closeDay = db.transaction(({ teacherId, date, reason, now }) => {
  const id = insert.run(teacherId, date, reason).lastInsertRowid
  const afterTime = date === now.date ? now.time : ''
  const { changes } = cancelDay.run({ teacherId, date, reason, afterTime })
  return { id, cancelledCount: changes }
})

router.get('/', (req, res) => {
  res.json(listUpcoming.all(req.user.id, nowInIstanbul().date).map(toDto))
})

router.post('/', (req, res) => {
  const body = req.body ?? {}
  const date = body.date
  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
  const now = nowInIstanbul()

  if (!isValidDate(date)) {
    throw new HttpError(400, 'Tarih YYYY-AA-GG biçiminde geçerli bir tarih olmalıdır.')
  }
  if (date < now.date) {
    throw new HttpError(400, 'Geçmiş bir gün kapatılamaz.')
  }
  if (isoWeekday(date) > 5) {
    throw new HttpError(400, 'Yalnız hafta içi günler (Pazartesi–Cuma) kapatılabilir.')
  }
  if (!reason) {
    throw new HttpError(400, 'Gün kapatma gerekçesi zorunludur.')
  }
  if (reason.length > MAX_REASON) {
    throw new HttpError(400, `Gerekçe en fazla ${MAX_REASON} karakter olabilir.`)
  }

  let result
  try {
    result = closeDay({ teacherId: req.user.id, date, reason, now })
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') throw new HttpError(409, 'Bu gün zaten kapatılmış.')
    throw err
  }

  res.status(201).json({ closedDay: toDto(findById.get(result.id)), cancelledCount: result.cancelledCount })
})

// H9: Kapatılan günü yeniden açar. O gün iptal edilen randevular geri gelmez; yalnız dilimler yeniden boş görünür.
router.delete('/:id', (req, res) => {
  const day = findOwn.get(Number(req.params.id), req.user.id)
  if (!day) throw new HttpError(404, 'Kapalı gün bulunamadı.')
  if (day.date < nowInIstanbul().date) throw new HttpError(409, 'Geçmiş bir gün yeniden açılamaz.')
  remove.run(day.id)
  res.status(204).end()
})

export default router
