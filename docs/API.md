# API Sözleşmesi

Frontend (`client/src/services/api.js`) ile backend (`server/`) arasındaki anlaşma.
Bir alan ya da endpoint değişirse **aynı PR'da** bu belge de güncellenir.

## Genel

- Taban yol: `/api` (geliştirmede Vite proxy → `http://localhost:4000`).
- Gövde ve yanıtlar JSON.
- **Kimlik doğrulama:** giriş/kayıt yanıtındaki `token` (JWT), sonraki isteklerde `Authorization: Bearer <token>` başlığıyla gönderilir.
  Token yoksa/geçersizse `401`, rol uygun değilse `403`. Token 7 gün geçerlidir.
- **Örnek öğretim üyeleri** (seed): `ahmet@medeniyet.edu.tr`, `ayse@medeniyet.edu.tr` — parola `password123`.
- **Hata biçimi:** `{ "error": "Kullanıcıya gösterilebilir Türkçe açıklama" }`. Frontend bu metni doğrudan gösterir.
  Kodlar: `400` geçersiz girdi, `401` giriş gerekli, `403` yetki yok, `404` bulunamadı, `409` çakışma (ör. e-posta ya da dilim dolu).
- **Gün değerleri:** `"Pazartesi" | "Salı" | "Çarşamba" | "Perşembe" | "Cuma"`.
- **Saat:** `"HH:MM"` (24 saat). **Tarih:** `"YYYY-MM-DD"`. Saat dilimi: Europe/Istanbul.
- **Randevu durumları** (`status`): `"Beklemede" | "Onaylandı" | "Reddedildi" | "İptal edildi"`.
  Veritabanında kod olarak (`pending`, `approved`, `rejected`, `cancelled`) saklanır, API Türkçe etiketi döner.
- **Dilim kimliği** (`slotId`): `"<teacherId>_<YYYY-MM-DD>_<HH:MM>"`, ör. `"1_2026-12-01_10:15"`.
  Sunucu bu değeri ayrıştırır ve öğretim üyesinin ofis saatine, ileri tarihe ve boşluğa göre **yeniden doğrular**.

## Sprint 1 (H1–H3) — kesinleşti

Durum: Sprint 1 backend'i tamam — H1 (`/auth/*`), H2 (`/office-hours`, `/teachers`, `/teachers/:id/slots`) ve H3 (`/appointments`).

| Hikâye | Endpoint | Yetki | İstek | Başarılı yanıt |
| --- | --- | --- | --- | --- |
| H1 | `POST /api/auth/register` | — | `{ name, email, password }` | `201` `{ user, token }` |
| H1 | `POST /api/auth/login` | — | `{ email, password }` | `200` `{ user, token }` |
| H1 | `GET /api/auth/me` | giriş | — | `200` `{ user }` (sayfa yenilenince oturumu geri yüklemek için) |
| H2 | `GET /api/office-hours` | teacher | — | `200` `[OfficeHour]` (yalnız kendi aralıkları) |
| H2 | `POST /api/office-hours` | teacher | `{ day, startTime, endTime }` | `201` `OfficeHour` |
| H3 | `GET /api/teachers` | giriş | — | `200` `[{ id, name, email }]` |
| H3 | `GET /api/teachers/:id/slots` | student | — | `200` `[{ id, date, startTime, endTime, label }]` (yalnız boş ve ileri tarihli, 14 gün) |
| H3 | `GET /api/appointments` | giriş | — | `200` `[Appointment]` — öğrenci kendi randevularını, öğretim üyesi kendi dilimlerine gelenleri görür; tarih/saat sırasıyla |
| H3 | `POST /api/appointments` | student | `{ teacherId, slotId, topic }` | `201` `Appointment` |

```jsonc
// user
{ "id": 1, "name": "Örnek Öğrenci", "email": "ogrenci@ornek.edu.tr", "role": "student" } // role: "student" | "teacher"

// OfficeHour
{ "id": 3, "teacherId": 1, "day": "Pazartesi", "startTime": "10:00", "endTime": "11:00",
  "slots": [{ "start": "10:00", "end": "10:15" }, { "start": "10:15", "end": "10:30" }] }

// Appointment
{ "id": 7, "teacherId": 1, "teacherName": "Dr. Öğr. Üyesi Örnek", "studentId": 12, "studentName": "Örnek Öğrenci",
  "slotId": "1_2026-12-01_10:15", "date": "2026-12-01", "startTime": "10:15", "endTime": "10:30",
  "slotLabel": "1 Aralık Salı • 10:15 - 10:30", "topic": "Ödev 2 hakkında", "status": "Beklemede",
  "rejectReason": null, "cancelReason": null }
```

**Doğrulama kuralları (kabul ölçütlerinden):**

- Kayıt: e-posta benzersiz (büyük/küçük harf duyarsız) → aksi `409`; parola ≥ 8 karakter → aksi `400`;
  kayıtla açılan hesap **her zaman** `student` (gövdede `role` gelse de yok sayılır).
- Giriş: yanlış e-posta ya da parolada aynı genel mesaj → `401` "E-posta veya parola hatalı."
- Ofis saati: gün Pazartesi–Cuma, saat `HH:MM`, `endTime > startTime`, aralık ≥ 15 dk → aksi `400`;
  aynı gün çakışma → `409` (yan yana aralıklar, ör. 10:00–11:00 ve 11:00–12:00, çakışma sayılmaz).
  Aralık 15 dakikalık dilimlere bölünür, 15 dakikadan kısa artık atılır.
- Dilimler: bugünden itibaren 14 gün, yalnız İstanbul saatine göre başlamamış ve beklemede/onaylı randevusu olmayan dilimler.
- Randevu: `topic` boşluklar atıldıktan sonra boş değil ve ≤ 200 karakter → aksi `400`; öğretim üyesi yoksa `404`;
  `slotId` o öğretim üyesinin `/slots` listesinde görünebilecek bir dilim değilse (geçmiş, ofis saati dışı, 14 gün sonrası, bozuk) `400`;
  dilim doluysa `409`. Aynı anda gelen iki istekte veritabanı indeksi yalnız birini kabul eder.
  `teacherId` sayı ya da sayı içeren metin olabilir.

## Sprint 2 (H4–H8) — taslak

Sprint 2 planlamasında frontend ile birlikte kesinleştirilecek.

| Hikâye | Endpoint | Yetki | İstek |
| --- | --- | --- | --- |
| H4 | `PATCH /api/appointments/:id/approve` | teacher (kendi randevusu) | — |
| H4 | `PATCH /api/appointments/:id/reject` | teacher (kendi randevusu) | `{ reason }` (zorunlu) |
| H5 | `PATCH /api/appointments/:id/cancel` | student (kendi randevusu) | — (görüşmeye ≤ 30 dk kaldıysa `409`) |
| H6 | `GET /api/appointments` | giriş | Yanıta `cancelReason`, `rejectReason`; istemci `date`+`startTime` ile yaklaşan/geçmiş ayırır |
| H7 | `POST /api/closed-days` | teacher | `{ date, reason }` → o günün randevuları "İptal edildi" |
| H8 | `PUT /api/appointments/:id/note` | teacher (geçmiş + onaylı) | `{ note }`; not yalnız öğretim üyesine döner |
