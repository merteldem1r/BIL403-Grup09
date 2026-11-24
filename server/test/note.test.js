import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, tokenFor, db, SEED_TEACHER } from './helpers.js'
import { addDays, nowInIstanbul } from '../src/lib/time.js'

const AYSE = { email: 'ayse@medeniyet.edu.tr', password: 'password123' }

let api, teacher, otherTeacher, student, teacherId, studentId

const me = async (token) => (await api.request('GET', '/auth/me', { token })).body.user
const list = async (token) => (await api.request('GET', '/appointments', { token })).body
const find = async (token, id) => (await list(token)).find((a) => a.id === id)
const putNote = (id, note, token = teacher) =>
  api.request('PUT', `/appointments/${id}/note`, { token, body: note === undefined ? {} : { note } })

/** Randevuyu doğrudan ekler (geçmiş tarihli randevu API ile oluşturulamaz). Her çağrıda farklı dilim. */
let seq = 0
function insert({ dayOffset, status }) {
  const date = addDays(nowInIstanbul().date, dayOffset)
  const time = `${String(9 + Math.floor(seq / 4)).padStart(2, '0')}:${String((seq++ % 4) * 15).padStart(2, '0')}`
  return Number(
    db
      .prepare('INSERT INTO appointments (student_id, teacher_id, date, start_time, topic, status) VALUES (?, ?, ?, ?, ?, ?)')
      .run(studentId, teacherId, date, time, 'Bitirme projesi', status).lastInsertRowid
  )
}

before(async () => {
  api = await startTestServer()
  teacher = await tokenFor(api, SEED_TEACHER)
  otherTeacher = await tokenFor(api, AYSE)
  student = await tokenFor(api, { email: 'n1@ornek.edu.tr', password: 'password123', register: true })
  teacherId = (await me(teacher)).id
  studentId = (await me(student)).id
})
after(() => api.close())

describe('canAddNote ve note alanları (H8)', () => {
  test('geçmiş ve onaylı randevuda öğretim üyesi için canAddNote=true, note=null', async () => {
    const id = insert({ dayOffset: -2, status: 'approved' })
    const apt = await find(teacher, id)
    assert.equal(apt.canAddNote, true)
    assert.equal(apt.note, null)
  })

  test('diğer durumlarda canAddNote=false', async () => {
    const cases = [
      insert({ dayOffset: 2, status: 'approved' }), // gelecekte
      insert({ dayOffset: -2, status: 'pending' }),
      insert({ dayOffset: -2, status: 'rejected' }),
      insert({ dayOffset: -2, status: 'cancelled' }),
    ]
    for (const id of cases) assert.equal((await find(teacher, id)).canAddNote, false)
  })

  test('öğrencinin yanıtında note alanı hiç yoktur ve canAddNote=false', async () => {
    const id = insert({ dayOffset: -3, status: 'approved' })
    await putNote(id, 'Gizli not')
    const apt = await find(student, id)
    assert.equal('note' in apt, false)
    assert.equal(apt.canAddNote, false)
    assert.ok((await list(student)).every((a) => !('note' in a)))
  })
})

describe('PUT /api/appointments/:id/note (H8)', () => {
  test('geçmiş ve onaylı randevuya not eklenir ve güncellenir', async () => {
    const id = insert({ dayOffset: -1, status: 'approved' })
    const res = await putNote(id, '  Literatür taraması konuşuldu.  ')
    assert.equal(res.status, 200)
    assert.equal(res.body.note, 'Literatür taraması konuşuldu.')
    assert.equal(res.body.status, 'Onaylandı')

    const updated = await putNote(id, 'Bir sonraki görüşmede taslak getirilecek.')
    assert.equal(updated.status, 200)
    assert.equal((await find(teacher, id)).note, 'Bir sonraki görüşmede taslak getirilecek.')
  })

  test('gelecekteki ya da onaylı olmayan randevuya not eklenemez (409)', async () => {
    const cases = [
      insert({ dayOffset: 1, status: 'approved' }),
      insert({ dayOffset: -1, status: 'pending' }),
      insert({ dayOffset: -1, status: 'rejected' }),
      insert({ dayOffset: -1, status: 'cancelled' }),
    ]
    for (const id of cases) {
      const res = await putNote(id, 'Not')
      assert.equal(res.status, 409)
      assert.match(res.body.error, /geçmiş ve onaylanmış/)
    }
  })

  test('not boş olamaz ve en çok 1000 karakterdir (400)', async () => {
    const id = insert({ dayOffset: -1, status: 'approved' })
    for (const note of [undefined, '', '   ']) {
      const res = await putNote(id, note)
      assert.equal(res.status, 400)
      assert.match(res.body.error, /boş olamaz/)
    }
    assert.equal((await putNote(id, 'x'.repeat(1001))).status, 400)
    assert.equal((await putNote(id, 'x'.repeat(1000))).status, 200)
  })

  test('notu yalnız o öğretim üyesi ekler ve görür', async () => {
    const id = insert({ dayOffset: -1, status: 'approved' })
    assert.equal((await putNote(id, 'Başkasının notu', otherTeacher)).status, 404)
    assert.equal((await putNote(id, 'Öğrenci notu', student)).status, 403)
    assert.equal((await find(teacher, id)).note, null)
    assert.equal(await find(otherTeacher, id), undefined)
  })

  test('olmayan id 404; girişsiz 401', async () => {
    assert.equal((await putNote(99999, 'x')).status, 404)
    assert.equal((await api.request('PUT', '/appointments/1/note', { body: { note: 'x' } })).status, 401)
  })
})
