// Bir öğretim üyesinin dilimlerini veritabanından hesaplar.
// Dilim listesi (GET /teachers/:id/slots) ve randevu alma (POST /appointments)
// aynı fonksiyonları kullanır: öğrenci yalnız listede görebileceği bir dilimi alabilir.
import db from '../db.js'
import { upcomingSlots } from '../lib/slots.js'
import { nowInIstanbul } from '../lib/time.js'

const rangesOf = db.prepare(
  'SELECT day, start_time AS startTime, end_time AS endTime FROM office_hours WHERE teacher_id = ?'
)
const takenOf = db.prepare(`
  SELECT date, start_time FROM appointments
  WHERE teacher_id = ? AND date >= ? AND status IN ('pending', 'approved')
`)

const closedOf = db.prepare('SELECT date FROM closed_days WHERE teacher_id = ? AND date >= ?')

/** H7: öğretim üyesinin bugünden itibaren kapattığı günler */
const closedSet = (teacherId, fromDate) =>
  new Set(closedOf.all(teacherId, fromDate).map((d) => d.date))

const takenSet = (teacherId, fromDate) =>
  new Set(takenOf.all(teacherId, fromDate).map((a) => `${a.date}_${a.start_time}`))

/** Önümüzdeki 14 günün boş, ileri tarihli ve kapatılmamış günlerdeki dilimleri */
export function availableSlots(teacherId, now = nowInIstanbul()) {
  const closed = closedSet(teacherId, now.date)
  return upcomingSlots({
    teacherId,
    ranges: rangesOf.all(teacherId),
    taken: takenSet(teacherId, now.date),
    now,
  }).filter((slot) => !closed.has(slot.date))
}

/**
 * Kimliği verilen dilimi bulur (dolu ya da kapalı günde olsa bile).
 * Ofis saatinde değilse, geçmişteyse ya da 14 günlük pencerenin dışındaysa null döner.
 * @returns {null | (ReturnType<typeof upcomingSlots>[number] & { taken: boolean, closed: boolean })}
 */
export function findSlot(teacherId, slotId, now = nowInIstanbul()) {
  const slot = upcomingSlots({ teacherId, ranges: rangesOf.all(teacherId), now }).find(
    (s) => s.id === slotId
  )
  if (!slot) return null
  return {
    ...slot,
    taken: takenSet(teacherId, slot.date).has(`${slot.date}_${slot.startTime}`),
    closed: closedSet(teacherId, slot.date).has(slot.date),
  }
}
