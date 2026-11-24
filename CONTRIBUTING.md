# Çalışma Düzeni

## Sprint akışı

1. **Planlama (sprint başı):** Ürün sahibi (Tuba) issue'ları önceliklendirir, ekip milestone'a alır ve kişilere atar.
   Scrum Master (Mert) notu `docs/sprints/sprint-<n>.md` dosyasına yazar.
2. **Geliştirme:** İşe başlayan kişi issue'ya kendini atar ve kartı panoda **Yapılıyor**'a taşır.
3. **Haftalık toplantı:** Ne bitti, ne yapılacak, ne engelliyor — kısa notlar sprint dosyasına eklenir.
4. **Değerlendirme ve retrospektif (sprint sonu):** Demo, kabul ölçütlerinin kontrolü, "neyi iyileştiririz".

Hikâyeler hem frontend hem backend işi içerir. Her taraf kendi PR'ını açar ve issue'ya `Refs #<no>` ile bağlar.
Son PR (genelde entegrasyon) `Closes #<no>` kullanır.

## Bitti tanımı (Definition of Done)

Bir hikâye ancak şu durumda **Bitti** sütununa geçer:

- [ ] Issue'daki tüm kabul ölçütleri gerçek backend ile (`VITE_USE_MOCK=false`) uçtan uca çalışıyor
- [ ] Kurallar sunucuda da uygulanıyor ve testleri var
- [ ] `docs/API.md` güncel
- [ ] PR'lar CI'dan geçti, en az bir ekip arkadaşı onayladı ve `main`'e birleştirildi
- [ ] Ürün sahibi kabul ölçütlerini işaretledi

## Git

- `main` her zaman çalışır durumda. Doğrudan push yok; her değişiklik PR ile gelir.
- Branch adları: `feat/<konu>`, `fix/<konu>`, `docs/<konu>`, `test/<konu>` (ör. `feat/server-auth`).
- Commit: [Conventional Commits](https://www.conventionalcommits.org/) — `feat(server): kayıt ve giriş endpoint'leri`.
  Kapsamlar: `server`, `client`, `docs`, `ci`.
- PR'lar küçük tutulur (tercihen tek hikâyenin tek katmanı). CODEOWNERS ilgili kişiyi otomatik inceleyici yapar.
- Birleştirmeden önce `main`'i kendi branch'ine al: `git pull --rebase origin main`.

## Yerel kontrol

```bash
npm run lint && npm test && npm run build
```

CI (`.github/workflows/ci.yml`) her PR'da bunları çalıştırır.
