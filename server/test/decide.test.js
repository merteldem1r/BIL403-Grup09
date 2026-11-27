import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER, slotStartingAfter } from './helpers.js'
import { DAY_NAMES, addDays, nowInIstanbul } from '../src/lib/time.js'

const AYSE = { email: 'ayse@medeniyet.edu.tr', password: 'password123' }

let api, teacher, otherTeacher, student, otherStudent, teacherId, studentId

const me = async (token) => (await api.request('GET', '/auth/me', { token })).body.user
const slots = async () => (await api.request('GET', `/teachers/${teacherId}/slots`, { token: student })).body
const list = async (token) => (await api.request('GET', '/appointments', { token })).body
const approve = (id, token = teacher) => api.request('PATCH', `/appointments/${id}/approve`, { token })
const reject = (id, reason, token = teacher) =>
  api.request('PATCH', `/appointments/${id}/reject`, { token, body: reason === undefined ? {} : { reason } })

/** Boş bir dilime öğrenci adına randevu alır ve randevuyu döner. */
async function bookNext(token = student) {
  const slot = slotStartingAfter(await slots())
  const res = await api.request('POST', '/appointments', {
    token,
    body: { teacherId, slotId: slot.id, topic: 'Proje hakkında' },
  })
  assert.equal(res.status, 201)
  return res.body
}

/** Başlangıcı geçmiş bir "Beklemede" randevuyu doğrudan veritabanına ekler (her çağrıda farklı dilim). */
let pastCount = 0
function insertPastPending() {
  const yesterday = addDays(nowInIstanbul().date, -1)
  const startTime = `10:${String(15 * pastCount++).padStart(2, '0')}`
  const { lastInsertRowid } = db
    .prepare("INSERT INTO appointments (student_id, teacher_id, date, start_time, topic) VALUES (?, ?, ?, ?, 'Eski')")
    .run(studentId, teacherId, yesterday, startTime)
  return Number(lastInsertRowid)
}

before(async () => {
  api = await startTestServer()
  teacher = await tokenFor(api, SEED_TEACHER)
  otherTeacher = await tokenFor(api, AYSE)
  student = await tokenFor(api, { email: 's1@ornek.edu.tr', password: 'password123', register: true })
  otherStudent = await tokenFor(api, { email: 's2@ornek.edu.tr', password: 'password123', register: true })
  teacherId = (await me(teacher)).id
  studentId = (await me(student)).id
  for (const day of DAY_NAMES) {
    await api.request('POST', '/office-hours', { token: teacher, body: { day, startTime: '08:00', endTime: '18:00' } })
  }
})
after(() => api.close())

describe('Randevu nesnesindeki isPast ve canDecide', () => {
  test('öğretim üyesi için gelecekteki bekleyen randevu karar verilebilir', async () => {
    const apt = await bookNext()
    assert.equal(apt.isPast, false)
    assert.equal(apt.canDecide, false) // öğrenciye dönen yanıt

    const forTeacher = (await list(teacher)).find((a) => a.id === apt.id)
    assert.equal(forTeacher.canDecide, true)
    assert.equal(forTeacher.isPast, false)
  })

  test('geçmiş randevu isPast=true ve karar verilemez', async () => {
    const id = insertPastPending()
    const forTeacher = (await list(teacher)).find((a) => a.id === id)
    assert.equal(forTeacher.isPast, true)
    assert.equal(forTeacher.canDecide, false)
  })
})

describe('PATCH /api/appointments/:id/approve (H4)', () => {
  test('öğretim üyesi kendi dilimindeki bekleyen randevuyu onaylar; öğrencinin listesinde görünür', async () => {
    const apt = await bookNext()
    const res = await approve(apt.id)
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'Onaylandı')
    assert.equal(res.body.canDecide, false)

    const forStudent = (await list(student)).find((a) => a.id === apt.id)
    assert.equal(forStudent.status, 'Onaylandı')
  })

  test('onaylanmış randevu dilimi boş görünmez', async () => {
    const apt = (await list(teacher)).find((a) => a.status === 'Onaylandı')
    assert.ok(!(await slots()).some((s) => s.id === apt.slotId))
  })

  test('zaten karar verilmiş ya da başlamış randevu 409', async () => {
    const apt = (await list(teacher)).find((a) => a.status === 'Onaylandı')
    assert.equal((await approve(apt.id)).status, 409)
    assert.equal((await reject(apt.id, 'Sonradan vazgeçtim')).status, 409)

    const pastId = insertPastPending()
    const res = await approve(pastId)
    assert.equal(res.status, 409)
    assert.match(res.body.error, /henüz başlamamış/)
  })

  test('aynı anda gelen onay ve ret isteğinden yalnız biri başarılı olur', async () => {
    const apt = await bookNext()
    const results = await Promise.all([approve(apt.id), reject(apt.id, 'Uygun değilim')])
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  })
})

describe('PATCH /api/appointments/:id/reject (H4)', () => {
  test('ret için gerekçe zorunludur ve en çok 200 karakterdir', async () => {
    const apt = await bookNext()
    for (const reason of [undefined, '', '   ']) {
      const res = await reject(apt.id, reason)
      assert.equal(res.status, 400)
      assert.match(res.body.error, /gerekçesi zorunludur/)
    }
    assert.equal((await reject(apt.id, 'x'.repeat(201))).status, 400)

    // Hatalı istekler randevuyu değiştirmedi
    assert.equal((await list(teacher)).find((a) => a.id === apt.id).status, 'Beklemede')
  })

  test('reddedilen randevu gerekçesiyle öğrencide görünür ve dilimi yeniden boşalır', async () => {
    const apt = await bookNext()
    const res = await reject(apt.id, '  O saatte toplantım var.  ')
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'Reddedildi')
    assert.equal(res.body.rejectReason, 'O saatte toplantım var.')

    const forStudent = (await list(student)).find((a) => a.id === apt.id)
    assert.equal(forStudent.status, 'Reddedildi')
    assert.equal(forStudent.rejectReason, 'O saatte toplantım var.')

    assert.ok((await slots()).some((s) => s.id === apt.slotId))
    const rebook = await api.request('POST', '/appointments', {
      token: otherStudent,
      body: { teacherId, slotId: apt.slotId, topic: 'Boşalan dilim' },
    })
    assert.equal(rebook.status, 201)
  })
})

describe('Yetki (H4)', () => {
  test('öğretim üyesi yalnız kendi dilimlerine gelen randevulara karar verir', async () => {
    const apt = await bookNext()
    assert.equal((await approve(apt.id, otherTeacher)).status, 404)
    assert.equal((await reject(apt.id, 'x', otherTeacher)).status, 404)
    assert.deepEqual(await list(otherTeacher), [])
  })

  test('öğrenci karar veremez; olmayan/bozuk id 404; girişsiz 401', async () => {
    const apt = await bookNext()
    assert.equal((await approve(apt.id, student)).status, 403)
    assert.equal((await reject(apt.id, 'x', student)).status, 403)
    assert.equal((await approve(99999)).status, 404)
    assert.equal((await approve('abc')).status, 404)
    assert.equal((await api.request('PATCH', `/appointments/${apt.id}/approve`)).status, 401)
  })
})
