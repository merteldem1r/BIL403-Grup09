import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER } from './helpers.js'
import { DAY_NAMES, addDays, isValidDate, isoWeekday, nowInIstanbul } from '../src/lib/time.js'

const AYSE = { email: 'ayse@medeniyet.edu.tr', password: 'password123' }

let api, teacher, otherTeacher, student, teacherId, otherTeacherId, studentId

const me = async (token) => (await api.request('GET', '/auth/me', { token })).body.user
const slots = async (id = teacherId) =>
  (await api.request('GET', `/teachers/${id}/slots`, { token: student })).body
const list = async (token) => (await api.request('GET', '/appointments', { token })).body
const closeDay = (body, token = teacher) => api.request('POST', '/closed-days', { token, body })
const closedDays = async (token = teacher) => (await api.request('GET', '/closed-days', { token })).body

/**
 * Her çağrıda henüz kullanılmamış bir sonraki hafta içi günü (bugün+2'den başlar).
 * Testler aynı günü paylaşmasın diye sabit ofset (`bugün + n`) kullanılmaz: hafta sonu
 * atlanınca farklı ofsetler aynı Pazartesi'ye düşüyordu (Perşembe ve Pazar günleri test kırılıyordu).
 * İlk günler randevu aldığı için 2 haftalık dilim penceresi içinde kalır.
 */
let lastWeekday = addDays(nowInIstanbul().date, 1)
function nextWeekday() {
  let date = addDays(lastWeekday, 1)
  while (isoWeekday(date) > 5) date = addDays(date, 1)
  lastWeekday = date
  return date
}
function weekendFrom(from) {
  let date = addDays(nowInIstanbul().date, from)
  while (isoWeekday(date) <= 5) date = addDays(date, 1)
  return date
}

async function bookOn(date, id = teacherId) {
  const slot = (await slots(id)).find((s) => s.date === date)
  const res = await api.request('POST', '/appointments', {
    token: student,
    body: { teacherId: id, slotId: slot.id, topic: 'Danışmanlık' },
  })
  assert.equal(res.status, 201)
  return res.body
}

before(async () => {
  api = await startTestServer()
  teacher = await tokenFor(api, SEED_TEACHER)
  otherTeacher = await tokenFor(api, AYSE)
  student = await tokenFor(api, { email: 'k1@ornek.edu.tr', password: 'password123', register: true })
  teacherId = (await me(teacher)).id
  otherTeacherId = (await me(otherTeacher)).id
  studentId = (await me(student)).id
  for (const token of [teacher, otherTeacher]) {
    for (const day of DAY_NAMES) {
      await api.request('POST', '/office-hours', { token, body: { day, startTime: '09:00', endTime: '17:00' } })
    }
  }
})
after(() => api.close())

describe('isValidDate', () => {
  test('biçim ve takvim kontrolü', () => {
    assert.equal(isValidDate('2026-12-03'), true)
    assert.equal(isValidDate('2028-02-29'), true)
    for (const bad of ['2026-02-30', '2026-13-01', '2026-1-5', '03.12.2026', '', null, 20261203]) {
      assert.equal(isValidDate(bad), false, String(bad))
    }
  })
})

