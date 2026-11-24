import express from 'express'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import './db.js'
import authRoutes from './routes/auth.js'
import officeHourRoutes from './routes/officeHours.js'
import teacherRoutes from './routes/teachers.js'
import appointmentRoutes from './routes/appointments.js'
import closedDayRoutes from './routes/closedDays.js'
import { HttpError } from './lib/httpError.js'

const app = express()

// Temel güvenlik başlıkları (ek bağımlılık olmadan)
app.disable('x-powered-by')
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  })
  next()
})

app.use(express.json({ limit: '20kb' }))

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/office-hours', officeHourRoutes)
app.use('/api/teachers', teacherRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use('/api/closed-days', closedDayRoutes)

// Bilinmeyen /api adresleri
app.use('/api', () => {
  throw new HttpError(404, 'İstenen adres bulunamadı.')
})

// Derlenmiş arayüz (npm run build → client/dist) varsa aynı sunucudan sunulur:
// `npm run build && npm start` ile tüm uygulama tek adreste çalışır. Geliştirmede Vite kullanılır.
const clientDist = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'dist')
if (existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.get('/{*path}', (req, res) => res.sendFile(join(clientDist, 'index.html')))
}

// Tüm hatalar { error } biçiminde döner (bkz. docs/API.md)
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message })
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'İstek gövdesi geçerli bir JSON değil.' })
  }
  console.error(err)
  res.status(500).json({ error: 'Beklenmeyen bir sunucu hatası oluştu.' })
})

export default app
