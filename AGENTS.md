# AGENTS.md

Bu depoda çalışan yapay zekâ ajanları (Claude Code, Codex, Copilot vb.) ve yeni ekip üyeleri için kısa yönerge.
Ayrıntılar: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API.md](docs/API.md), [docs/UI.md](docs/UI.md), [docs/QUALITY.md](docs/QUALITY.md), [CONTRIBUTING.md](CONTRIBUTING.md).

**Frontend'e (`client/`) dokunmadan önce [docs/UI.md](docs/UI.md) okunur** — renk paleti, tipografi, bileşenler, animasyonlar ve kurallar orada.

## Proje

**Ofis Saati Randevu Sistemi** — BIL403 Grup 09 dönem projesi.
Öğretim üyeleri haftalık ofis saatlerini tanımlar, sistem bunları 15 dakikalık dilimlere böler;
öğrenciler önümüzdeki 2 haftadaki boş dilimlerden konu yazarak randevu alır, öğretim üyesi onaylar ya da reddeder.

- **Gereksinimler:** GitHub Issues H1–H8 (kullanıcı hikâyeleri) ve H9 (#21: eksik işlevler, güvenlik, teslim). Her issue'nun gövdesindeki **kabul ölçütleri** esastır.
  Bir hikâye üzerinde çalışmadan önce oku: `gh issue view <no>`.
- **Sprintler:** GitHub Milestones. Sprint 1 = H1–H3 (bitiş 29.11.2026), Sprint 2 = H4–H9 + güvenlik/kalite (bitiş 13.12.2026).
- **Pano:** GitHub Projects → "OfisSaati Sprint Panosu" (Yapılacak → Yapılıyor → Bitti).
- Etiketler: `Zorunlu` (olmazsa olmaz), `Önemli` (zaman kalırsa), `İsteğe bağlı`.

## Güncel durum (24.11.2026)

- **Backend tamam:** H1–H9'un tüm endpoint'leri `main`'de, testli (95 test). Sözleşme: `docs/API.md`.
- **Frontend'in sıradaki işi:** Sprint 2 + H9 ekranlarını gerçek API'ye bağlamak — liste ve sıra `docs/UI.md` → "Yapılacak ekranlar".
- **Ürün sahibi:** #21'deki kararları onaylamak, kabul ölçütlerini kontrol edip issue'ları kapatmak, `docs/QUALITY.md`'deki elle test listesi.

## Ekip ve sahiplik

| Kişi | GitHub | Rol | Alan |
| --- | --- | --- | --- |
| Tuba Hatun Aydın | `tubahatnaydin` | Ürün sahibi | Issue'lar, belgeler, testler |
| Mert Eldemir | `merteldem1r` | Scrum Master | Backend (`server/`), sprint toplantıları ve notları (`docs/sprints/`) |
| Yusuf Alp Aydın | `tottismo` | Geliştirici | Frontend (`client/`), ekranlar |

Bir ajan yalnız kendisine verilen alanı değiştirir. Başka birinin alanına dokunmak gerekirse PR açıklamasında belirtilir.

## Teknoloji ve komutlar

Node.js 22 (`.nvmrc`), npm workspaces. Frontend React 19 + Vite; backend Express 5 + SQLite (better-sqlite3, senkron API).

```bash
npm install          # kökten; iki workspace'i birden kurar
npm run dev          # API :4000 + client :5173 (client /api isteklerini proxy'ler)
npm run lint         # oxlint (client)
npm test             # node:test (server)
npm run build        # client production build (client/.env.production → her zaman gerçek API)
npm start            # API + derlenmiş arayüz tek sunucuda: http://localhost:4000 (demo)
npm run coverage     # server testleri + kapsam raporu
```

İşi bitirmeden önce `npm run lint && npm test && npm run build` çalıştır; CI aynılarını PR'larda çalıştırır.
Not: frontend'in otomatik testi yok; CI yalnız lint ve build kontrol eder. Ekran değişikliklerini tarayıcıda (mock ve gerçek API, açık/koyu tema, mobil) elle dene.

## Klasör yapısı

```
client/src/
  App.jsx                 # role göre ekran seçimi (teacher / student)
  components/             # AuthScreen, TeacherDashboard, StudentDashboard
  components/common.jsx   # ortak UI parçaları (Topbar, Alert, Avatar, StatusBadge, ...)
  components/icons.jsx    # bağımlılıksız SVG ikonlar
  services/api.js         # backend'e TEK erişim noktası; VITE_USE_MOCK=false ile gerçek API
  lib/format.js           # yalnız görünüm yardımcıları (baş harfler, etiket ayrıştırma, durum rengi)
  index.css               # tasarım değişkenleri (açık/koyu tema), animasyonlar
  styles/app.css          # bileşen stilleri (className ile; inline stil yerine)
server/src/
  app.js                  # Express uygulaması (route'lar burada bağlanır) — testler bunu import eder
  index.js                # yalnızca app.listen
  db.js                   # SQLite bağlantısı; açılışta schema.sql çalıştırılır
  schema.sql              # CREATE TABLE IF NOT EXISTS ...
  seed.js                 # örnek öğretim üyesi hesapları
  config.js               # JWT_SECRET vb. ayarlar
  routes/                 # auth, officeHours, teachers, appointments, closedDays
  middleware/auth.js      # requireAuth, requireRole
  services/               # veritabanı kullanan paylaşılan mantık (ör. availability.js: dilim hesabı)
  lib/                    # HttpError ve saf yardımcı fonksiyonlar (time, slots, status)
server/test/*.test.js     # node:test + gerçek HTTP, bellek içi veritabanı (test/helpers.js)
docs/                     # API sözleşmesi, mimari, arayüz rehberi, kalite raporu, sprint notları
```

## Kurallar

- **API sözleşmesi `docs/API.md`'dir.** Endpoint, alan adı ya da durum değeri değişirse aynı PR'da belgeyi güncelle.
  Frontend backend'e yalnız `client/src/services/api.js` üzerinden erişir.
- **Doğrulama her zaman sunucuda yapılır.** Frontend kural hesaplamaz: düğmelerin etkin/pasif durumu için randevu
  nesnesindeki `canDecide`, `canCancel`, `canAddNote`, `isPast` alanlarına bakar (ör. 30 dakika kuralı yalnız sunucuda).
  Sunucunun `{ error }` mesajı kullanıcıya olduğu gibi gösterilir.
- Hata yanıtı: uygun HTTP kodu + `{ "error": "Türkçe, kullanıcıya gösterilebilir açıklama" }`.
  Route içinde `throw new HttpError(400, '...')` yeterlidir; `app.js`'teki hata yakalayıcı yanıtı üretir.
- SQL'de yalnız parametreli sorgu: `db.prepare('... WHERE id = ?').get(id)`. String birleştirme yok.
- Parolalar bcrypt ile hash'lenir, asla düz metin saklanmaz/loglanmaz. Gerçek kişisel veri (KVKK) kullanılmaz.
- Kullanıcıya görünen metinler Türkçe; kod tanımlayıcıları (değişken, tablo, endpoint) İngilizce.
- Frontend stilleri `styles/app.css` sınıflarıyla yazılır; renkler `index.css`'teki CSS değişkenlerinden gelir
  (koyu tema kendiliğinden çalışır). Görsel değişiklik state/handler'a dokunmaz. Ayrıntı: `docs/UI.md`.
- Şema değişince yerel `server/data/app.db*` dosyalarını sil (şema `IF NOT EXISTS` ile çalışır, migration yok).
- Her yeni endpoint için `server/test/` altında en az bir başarılı ve bir hatalı durum testi yaz.
- Branch: `feat/…`, `fix/…`, `docs/…`. Commit: Conventional Commits (`feat(server): …`). `main`'e doğrudan push yok.