describe('POST /api/closed-days (H7)', () => {
  test('günü kapatır; o günün aktif randevuları gerekçesiyle iptal olur', async () => {
    const date = nextWeekday()
    const pending = await bookOn(date)
    const approved = await bookOn(date)
    await api.request('PATCH', `/appointments/${approved.id}/approve`, { token: teacher })
    const rejected = await bookOn(date)
    await api.request('PATCH', `/appointments/${rejected.id}/reject`, { token: teacher, body: { reason: 'Dolu' } })
    const otherDay = await bookOn(nextWeekday())

    const res = await closeDay({ date, reason: '  Konferans  ' })
    assert.equal(res.status, 201)
    assert.equal(res.body.cancelledCount, 2)
    assert.equal(res.body.closedDay.date, date)
    assert.equal(res.body.closedDay.reason, 'Konferans')
    assert.match(res.body.closedDay.label, /^\d{1,2} \S+ \S+$/)

    const forStudent = Object.fromEntries((await list(student)).map((a) => [a.id, a]))
    for (const id of [pending.id, approved.id]) {
      assert.equal(forStudent[id].status, 'İptal edildi')
      assert.equal(forStudent[id].cancelReason, 'Konferans')
      assert.equal(forStudent[id].canCancel, false)
    }
    assert.equal(forStudent[rejected.id].status, 'Reddedildi') // aktif olmayan randevuya dokunulmaz
    assert.equal(forStudent[otherDay.id].status, 'Beklemede') // başka günlere dokunulmaz
  })

  test('kapatılan günün dilimleri listelenmez ve o güne randevu alınamaz', async () => {
    const date = nextWeekday()
    const slot = (await slots()).find((s) => s.date === date)
    assert.ok(slot)

    assert.equal((await closeDay({ date, reason: 'İzin' })).status, 201)
    assert.ok(!(await slots()).some((s) => s.date === date))

    const res = await api.request('POST', '/appointments', {
      token: student,
      body: { teacherId, slotId: slot.id, topic: 'Kapalı gün' },
    })
    assert.equal(res.status, 400)
    assert.match(res.body.error, /bu günü kapattı/)
  })

  test('kapatma yalnız o öğretim üyesini etkiler', async () => {
    const date = nextWeekday()
    const otherApt = await bookOn(date, otherTeacherId)
    await closeDay({ date, reason: 'Toplantı' })

    assert.ok((await slots(otherTeacherId)).some((s) => s.date === date))
    assert.equal((await list(student)).find((a) => a.id === otherApt.id).status, 'Beklemede')
    assert.ok(!(await closedDays(otherTeacher)).some((d) => d.date === date))
  })

  test('bugün kapatılırsa saati geçmiş randevulara dokunulmaz', async () => {
    const now = nowInIstanbul()
    const insertToday = (time) =>
      Number(
        db
          .prepare("INSERT INTO appointments (student_id, teacher_id, date, start_time, topic, status) VALUES (?, ?, ?, ?, 'Bugün', 'approved')")
          .run(studentId, otherTeacherId, now.date, time).lastInsertRowid
      )
    const pastId = insertToday('00:00')
    const laterId = now.time < '23:45' ? insertToday('23:45') : null

    if (isoWeekday(now.date) > 5) {
      assert.equal((await closeDay({ date: now.date, reason: 'Hasta' }, otherTeacher)).status, 400)
      return
    }
    const res = await closeDay({ date: now.date, reason: 'Hasta' }, otherTeacher)
    assert.equal(res.status, 201)
    const byId = Object.fromEntries((await list(otherTeacher)).map((a) => [a.id, a]))
    assert.equal(byId[pastId].status, 'Onaylandı')
    if (laterId) assert.equal(byId[laterId].status, 'İptal edildi')
  })

  test('geçersiz istekler 400', async () => {
    const open = nextWeekday()
    const cases = [
      [{ date: '2026-02-30', reason: 'x' }, /geçerli bir tarih/],
      [{ reason: 'x' }, /geçerli bir tarih/],
      [{ date: addDays(nowInIstanbul().date, -1), reason: 'x' }, /Geçmiş/],
      [{ date: weekendFrom(1), reason: 'x' }, /hafta içi/],
      [{ date: open }, /gerekçesi zorunludur/],
      [{ date: open, reason: '   ' }, /gerekçesi zorunludur/],
      [{ date: open, reason: 'x'.repeat(201) }, /200 karakter/],
    ]
    for (const [body, message] of cases) {
      const res = await closeDay(body)
      assert.equal(res.status, 400, JSON.stringify(body))
      assert.match(res.body.error, message)
    }
    assert.ok(!(await closedDays()).some((d) => d.date === open))
  })

  test('aynı gün ikinci kez kapatılamaz (409)', async () => {
    const date = nextWeekday()
    assert.equal((await closeDay({ date, reason: 'İzin' })).status, 201)
    const res = await closeDay({ date, reason: 'Yine izin' })
    assert.equal(res.status, 409)
    assert.match(res.body.error, /zaten kapatılmış/)
  })

  test('yalnız öğretim üyesi; girişsiz 401', async () => {
    assert.equal((await closeDay({ date: nextWeekday(), reason: 'x' }, student)).status, 403)
    assert.equal((await api.request('GET', '/closed-days', { token: student })).status, 403)
    assert.equal((await api.request('POST', '/closed-days', { body: {} })).status, 401)
  })
})

describe('GET /api/closed-days (H7)', () => {
  test('bugünden itibaren kendi kapalı günlerini tarih sırasıyla döner', async () => {
    db.prepare("INSERT INTO closed_days (teacher_id, date, reason) VALUES (?, ?, 'Eski izin')")
      .run(teacherId, addDays(nowInIstanbul().date, -7))

    const days = await closedDays()
    const dates = days.map((d) => d.date)
    assert.deepEqual(dates, [...dates].sort())
    assert.ok(dates.every((d) => d >= nowInIstanbul().date))
    assert.ok(!days.some((d) => d.reason === 'Eski izin'))
    assert.ok(days.every((d) => d.id && d.label && d.reason))
  })
})
