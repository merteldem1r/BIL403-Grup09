# Ofis Saati Randevu Sistemi — BIL403 Grup 09

Öğrenciler öğretim üyelerinin boş ofis saatlerinden randevu alır; öğretim üyeleri de bu randevuları yönetir.

## Ekip

- Mert Eldemir 25120205086
- Yusuf Alp Aydın 25120205091
- Tuba Hatun Aydın 22120205054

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

## Klasör Yapısı

```
.
├── client/                 # React frontend
│   ├── src/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js      # /api proxy ayarı
├── server/                 # Express backend
│   ├── src/
│   │   ├── index.js        # Express uygulaması
│   │   ├── db.js           # SQLite bağlantısı
│   │   └── schema.sql      # Tablo tanımları
│   └── data/               # Yerel veritabanı dosyası (git'e eklenmez)
└── package.json            # Workspace ve ortak script'ler
```

## Veritabanı

- Veritabanı dosyası sunucu ilk açıldığında `server/data/app.db` konumunda otomatik oluşturulur.
- Tablolar `server/src/schema.sql` içine `CREATE TABLE IF NOT EXISTS ...` şeklinde yazılır. Sunucu her açılışta bu dosyayı çalıştırır.
- Veritabanını sıfırlamak için `server/data/app.db*` dosyalarını silip sunucuyu yeniden başlatmanız yeterli.
- `.db` dosyaları git'e eklenmez, her geliştirici kendi yerel kopyasıyla çalışır.

## Ortam Değişkenleri

Hepsi isteğe bağlıdır, varsayılan değerler `.env.example` dosyasında yazıyor.

| Değişken  | Varsayılan              | Açıklama                 |
| --------- | ----------------------- | ------------------------ |
| `PORT`    | `4000`                  | API portu                |
| `DB_PATH` | `server/data/app.db`    | SQLite dosyasının yolu   |

## Script'ler

| Komut           | Açıklama                                  |
| --------------- | ----------------------------------------- |
| `npm run dev`   | Server ve client'ı birlikte başlatır      |
| `npm run build` | Client'ın production build'ini alır       |
