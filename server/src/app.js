import express from 'express'
import './db.js'
import authRoutes from './routes/auth.js'
import officeHourRoutes from './routes/officeHours.js'
import teacherRoutes from './routes/teachers.js'
import appointmentRoutes from './routes/appointments.js'
import closedDayRoutes from './routes/closedDays.js'
import { HttpError } from './lib/httpError.js'

const app = express()

app.use(express.json())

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
