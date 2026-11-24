import { addDays, formatDateTr, fromMinutes, isoWeekday, nowInIstanbul, toMinutes } from './time.js'

export const SLOT_MINUTES = 15
export const BOOKING_WINDOW_DAYS = 14 // H2: dilimler önümüzdeki 2 hafta için görünür

/** '10:00'–'11:00' → [{ start: '10:00', end: '10:15' }, ...]. 15 dakikadan kısa artık atılır. */
export function splitRange(startTime, endTime) {
  const slots = []
  const end = toMinutes(endTime)
  for (let cur = toMinutes(startTime); cur + SLOT_MINUTES <= end; cur += SLOT_MINUTES) {
    slots.push({ start: fromMinutes(cur), end: fromMinutes(cur + SLOT_MINUTES) })
  }
  return slots
}

/** Dilim kimliği (docs/API.md): '<teacherId>_<YYYY-MM-DD>_<HH:MM>' */
export const slotId = (teacherId, date, startTime) => `${teacherId}_${date}_${startTime}`

/** Dilimin bitiş saati: '10:15' → '10:30' */
export const slotEnd = (startTime) => fromMinutes(toMinutes(startTime) + SLOT_MINUTES)

/** '1 Aralık Salı • 10:15 - 10:30' */
export const slotLabel = (date, startTime) =>
  `${formatDateTr(date)} • ${startTime} - ${slotEnd(startTime)}`

/**
 * Bir öğretim üyesinin önümüzdeki günlerdeki boş ve ileri tarihli dilimleri (tarih/saat sırasıyla).
 *
 * @param {object}   args
 * @param {number}   args.teacherId
 * @param {Array<{day: number, startTime: string, endTime: string}>} args.ranges  haftalık ofis saatleri
 * @param {Set<string>} [args.taken]  dolu dilimler, '<YYYY-MM-DD>_<HH:MM>' biçiminde
 * @param {{date: string, time: string}} [args.now]  testlerde sabit zaman vermek için
 * @param {number}   [args.days]
 */
export function upcomingSlots({
  teacherId,
  ranges,
  taken = new Set(),
  now = nowInIstanbul(),
  days = BOOKING_WINDOW_DAYS,
}) {
  const result = []

  for (let offset = 0; offset < days; offset++) {
    const date = addDays(now.date, offset)
    const weekday = isoWeekday(date)
    const dayRanges = ranges
      .filter((r) => r.day === weekday)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))

    for (const range of dayRanges) {
      for (const { start, end } of splitRange(range.startTime, range.endTime)) {
        if (date === now.date && start <= now.time) continue // geçmiş ya da başlamış dilim
        if (taken.has(`${date}_${start}`)) continue // dolu dilim

        result.push({
          id: slotId(teacherId, date, start),
          date,
          startTime: start,
          endTime: end,
          label: slotLabel(date, start),
        })
      }
    }
  }

  return result
}
