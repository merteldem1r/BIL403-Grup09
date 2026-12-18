# API Sözleşmesi

Frontend (`client/src/services/api.js`) ile backend (`server/`) arasındaki anlaşma.
Bir alan ya da endpoint değişirse **aynı PR'da** bu belge de güncellenir.

## Genel

- Taban yol: `/api` (geliştirmede Vite proxy → `http://localhost:4000`).
- Gövde ve yanıtlar JSON.
- **Kimlik doğrulama:** giriş/kayıt yanıtındaki `token` (JWT), sonraki isteklerde `Authorization: Bearer <token>` başlığıyla gönderilir.
  Token yoksa/geçersizse `401`, rol uygun değilse `403`. Token 7 gün geçerlidir.
- **Örnek öğretim üyeleri** (seed): `ahmet@medeniyet.edu.tr`, `ayse@medeniyet.edu.tr` — parola `password123`.
  Yalnız geliştirme/demo içindir: `NODE_ENV=production` iken eklenmez (`SEED_DEMO=true` ile açılabilir).
- **Hata biçimi:** `{ "error": "Kullanıcıya gösterilebilir Türkçe açıklama" }`. Frontend bu metni doğrudan gösterir.
  Kodlar: `400` geçersiz girdi, `401` giriş gerekli / oturum süresi doldu, `403` yetki yok, `404` bulunamadı,
  `409` çakışma (ör. e-posta ya da dilim dolu, durum uygun değil), `429` çok fazla hatalı giriş.
  `401` gelirse frontend token'ı silip giriş ekranına dönmelidir.
- `DELETE` istekleri başarıda `204` döner (gövde yok).
- **Gün değerleri:** `"Pazartesi" | "Salı" | "Çarşamba" | "Perşembe" | "Cuma"`.
- **Saat:** `"HH:MM"` (24 saat). **Tarih:** `"YYYY-MM-DD"`. Saat dilimi: Europe/Istanbul.
- **Randevu durumları** (`status`): `"Beklemede" | "Onaylandı" | "Reddedildi" | "İptal edildi"`.
  Veritabanında kod olarak (`pending`, `approved`, `rejected`, `cancelled`) saklanır, API Türkçe etiketi döner.
- **Dilim kimliği** (`slotId`): `"<teacherId>_<YYYY-MM-DD>_<HH:MM>"`, ör. `"1_2026-12-01_10:15"`.
  Sunucu bu değeri ayrıştırır ve öğretim üyesinin ofis saatine, ileri tarihe ve boşluğa göre **yeniden doğrular**.

## Tüm endpoint'ler (özet)

Hepsi `main`'de çalışıyor ve testli. Ayrıntılar aşağıdaki bölümlerde.

| Yöntem | Yol | Kim | Ne için | Hikâye |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | herkes | Öğrenci kaydı | H1 |
| `POST` | `/api/auth/login` | herkes | Giriş (10 hatalı denemede `429`) | H1, H9 |
| `GET` | `/api/auth/me` | giriş | Sayfa yenilenince oturumu geri yükleme | H1 |
| `GET` | `/api/office-hours` | teacher | Kendi ofis saati aralıkları | H2 |
| `POST` | `/api/office-hours` | teacher | Aralık ekleme | H2 |
| `DELETE` | `/api/office-hours/:id` | teacher | Aralık silme (yaklaşan randevu varsa `409`) | H9 |
| `GET` | `/api/teachers` | giriş | Öğretim üyesi listesi | H3 |
| `GET` | `/api/teachers/:id/slots` | student | Boş dilimler (14 gün, kapalı günler hariç) | H2, H3, H7 |
| `GET` | `/api/appointments` | giriş | Randevular (öğrenci: kendi; öğretim üyesi: kendi dilimleri) | H3, H6 |
| `POST` | `/api/appointments` | student | Randevu alma | H3 |
| `PATCH` | `/api/appointments/:id/approve` | teacher | Onaylama | H4 |
| `PATCH` | `/api/appointments/:id/reject` | teacher | Gerekçeyle reddetme | H4 |
| `PATCH` | `/api/appointments/:id/cancel` | student / teacher | İptal (öğrenci: 30 dk kuralı; öğretim üyesi: onaylı + gerekçe) | H5, H9 |
| `PUT` | `/api/appointments/:id/note` | teacher | Görüşme notu | H8 |
| `GET` | `/api/closed-days` | teacher | Kapalı günler | H7 |
| `POST` | `/api/closed-days` | teacher | Gün kapatma (randevular iptal olur) | H7 |
| `DELETE` | `/api/closed-days/:id` | teacher | Günü yeniden açma | H9 |
| `GET` | `/api/health` | herkes | Sağlık kontrolü | — |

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

