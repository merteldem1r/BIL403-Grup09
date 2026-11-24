---
name: ui-screen
description: Add or change a frontend screen, card or component in client/ while keeping the existing design system (CSS variables, app.css classes, common.jsx parts, animations, dark mode, mock/real API parity). Use for any React UI work in client/src, e.g. the Sprint 2 screens for H4-H9 listed in docs/UI.md "Yapılacak ekranlar".
---

# Frontend ekranı / bileşeni

## 1. Önce oku
- `docs/UI.md` — renk paleti, tipografi, bileşen kataloğu, animasyonlar, kurallar.
- İlgili hikâye: `gh issue view <no>` (kabul ölçütleri) ve `docs/API.md` (alanlar, hata biçimi).
- Değiştireceğin ekranı ve `components/common.jsx`'i oku; benzer bir parça zaten varsa onu kullan.

## 2. Uygula
- Veri: yalnız `services/api.js` üzerinden. Yeni çağrıda **hem mock hem gerçek** dal yazılır; mock veri gerçek API ile aynı alanları döner.
- Bileşen düzeni: state/effect/handler'lar → `// Yalnız görünüm için türetilen değerler` → JSX.
- Stil: `className` + `styles/app.css`. Renk için yalnız `var(--...)`; yeni renk gerekiyorsa `index.css`'te açık **ve** koyu karşılığıyla ekle.
- Yeni kart: `<section className="card" style={{ '--i': n }}>` + `CardHead`. Liste öğeleri için `--i` ile sıralı `fade-up`.
- Mesajlar: `Alert` (`error` / `success` / `info`); durum için `StatusBadge`; boş liste için `EmptyState`.
- Erişilebilirlik: seçilebilir düğmede `aria-pressed`, alanda `label htmlFor` / `aria-labelledby`.
- Yeni bağımlılık, harici font ya da CDN ekleme.
- Görsel bir değişiklikte mevcut state/handler'lara dokunma; gerekiyorsa bunu kullanıcıya açıkça söyle.

## 3. Doğrula
- `npm run lint && npm run build` (frontend'in otomatik testi yok; CI yalnız bunları çalıştırır).
- Tarayıcıda kontrol: mock mod ve `VITE_USE_MOCK=false` ile gerçek API; açık ve koyu tema; ≈390px mobil ve masaüstü; konsolda hata yok.
- Yeni bir renk, bileşen ya da kural eklendiyse `docs/UI.md`'yi aynı PR'da güncelle.

## 4. Bitiş
Kullanıcıya kısa özet: hangi ekran değişti, yeniden kullanılan/eklenen parçalar, API'ye bağımlılık, elle test edilenler.
