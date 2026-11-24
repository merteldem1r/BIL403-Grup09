import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER } from './helpers.js'
import { DAY_NAMES, addDays, isoWeekday, nowInIstanbul } from '../src/lib/time.js'

const AYSE = { email: 'ayse@medeniyet.edu.tr', password: 'password123' }

let api, teacher, otherTeacher, student, teacherId, studentId

const me = async (token) => (await api.request('GET', '/auth/me', { token })).body.user
const slots = async () => (await api.request('GET', `/teachers/${teacherId}/slots`, { token: student })).body
const list = async (token) => (await api.request('GET', '/appointments', { token })).body
const officeHours = async (token = teacher) => (await api.request('GET', '/office-hours', { token })).body
const addRange = (day, startTime, endTime, token = teacher) =>
  api.request('POST', '/office-hours', { token, body: { day, startTime, endTime } })
const deleteRange = (id, token = teacher) => api.request('DELETE', `/office-hours/${id}`, { token })

function weekdayFrom(from) {
  let date = addDays(nowInIstanbul().date, from)
  while (isoWeekday(date) > 5) date = addDays(date, 1)
  return date
}

async function book(predicate) {
  const slot = (await slots()).find(predicate)
  const res = await api.request('POST', '/appointments', {
    token: student,
    body: { teacherId, slotId: slot.id, topic: 'H9 testi' },
  })
  assert.equal(res.status, 201)
  return res.body
}

before(async () => {
  api = await startTestServer()
  teacher = await tokenFor(api, SEED_TEACHER)
  otherTeacher = await tokenFor(api, AYSE)
  student = await tokenFor(api, { email: 'h9@ornek.edu.tr', password: 'password123', register: true })
  teacherId = (await me(teacher)).id
  studentId = (await me(student)).id
})
after(() => api.close())

describe('DELETE /api/office-hours/:id (H9)', () => {
  test('randevusu olmayan aralık silinir ve dilimleri listeden kalkar', async () => {
    const created = (await addRange('Pazartesi', '08:00', '09:00')).body
    assert.ok((await slots()).some((s) => s.startTime === '08:00' && isoWeekday(s.date) === 1))

    const res = await deleteRange(created.id)
    assert.equal(res.status, 204)
    assert.ok(!(await officeHours()).some((r) => r.id === created.id))
    assert.ok(!(await slots()).some((s) => s.startTime === '08:00' && isoWeekday(s.date) === 1))
  })

  test('aralıkta yaklaşan aktif randevu varsa 409; randevu iptal edilince silinebilir', async () => {
    const date = weekdayFrom(1)
    const day = DAY_NAMES[isoWeekday(date) - 1]
    const range = (await addRange(day, '13:00', '14:00')).body
    const apt = await book((s) => s.date === date && s.startTime === '13:15')

    const blocked = await deleteRange(range.id)
    assert.equal(blocked.status, 409)
    assert.match(blocked.body.error, /1 yaklaşan randevu/)
    assert.ok((await officeHours()).some((r) => r.id === range.id))

    await api.request('PATCH', `/appointments/${apt.id}/cancel`, { token: student })
    assert.equal((await deleteRange(range.id)).status, 204)
  })

  test('aynı saatte ama başka gündeki ya da geçmişteki randevu silmeyi engellemez', async () => {
    const range = (await addRange('Salı', '15:00', '16:00')).body
    // Aynı saatte, gelecekte ama başka bir günde (Çarşamba) aktif randevu
    await addRange('Çarşamba', '15:00', '16:00')
    await book((s) => isoWeekday(s.date) === 3 && s.startTime === '15:00')
    // Aralığın gününe (Salı) denk gelen ama geçmişte kalan randevu
    let past = addDays(nowInIstanbul().date, -1)
    while (isoWeekday(past) !== 2) past = addDays(past, -1)
    db.prepare("INSERT INTO appointments (student_id, teacher_id, date, start_time, topic, status) VALUES (?, ?, ?, '15:00', 'Eski', 'approved')")
      .run(studentId, teacherId, past)

    assert.equal((await deleteRange(range.id)).status, 204)
  })

  test('başkasının aralığı ya da olmayan id 404; öğrenci 403', async () => {
    const range = (await addRange('Cuma', '10:00', '11:00', otherTeacher)).body
    assert.equal((await deleteRange(range.id)).status, 404)
    assert.equal((await deleteRange(99999)).status, 404)
    assert.equal((await deleteRange(range.id, student)).status, 403)
    assert.ok((await officeHours(otherTeacher)).some((r) => r.id === range.id))
  })
})

