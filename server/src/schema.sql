-- Veritabanı şeması
-- Sunucu her açılışta bu dosyayı çalıştırır. Mevcut bir tabloyu değiştirirseniz
-- yerel server/data/app.db* dosyalarını silin (migration kullanılmıyor).

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('student', 'teacher')),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Haftalık ofis saati aralıkları (H2). day: 1 = Pazartesi ... 5 = Cuma. Saatler 'HH:MM'.
CREATE TABLE IF NOT EXISTS office_hours (
  id         INTEGER PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  day        INTEGER NOT NULL CHECK (day BETWEEN 1 AND 5),
  start_time TEXT    NOT NULL,
  end_time   TEXT    NOT NULL,
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_office_hours_teacher ON office_hours (teacher_id, day);

-- Randevular (H3–H8). Bir randevu tek bir 15 dakikalık dilimdir: date + start_time.
CREATE TABLE IF NOT EXISTS appointments (
  id            INTEGER PRIMARY KEY,
  student_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  teacher_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  date          TEXT    NOT NULL,           -- 'YYYY-MM-DD'
  start_time    TEXT    NOT NULL,           -- 'HH:MM'
  topic         TEXT    NOT NULL CHECK (length(topic) BETWEEN 1 AND 200),
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reject_reason TEXT,
  cancel_reason TEXT,
  note          TEXT,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Aynı dilime yalnız bir aktif randevu olabilir (H3). Reddedilen/iptal edilen
-- randevular dışarıda kaldığı için dilim kendiliğinden yeniden boşalır (H4, H5, H7).
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_slot
  ON appointments (teacher_id, date, start_time)
  WHERE status IN ('pending', 'approved');

CREATE INDEX IF NOT EXISTS idx_appointments_student ON appointments (student_id, date);

-- Öğretim üyesinin kapattığı (izinli) günler (H7). Kapalı günün dilimleri listelenmez ve alınamaz.
CREATE TABLE IF NOT EXISTS closed_days (
  id         INTEGER PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  date       TEXT    NOT NULL,           -- 'YYYY-MM-DD'
  reason     TEXT    NOT NULL CHECK (length(reason) BETWEEN 1 AND 200),
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (teacher_id, date)
);
