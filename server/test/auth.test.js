import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer, SEED_TEACHER } from './helpers.js'

let api
before(async () => { api = await startTestServer() })
after(() => api.close())

const student = { name: 'Örnek Öğrenci', email: 'ogrenci@ornek.edu.tr', password: 'gizli-parola-1' }

describe('POST /api/auth/register (H1)', () => {
  test('öğrenci hesabı açar, token döner, parola hash\'i dönmez', async () => {
    const res = await api.request('POST', '/auth/register', { body: student })
    assert.equal(res.status, 201)
    assert.equal(res.body.user.role, 'student')
    assert.equal(res.body.user.email, student.email)
    assert.equal(res.body.user.name, student.name)
    assert.ok(res.body.token)
    assert.equal(res.body.user.password_hash, undefined)
  })

  test('aynı e-postayla ikinci hesap açılamaz (büyük/küçük harf fark etmez)', async () => {
    const res = await api.request('POST', '/auth/register', {
      body: { ...student, email: '  OGRENCI@ornek.edu.tr ' },
    })
    assert.equal(res.status, 409)
    assert.match(res.body.error, /zaten var/)
  })

  test('8 karakterden kısa parola reddedilir ve neden gösterilir', async () => {
    const res = await api.request('POST', '/auth/register', {
      body: { email: 'kisa@ornek.edu.tr', password: '1234567' },
    })
    assert.equal(res.status, 400)
    assert.match(res.body.error, /en az 8 karakter/)
  })

  test('kayıt formundan öğretim üyesi hesabı açılamaz', async () => {
    const res = await api.request('POST', '/auth/register', {
      body: { email: 'sahte-hoca@ornek.edu.tr', password: 'password123', role: 'teacher' },
    })
    assert.equal(res.status, 201)
    assert.equal(res.body.user.role, 'student')
  })

  test('ad boşsa e-postanın ilk kısmı kullanılır', async () => {
    const res = await api.request('POST', '/auth/register', {
      body: { email: 'adsiz@ornek.edu.tr', password: 'password123' },
    })
    assert.equal(res.status, 201)
    assert.equal(res.body.user.name, 'adsiz')
  })

  test('geçersiz e-posta ve eksik gövde 400 döner', async () => {
    const bad = await api.request('POST', '/auth/register', { body: { email: 'gecersiz', password: 'password123' } })
    assert.equal(bad.status, 400)
    const empty = await api.request('POST', '/auth/register')
    assert.equal(empty.status, 400)
    const broken = await api.request('POST', '/auth/register', { body: '{bozuk json' })
    assert.equal(broken.status, 400)
    assert.ok(broken.body.error)
  })
})

describe('POST /api/auth/login (H1)', () => {
  test('doğru bilgilerle öğrenci giriş yapar', async () => {
    const res = await api.request('POST', '/auth/login', {
      body: { email: student.email, password: student.password },
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.user.role, 'student')
    assert.ok(res.body.token)
  })

  test('seed edilen öğretim üyesi teacher rolüyle giriş yapar', async () => {
    const res = await api.request('POST', '/auth/login', { body: SEED_TEACHER })
    assert.equal(res.status, 200)
    assert.equal(res.body.user.role, 'teacher')
  })

  test('yanlış parola ve kayıtsız e-posta aynı hata iletisini alır', async () => {
    const wrongPassword = await api.request('POST', '/auth/login', {
      body: { email: student.email, password: 'yanlis-parola' },
    })
    const unknownEmail = await api.request('POST', '/auth/login', {
      body: { email: 'yok@ornek.edu.tr', password: 'password123' },
    })
    assert.equal(wrongPassword.status, 401)
    assert.equal(unknownEmail.status, 401)
    assert.equal(wrongPassword.body.error, 'E-posta veya parola hatalı.')
    assert.equal(unknownEmail.body.error, wrongPassword.body.error)
  })
})

describe('GET /api/auth/me', () => {
  test('geçerli token ile kullanıcıyı döner', async () => {
    const login = await api.request('POST', '/auth/login', { body: SEED_TEACHER })
    const res = await api.request('GET', '/auth/me', { token: login.body.token })
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.user, login.body.user)
  })

  test('token yoksa ya da geçersizse 401', async () => {
    assert.equal((await api.request('GET', '/auth/me')).status, 401)
    assert.equal((await api.request('GET', '/auth/me', { token: 'sahte.token.degeri' })).status, 401)
  })
})

test('bilinmeyen /api adresi 404 { error } döner', async () => {
  const res = await api.request('GET', '/olmayan-adres')
  assert.equal(res.status, 404)
  assert.ok(res.body.error)
})

describe('Giriş denemesi sınırı ve güvenlik başlıkları', () => {
  test('10 hatalı denemeden sonra doğru parola da 429 alır; başka e-posta etkilenmez', async () => {
    const api = await startTestServer()
    try {
      const login = (password, email = 'ayse@medeniyet.edu.tr') =>
        api.request('POST', '/auth/login', { body: { email, password } })
      for (let i = 0; i < 10; i++) assert.equal((await login('yanlis-parola')).status, 401)
      const blocked = await login('password123')
      assert.equal(blocked.status, 429)
      assert.match(blocked.body.error, /15 dakika/)
      assert.equal((await login('password123', 'ahmet@medeniyet.edu.tr')).status, 200)
    } finally {
      api.close()
    }
  })

  test('başarılı giriş sayacı sıfırlar', async () => {
    const api = await startTestServer()
    try {
      const email = 'sayac@ornek.edu.tr'
      await api.request('POST', '/auth/register', { body: { email, password: 'password123' } })
      const login = (password) => api.request('POST', '/auth/login', { body: { email, password } })
      for (let i = 0; i < 9; i++) await login('yanlis-parola')
      assert.equal((await login('password123')).status, 200)
      for (let i = 0; i < 9; i++) await login('yanlis-parola')
      assert.equal((await login('password123')).status, 200)
    } finally {
      api.close()
    }
  })

  test('yanıtlarda güvenlik başlıkları var, X-Powered-By yok', async () => {
    const api = await startTestServer()
    try {
      const res = await fetch(`${api.baseUrl}/health`)
      assert.equal(res.headers.get('x-powered-by'), null)
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
      assert.equal(res.headers.get('x-frame-options'), 'DENY')
    } finally {
      api.close()
    }
  })
})
