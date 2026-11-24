import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import db from '../db.js'
import { config } from '../config.js'
import { HttpError } from '../lib/httpError.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8
const MAX_PASSWORD_BYTES = 72 // bcrypt bu uzunluktan sonrasını yok sayar

const findByEmail = db.prepare('SELECT * FROM users WHERE email = ?')
const insertStudent = db.prepare(
  "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'student')"
)

// Var olmayan e-postada da bcrypt karşılaştırması yapılır; yanıt süresinden
// hangi e-postaların kayıtlı olduğu anlaşılamaz.
const DUMMY_HASH = bcrypt.hashSync('zamanlama-icin-sahte-parola', config.bcryptRounds)

// Basit giriş denemesi sınırı (bellek içi): aynı IP + e-posta için 15 dakikada 10 hatalı deneme.
// Başarılı girişte sayaç sıfırlanır. Tek sunuculu demo için yeterli.
const MAX_FAILED_LOGINS = 10
const LOGIN_WINDOW_MS = 15 * 60 * 1000
const failedLogins = new Map() // key → { count, resetAt }

function loginKey(req, email) {
  return `${req.ip}|${email}`
}
function isLoginBlocked(key) {
  const entry = failedLogins.get(key)
  if (!entry) return false
  if (entry.resetAt <= Date.now()) {
    failedLogins.delete(key)
    return false
  }
  return entry.count >= MAX_FAILED_LOGINS
}
function recordFailedLogin(key) {
  const entry = failedLogins.get(key)
  if (!entry || entry.resetAt <= Date.now()) {
    failedLogins.set(key, { count: 1, resetAt: Date.now() + LOGIN_WINDOW_MS })
  } else {
    entry.count++
  }
}

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role })

const signToken = (user) =>
  jwt.sign({ sub: String(user.id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  })

const asString = (value) => (typeof value === 'string' ? value : '')

// H1: Kayıt — yalnız öğrenci hesabı açılır (gövdedeki `role` yok sayılır).
router.post('/register', async (req, res) => {
  const body = req.body ?? {}
  const email = asString(body.email).trim().toLowerCase()
  const password = asString(body.password)
  const name = asString(body.name).trim() || email.split('@')[0]

  if (!EMAIL_RE.test(email) || email.length > 254) {
    throw new HttpError(400, 'Geçerli bir e-posta adresi girin.')
  }
  if (password.length < MIN_PASSWORD) {
    throw new HttpError(400, `Parola en az ${MIN_PASSWORD} karakter olmalıdır.`)
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    throw new HttpError(400, 'Parola çok uzun.')
  }
  if (name.length > 100) {
    throw new HttpError(400, 'Ad en fazla 100 karakter olabilir.')
  }
  if (findByEmail.get(email)) {
    throw new HttpError(409, 'Bu e-posta adresiyle kayıtlı bir hesap zaten var.')
  }

  const hash = await bcrypt.hash(password, config.bcryptRounds)

  let id
  try {
    id = insertStudent.run(name, email, hash).lastInsertRowid
  } catch (err) {
    // Aynı anda gelen iki kayıt isteği: kontrolü geçen ikincisini UNIQUE kısıtı yakalar.
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new HttpError(409, 'Bu e-posta adresiyle kayıtlı bir hesap zaten var.')
    }
    throw err
  }

  const user = { id: Number(id), name, email, role: 'student' }
  res.status(201).json({ user, token: signToken(user) })
})

// H1: Giriş
router.post('/login', async (req, res) => {
  const body = req.body ?? {}
  const email = asString(body.email).trim().toLowerCase()
  const password = asString(body.password)

  const key = loginKey(req, email)
  if (isLoginBlocked(key)) {
    throw new HttpError(429, 'Çok fazla hatalı giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin.')
  }

  const user = email ? findByEmail.get(email) : undefined
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)

  if (!user || !ok) {
    recordFailedLogin(key)
    throw new HttpError(401, 'E-posta veya parola hatalı.')
  }

  failedLogins.delete(key)
  res.json({ user: publicUser(user), token: signToken(user) })
})

// Sayfa yenilendiğinde oturumu geri yüklemek için
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

export default router
