# Arayüz Rehberi (Tasarım Sistemi)

Frontend'in nasıl göründüğü ve yeni ekranların **mevcut görünümü bozmadan** nasıl ekleneceği.
Yapay zekâ ajanları ve ekip üyeleri frontend'e dokunmadan önce bu belgeyi okur.

## Dosya haritası

| Dosya | İçerik | Ne zaman değişir |
| --- | --- | --- |
| `client/src/index.css` | Tasarım değişkenleri (renk, gölge, odak halkası), açık/koyu tema, temel stiller, tüm `@keyframes` | Yeni renk/animasyon gerekiyorsa (nadiren) |
| `client/src/styles/app.css` | Bileşen sınıfları (bölümlere ayrılmış: marka, giriş, form, buton, bildirim, üst bar, panel, öğretim üyesi, öğrenci, randevu) | Yeni bileşen stili eklerken |
| `client/src/components/common.jsx` | Ortak parçalar: `Brand`, `Avatar`, `Alert`, `Spinner`, `Topbar`, `CardHead`, `Stat`, `EmptyState`, `StatusBadge` | Birden çok ekranda kullanılacak bir parça çıkınca |
| `client/src/components/icons.jsx` | Bağımlılıksız SVG ikonlar (`IconCalendar`, `IconClock`, ...) | Yeni ikon gerekince |
| `client/src/lib/format.js` | Yalnız görünüm yardımcıları: `initials`, `roleLabel`, `splitSlotLabel`, `groupSlotsByDate`, `statusTone`, `slotCount` | Görüntüleme için veri biçimlendirme |
| `client/src/components/*Screen.jsx`, `*Dashboard.jsx` | Ekranlar | Özellik geliştirirken |
| `client/src/services/api.js` | Backend'e tek erişim noktası (mock / gerçek) | API değişince (`docs/API.md` ile birlikte) |

## Temel kurallar

1. **Renk yazma, değişken kullan.** `color: #4f46e5` değil `color: var(--primary)`. Koyu tema yalnız değişkenlerle otomatik çalışır.
2. **Satır içi stil yok** (tek istisna: animasyon gecikmesi için `style={{ '--i': index }}` ve dinamik genişlik gibi hesaplanan değerler). Stiller `styles/app.css`'e sınıf olarak eklenir.
3. **Mantık ile görünüm ayrı.** Ekran bileşenlerinde state, effect ve handler'lar üstte; görünüm için türetilen değerler `// Yalnız görünüm için türetilen değerler` yorumunun altında; JSX en sonda. Görsel bir değişiklik state/handler'a dokunmamalı.
4. **Mock ve gerçek API aynı veriyi görür.** Görünüm yalnız her iki modda da bulunan alanlara dayanmalı (ör. dilimde `id`, `label`; randevuda `teacherName`, `slotLabel`, `topic`, `status`). Tarih/saat gerekiyorsa `lib/format.js` içindeki `splitSlotLabel` kullanılır.
5. **Metinler Türkçe**, kullanıcıya görünen hata/başarı mesajları backend'den geldiği gibi gösterilir.
6. **Erişilebilirlik:** seçilebilir düğmelerde `aria-pressed`, alanlarda `<label htmlFor>` ya da `aria-labelledby`, dekoratif ikonlarda `aria-hidden` (ikon bileşenleri bunu zaten yapar), hata bildiriminde `role="alert"` (`Alert` yapar).
7. **Yeni bağımlılık, harici font ya da CDN ekleme** (KVKK ve çevrimdışı çalışma için). İkon gerekiyorsa `icons.jsx`'e 24×24 çizgi SVG olarak ekle.

## Tipografi

- **Font:** sistem fontu — `ui-sans-serif, -apple-system, "Segoe UI", Roboto, ...` (`--font`). Kod için `--mono`. Harici font yok.
- **Ölçek:**

