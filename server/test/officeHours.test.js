import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER } from './helpers.js'
import { DAY_NAMES, nowInIstanbul } from '../src/lib/time.js'

let api, teacherToken, otherTeacherToken, studentToken

before(async () => {
  api = await startTestServer()
  teacherToken = await tokenFor(api, SEED_TEACHER)
  otherTeacherToken = await tokenFor(api, { email: 'ayse@medeniyet.edu.tr', password: 'password123' })
  studentToken = await tokenFor(api, {
    email: 'ogrenci@ornek.edu.tr',
    password: 'password123',
    register: true,
  })
})
after(() => api.close())

const create = (body, token = teacherToken) =>
  api.request('POST', '/office-hours', { body, token })

describe('POST /api/office-hours (H2)', () => {
  test('aralığı kaydeder ve 15 dakikalık dilimlere böler', async () => {
    const res = await create({ day: 'Pazartesi', startTime: '10:00', endTime: '11:00' })
    assert.equal(res.status, 201)
    assert.equal(res.body.day, 'Pazartesi')
    assert.equal(res.body.startTime, '10:00')
    assert.equal(res.body.endTime, '11:00')
    assert.equal(res.body.slots.length, 4)
    assert.deepEqual(res.body.slots[0], { start: '10:00', end: '10:15' })
  })

  test('bitiş saati başlangıçtan önceyse ya da eşitse kaydedilmez', async () => {
    const before = await create({ day: 'Salı', startTime: '11:00', endTime: '10:00' })
    const equal = await create({ day: 'Salı', startTime: '10:00', endTime: '10:00' })
    assert.equal(before.status, 400)
    assert.equal(equal.status, 400)
    assert.match(before.body.error, /Bitiş saati/)
  })

  test('aynı gün çakışan iki aralık kaydedilmez', async () => {
    const overlap = await create({ day: 'Pazartesi', startTime: '10:30', endTime: '12:00' })
    const inside = await create({ day: 'Pazartesi', startTime: '10:15', endTime: '10:45' })
    const around = await create({ day: 'Pazartesi', startTime: '09:00', endTime: '12:00' })
    for (const res of [overlap, inside, around]) {
      assert.equal(res.status, 409)
      assert.match(res.body.error, /çakışan/)
    }
  })

  test('yan yana aralıklar ve başka gün çakışma sayılmaz', async () => {
    assert.equal((await create({ day: 'Pazartesi', startTime: '11:00', endTime: '12:00' })).status, 201)
    assert.equal((await create({ day: 'Salı', startTime: '10:00', endTime: '11:00' })).status, 201)
  })

  test('başka öğretim üyesinin aralığı çakışma sayılmaz', async () => {
    const res = await create({ day: 'Pazartesi', startTime: '10:00', endTime: '11:00' }, otherTeacherToken)
    assert.equal(res.status, 201)
  })

  test('geçersiz gün, saat biçimi ve 15 dakikadan kısa aralık 400', async () => {
    const cases = [
      { day: 'Cumartesi', startTime: '10:00', endTime: '11:00' },
      { day: 'Çarşamba', startTime: '9:00', endTime: '10:00' },
      { day: 'Çarşamba', startTime: '24:00', endTime: '25:00' },
      { day: 'Çarşamba', startTime: '10:00', endTime: '10:10' },
      {},
    ]
    for (const body of cases) {
      const res = await create(body)
      assert.equal(res.status, 400, JSON.stringify(body))
      assert.ok(res.body.error)
    }
  })

  test('öğrenci ofis saati tanımlayamaz, girişsiz istek reddedilir', async () => {
    const body = { day: 'Perşembe', startTime: '10:00', endTime: '11:00' }
    assert.equal((await create(body, studentToken)).status, 403)
    assert.equal((await api.request('POST', '/office-hours', { body })).status, 401)
  })
})