describe('DELETE /api/closed-days/:id (H9)', () => {
  test('kapatılan gün yeniden açılır ve dilimleri geri gelir; iptal edilen randevu geri gelmez', async () => {
    const date = weekdayFrom(2)
    const day = DAY_NAMES[isoWeekday(date) - 1]
    await addRange(day, '11:00', '12:00')
    const apt = await book((s) => s.date === date && s.startTime === '11:00')

    const closed = (await api.request('POST', '/closed-days', { token: teacher, body: { date, reason: 'İzin' } })).body
    assert.ok(!(await slots()).some((s) => s.date === date))

    const res = await api.request('DELETE', `/closed-days/${closed.closedDay.id}`, { token: teacher })
    assert.equal(res.status, 204)
    assert.ok((await slots()).some((s) => s.date === date && s.startTime === '11:00'))
    assert.equal((await list(student)).find((a) => a.id === apt.id).status, 'İptal edildi')
    const reopenedList = (await api.request('GET', '/closed-days', { token: teacher })).body
    assert.ok(!reopenedList.some((d) => d.date === date))
  })

  test('geçmiş gün açılamaz (409); başkasının günü 404; öğrenci 403', async () => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO closed_days (teacher_id, date, reason) VALUES (?, ?, 'Eski')")
      .run(teacherId, addDays(nowInIstanbul().date, -3))
    assert.equal((await api.request('DELETE', `/closed-days/${lastInsertRowid}`, { token: teacher })).status, 409)

    const date = weekdayFrom(4)
    const theirs = (await api.request('POST', '/closed-days', { token: otherTeacher, body: { date, reason: 'x' } })).body
    assert.equal((await api.request('DELETE', `/closed-days/${theirs.closedDay.id}`, { token: teacher })).status, 404)
    assert.equal((await api.request('DELETE', `/closed-days/${theirs.closedDay.id}`, { token: student })).status, 403)
  })
})

describe('PATCH /api/appointments/:id/cancel — öğretim üyesi (H9)', () => {
  test('onaylanmış randevuyu gerekçeyle iptal eder; öğrencide gerekçesiyle görünür, dilim boşalır', async () => {
    const date = weekdayFrom(3)
    const day = DAY_NAMES[isoWeekday(date) - 1]
    await addRange(day, '16:00', '17:00')
    const apt = await book((s) => s.date === date && s.startTime === '16:00')
    const approved = (await api.request('PATCH', `/appointments/${apt.id}/approve`, { token: teacher })).body
    assert.equal(approved.canCancel, true)

    const noReason = await api.request('PATCH', `/appointments/${apt.id}/cancel`, { token: teacher, body: {} })
    assert.equal(noReason.status, 400)
    assert.match(noReason.body.error, /gerekçesi zorunludur/)

    const res = await api.request('PATCH', `/appointments/${apt.id}/cancel`, {
      token: teacher,
      body: { reason: ' Acil toplantı ' },
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'İptal edildi')
    assert.equal(res.body.cancelReason, 'Acil toplantı')
    assert.equal(res.body.canCancel, false)

    const forStudent = (await list(student)).find((a) => a.id === apt.id)
    assert.equal(forStudent.cancelReason, 'Acil toplantı')
    assert.ok((await slots()).some((s) => s.id === apt.slotId))
  })

  test('beklemedeki ya da geçmiş randevu iptal edilemez (409); başkasınınki 404', async () => {
    const pending = await book(() => true)
    const r1 = await api.request('PATCH', `/appointments/${pending.id}/cancel`, { token: teacher, body: { reason: 'x' } })
    assert.equal(r1.status, 409)
    assert.match(r1.body.error, /Reddet/)

    const { lastInsertRowid } = db
      .prepare("INSERT INTO appointments (student_id, teacher_id, date, start_time, topic, status) VALUES (?, ?, ?, '10:00', 'Eski', 'approved')")
      .run(studentId, teacherId, addDays(nowInIstanbul().date, -2))
    assert.equal(
      (await api.request('PATCH', `/appointments/${lastInsertRowid}/cancel`, { token: teacher, body: { reason: 'x' } })).status,
      409
    )
    assert.equal(
      (await api.request('PATCH', `/appointments/${pending.id}/cancel`, { token: otherTeacher, body: { reason: 'x' } })).status,
      404
    )
  })
})
