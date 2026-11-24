import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { splitRange, upcomingSlots } from '../src/lib/slots.js'
import { addDays, formatDateTr, isoWeekday, nowInIstanbul } from '../src/lib/time.js'

describe('splitRange', () => {
  test('aralığı 15 dakikalık dilimlere böler', () => {
    assert.deepEqual(splitRange('10:00', '11:00'), [
      { start: '10:00', end: '10:15' },
      { start: '10:15', end: '10:30' },
      { start: '10:30', end: '10:45' },
      { start: '10:45', end: '11:00' },
    ])
  })

  test('15 dakikadan kısa artık atılır', () => {
    assert.deepEqual(splitRange('10:00', '10:40'), [
      { start: '10:00', end: '10:15' },
      { start: '10:15', end: '10:30' },
    ])
  })
})

describe('time yardımcıları', () => {
  test('hafta günü, gün ekleme ve Türkçe etiket', () => {
    assert.equal(isoWeekday('2026-11-30'), 1) // Pazartesi
    assert.equal(isoWeekday('2026-12-06'), 7) // Pazar
    assert.equal(addDays('2026-12-31', 1), '2027-01-01')
    assert.equal(formatDateTr('2026-12-01'), '1 Aralık Salı')
  })

  test('şimdi İstanbul saatine göre hesaplanır', () => {
    // 2026-11-30 21:30 UTC = 2026-12-01 00:30 İstanbul (UTC+3)
    assert.deepEqual(nowInIstanbul(new Date('2026-11-30T21:30:00Z')), {
      date: '2026-12-01',
      time: '00:30',
    })
  })
})

describe('upcomingSlots', () => {
  // Pazartesi 10:00–11:00 ve Çarşamba 14:00–14:30
  const ranges = [
    { day: 1, startTime: '10:00', endTime: '11:00' },
    { day: 3, startTime: '14:00', endTime: '14:30' },
  ]
  const now = { date: '2026-11-30', time: '10:20' } // Pazartesi 10:20

  test('yalnız önümüzdeki 14 gün, ileri tarihli dilimler, tarih/saat sırasıyla', () => {
    const slots = upcomingSlots({ teacherId: 7, ranges, now })
    assert.deepEqual(
      slots.map((s) => s.id),
      [
        // Bugün: 10:00 ve 10:15 geçti
        '7_2026-11-30_10:30', '7_2026-11-30_10:45',
        '7_2026-12-02_14:00', '7_2026-12-02_14:15',
        '7_2026-12-07_10:00', '7_2026-12-07_10:15', '7_2026-12-07_10:30', '7_2026-12-07_10:45',
        '7_2026-12-09_14:00', '7_2026-12-09_14:15',
        // 2026-12-14 Pazartesi 15. gündür, pencerenin dışında
      ]
    )
    assert.deepEqual(slots[0], {
      id: '7_2026-11-30_10:30',
      date: '2026-11-30',
      startTime: '10:30',
      endTime: '10:45',
      label: '30 Kasım Pazartesi • 10:30 - 10:45',
    })
  })

  test('dolu dilimler listelenmez', () => {
    const taken = new Set(['2026-12-02_14:00'])
    const ids = upcomingSlots({ teacherId: 7, ranges, now, taken }).map((s) => s.id)
    assert.ok(!ids.includes('7_2026-12-02_14:00'))
    assert.ok(ids.includes('7_2026-12-02_14:15'))
  })

  test('ofis saati yoksa boş liste', () => {
    assert.deepEqual(upcomingSlots({ teacherId: 7, ranges: [], now }), [])
  })
})
