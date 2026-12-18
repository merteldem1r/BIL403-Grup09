import Database from 'better-sqlite3'
import { readFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { seedTeachers } from './seed.js'
import { config } from './config.js'

const here = dirname(fileURLToPath(import.meta.url))
const dbPath = process.env.DB_PATH || join(here, '..', 'data', 'app.db')

mkdirSync(dirname(dbPath), { recursive: true })

const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.exec(readFileSync(join(here, 'schema.sql'), 'utf8'))
if (config.seedDemoAccounts) seedTeachers(db)

export default db
