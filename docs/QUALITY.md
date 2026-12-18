# Kalite ve Güvenlik

Sprint 2 hedefi: "güvenlik ve kalite ölçümleri yapılır". Ölçümler 18.12.2026 tarihli `main` + H9 üzerinden alındı.
Yeniden ölçmek için: `npm run coverage` ve `npm audit`.

## Ölçümler

| Ölçüm | Sonuç |
| --- | --- |
| Otomatik test (server, `node:test`) | **97 test, 97 geçti** (12 dosya) |
| Satır kapsamı | **%99,0** |
| Dal (branch) kapsamı | **%95,8** |
| Fonksiyon kapsamı | **%98,6** |
| `npm audit` | **0 açık** (18.12.2026'da `vite` için çıkan kritik uyarı GHSA-p4f5-76q4-ffq7 sürüm güncellemesiyle kapatıldı) |
| Saat dilimi bağımsızlığı | Testler `TZ=UTC`, `Pacific/Auckland`, `America/Los_Angeles` ile de geçiyor |
| CI | Her PR'da lint + build (client) ve test (server) — `.github/workflows/ci.yml` |

Kapsanmayan satırlar çoğunlukla savunma amaçlı kollardır (aynı anda gelen iki isteğin ikincisi, çok uzun parola/ad).

## Güvenlik önlemleri

| Risk | Önlem | Yer |
| --- | --- | --- |
| Parola sızması | bcrypt ile hash; düz metin saklanmaz/loglanmaz | `routes/auth.js` |
| Parola tahmini | Aynı IP + e-posta için 15 dk'da 10 hatalı giriş → `429` | `routes/auth.js` |
| Kayıtlı e-postaların tespiti | Olmayan e-postada da bcrypt karşılaştırması (eşit yanıt süresi), ortak hata mesajı | `routes/auth.js` |
| SQL enjeksiyonu | Yalnız parametreli sorgular | tüm `routes/` |
| Yetkisiz erişim | JWT doğrulama + rol kontrolü; başkasının kaydı `404` (varlığı sızdırılmaz) | `middleware/auth.js`, route'lar |
| Rol yükseltme | Kayıt yalnız öğrenci açar, gövdedeki `role` yok sayılır | `routes/auth.js` |
| İstemci tarafı atlatma | Tüm kurallar (30 dk, çift rezervasyon, kapalı gün...) sunucuda da uygulanır | route'lar, `services/availability.js` |
| Eşzamanlı istekler | Benzersiz indeks ve koşullu `UPDATE` ile yalnız biri başarılı olur | `schema.sql`, `routes/appointments.js` |
| Gizli not | Görüşme notu yalnız öğretim üyesinin yanıtında yer alır | `routes/appointments.js` |
| Tarayıcı saldırıları | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`; `X-Powered-By` kapalı; JSON gövdesi 20 KB ile sınırlı | `app.js` |
| İmza anahtarı | `NODE_ENV=production` iken `JWT_SECRET` zorunlu | `config.js` |
| Bilinen demo parolası | `NODE_ENV=production` iken örnek öğretim üyesi hesapları eklenmez (yalnız `SEED_DEMO=true` ile) | `config.js`, `db.js` |
| Kişisel veri (KVKK) | Gerçek kişi verisi yok; örnek hesaplar uydurmadır | `seed.js` |

## Bilinen sınırlar (demo kapsamı dışında)

- Giriş sınırı bellek içidir; sunucu yeniden başlayınca sıfırlanır (tek sunuculu demo için yeterli).
- HTTPS, yedekleme ve kalıcı log yok; uygulama yerel demo için tasarlandı.
- Frontend'in otomatik testi yok; ekranlar elle test edilir (aşağıdaki liste).

## Elle uçtan uca test listesi

`npm run build && npm start` → http://localhost:4000 (öğretim üyesi: `ahmet@medeniyet.edu.tr` / `password123`).

- [ ] Öğrenci kaydı ve giriş; sayfa yenilenince oturum korunuyor
- [ ] Öğretim üyesi ofis saati ekliyor; öğrenci dilimleri görüyor
- [ ] Öğrenci randevu alıyor; aynı dilim ikinci kez alınamıyor
- [ ] Öğretim üyesi onaylıyor / gerekçeyle reddediyor; öğrenci durumu görüyor
- [ ] Öğrenci iptal ediyor (30 dk kuralı); dilim yeniden boşalıyor
- [ ] Yaklaşan ve geçmiş randevular ayrı listelerde
- [ ] Öğretim üyesi gün kapatıyor; randevular gerekçesiyle iptal, dilimler kayboluyor; günü yeniden açıyor
- [ ] Geçmiş onaylı randevuya not ekleniyor; öğrenci notu görmüyor
- [ ] Ofis saati aralığı siliniyor (randevu varsa uyarı veriyor)
- [ ] Açık/koyu tema ve mobil görünüm
