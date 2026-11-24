# Sprint 1

- **Hedef:** Öğrenci, öğretim üyesinin tanımladığı bir dilimden randevu alabilir.
- **Bitiş:** 29.11.2026
- **Katılımcılar:** Tuba (ürün sahibi), Mert (Scrum Master, backend), Yusuf (frontend)

## Planlama

| Issue | Hikâye | Frontend | Backend | Test/Kabul |
| --- | --- | --- | --- | --- |
| #1 | H1 – Kayıt ve giriş | Yusuf | Mert | Tuba |
| #2 | H2 – Ofis saati tanımlama | Yusuf | Mert | Tuba |
| #3 | H3 – Randevu alma | Yusuf | Mert | Tuba |

Kararlar:
- API sözleşmesi `docs/API.md` dosyasında tutulur; frontend PR #9'daki tabloya dayanır.
- Kimlik doğrulama bcrypt + JWT; öğretim üyesi hesapları seed ile eklenir.

## Toplantılar

### 24.11.2026
- **Bitenler:** PR #9 birleştirildi — H1, H2, H3 ekranları ve API servis katmanı (mock modda çalışıyor).
  Depo düzeni: AGENTS.md, API/mimari belgeleri, CI, PR/issue şablonları, sunucu test altyapısı.
- **Sıradakiler:** Backend: şema + seed + H1 auth → H2 ofis saatleri → H3 dilimler ve randevu.
  Ardından `VITE_USE_MOCK=false` ile uçtan uca test.
- **Engeller:** Yok. Not: frontend'de sayfa yenilenince oturum düşüyor → `GET /api/auth/me` eklenecek.

### 24.11.2026 (devam)
- **Bitenler:** PR #10 birleştirildi (depo düzeni, CI). `main` için branch kuralı açıldı: PR + 1 onay + CI zorunlu.
  Backend: veritabanı şeması (users, office_hours, appointments + çift rezervasyon indeksi), örnek öğretim üyeleri,
  H1 `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` ve testleri.
- **Sıradakiler:** H2 ofis saatleri endpoint'leri. Frontend: `GET /api/auth/me` ile oturumu sayfa yenilenince geri yükleme.
- **Engeller:** Yok.
- **Ek (aynı gün):** H1 için PR #11 açıldı (`Refs #1`). H2 backend tamamlandı: `GET/POST /api/office-hours`,
  `GET /api/teachers`, `GET /api/teachers/:id/slots` (14 gün, İstanbul saati, dolu dilimler hariç) ve testleri.
  Sırada H3: `POST /api/appointments`, `GET /api/appointments`.
- **Ek (aynı gün, 2):** PR #11 (H1) ve PR #12 (H2) birleştirildi. H3 backend tamamlandı: randevu alma ve listeleme,
  çift rezervasyon ve eşzamanlı istek testleri. **Sprint 1 backend'i tamam.**
  Sırada: frontend'in `VITE_USE_MOCK=false` ile uçtan uca denenmesi (Yusuf), kabul ölçütlerinin kontrolü (Tuba).

## Değerlendirme

_Sprint sonunda doldurulacak._

## Retrospektif

_Sprint sonunda doldurulacak._
