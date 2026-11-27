# Kabul Testleri

Ürün sahibi, her hikâyenin kabul ölçütlerini çalışan uygulamada elle dener ve sonucu bu dosyaya yazar.
Hikâye ancak buradaki bütün ölçütler **Geçti** olduğunda panoda **Bitti**'ye taşınır (bkz. [CONTRIBUTING.md](../CONTRIBUTING.md)).
Tablolardaki **Otomatik test** sütunu, aynı kuralı sunucu tarafında otomatik olarak deneyen test dosyasını gösterir. Bu testler backend ile birlikte yazılmıştır (`server/test/`), `npm test` ile çalışır ve her PR'da CI tarafından çalıştırılır.

## Sprint 1 (H1–H3)

- **Tarih:** 27.11.2026
- **Deneyen:** Tuba Hatun Aydın (ürün sahibi)
- **Ortam:** Windows 10, Node.js 22.23.5, Chrome; `npm run build && npm start` → http://localhost:4000 (gerçek API)
- **Hesaplar:** Sistemde hazır tanımlı öğretim üyesi hesabı (Doç. Dr. Ayşe Kaya) ve kayıt formundan açılan iki öğrenci hesabı
- **Ekran görüntüleri:** Öğrenci ad ve e-postaları bulanıklaştırılmıştır (KVKK).

### H1 – Kayıt ve giriş (#1)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 1.1 | Parola en az 8 karakterdir; kısaysa kayıt alınmaz ve neden gösterilir | 4 karakterlik parolayla kayıt | "Parola en az 8 karakter olmalıdır." | Geçti | `auth.test.js` |
| 1.2 | Geçerli bilgilerle öğrenci hesabı açılır | 9 karakterlik parolayla kayıt | Hesap açılır, öğrenci paneli gelir | Geçti | `auth.test.js` |
| 1.3 | Aynı e-postayla ikinci hesap açılamaz | Aynı e-postayla yeniden kayıt | "Bu e-posta adresiyle kayıtlı bir hesap zaten var." | Geçti | `auth.test.js` |
| 1.4 | Yanlış e-posta ya da parolada giriş yapılmaz ve hata görünür | Kayıtlı e-posta, yanlış parola | "E-posta veya parola hatalı." | Geçti | `auth.test.js` |
| 1.5 | Giriş yapan kullanıcı kendi rolünün ana sayfasına yönlenir | Öğrenci ve öğretim üyesi hesaplarıyla giriş | Öğrenci → öğrenci paneli; öğretim üyesi → ofis saati paneli | Geçti | `auth.test.js` |
| 1.6 | Kayıt formundan öğretim üyesi hesabı açılamaz | Kayıt formunu inceleme | Rol seçimi yok; "yalnızca öğrenci hesabı açılabilir" uyarısı | Geçti | `auth.test.js` |

<img src="assets/kabul/h1-1-kisa-parola.png" alt="1.1 – Kısa parola reddedildi" width="600">

_1.1 – Kısa parola reddedildi_

<img src="assets/kabul/h1-2-ayni-eposta.png" alt="1.3 – Aynı e-postayla ikinci kayıt reddedildi" width="600">

_1.3 – Aynı e-postayla ikinci kayıt reddedildi_

<img src="assets/kabul/h1-3-ogretim-uyesi-paneli.png" alt="1.5 – Öğretim üyesi kendi paneline yönlendi" width="600">

_1.5 – Öğretim üyesi kendi paneline yönlendi_

