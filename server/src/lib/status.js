// Randevu durumları: veritabanında kod, API'de Türkçe etiket (docs/API.md).
export const STATUS_LABELS = {
  pending: 'Beklemede',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
  cancelled: 'İptal edildi',
}

/** Dilimi meşgul eden durumlar (schema.sql'deki uniq_active_slot indeksiyle aynı) */
export const ACTIVE_STATUSES = ['pending', 'approved']

/** H5: öğrenci, görüşmeye bu süreden (dakika) FAZLA varsa iptal edebilir. */
export const CANCEL_MIN_MINUTES = 30
