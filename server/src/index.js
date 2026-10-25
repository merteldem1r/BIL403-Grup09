import express from 'express'
import './db.js'

const app = express()
const PORT = process.env.PORT || 4000

app.use(express.json())

app.get('/api/health', (req, res) => res.json({ ok: true }))

app.listen(PORT, () => {
  console.log(`API http://localhost:${PORT} adresinde çalışıyor`)
})
