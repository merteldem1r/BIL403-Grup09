import bcrypt from 'bcryptjs'
import { config } from './config.js'

// Öğretim üyesi hesapları kayıt formundan açılamaz (H1), bu yüzden burada eklenir.
// KVKK gereği tamamen uydurma örnek kişilerdir. Frontend'in mock hesaplarıyla aynıdır.
const TEACHERS = [
  { name: 'Dr. Öğr. Üyesi Ahmet Yılmaz', email: 'ahmet@medeniyet.edu.tr', password: 'password123' },
  { name: 'Doç. Dr. Ayşe Kaya', email: 'ayse@medeniyet.edu.tr', password: 'password123' },
]

export function seedTeachers(db) {
  const exists = db.prepare('SELECT 1 FROM users WHERE email = ?')
  const insert = db.prepare(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'teacher')"
  )

  for (const t of TEACHERS) {
    if (exists.get(t.email)) continue
    insert.run(t.name, t.email, bcrypt.hashSync(t.password, config.bcryptRounds))
  }
}
