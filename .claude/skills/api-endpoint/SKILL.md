---
name: api-endpoint
description: Add or change an Express backend endpoint in server/ end-to-end - contract in docs/API.md, route, auth/role checks, server-side validation from the issue's acceptance criteria, SQLite queries and node:test tests. Use when implementing a backend part of a user story (H1-H8) or any /api route.
---

# Backend endpoint ekleme

## 1. Sözleşme ve kabul ölçütleri
- `gh issue view <no>` ile hikâyenin kabul ölçütlerini oku. Her ölçüt sunucu tarafında bir kural ya da testtir.
- `docs/API.md`'de endpoint'i bul. Yoksa ya da farklıysa önce belgeyi güncelle
  ve `client/src/services/api.js`'in beklediği alanlarla uyumlu olduğunu kontrol et.

## 2. Uygulama (`docs/ARCHITECTURE.md` düzenine göre)
- Route: `server/src/routes/<kaynak>.js` içinde `express.Router()`; `server/src/app.js`'te `/api/...` altına bağla.
- Yetki: `requireAuth`, gerekiyorsa `requireRole('teacher' | 'student')`. Kaynak sahipliğini de kontrol et
  (ör. öğretim üyesi yalnız kendi randevusu) → aksi `403`/`404`.
- Doğrulama: girdiyi tür, boşluk, uzunluk ve biçim için kontrol et → `400 { error: "Türkçe mesaj" }`.
- SQL: yalnız `db.prepare(...)` + parametre. Birden çok yazma → `db.transaction(...)`.
  `SQLITE_CONSTRAINT_UNIQUE` → `409`.
- Saf mantığı (dilim üretimi, saat hesapları) `server/src/lib/` içine koy; ayrı test etmek kolay olur.
- Şema değiştiyse `schema.sql` güncelle ve yerel `server/data/app.db*` silinmesi gerektiğini belirt.

## 3. Test (`server/test/<kaynak>.test.js`)
- `startTestServer()` (`test/helpers.js`) ile gerçek HTTP isteği at; veritabanı bellek içidir.
- En az: başarılı durum, her kabul ölçütü için hatalı durum, yetkisiz (`401`) ve yanlış rol (`403`).
- `npm test -w server` ve `npm run lint` geçmeli.

## 4. Bitiş
- `docs/API.md` güncel mi kontrol et.
- Kullanıcıya özet ver: endpoint, durum kodları, frontend'in değiştirmesi gereken bir şey var mı.
