import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER } from './helpers.js'
import { addDays, nowInIstanbul } from '../src/lib/time.js'

const AYSE = { email: 'ayse@medeniyet.edu.tr', password: 'password123' }

let api, ahmet, ayse, student, otherStudent
let ahmetId, ayseId, studentId, otherStudentId

const me = async (token) => (await api.request('GET', '/auth/me', { token })).body.user
const list = async (token) => (await api.request('GET', '/appointments', { token })).body

/** Randevuyu doğrudan ekler: geçmiş tarihler ve tüm durumlar API ile oluşturulamadığı için. */
function insert({ student = studentId, teacher = ahmetId, dayOffset, time, status = 'pending', topic }) {
  const date = addDays(nowInIstanbul().date, dayOffset)
  db.prepare(
    `INSERT INTO appointments (student_id, teacher_id, date, start_time, topic, status, reject_reason, cancel_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    student, teacher, date, time, topic, status,
    status === 'rejected' ? 'Uygun değilim' : null,
    status === 'cancelled' ? 'Öğrenci tarafından iptal edildi.' : null
  )
}

before(async () => {
  api = await startTestServer()
  ahmet = await tokenFor(api, SEED_TEACHER)
  ayse = await tokenFor(api, AYSE)
  student = await tokenFor(api, { email: 'l1@ornek.edu.tr', password: 'password123', register: true })
  otherStudent = await tokenFor(api, { email: 'l2@ornek.edu.tr', password: 'password123', register: true })
  ahmetId = (await me(ahmet)).id
  ayseId = (await me(ayse)).id
  studentId = (await me(student)).id
  otherStudentId = (await me(otherStudent)).id

  // Bilerek karışık sırada eklenir; yanıtın sıralı gelmesi beklenir.
  insert({ dayOffset: 3, time: '14:00', topic: 'Gelecek-3', status: 'approved' })
  insert({ dayOffset: -5, time: '09:00', topic: 'Geçmiş-1', status: 'approved' })
  insert({ dayOffset: 1, time: '10:15', topic: 'Gelecek-2' })
  insert({ dayOffset: 1, time: '09:45', topic: 'Gelecek-1', status: 'rejected' })
  insert({ dayOffset: -1, time: '16:30', topic: 'Geçmiş-2', status: 'cancelled' })
  insert({ dayOffset: 2, time: '11:00', topic: 'Ayşe-öğrenci1', teacher: ayseId })
  insert({ dayOffset: 2, time: '11:00', topic: 'Diğer-öğrenci', student: otherStudentId })
})
after(() => api.close())

describe('GET /api/appointments (H6)', () => {
  test('tarih ve saate göre artan sırada döner', async () => {
    const topics = (await list(student)).map((a) => a.topic)
    assert.deepEqual(topics, ['Geçmiş-1', 'Geçmiş-2', 'Gelecek-1', 'Gelecek-2', 'Ayşe-öğrenci1', 'Gelecek-3'])
  })

  test('isPast ile yaklaşan ve geçmiş ayrı listelere bölünür, her biri sıralı kalır', async () => {
    const all = await list(student)
    const past = all.filter((a) => a.isPast).map((a) => a.topic)
    const upcoming = all.filter((a) => !a.isPast).map((a) => a.topic)
    assert.deepEqual(past, ['Geçmiş-1', 'Geçmiş-2'])
    assert.deepEqual(upcoming, ['Gelecek-1', 'Gelecek-2', 'Ayşe-öğrenci1', 'Gelecek-3'])
  })

  test('dört durum da Türkçe etiketiyle ve gerekçesiyle listede kalır', async () => {
    const byTopic = Object.fromEntries((await list(student)).map((a) => [a.topic, a]))
    assert.equal(byTopic['Gelecek-2'].status, 'Beklemede')
    assert.equal(byTopic['Gelecek-3'].status, 'Onaylandı')
    assert.equal(byTopic['Gelecek-1'].status, 'Reddedildi')
    assert.equal(byTopic['Gelecek-1'].rejectReason, 'Uygun değilim')
    assert.equal(byTopic['Geçmiş-2'].status, 'İptal edildi')
    assert.equal(byTopic['Geçmiş-2'].cancelReason, 'Öğrenci tarafından iptal edildi.')
  })

  test('öğrenci yalnız kendi randevularını görür', async () => {
    const mine = await list(student)
    assert.ok(mine.every((a) => a.studentId === studentId))
    assert.ok(!mine.some((a) => a.topic === 'Diğer-öğrenci'))

    const theirs = await list(otherStudent)
    assert.deepEqual(theirs.map((a) => a.topic), ['Diğer-öğrenci'])
  })

  test('öğretim üyesi yalnız kendi dilimlerine gelen randevuları görür', async () => {
    const forAhmet = await list(ahmet)
    assert.ok(forAhmet.every((a) => a.teacherId === ahmetId))
    assert.equal(forAhmet.length, 6)
    assert.ok(forAhmet.some((a) => a.studentId === otherStudentId)) // farklı öğrencilerden gelenler

    assert.deepEqual((await list(ayse)).map((a) => a.topic), ['Ayşe-öğrenci1'])
  })

  test('girişsiz istek 401', async () => {
    assert.equal((await api.request('GET', '/appointments')).status, 401)
  })
})
