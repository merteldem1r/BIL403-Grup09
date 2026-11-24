// Yalnız görünüm için yardımcılar — veri ya da iş kuralı içermez.

/** 'Dr. Öğr. Üyesi Ahmet Yılmaz' → 'AY' (unvanlar atlanır) */
export function initials(name = '') {
  const words = name.trim().split(/\s+/).filter((w) => w && !w.endsWith('.'));
  const letters = words.slice(-2).map((w) => w[0]).join('');
  return letters.toLocaleUpperCase('tr-TR') || '?';
}

export const roleLabel = (role) => (role === 'teacher' ? 'Öğretim Üyesi' : 'Öğrenci');

/**
 * '25 Kasım Çarşamba • 10:00 - 10:15' → parçalar.
 * Hem gerçek API'nin hem mock verinin etiket biçimiyle çalışır.
 */
export function splitSlotLabel(label = '') {
  const [datePart, timePart = ''] = label.split(' • ');
  const [day = '', month = '', weekday = ''] = datePart.split(' ');
  return { ok: Boolean(timePart), datePart, timePart, day, month, weekday };
}

/** Dilimleri etiketteki tarihe göre gruplar (sıra korunur). */
export function groupSlotsByDate(slots) {
  const groups = new Map();
  for (const slot of slots) {
    const { datePart, timePart } = splitSlotLabel(slot.label);
    if (!groups.has(datePart)) groups.set(datePart, []);
    groups.get(datePart).push({ ...slot, time: (timePart || slot.label).replace(' - ', ' – ') });
  }
  return [...groups].map(([key, items]) => ({ key, items }));
}

const STATUS_TONES = {
  Beklemede: 'pending',
  Onaylandı: 'approved',
  Reddedildi: 'rejected',
  'İptal edildi': 'cancelled',
};
export const statusTone = (status) => STATUS_TONES[status] ?? 'pending';

/** Görsel ipucu: aralığın kaç 15 dakikalık dilime bölüneceği. */
export function slotCount(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const toMin = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  return Math.max(0, Math.floor((toMin(endTime) - toMin(startTime)) / 15));
}
