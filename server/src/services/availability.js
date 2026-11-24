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

const takenSet = (teacherId, fromDate) =>
  new Set(takenOf.all(teacherId, fromDate).map((a) => `${a.date}_${a.start_time}`))

/** Önümüzdeki 14 günün boş ve ileri tarihli dilimleri */
export function availableSlots(teacherId, now = nowInIstanbul()) {
  return upcomingSlots({
    teacherId,
    ranges: rangesOf.all(teacherId),
    taken: takenSet(teacherId, now.date),
    now,
  })
}

/**
 * Kimliği verilen dilimi bulur (dolu olsa bile).
 * Ofis saatinde değilse, geçmişteyse ya da 14 günlük pencerenin dışındaysa null döner.
 * @returns {null | (ReturnType<typeof upcomingSlots>[number] & { taken: boolean })}
 */
export function findSlot(teacherId, slotId, now = nowInIstanbul()) {
  const slot = upcomingSlots({ teacherId, ranges: rangesOf.all(teacherId), now }).find(
    (s) => s.id === slotId
  )
  if (!slot) return null
  return { ...slot, taken: takenSet(teacherId, slot.date).has(`${slot.date}_${slot.startTime}`) }
}
