import jwt from 'jsonwebtoken'
import db from '../db.js'
import { config } from '../config.js'
import { HttpError } from '../lib/httpError.js'

const findUser = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?')

/** `Authorization: Bearer <token>` doğrular ve `req.user`'ı doldurur. */
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Bu işlem için giriş yapmanız gerekiyor.')
  }

  let payload
  try {
    payload = jwt.verify(token, config.jwtSecret)
  } catch {
    throw new HttpError(401, 'Oturumunuzun süresi doldu, lütfen tekrar giriş yapın.')
  }

  // Kullanıcı silinmiş ya da rolü değişmiş olabilir: her istekte veritabanından oku.
  const user = findUser.get(Number(payload.sub))
  if (!user) throw new HttpError(401, 'Bu işlem için giriş yapmanız gerekiyor.')

  req.user = user
  next()
}

/** requireAuth'tan sonra kullanılır: requireRole('teacher') */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      throw new HttpError(403, 'Bu işlem için yetkiniz yok.')
    }
    next()
  }
}
