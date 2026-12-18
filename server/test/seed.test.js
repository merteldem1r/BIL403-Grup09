// H9: production ortamında örnek (seed) öğretim üyesi hesapları oluşturulmaz.
// config modül yüklenirken okunduğu için ortam değişkenleri import'tan önce ayarlanır;
// bu dosya ayrı bir süreçte çalıştığından diğer testleri etkilemez.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'

process.env.NODE_ENV = 'production'
process.env.JWT_SECRET = 'test-icin-gizli-anahtar'
delete process.env.SEED_DEMO

const { startTestServer, db } = await import('./helpers.js')
const { seedTeachers } = await import('../src/seed.js')

let api

before(async () => {
  api = await startTestServer()
})

after(() => api.close())

test('production ortamında örnek öğretim üyesi hesabı eklenmez, girişi 401', async () => {
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'teacher'").get()
  assert.equal(n, 0)

  const res = await api.request('POST', '/auth/login', {
    body: { email: 'ahmet@medeniyet.edu.tr', password: 'password123' },
  })
  assert.equal(res.status, 401)
})

test('seedTeachers çağrılınca örnek hesaplarla giriş yapılır (SEED_DEMO yolu)', async () => {
  seedTeachers(db)
  seedTeachers(db) // ikinci çağrı aynı hesabı tekrar eklemez

  const { n } = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'teacher'").get()
  assert.equal(n, 2)

  const res = await api.request('POST', '/auth/login', {
    body: { email: 'ahmet@medeniyet.edu.tr', password: 'password123' },
  })
  assert.equal(res.status, 200)
  assert.equal(res.body.user.role, 'teacher')
})