// Appointment (Sprint 1 alanları; Sprint 2'de isPast, can* ve note eklendi → aşağıda)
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

## Sprint 2 (H4–H8) — kesinleşti

Durum: **backend tamamlandı** — H4 (`approve`, `reject`, `isPast`, `canDecide`), H5 (`cancel`, `canCancel`), H6 (liste), H7 (`/closed-days`), H8 (`note`, `canAddNote`).
Frontend ekranları gerçek API'ye `VITE_USE_MOCK=false` ile bağlanabilir.

### Appointment nesnesine eklenen alanlar

`GET /api/appointments` ve tüm randevu işlemleri aynı `Appointment` nesnesini döner. Sprint 2 ile şu alanlar eklenir:

```jsonc
{
  // ... Sprint 1 alanları (id, teacherName, studentName, slotLabel, topic, status, rejectReason, cancelReason)
  "isPast": false,       // H6: başlangıç zamanı geçti mi (İstanbul saati)
  "canCancel": true,     // H5 öğrenci: beklemede/onaylı ve başlangıca > 30 dk · H9 öğretim üyesi: onaylı ve başlamamış
  "canDecide": false,    // H4: öğretim üyesi için — onayla/reddet düğmeleri etkin mi (beklemede ve geçmemiş)
  "canAddNote": false,   // H8: öğretim üyesi için — not eklenebilir mi (onaylı ve geçmiş)
  "note": null           // H8: yalnız öğretim üyesine döner; öğrenci yanıtında bu alan hiç yoktur
}
```

**Kural:** Düğmelerin etkin/pasif durumu için frontend yalnız `can*` alanlarına bakar; zaman ya da durum hesabı yapmaz.
Sunucu aynı kuralları istekte de uygular (ör. süresi geçmiş iptal isteği `409` alır).

### Endpoint'ler

| Hikâye | Endpoint | Yetki | İstek | Başarılı yanıt |
| --- | --- | --- | --- | --- |
| H4 | `PATCH /api/appointments/:id/approve` | teacher (kendi dilimi) | — | `200` `Appointment` (`status: "Onaylandı"`) |
| H4 | `PATCH /api/appointments/:id/reject` | teacher (kendi dilimi) | `{ reason }` | `200` `Appointment` (`status: "Reddedildi"`, `rejectReason`) |
| H5 | `PATCH /api/appointments/:id/cancel` | student (kendi randevusu); H9'dan beri teacher da | — (teacher: `{ reason }`) | `200` `Appointment` (`status: "İptal edildi"`) |
| H6 | `GET /api/appointments` | giriş | — | `200` `[Appointment]` — tarih/saat **artan** sırada; frontend `isPast` ile "Yaklaşan" ve "Geçmiş" diye ayırır (geçmişi en yeniden eskiye göstermek için o listeyi ters çevirir) |
| H7 | `GET /api/closed-days` | teacher | — | `200` `[ClosedDay]` — bugünden itibaren, tarih sırasıyla |
| H7 | `POST /api/closed-days` | teacher | `{ date, reason }` | `201` `{ closedDay: ClosedDay, cancelledCount }` |
| H8 | `PUT /api/appointments/:id/note` | teacher (kendi dilimi) | `{ note }` | `200` `Appointment` (`note` dolu) |

```jsonc
// ClosedDay
{ "id": 2, "date": "2026-12-03", "label": "3 Aralık Perşembe", "reason": "Konferans" }
```

