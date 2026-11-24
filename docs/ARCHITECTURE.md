# Mimari

```
Tarayıcı (React, :5173) ──/api──▶ Vite proxy ──▶ Express (:4000) ──▶ SQLite (server/data/app.db)
```

- Frontend durumu bileşenlerde tutar; tüm backend çağrıları `client/src/services/api.js` içindedir.
  `VITE_USE_MOCK` `false` değilse sahte (mock) veriyle çalışır. Gerçek API için `client/.env` → `VITE_USE_MOCK=false`.
- Backend tek bir Express uygulamasıdır (`server/src/app.js`). better-sqlite3 senkron çalışır; `async` gerekmez.

## Backend klasör düzeni (hedef)

```
server/src/
  app.js                 # middleware + route bağlama, hata yakalayıcı
  index.js               # app.listen
  db.js                  # bağlantı + schema.sql
  schema.sql
  seed.js                # örnek öğretim üyesi hesapları (kayıt formundan açılamazlar)
  middleware/auth.js     # requireAuth, requireRole('teacher' | 'student')
  routes/auth.js         # /api/auth/*
  routes/officeHours.js  # /api/office-hours
  routes/teachers.js     # /api/teachers, /api/teachers/:id/slots
  routes/appointments.js # /api/appointments
  routes/closedDays.js   # /api/closed-days (H7)
  services/availability.js # dilim listesi ve randevu alma için ortak dilim hesabı (veritabanı + lib/slots)
  lib/slots.js           # 15 dk bölme, 2 haftalık dilim üretimi, dilim etiketi (saf fonksiyonlar, kolay test)
  lib/time.js            # İstanbul saatine göre tarih/saat yardımcıları
  lib/status.js          # durum kodu → Türkçe etiket
```

## Veri modeli (plan)

```sql
users        (id, name, email UNIQUE COLLATE NOCASE, password_hash, role CHECK(role IN ('student','teacher')), created_at)
office_hours (id, teacher_id → users, day INTEGER 1-5, start_time 'HH:MM', end_time 'HH:MM')
appointments (id, student_id → users, teacher_id → users, date 'YYYY-MM-DD', start_time 'HH:MM',
              topic, status CHECK(status IN ('pending','approved','rejected','cancelled')),
              reject_reason, cancel_reason, note, created_at)
closed_days  (id, teacher_id → users, date 'YYYY-MM-DD', reason, UNIQUE(teacher_id, date))   -- H7
```

**Çift rezervasyonu veritabanı engeller** (H3) — aynı anda gelen iki istekte bile:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_slot
  ON appointments (teacher_id, date, start_time)
  WHERE status IN ('pending', 'approved');
```

Reddedilen ya da iptal edilen randevu bu indeksin dışında kaldığı için dilim kendiliğinden yeniden boş olur (H4, H5, H7).
`SQLITE_CONSTRAINT_UNIQUE` hatası `409` olarak döndürülür.

## Önemli kararlar

| Konu | Karar | Neden |
| --- | --- | --- |
| Dilimler | Veritabanında saklanmaz; ofis saatlerinden anlık üretilir | Ofis saati değişince eski dilimleri temizlemek gerekmez |
| Randevu doğrulama | Öğrenci yalnız `/slots` listesinde görebileceği bir dilimi alabilir (aynı `availability` fonksiyonu) | Liste ile kabul kuralları hiçbir zaman ayrışmaz |
| Kimlik doğrulama | bcrypt + JWT (`Authorization: Bearer`) | Frontend servis katmanı zaten destekliyor |
| Öğretim üyesi hesabı | `seed.js` ile eklenir | H1: kayıt formundan öğretim üyesi açılamaz |
| Saat dilimi | Europe/Istanbul | "İleri tarihli" ve "30 dk kala" kontrolleri yerel saate göre |
| Test | `node:test` + gerçek HTTP + bellek içi SQLite | Ek bağımlılık yok, her test dosyası temiz veritabanıyla başlar |