| Kullanım | Boyut / ağırlık | Sınıf |
| --- | --- | --- |
| Sayfa başlığı | `clamp(22px, 3vw, 30px)` / 800, `letter-spacing: -0.025em` | `.dash-title`, `.auth-title` (27px) |
| Kart başlığı | 17px / 700 | `.card-title` |
| Üst etiket | 12px / 700, büyük harf, `letter-spacing: 0.1em`, `--primary` | `.eyebrow` |
| Gövde | 14px | varsayılan |
| İkincil metin | 13px, `--muted` | `.card-sub`, `.dash-sub` |
| Küçük / ipucu | 12px, `--muted` | `.field-hint`, `.stat-label` |

- Saat ve sayılarda `font-variant-numeric: tabular-nums` (dilim, sayaç, istatistik) — rakamlar hizalı durur.

## Renk paleti

Tüm değişkenler `index.css` `:root` içinde; koyu tema `@media (prefers-color-scheme: dark)` ile aynı adları ezer.

| Değişken | Açık | Koyu | Kullanım |
| --- | --- | --- | --- |
| `--bg` | `#f5f6fb` | `#0a0f1e` | Sayfa arka planı |
| `--surface` | `#ffffff` | `#111827` | Kart |
| `--surface-2` | `#f7f8fc` | `#0d1424` | Kart içi kutu, liste öğesi |
| `--input-bg` | `#ffffff` | `#0d1424` | Form alanı, seçilebilir düğme |
| `--border` / `--border-strong` | `#e6e8f0` / `#d5d9e4` | `#1f2a40` / `#2a3752` | Kenarlık / alan kenarlığı |
| `--text` / `--text-2` / `--muted` | `#0f172a` / `#334155` / `#64748b` | `#e5e7f0` / `#cbd5e1` / `#8b97ad` | Ana / ikincil / soluk metin |
| `--primary` | `#4f46e5` | `#a5b4fc` | Vurgu metni, ikon, hover |
| `--primary-strong` | `#4f46e5` | `#6366f1` | Seçili düğme dolgusu (üstünde beyaz metin) |
| `--primary-soft` / `--primary-border` / `--primary-text` | `#eef2ff` / `#c7d2fe` / `#3730a3` | yarı saydam indigo | Bilgi kutusu, ikon arka planı |
| `--accent` / `--accent-soft` | `#0d9488` / `#ccfbf1` | `#2dd4bf` / yarı saydam | İkincil vurgu (tamamlanan adım, haftalık görünüm) |
| `--danger*`, `--success*`, `--warning*`, `--neutral*` | kırmızı, yeşil, amber, gri tonları | koyu karşılıkları | Bildirim ve durumlar |

**Marka gradyanı:** `linear-gradient(135deg, #6366f1, #14b8a6)` (logo, avatar). **Ana buton:** `#4f46e5 → #6366f1 → #0d9488`.
Giriş ekranının sol paneli her iki temada da koyu (`#0b1120`) — bu paneldeki renkler bilerek sabittir.

### Randevu durumları

`statusTone(status)` → sınıf adı. Kart ve rozet aynı sınıfı kullanır (`.appt.tone-x`, `.badge.tone-x`).

| API `status` | Sınıf | Renk |
| --- | --- | --- |
| Beklemede | `tone-pending` | amber (nokta yanıp söner) |
| Onaylandı | `tone-approved` | yeşil |
| Reddedildi | `tone-rejected` | kırmızı |
| İptal edildi | `tone-cancelled` | gri |

Yeni bir durum eklenirse: `lib/format.js` → `STATUS_TONES` ve `app.css` → `.tone-*` birlikte güncellenir.

## Biçim ve boşluk

- **Köşe yarıçapı:** alan/düğme 10–11px, kutu 12–14px, kart 18px, hap (rozet, çip) 999px.
- **Gölge:** `--shadow-sm` (istatistik), `--shadow-md` (kart, hover). Odak: `--ring` (4px yarı saydam indigo).
- **Boşluk:** kart iç boşluğu 22px (mobil) / 26px; alanlar arası 16px; kartlar arası 20px; liste öğeleri arası 8–10px.
- **Düzen:** içerik genişliği en fazla 1120px (`.dash`). Paneller `.dash-grid` ile ≥960px'te iki sütun, altında tek sütun. Giriş ekranı ≥960px'te iki sütun.
- **Kapsayıcı sorgusu:** `.card` bir `container`dır; kart içi uyarlama `@container (min-width: …)` ile yapılır (ör. gün düğmelerinde "Pzt" ↔ "Pazartesi").

