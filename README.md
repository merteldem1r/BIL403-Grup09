# Ofis Saati Randevu Sistemi — BIL403 Grup 09

Öğrenciler öğretim üyelerinin boş ofis saatlerinden randevu alır; öğretim üyeleri de bu randevuları yönetir.

![Giriş ekranı (koyu tema): solda uygulamanın özellikleri, sağda giriş ve öğrenci kaydı formu](docs/assets/01-main-screen.png)

## Ekip

| Ad | Numara | Rol |
| --- | --- | --- |
| Tuba Hatun Aydın | 22120205054 | Ürün sahibi — issue'lar, belgeler, testler |
| Mert Eldemir | 25120205086 | Scrum Master — backend (Express, SQLite), sprint toplantıları ve notları |
| Yusuf Alp Aydın | 25120205091 | Frontend (React), ekranlar |

## Belgeler

| Belge | İçerik |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Sprint akışı, bitti tanımı, git ve PR kuralları |
| [docs/API.md](docs/API.md) | Frontend–backend API sözleşmesi |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Mimari, veri modeli, önemli kararlar |
| [docs/UI.md](docs/UI.md) | Arayüz rehberi: renk paleti, tipografi, bileşenler, animasyonlar |
| [docs/QUALITY.md](docs/QUALITY.md) | Test kapsamı, güvenlik önlemleri, elle test listesi |
| [docs/sprints/](docs/sprints/) | Sprint planlama ve toplantı notları |
| [AGENTS.md](AGENTS.md) | Yapay zekâ ajanları için proje yönergesi (Claude Code `CLAUDE.md` üzerinden okur) |

Gereksinimler GitHub Issues'ta (H1–H9), sprintler Milestones'ta, ilerleme "OfisSaati Sprint Panosu"ndadır.

## Teknolojiler

| Katman      | Teknoloji                                                      |
| ----------- | -------------------------------------------------------------- |
| Frontend    | React + Vite (`client/`)                                       |
| Backend     | Node.js + Express (`server/`)                                  |
| Veritabanı  | SQLite ([better-sqlite3](https://github.com/WiseLibs/better-sqlite3)) |

## Gereksinimler

- Node.js 22 veya üzeri
- npm

## Kurulum

```bash
git clone <repo-url>
cd BIL403-Grup09
npm install
```

Proje npm workspaces kullanıyor. Kök dizindeki tek bir `npm install` hem `server` hem `client` bağımlılıklarını kurar.

## Çalıştırma

```bash
npm run dev
```

Bu komut iki uygulamayı birlikte başlatır:

- **Client:** http://localhost:5173
- **API:** http://localhost:4000 (sağlık kontrolü: `GET /api/health`)

Geliştirme sırasında client'tan `/api/...` adresine yapılan istekler Vite proxy'si üzerinden backend'e gider (`client/vite.config.js`). Bu yüzden CORS ayarı gerekmez.

Uygulamaları ayrı ayrı başlatmak için:

```bash
npm run dev -w server
npm run dev -w client
```

### Demo (tek sunucu)

Arayüzü derleyip API ile birlikte tek adresten çalıştırmak için:

```bash
npm run build   # client/dist (her zaman gerçek API'yi kullanır)
npm start       # http://localhost:4000 — arayüz + API
```

## Klasör Yapısı

```
.
├── client/                     # React frontend
│   ├── src/
│   │   ├── App.jsx             # Role göre ekran seçimi
│   │   ├── components/         # Ekranlar, ortak UI parçaları ve ikonlar
│   │   ├── services/api.js     # Backend'e tek erişim noktası (mock / gerçek API)
│   │   ├── lib/format.js       # Görünüm yardımcıları
│   │   ├── index.css           # Tema değişkenleri ve animasyonlar
│   │   └── styles/app.css      # Bileşen stilleri
│   └── vite.config.js          # /api proxy ayarı
├── server/                     # Express backend
│   ├── src/
│   │   ├── app.js              # Express uygulaması (route'lar)
│   │   ├── index.js            # Sunucuyu başlatır
│   │   ├── db.js               # SQLite bağlantısı
│   │   ├── schema.sql          # Tablo tanımları
│   │   ├── seed.js             # Örnek öğretim üyesi hesapları
│   │   ├── routes/             # /api endpoint'leri
│   │   ├── middleware/auth.js  # Giriş ve rol kontrolü
│   │   ├── services/           # Dilim hesabı (availability)
│   │   └── lib/                # Saat, dilim, durum yardımcıları
│   ├── test/                   # node:test testleri
│   └── data/                   # Yerel veritabanı dosyası (git'e eklenmez)
├── docs/                       # API sözleşmesi, mimari, arayüz rehberi, kalite raporu, sprint notları
├── .github/                    # CI, PR/issue şablonları, CODEOWNERS
├── .claude/skills/             # Claude Code proje becerileri
├── AGENTS.md / CLAUDE.md       # Yapay zekâ ajanları için yönerge
└── package.json                # Workspace ve ortak script'ler
```

## Veritabanı

- Veritabanı dosyası sunucu ilk açıldığında `server/data/app.db` konumunda otomatik oluşturulur.
- Tablolar `server/src/schema.sql` içine `CREATE TABLE IF NOT EXISTS ...` şeklinde yazılır. Sunucu her açılışta bu dosyayı çalıştırır.
- Veritabanını sıfırlamak için `server/data/app.db*` dosyalarını silip sunucuyu yeniden başlatmanız yeterli.
- `.db` dosyaları git'e eklenmez, her geliştirici kendi yerel kopyasıyla çalışır.
- Öğretim üyesi hesapları kayıt formundan açılamaz; sunucu açılışta örnek hesapları ekler (`server/src/seed.js`):
  `ahmet@medeniyet.edu.tr` ve `ayse@medeniyet.edu.tr`, parola `password123`. Öğrenci hesabı kayıt formundan açılır.
  `NODE_ENV=production` iken örnek hesaplar eklenmez; production'da demo gerekiyorsa `SEED_DEMO=true` verilir.

## Ortam Değişkenleri

Hepsi isteğe bağlıdır, varsayılan değerler `.env.example` dosyasında yazıyor.

| Değişken  | Varsayılan              | Açıklama                 |
| --------- | ----------------------- | ------------------------ |
| `PORT`    | `4000`                  | API portu                |
| `DB_PATH` | `server/data/app.db`    | SQLite dosyasının yolu   |
| `JWT_SECRET` | geliştirme için sabit değer | Oturum token'larının imza anahtarı; production'da zorunlu |
| `NODE_ENV` | — | `production` iken `JWT_SECRET` zorunlu olur ve örnek hesaplar eklenmez |
| `SEED_DEMO` | — | `true` ise production'da da örnek öğretim üyesi hesapları eklenir (yalnız demo) |

## Script'ler

| Komut           | Açıklama                                  |
| --------------- | ----------------------------------------- |
| `npm run dev`   | Server ve client'ı birlikte başlatır      |
| `npm run build` | Client'ın production build'ini alır       |
| `npm run lint`  | Client kodunu oxlint ile denetler         |
| `npm test`      | Server testlerini çalıştırır (node:test)  |
| `npm start`     | Server'ı başlatır; `client/dist` varsa arayüzü de sunar |
| `npm run coverage` | Server testlerini kapsam raporuyla çalıştırır |

Her PR'da GitHub Actions (`.github/workflows/ci.yml`) lint, build ve testleri çalıştırır.

### Gerçek backend ile çalıştırma

Client varsayılan olarak sahte (mock) veriyle çalışır. Backend'e bağlamak için `client/.env` dosyası oluşturun:

```env
VITE_USE_MOCK=false
```