### H2 – Ofis saati tanımlama (#2)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 2.1 | Aralık 15 dakikalık dilimlere bölünür | Pazartesi 10:00–11:00 kaydet | Kaydedilir; 10:00, 10:15, 10:30, 10:45 (4 dilim) | Geçti | `officeHours.test.js`, `slots.test.js` |
| 2.2 | Bitiş başlangıçtan önceyse kaydedilmez | Salı 14:00–13:00 kaydet | "Bitiş saati başlangıç saatinden sonra olmalıdır." | Geçti | `officeHours.test.js` |
| 2.3 | Aynı gün çakışan iki aralık kaydedilmez | Pazartesi 10:30–11:30 kaydet | "Aynı gün içinde çakışan başka bir ofis saati aralığınız var." | Geçti | `officeHours.test.js` |
| 2.4 | Dilimler öğrencilere önümüzdeki 2 hafta için görünür | Öğrenci hesabıyla öğretim üyesini seç | Yalnız 30 Kasım ve 7 Aralık Pazartesi dilimleri listelenir | Geçti | `officeHours.test.js`, `slots.test.js` |

<img src="assets/kabul/h2-1-aralik-kaydedildi.png" alt="2.1 – Aralık 4 dilime bölündü" width="600">

_2.1 – Aralık 4 dilime bölündü_

<img src="assets/kabul/h2-2-cakisan-aralik.png" alt="2.3 – Çakışan aralık reddedildi" width="600">

_2.3 – Çakışan aralık reddedildi_

<img src="assets/kabul/h2-3-ogrenci-dilimleri.png" alt="2.4 – Öğrenci yalnız önümüzdeki 2 haftanın dilimlerini görüyor" width="600">

_2.4 – Öğrenci yalnız önümüzdeki 2 haftanın dilimlerini görüyor_

### H3 – Randevu alma (#3)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 3.1 | Öğrenci yalnız boş ve ileri tarihli dilimleri görür | Öğretim üyesini seç | Yalnız gelecek tarihli boş dilimler listelenir | Geçti | `officeHours.test.js`, `appointments.test.js` |
| 3.2 | Konu alanı zorunludur | Dilim seç, konu boş | "Randevu Al" düğmesi pasif kalır | Geçti | `appointments.test.js` |
| 3.3 | Konu en çok 200 karakterdir | Konu kutusunu inceleme | Sayaç "…/200 karakter" gösterir; sınır sunucuda da uygulanır | Geçti | `appointments.test.js` |
| 3.4 | Randevu "Beklemede" durumunda oluşur | 30 Kasım 10:00 dilimini konu yazarak al | "Randevu talebiniz 'Beklemede' durumunda oluşturuldu."; Randevu Taleplerim'de Beklemede | Geçti | `appointments.test.js` |
| 3.5 | Alınan dilim başka öğrenciye boş görünmez | İkinci öğrenci hesabıyla aynı öğretim üyesini seç | 30 Kasım listesi 10:15'ten başlar, 10:00 görünmez | Geçti | `appointments.test.js` |
| 3.6 | Aynı dilime gelen ikinci istek reddedilir | Arayüzden denenemez (dilim listeden kalkıyor) | Sunucu ikinci isteği reddeder | Otomatik testle doğrulandı | `appointments.test.js` |

<img src="assets/kabul/h3-1-konu-zorunlu.png" alt="3.2 – Konu boşken Randevu Al pasif" width="600">

_3.2 – Konu boşken "Randevu Al" pasif_

<img src="assets/kabul/h3-2-beklemede.png" alt="3.4 – Randevu Beklemede oluştu, dilim listeden kalktı" width="600">

_3.4 – Randevu "Beklemede" oluştu, dilim listeden kalktı_

<img src="assets/kabul/h3-3-ikinci-ogrenci.png" alt="3.5 – İkinci öğrenci alınan dilimi görmüyor" width="600">

_3.5 – İkinci öğrenci alınan dilimi görmüyor_

**Sonuç:** H1, H2 ve H3'ün bütün kabul ölçütleri sağlanıyor.

### Bulgular

- **Windows'ta kurulum:** `npm install`, `better-sqlite3` paketini derlemeye çalışıp Visual Studio C++ araçları olmadığı için hata veriyor.
  Paket Windows için hazır derlenmiş dosyayla geldiğinden derlemeye gerek yok: `npm install --ignore-scripts` ile kurulum sorunsuz tamamlanıyor ve uygulama çalışıyor.
  README'nin kurulum bölümüne not olarak eklenmesi önerilir.