## Animasyonlar

Tümü `index.css` içinde; `prefers-reduced-motion: reduce` açıkken otomatik kapanır.

| Ad | Ne yapar | Nerede |
| --- | --- | --- |
| `fade-up` | Aşağıdan belirme | Kart, başlık, liste öğeleri — sıralı gecikme için `style={{ '--i': index }}` |
| `fade-in` | Saydamlıktan belirme | Form değişimi, üst bar |
| `slide-down` | Yukarıdan kayarak belirme | `Alert`, açılan alan, seçim özeti |
| `pop` | Kısa büyüyüp oturma | Seçilen gün/dilim, tamamlanan adım |
| `drift`, `float`, `bob`, `shimmer` | Yavaş süzülme / parıltı | Giriş ekranı süsleri, boş durum ikonu |
| `pulse-dot` | Nabız | "Beklemede" rozet noktası |
| `spin` | Dönme | `Spinner` |

Süreler 0.3–0.6 sn, eğri `var(--ease-out)`. Hover'da en fazla `translateY(-2px)`; abartılı hareket ekleme.

## Bileşen kataloğu (sık kullanılanlar)

```jsx
<section className="card" style={{ '--i': 0 }}>
  <CardHead icon={IconCalendar} accent title="Başlık" subtitle="Açıklama">
    <span className="count-pill">3</span>            {/* isteğe bağlı sağ öğe */}
  </CardHead>

  <div className="field">
    <label className="field-label" htmlFor="x">Etiket <span className="field-hint">ipucu</span></label>
    <div className="input-wrap">
      <span className="input-icon"><IconClock size={16} /></span>
      <input id="x" className="input" />
    </div>
  </div>

  {error && <Alert type="error">{error}</Alert>}      {/* error | success | info */}
  <button type="submit" className="btn btn-primary">Kaydet</button>
</section>

<EmptyState icon={IconInbox}>Henüz kayıt yok.</EmptyState>
<StatusBadge status={apt.status} />
<Stat value={3} label="Tanımlı aralık" />
```

Diğer sınıflar:
- **Yerleşim ve üst alan:** `.dash-head` + `.eyebrow` + `.dash-title` + `.dash-sub` + `.stats` (sayfa başı), `.dash-grid` (iki sütun), `.card--full` (tam genişlikli kart), `.card-head-actions` (kart başlığı sağ aksiyon grubu), `.range-head` (ofis saati aralığı başlık + sil düğmesi satırı).
- **Düğmeler ve seçiciler:** `.btn-ghost` / `.btn-secondary` (ikincil), `.btn-success` (onay), `.btn-danger` (ret / iptal / silme), `.btn-sm` (kart içi kompakt düğme), `.day-pill`, `.slot`, `.teacher-option` (`aria-pressed` ile seçili stil).
- **Bilgi ve özet öğeleri:** `.chip` / `.chips`, `.placeholder` (kesikli bilgi kutusu), `.hint`, `.summary`, `.counter` (karakter sayacı).
- **Randevu akışı (H4–H9):** `.appt-tabs` / `.appt-tab` / `.appt-tab-count` (Yaklaşan / Geçmiş sekmeleri), `.appt-actions` (kart içi düğme satırı), `.appt-form` (ret, iptal gerekçesi ve not formu), `.appt-reason` / `.appt-reason--cancelled` (ret ve iptal gerekçesi kutusu), `.appt-confirm` / `.appt-confirm-text` (öğrenci iptal onay kutusu), `.appt-cancel-hint` (iptal kısıtı ipucu), `.appt-note` (yalnız öğretim üyesine görünen görüşme notu).
- **Kapalı günler listesi (H7, H9):** `.closed-grid` (form + liste iki sütun), `.closed-list`, `.closed-item` (`.closed-item--row`, `.closed-item-body`, `.closed-item-date`, `.closed-item-reason`).

