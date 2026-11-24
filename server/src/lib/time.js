// Tarih/saat yardımcıları. Tüm "şimdi" hesapları Europe/Istanbul saatine göredir,
// sunucunun kendi saat dilimi (ör. CI'da UTC) sonucu değiştirmez.
// Biçimler: tarih 'YYYY-MM-DD', saat 'HH:MM' (24 saat). Bu biçimler metin olarak da doğru sıralanır.

export const TIME_ZONE = 'Europe/Istanbul'

/** Ofis saati günleri: 1 = Pazartesi ... 5 = Cuma */
export const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma']
const WEEKDAY_NAMES = [...DAY_NAMES, 'Cumartesi', 'Pazar']
const MONTH_NAMES = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

/** 'Pazartesi' → 1, geçersizse null */
export function dayNumber(name) {
  const index = DAY_NAMES.indexOf(name)
  return index === -1 ? null : index + 1
}

/** 1 → 'Pazartesi' */
export const dayName = (number) => DAY_NAMES[number - 1]

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
export const isValidTime = (value) => typeof value === 'string' && TIME_RE.test(value)

export function toMinutes(time) {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function fromMinutes(total) {
  const h = String(Math.floor(total / 60)).padStart(2, '0')
  const m = String(total % 60).padStart(2, '0')
  return `${h}:${m}`
}

/** İstanbul'da şu anki tarih ve saat: { date: 'YYYY-MM-DD', time: 'HH:MM' } */
export function nowInIstanbul(instant = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value])
  )
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

/** Takvim günü ekler (saat dilimi ve yaz saatinden etkilenmez). */
export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** ISO hafta günü: 1 = Pazartesi ... 7 = Pazar */
export function isoWeekday(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay()
  return day === 0 ? 7 : day
}

/** '2026-12-01' → '1 Aralık Salı' */
export function formatDateTr(date) {
  const [, month, day] = date.split('-').map(Number)
  return `${day} ${MONTH_NAMES[month - 1]} ${WEEKDAY_NAMES[isoWeekday(date) - 1]}`
}

/** Verilen tarih/saat (İstanbul) şu an itibarıyla başladı ya da geçti mi? */
export function hasStarted(date, time, now = nowInIstanbul()) {
  return `${date} ${time}` <= `${now.date} ${now.time}`
}

/** Verilen tarih/saate (İstanbul) kaç dakika var? Geçmişse negatif. */
export function minutesUntil(date, time, now = nowInIstanbul()) {
  const toEpochMinutes = (d, t) => {
    const [y, mo, day] = d.split('-').map(Number)
    const [h, mi] = t.split(':').map(Number)
    return Date.UTC(y, mo - 1, day, h, mi) / 60000
  }
  return toEpochMinutes(date, time) - toEpochMinutes(now.date, now.time)
}

/** 'YYYY-MM-DD' biçiminde ve takvimde gerçekten var olan bir tarih mi? (ör. 2026-02-30 değil) */
export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}