### Kurallar ve hata kodları

- **Sahiplik:** başka bir kullanıcının randevusu ya da olmayan `id` → `404` "Randevu bulunamadı." (randevunun varlığı sızdırılmaz).
  Yanlış rol → `403`.
- **H4 – Onay/ret:** yalnız `Beklemede` ve başlangıcı geçmemiş randevu → aksi `409`.
  Ret gerekçesi zorunlu, boşluklar atıldıktan sonra 1–200 karakter → aksi `400`.
  Reddedilen dilim yeniden boş görünür (H3 dilim listesine döner).
- **H5 – İptal:** yalnız `Beklemede` ya da `Onaylandı` randevu; başlangıca **30 dakikadan fazla** olmalı → aksi `409`
  "Görüşmeye 30 dakikadan az kaldığı için randevu iptal edilemez.". İptal edilen dilim yeniden boş görünür.
  `cancelReason` → "Öğrenci tarafından iptal edildi."
- **H6 – Liste:** öğrenci yalnız kendi randevularını, öğretim üyesi yalnız kendi dilimlerine gelenleri görür (Sprint 1'deki gibi).
  Dört durumun hepsi listede kalır (iptal/ret edilenler dahil).
- **H7 – Gün kapatma:** `date` `YYYY-MM-DD`, bugün ya da ileri bir tarih, Pazartesi–Cuma → aksi `400`;
  aynı gün ikinci kez kapatılamaz → `409`; `reason` zorunlu, 1–200 karakter.
  O günün **henüz başlamamış** `Beklemede`/`Onaylandı` randevuları `İptal edildi` olur, `cancelReason` = verilen gerekçe
  (bugün kapatılırsa saati geçmiş randevulara dokunulmaz). Gün kaydı ve iptaller tek işlemde (transaction) yapılır.
  Kapalı günün dilimleri `/teachers/:id/slots`'ta görünmez ve o güne randevu alınamaz (`400`).
- **H8 – Not:** yalnız `Onaylandı` ve geçmiş randevuya → aksi `409`; `note` boşluklar atıldıktan sonra 1–1000 karakter → aksi `400`.
  Aynı endpoint notu günceller. Not yalnız öğretim üyesinin yanıtında döner.

## H9 — Eksik işlevler ve demo hazırlığı

Durum: **backend hazır.** Ürün sahibinin kararı gelene kadar issue #21'deki önerilen seçenekler uygulandı.

| Endpoint | Yetki | İstek | Başarılı yanıt |
| --- | --- | --- | --- |
| `DELETE /api/office-hours/:id` | teacher (kendi aralığı) | — | `204` |
| `DELETE /api/closed-days/:id` | teacher (kendi günü) | — | `204` |
| `PATCH /api/appointments/:id/cancel` | **teacher** (kendi dilimi) | `{ reason }` | `200` `Appointment` (`status: "İptal edildi"`, `cancelReason`) |

- **Ofis saati silme:** aralığın gününe ve saatlerine düşen, henüz başlamamış `Beklemede`/`Onaylandı` randevu varsa `409`
  ("Bu aralıkta N yaklaşan randevu var..."). Öğretim üyesi önce bu randevuları reddeder ya da iptal eder. Başkasının aralığı `404`.
  Silinen aralığın dilimleri listeden kalkar.
- **Günü yeniden açma:** yalnız bugün ya da ileri bir gün → geçmiş gün `409`. O gün iptal edilen randevular geri gelmez; yalnız dilimler yeniden boş görünür.
- **Öğretim üyesinin iptali:** aynı `/cancel` endpoint'i; öğretim üyesi için gerekçe zorunlu (1–200 karakter → aksi `400`),
  yalnız `Onaylandı` ve başlamamış randevu → aksi `409` (beklemedeki için "reddet" kullanılır). Dilim yeniden boşalır.
  Düğme için yine `canCancel` alanına bakılır.
- **Giriş denemesi sınırı:** aynı IP + e-posta için 15 dakikada 10 hatalı giriş → `429`
  "Çok fazla hatalı giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin." Başarılı giriş sayacı sıfırlar.
