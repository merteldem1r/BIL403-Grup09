import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER } from './helpers.js'
import { DAY_NAMES, addDays } from '../src/lib/time.js'

const AYSE = { email: 'ayse@medeniyet.edu.tr', password: 'password123' }

let api, teacher, otherTeacher, studentA, studentB, teacherId, otherTeacherId, studentAId

const me = async (token) => (await api.request('GET', '/auth/me', { token })).body.user
const slotsOf = async (id, token = studentA) =>
  (await api.request('GET', `/teachers/${id}/slots`, { token })).body
const book = (body, token = studentA) => api.request('POST', '/appointments', { body, token })
const list = (token) => api.request('GET', '/appointments', { token })

before(async () => {
  api = await startTestServer()
  teacher = await tokenFor(api, SEED_TEACHER)
  otherTeacher = await tokenFor(api, AYSE)
  studentA = await tokenFor(api, { email: 'a@ornek.edu.tr', password: 'password123', register: true })
  studentB = await tokenFor(api, { email: 'b@ornek.edu.tr', password: 'password123', register: true })
  teacherId = (await me(teacher)).id
  otherTeacherId = (await me(otherTeacher)).id
  studentAId = (await me(studentA)).id

  // Her hafta içi günü 08:00–18:00: saat kaç olursa olsun 14 gün içinde çok sayıda dilim olur.
  for (const day of DAY_NAMES) {
    for (const token of [teacher, otherTeacher]) {
      await api.request('POST', '/office-hours', {
        body: { day, startTime: '08:00', endTime: '18:00' },
        token,
      })
    }
  }
})
after(() => api.close())

describe('POST /api/appointments (H3)', () => {
  test('öğrenci boş dilimi konu yazarak alır; randevu "Beklemede" oluşur', async () => {
    const [slot] = await slotsOf(teacherId)
    const res = await book({ teacherId: String(teacherId), slotId: slot.id, topic: '  Ödev 2 hakkında  ' })

    assert.equal(res.status, 201)
    assert.equal(res.body.status, 'Beklemede')
    assert.equal(res.body.topic, 'Ödev 2 hakkında')
    assert.equal(res.body.slotId, slot.id)
    assert.equal(res.body.slotLabel, slot.label)
    assert.equal(res.body.date, slot.date)
    assert.equal(res.body.startTime, slot.startTime)
    assert.equal(res.body.endTime, slot.endTime)
    assert.equal(res.body.teacherId, teacherId)
    assert.equal(res.body.studentId, studentAId)
    assert.ok(res.body.teacherName)
  })

  test('alınan dilim başka öğrenciye boş görünmez; aynı dilime ikinci istek reddedilir', async () => {
    const [booked] = (await list(studentA)).body
    const ids = (await slotsOf(teacherId, studentB)).map((s) => s.id)
    assert.ok(!ids.includes(booked.slotId))

    const res = await book({ teacherId, slotId: booked.slotId, topic: 'Ben de' }, studentB)
    assert.equal(res.status, 409)
    assert.match(res.body.error, /başka bir öğrenci/)
  })

  test('aynı anda gelen iki istekten yalnız biri kabul edilir', async () => {
    const [slot] = await slotsOf(teacherId)
    const results = await Promise.all([
      book({ teacherId, slotId: slot.id, topic: 'A' }, studentA),
      book({ teacherId, slotId: slot.id, topic: 'B' }, studentB),
    ])
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409])
  })

  test('konu zorunludur ve en çok 200 karakterdir', async () => {
    const [slot] = await slotsOf(teacherId)
    for (const topic of [undefined, '', '    ']) {
      const res = await book({ teacherId, slotId: slot.id, topic })
      assert.equal(res.status, 400)
      assert.match(res.body.error, /zorunlu/)
    }
    const tooLong = await book({ teacherId, slotId: slot.id, topic: 'x'.repeat(201) })
    assert.equal(tooLong.status, 400)
    assert.match(tooLong.body.error, /200 karakter/)

    const max = await book({ teacherId, slotId: slot.id, topic: 'x'.repeat(200) })
    assert.equal(max.status, 201)
  })

  test('geçmiş, ofis saati dışı, 14 gün sonrası ya da bozuk dilim kabul edilmez', async () => {
    const [slot] = await slotsOf(teacherId)
    const invalid = [
      `${teacherId}_${addDays(slot.date, -7)}_${slot.startTime}`, // geçmiş
      `${teacherId}_${slot.date}_07:00`, // ofis saati dışında
      `${teacherId}_${slot.date}_08:05`, // dilim başlangıcı değil
      `${teacherId}_${addDays(slot.date, 21)}_${slot.startTime}`, // 2 haftalık pencerenin dışında
      `${otherTeacherId}_${slot.date}_${slot.startTime}`, // başka öğretim üyesinin dilimi
      'bozuk-kimlik',
      undefined,
    ]
    for (const slotId of invalid) {
      const res = await book({ teacherId, slotId, topic: 'Deneme' })
      assert.equal(res.status, 400, String(slotId))
      assert.ok(res.body.error)
    }
  })

  test('olmayan öğretim üyesi 404; öğretim üyesi randevu alamaz; girişsiz 401', async () => {
    const [slot] = await slotsOf(teacherId)
    assert.equal((await book({ teacherId: 9999, slotId: slot.id, topic: 'x' })).status, 404)
    assert.equal((await book({ teacherId: 'abc', slotId: slot.id, topic: 'x' })).status, 404)
    assert.equal((await book({ teacherId, slotId: slot.id, topic: 'x' }, otherTeacher)).status, 403)
    assert.equal(
      (await api.request('POST', '/appointments', { body: { teacherId, slotId: slot.id, topic: 'x' } })).status,
      401
    )
  })

  test('reddedilen randevunun dilimi yeniden alınabilir', async () => {
    const [slot] = await slotsOf(teacherId)
    const first = await book({ teacherId, slotId: slot.id, topic: 'İlk' })
    db.prepare("UPDATE appointments SET status = 'rejected' WHERE id = ?").run(first.body.id)

    const second = await book({ teacherId, slotId: slot.id, topic: 'İkinci' }, studentB)
    assert.equal(second.status, 201)
  })
})

describe('GET /api/appointments (H3)', () => {
  test('öğrenci yalnız kendi randevularını tarih/saat sırasıyla görür', async () => {
    const res = await list(studentA)
    assert.equal(res.status, 200)
    assert.ok(res.body.length > 0)
    assert.ok(res.body.every((a) => a.studentId === studentAId))
    const keys = res.body.map((a) => `${a.date} ${a.startTime}`)
    assert.deepEqual(keys, [...keys].sort())
  })

  test('öğretim üyesi yalnız kendi dilimlerine gelen randevuları öğrenci adıyla görür', async () => {
    const res = await list(teacher)
    assert.equal(res.status, 200)
    assert.ok(res.body.length > 0)
    assert.ok(res.body.every((a) => a.teacherId === teacherId && a.studentName))

    assert.deepEqual((await list(otherTeacher)).body, [])
  })

  test('durumlar Türkçe etiketle döner', async () => {
    const statuses = new Set((await list(teacher)).body.map((a) => a.status))
    assert.ok(statuses.has('Beklemede'))
    assert.ok(statuses.has('Reddedildi'))
  })

  test('girişsiz istek 401', async () => {
    assert.equal((await api.request('GET', '/appointments')).status, 401)
  })
})
