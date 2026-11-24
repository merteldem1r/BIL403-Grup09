// Randevu durumları: veritabanında kod, API'de Türkçe etiket (docs/API.md).
export const STATUS_LABELS = {
  pending: 'Beklemede',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
  cancelled: 'İptal edildi',
}

/** Dilimi meşgul eden durumlar (schema.sql'deki uniq_active_slot indeksiyle aynı) */
export const ACTIVE_STATUSES = ['pending', 'approved']
