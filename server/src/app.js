import express from 'express'
import './db.js'

const app = express()

app.use(express.json())

app.get('/api/health', (req, res) => res.json({ ok: true }))

export default app