## Yeni ekran / özellik eklerken (ör. Sprint 2, H4 randevu onaylama)

1. `docs/API.md`'deki alanlara bak; `services/api.js`'e mock + gerçek fonksiyonu ekle.
2. Mevcut bir panelin içine yeni bir `.card` ekle (ör. öğretim üyesi paneline "Gelen Randevular" kartı). Liste için `.appt` kartını ve `StatusBadge`'i yeniden kullan.
3. Önce `common.jsx`'teki parçaları kullan; yalnız gerçekten yeni bir görünüm gerekiyorsa `app.css`'te ilgili bölüme sınıf ekle.
4. Açık ve koyu temada, mobil (≈390px) ve masaüstü genişlikte kontrol et.
5. `npm run lint && npm run build`.

## Yapılan ekranlar (Sprint 2 + H9)

Backend'in tamamı hazır (`docs/API.md` → "Tüm endpoint'ler"). Sprint 1'in ardından Sprint 2 ve H9 ekranlarının tamamı eklendi; her biri için `services/api.js` içinde mock + gerçek API karşılığı bulunuyor.

| # | Ekran / değişiklik | Panel | API | Hangi alan neyi belirler | Hikâye | PR |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Sayfa yenilenince oturumu koru; `401` gelirse çıkış yap | `App.jsx` | `GET /auth/me` | token `localStorage`'da (`ofissaati_token`) | H1 | #26 |
| 2 | **Gelen Randevular** kartı: öğrenci adı, konu, durum; Onayla / Reddet (gerekçe alanı) | Öğretim üyesi | `GET /appointments`, `PATCH .../approve`, `PATCH .../reject` | `canDecide` | H4 | #27 |
| 3 | Randevu kartına **İptal et** düğmesi | Öğrenci | `PATCH .../cancel` | `canCancel` (30 dk kuralını sunucu hesaplar) | H5 | #28 |
| 4 | **Yaklaşan / Geçmiş** ayrımı (iki liste ya da sekme); ret/iptal gerekçesini göster | İkisi de | `GET /appointments` | `isPast`, `rejectReason`, `cancelReason` | H6 | #30 |
| 5 | **Gün Kapat** kartı: tarih + gerekçe; kapalı günler listesi ve **Yeniden aç** | Öğretim üyesi | `POST/GET /closed-days`, `DELETE /closed-days/:id` | yanıttaki `cancelledCount` → bilgi mesajı | H7, H9 | #31, #34 |
| 6 | Geçmiş onaylı randevuda **Not** alanı (ekle/güncelle) | Öğretim üyesi | `PUT .../note` | `canAddNote`, `note` | H8 | #32 |
| 7 | Ofis saati aralığında **Sil** düğmesi | Öğretim üyesi | `DELETE /office-hours/:id` | `409` mesajını `Alert` ile göster | H9 | #34 |
| 8 | Onaylı randevuda öğretim üyesi için **İptal et** + gerekçe | Öğretim üyesi | `PATCH .../cancel` `{ reason }` | `canCancel` | H9 | #34 |

İpuçları:
- Bir işlemden sonra listeyi yeniden çekmek yerine yanıttaki `Appointment` nesnesiyle o kartı güncellemek yeterli.
- Düğmeyi `can*` alanı `false` ise gösterme ya da `disabled` yap; kuralı tarayıcıda yeniden yazma.
- Mevcut parçalar: kart için `.appt` + `StatusBadge`, gerekçe/not için `.input` (textarea), sonuç için `Alert`, boş liste için `EmptyState`.
  Gerekirse yeni düğme türü (ör. tehlikeli işlem için kırmızı) `app.css`'e `--danger` değişkenleriyle eklenir ve bu belgeye yazılır.
- Her ekranı `npm run dev` + `VITE_USE_MOCK=false` ile gerçek API'de, sonra `npm run build && npm start` ile demo modunda dene.
