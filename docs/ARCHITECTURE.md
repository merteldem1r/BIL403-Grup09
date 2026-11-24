# Mimari

```
Geliştirme (npm run dev):   Tarayıcı ──▶ Vite (:5173) ──/api proxy──▶ Express (:4000) ──▶ SQLite (server/data/app.db)
Demo (npm run build && npm start):   Tarayıcı ──▶ Express (:4000)  ├─ /api/*  → route'lar ──▶ SQLite
                                                                    └─ diğer  → client/dist (React)
```

- Frontend durumu bileşenlerde tutar; tüm backend çağrıları `client/src/services/api.js` içindedir.
  `VITE_USE_MOCK` `false` değilse sahte (mock) veriyle çalışır. Geliştirmede gerçek API için `client/.env` → `VITE_USE_MOCK=false`;
  production derlemesi (`client/.env.production`) her zaman gerçek API'yi kullanır.
- Backend tek bir Express uygulamasıdır (`server/src/app.js`). better-sqlite3 senkron çalışır; `async` gerekmez.

## Backend klasör düzeni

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

## Veri modeli

```sql
users        (id, name, email UNIQUE COLLATE NOCASE, password_hash, role CHECK(role IN ('student','teacher')), created_at)
office_hours (id, teacher_id → users, day INTEGER 1-5, start_time 'HH:MM', end_time 'HH:MM')
appointments (id, student_id → users, teacher_id → users, date 'YYYY-MM-DD', start_time 'HH:MM',
              topic, status CHECK(status IN ('pending','approved','rejected','cancelled')),
              reject_reason, cancel_reason, note, created_at)
closed_days  (id, teacher_id → users, date 'YYYY-MM-DD', reason, created_at, UNIQUE(teacher_id, date))   -- H7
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
| Düğme durumları | Sunucu randevu nesnesinde `canDecide`, `canCancel`, `canAddNote`, `isPast` döner | Kurallar (30 dk, geçmiş/gelecek) tek yerde; frontend ile ayrışmaz |
| Durum geçişleri | Koşullu `UPDATE ... WHERE status = ...` | Aynı anda gelen iki işlemden (ör. onay + iptal) yalnız biri geçerli olur |
| Ofis saati silme | Aralıkta yaklaşan randevu varsa engellenir (`409`) | Randevular sessizce kaybolmaz (#21 kararı) |
| Görüşme notu | Yalnız öğretim üyesinin yanıtında yer alır | Öğrenciye hiç gönderilmez, tarayıcıdan sızamaz |
| Güvenlik | Bellek içi giriş sınırı + temel başlıklar, yeni bağımlılık yok | Tek sunuculu demo için yeterli; ayrıntı `docs/QUALITY.md` |