describe('GET /api/office-hours (H2)', () => {
  test('öğretim üyesi yalnız kendi aralıklarını gün/saat sırasıyla görür', async () => {
    const res = await api.request('GET', '/office-hours', { token: teacherToken })
    assert.equal(res.status, 200)
    assert.deepEqual(
      res.body.map((o) => `${o.day} ${o.startTime}-${o.endTime}`),
      ['Pazartesi 10:00-11:00', 'Pazartesi 11:00-12:00', 'Salı 10:00-11:00']
    )
    const other = await api.request('GET', '/office-hours', { token: otherTeacherToken })
    assert.equal(other.body.length, 1)
  })
})

describe('GET /api/teachers ve /api/teachers/:id/slots (H2, H3)', () => {
  let teacherId

  before(async () => {
    const me = await api.request('GET', '/auth/me', { token: teacherToken })
    teacherId = me.body.user.id
    // Her hafta içi günü tam gün: saat kaç olursa olsun 14 gün içinde dilim vardır.
    const token = await tokenFor(api, { email: 'ayse@medeniyet.edu.tr', password: 'password123' })
    for (const day of DAY_NAMES.slice(2)) {
      await create({ day, startTime: '08:00', endTime: '09:00' }, token)
    }
  })

  test('öğretim üyesi listesi parola bilgisi içermez', async () => {
    const res = await api.request('GET', '/teachers', { token: studentToken })
    assert.equal(res.status, 200)
    assert.equal(res.body.length, 2)
    assert.deepEqual(Object.keys(res.body[0]).sort(), ['email', 'id', 'name'])
  })

  test('öğrenci önümüzdeki 2 haftanın ileri tarihli dilimlerini sırayla görür', async () => {
    const res = await api.request('GET', `/teachers/${teacherId}/slots`, { token: studentToken })
    assert.equal(res.status, 200)
    assert.ok(res.body.length > 0)

    const now = nowInIstanbul()
    const keys = res.body.map((s) => `${s.date} ${s.startTime}`)
    assert.deepEqual(keys, [...keys].sort())
    for (const slot of res.body) {
      assert.ok(`${slot.date} ${slot.startTime}` > `${now.date} ${now.time}`, 'geçmiş dilim')
      assert.equal(slot.id, `${teacherId}_${slot.date}_${slot.startTime}`)
      assert.ok(slot.label.includes(`${slot.startTime} - ${slot.endTime}`))
    }
    const lastAllowed = new Date(`${now.date}T00:00:00Z`)
    lastAllowed.setUTCDate(lastAllowed.getUTCDate() + 13)
    assert.ok(res.body.at(-1).date <= lastAllowed.toISOString().slice(0, 10))
  })

  test('dolu dilim (beklemede/onaylı) listelenmez; reddedilen yeniden görünür', async () => {
    const path = `/teachers/${teacherId}/slots`
    const [first] = (await api.request('GET', path, { token: studentToken })).body
    const studentId = (await api.request('GET', '/auth/me', { token: studentToken })).body.user.id

    const { lastInsertRowid } = db
      .prepare(
        "INSERT INTO appointments (student_id, teacher_id, date, start_time, topic) VALUES (?, ?, ?, ?, 'Deneme')"
      )
      .run(studentId, teacherId, first.date, first.startTime)

    let ids = (await api.request('GET', path, { token: studentToken })).body.map((s) => s.id)
    assert.ok(!ids.includes(first.id))

    db.prepare("UPDATE appointments SET status = 'rejected' WHERE id = ?").run(lastInsertRowid)
    ids = (await api.request('GET', path, { token: studentToken })).body.map((s) => s.id)
    assert.ok(ids.includes(first.id))
  })

  test('olmayan öğretim üyesi 404, öğrenci olmayan 403', async () => {
    assert.equal((await api.request('GET', '/teachers/9999/slots', { token: studentToken })).status, 404)
    assert.equal((await api.request('GET', '/teachers/abc/slots', { token: studentToken })).status, 404)
    assert.equal((await api.request('GET', `/teachers/${teacherId}/slots`, { token: teacherToken })).status, 403)
  })
})
