import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER, slotStartingAfter } from './helpers.js'
import { DAY_NAMES, minutesUntil, nowInIstanbul } from '../src/lib/time.js'

let api, teacher, student, otherStudent, teacherId, studentId

const me = async (token) => (await api.request('GET', '/auth/me', { token })).body.user
const slots = async () => (await api.request('GET', `/teachers/${teacherId}/slots`, { token: student })).body
const list = async (token) => (await api.request('GET', '/appointments', { token })).body
const cancel = (id, token = student) => api.request('PATCH', `/appointments/${id}/cancel`, { token })

async function bookNext(token = student) {
  const slot = slotStartingAfter(await slots())
  const res = await api.request('POST', '/appointments', {
    token,
    body: { teacherId, slotId: slot.id, topic: 'Ödev hakkında' },
  })
  assert.equal(res.status, 201)
  return res.body
}

/** Şu andan `minutes` dakika sonra başlayan randevuyu doğrudan ekler (ofis saati kuralını atlar). */
function insertStartingIn(minutes, status = 'pending') {
  const startAt = (m) => nowInIstanbul(new Date(Date.now() + m * 60_000))
  let at = startAt(minutes)
  // Dilim sınırına (:00/:15/:30/:45) denk gelirse bookNext'in aldığı dilimle çakışır (uniq_active_slot);
  // 1 dakika kaydırmak testin anlamını (20 < 30 < 60 dk) değiştirmez.
  if (Number(at.time.slice(3)) % 15 === 0) at = startAt(minutes + 1)
  const { lastInsertRowid } = db
    .prepare('INSERT INTO appointments (student_id, teacher_id, date, start_time, topic, status) VALUES (?, ?, ?, ?, ?, ?)')
    .run(studentId, teacherId, at.date, at.time, 'Yakın görüşme', status)
  return Number(lastInsertRowid)
}

before(async () => {
  api = await startTestServer()
  teacher = await tokenFor(api, SEED_TEACHER)
  student = await tokenFor(api, { email: 'c1@ornek.edu.tr', password: 'password123', register: true })
  otherStudent = await tokenFor(api, { email: 'c2@ornek.edu.tr', password: 'password123', register: true })
  teacherId = (await me(teacher)).id
  studentId = (await me(student)).id
  for (const day of DAY_NAMES) {
    await api.request('POST', '/office-hours', { token: teacher, body: { day, startTime: '08:00', endTime: '18:00' } })
  }
})
after(() => api.close())

describe('minutesUntil', () => {
  test('gün ve ay geçişlerinde doğru dakika farkı', () => {
    assert.equal(minutesUntil('2026-12-01', '00:10', { date: '2026-11-30', time: '23:50' }), 20)
    assert.equal(minutesUntil('2027-01-01', '09:00', { date: '2026-12-31', time: '09:00' }), 1440)
    assert.equal(minutesUntil('2026-12-01', '10:00', { date: '2026-12-01', time: '10:30' }), -30)
  })
})

describe('PATCH /api/appointments/:id/cancel (H5)', () => {
  test('30 dakikadan fazla varsa iptal edilir ve dilim yeniden boş görünür', async () => {
    const apt = await bookNext()
    assert.equal(apt.canCancel, true)

    const res = await cancel(apt.id)
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'İptal edildi')
    assert.equal(res.body.cancelReason, 'Öğrenci tarafından iptal edildi.')
    assert.equal(res.body.canCancel, false)

    assert.ok((await slots()).some((s) => s.id === apt.slotId))
    const rebook = await api.request('POST', '/appointments', {
      token: otherStudent,
      body: { teacherId, slotId: apt.slotId, topic: 'Boşalan dilim' },
    })
    assert.equal(rebook.status, 201)
  })

  test('onaylanmış randevu da iptal edilebilir; öğretim üyesinin listesinde iptal görünür', async () => {
    const apt = await bookNext()
    await api.request('PATCH', `/appointments/${apt.id}/approve`, { token: teacher })
    assert.equal((await cancel(apt.id)).status, 200)
    const forTeacher = (await list(teacher)).find((a) => a.id === apt.id)
    assert.equal(forTeacher.status, 'İptal edildi')
  })

  test('30 dakikadan az kaldıysa düğme pasif (canCancel=false) ve sunucu iptali reddeder', async () => {
    const soonId = insertStartingIn(20)
    const soon = (await list(student)).find((a) => a.id === soonId)
    assert.equal(soon.canCancel, false)

    const res = await cancel(soonId)
    assert.equal(res.status, 409)
    assert.match(res.body.error, /30 dakikadan az/)
    assert.equal((await list(student)).find((a) => a.id === soonId).status, 'Beklemede')
  })

  test('60 dakika kalan randevu iptal edilebilir', async () => {
    const laterId = insertStartingIn(60, 'approved')
    assert.equal((await list(student)).find((a) => a.id === laterId).canCancel, true)
    assert.equal((await cancel(laterId)).status, 200)
  })

  test('geçmiş, reddedilmiş ya da zaten iptal edilmiş randevu iptal edilemez', async () => {
    const pastId = insertStartingIn(-120)
    assert.equal((await cancel(pastId)).status, 409)

    const rejected = await bookNext()
    await api.request('PATCH', `/appointments/${rejected.id}/reject`, { token: teacher, body: { reason: 'Uygun değil' } })
    const res = await cancel(rejected.id)
    assert.equal(res.status, 409)
    assert.match(res.body.error, /beklemedeki ya da onaylanmış/)

    const done = await bookNext()
    assert.equal((await cancel(done.id)).status, 200)
    assert.equal((await cancel(done.id)).status, 409)
  })

  test('öğrenci yalnız kendi randevusunu iptal edebilir', async () => {
    const apt = await bookNext()
    assert.equal((await cancel(apt.id, otherStudent)).status, 404)
    // Öğretim üyesi beklemedeki randevuyu iptal edemez (onun için "reddet" var) — bkz. teacherCancel.test.js
    const asTeacher = await api.request('PATCH', `/appointments/${apt.id}/cancel`, { token: teacher, body: { reason: 'x' } })
    assert.equal(asTeacher.status, 409)
    assert.equal((await cancel(99999)).status, 404)
    assert.equal((await api.request('PATCH', `/appointments/${apt.id}/cancel`)).status, 401)
    assert.equal((await list(student)).find((a) => a.id === apt.id).status, 'Beklemede')
  })

  test('öğretim üyesinin yanıtında canCancel yalnız onaylı ve başlamamış randevuda true', async () => {
    for (const a of await list(teacher)) {
      assert.equal(a.canCancel, a.status === 'Onaylandı' && !a.isPast, `${a.id} ${a.status}`)
    }
  })
})
