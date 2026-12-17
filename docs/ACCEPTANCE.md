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

## Sprint 2 (H4–H8)

- **Tarih:** 13.12.2026 (H5'in 30 dakika kuralı ve H8: 15.12.2026)
- **Deneyen:** Tuba Hatun Aydın (ürün sahibi)
- **Ortam:** Windows 10, Node.js 22.23.5, Chrome; `npm run build && npm start` → http://localhost:4000 (gerçek API)
- **Hesaplar:** Hazır tanımlı iki öğretim üyesi hesabı (Doç. Dr. Ayşe Kaya, Dr. Öğr. Üyesi Ahmet Yılmaz) ve Sprint 1'de açılan iki öğrenci hesabı
- **Ekran görüntüleri:** Öğrenci ad ve e-postaları bulanıklaştırılmıştır (KVKK).

### H4 – Randevu onaylama ve reddetme (#4)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 4.1 | Öğretim üyesi kendi dilimlerine gelen talepleri görür | Öğrenciyle 14 Aralık 10:00 ve 10:15 dilimlerini al, Ayşe Kaya ile giriş | İki talep "Beklemede", Onayla/Reddet düğmeleriyle listelenir | Geçti | `list.test.js` |
| 4.2 | Ret için gerekçe zorunludur | 10:15 talebinde Reddet, gerekçe boş | "Reddi Onayla" düğmesi pasif kalır | Geçti | `decide.test.js` |
| 4.3 | Talep onaylanır ya da gerekçeyle reddedilir | 10:15'i gerekçe yazarak reddet, 10:00'ı onayla | 10:00 "Onaylandı", 10:15 "Reddedildi" ve gerekçesi görünür | Geçti | `decide.test.js` |
| 4.4 | Başka öğretim üyesi bu talepleri görmez | Ahmet Yılmaz ile giriş | Gelen randevular listesi boş | Geçti | `list.test.js` |
| 4.5 | Durum değişikliği öğrencinin listesinde görünür, reddedilen dilim yeniden boşalır | Öğrenci hesabıyla giriş, Ayşe Kaya'yı seç | Onaylandı/Reddedildi ve ret gerekçesi görünür; 10:15 dilimi yeniden boş | Geçti | `decide.test.js` |

<img src="assets/kabul/h4-1-gelen-randevular.png" alt="4.1 – Öğretim üyesi gelen talepleri görüyor" width="600">

_4.1 – Öğretim üyesi gelen talepleri görüyor_

<img src="assets/kabul/h4-2-gerekce-zorunlu.png" alt="4.2 – Gerekçe boşken Reddi Onayla pasif" width="600">

_4.2 – Gerekçe boşken Reddi Onayla pasif_

<img src="assets/kabul/h4-3-onay-ret.png" alt="4.3 – Bir talep onaylandı, diğeri gerekçeyle reddedildi" width="600">

_4.3 – Bir talep onaylandı, diğeri gerekçeyle reddedildi_

<img src="assets/kabul/h4-4-diger-ogretim-uyesi.png" alt="4.4 – Diğer öğretim üyesi bu talepleri görmüyor" width="600">

_4.4 – Diğer öğretim üyesi bu talepleri görmüyor_

<img src="assets/kabul/h4-5-ogrenci-durum-dilim.png" alt="4.5 – Öğrenci durumu görüyor, 10:15 dilimi yeniden boş" width="600">

_4.5 – Öğrenci durumu görüyor, 10:15 dilimi yeniden boş_

### H5 – Randevu iptali (#5)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 5.1 | Görüşmeye 30 dakikadan fazla varsa iptal edilir ve dilim yeniden boşalır | 14 Aralık 10:30 dilimini al, İptal Et → İptali Onayla | Önce onay sorulur; randevu "İptal edildi", 10:30 dilimi yeniden boş | Geçti | `cancel.test.js` |
| 5.2 | 30 dakikadan az kaldıysa iptal düğmesi pasiftir ve sunucu reddeder | Ayşe Kaya'ya Salı 19:15–19:45 ofis saati ekle; öğrenciyle saat 19:03'te 15 Aralık 19:15 dilimini al | İptal Et pasif, yanında "Görüşmeye 30 dakikadan az kaldı" | Geçti | `cancel.test.js` |
| 5.3 | Öğrenci yalnız kendi randevusunu iptal edebilir | Arayüzden denenemez (başkasının randevusu görünmüyor) | Sunucu isteği reddeder | Otomatik testle doğrulandı | `cancel.test.js` |

<img src="assets/kabul/h5-1-iptal-onayi.png" alt="5.1 – İptal öncesi onay soruluyor" width="600">

_5.1 – İptal öncesi onay soruluyor_

<img src="assets/kabul/h5-2-iptal-dilim-bos.png" alt="5.1 – Randevu iptal edildi, 10:30 dilimi yeniden boş" width="600">

_5.1 – Randevu iptal edildi, 10:30 dilimi yeniden boş_

<img src="assets/kabul/h5-3-otuz-dakika.png" alt="5.2 – 30 dakikadan az kalınca İptal Et pasif" width="600">

_5.2 – 30 dakikadan az kalınca İptal Et pasif_

### H6 – Randevu geçmişi (#6)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 6.1 | Yaklaşan ve geçmiş randevular ayrı listelerde, tarih sırasıyla görünür | Öğrenci hesabında Yaklaşan ve Geçmiş sekmeleri | 14 ve 21 Aralık randevuları Yaklaşan'da sıralı; 30 Kasım Geçmiş'te | Geçti | `list.test.js` |
| 6.2 | Durumlar Beklemede/Onaylandı/Reddedildi/İptal edildi olarak görünür | Yaklaşan listesini inceleme | Dört durum da etiketiyle, ret/iptal gerekçesiyle görünür | Geçti | `list.test.js` |
| 6.3 | Her kullanıcı yalnız kendi randevularını görür | İkinci öğrenci hesabıyla giriş | Yaklaşan 0, Geçmiş 0 | Geçti | `list.test.js` |

<img src="assets/kabul/h6-1-gecmis-sekmesi.png" alt="6.1 – Geçmiş randevu ayrı sekmede" width="600">

_6.1 – Geçmiş randevu ayrı sekmede_

<img src="assets/kabul/h6-2-baska-ogrenci.png" alt="6.3 – Başka öğrenci bu randevuları görmüyor" width="600">

_6.3 – Başka öğrenci bu randevuları görmüyor_

### H7 – İzinli gün kapatma (#7)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 7.1 | Gün gerekçeyle kapatılır, o günkü randevular iptal edilir | Öğrenciyle 21 Aralık 10:00'ı al; Ayşe Kaya ile 21.12.2026'yı "Konferansta olacağım." gerekçesiyle kapat | "21 Aralık Pazartesi kapatıldı; bu güne ait 1 randevu iptal edildi."; gün kapalı günler listesinde | Geçti | `closedDays.test.js` |
| 7.2 | İptal edilen randevu öğrencinin listesinde gerekçesiyle görünür | Öğrenci hesabıyla giriş | 21 Aralık randevusu "İptal edildi", gerekçe "Konferansta olacağım." | Geçti | `closedDays.test.js` |
| 7.3 | Kapatılan güne yeni randevu alınamaz | Öğrenci hesabıyla Ayşe Kaya'yı seç | 21 Aralık dilimleri listede yok | Geçti | `closedDays.test.js` |

<img src="assets/kabul/h7-1-gun-kapatildi.png" alt="7.1 – Gün kapatıldı, 1 randevu iptal edildi" width="600">

_7.1 – Gün kapatıldı, 1 randevu iptal edildi_

<img src="assets/kabul/h7-2-iptal-gerekcesi.png" alt="7.2 – Öğrenci iptal gerekçesini görüyor" width="600">

_7.2 – Öğrenci iptal gerekçesini görüyor_

<img src="assets/kabul/h7-3-dilimler-kalkti.png" alt="7.3 – 21 Aralık dilimleri listeden kalktı" width="600">

_7.3 – 21 Aralık dilimleri listeden kalktı_

### H8 – Görüşme notu (#8)

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 8.1 | Not yalnız geçmiş ve onaylanmış randevulara eklenir | Ayşe Kaya ile Geçmiş sekmesi | "Not Ekle" yalnız onaylı 14 Aralık 10:00 randevusunda; reddedilen, iptal edilen ve beklemedekilerde yok | Geçti | `note.test.js` |
| 8.2 | Not kaydedilir ve öğretim üyesine görünür | Not Ekle → not yaz → Notu Kaydet | "Görüşme Notu" kutusunda görünür, "Notu Düzenle" düğmesi gelir | Geçti | `note.test.js` |
| 8.3 | Notu yalnız o öğretim üyesi görür | Öğrenci hesabıyla Geçmiş sekmesinde aynı randevuya bak | Not görünmez | Geçti | `note.test.js` |

<img src="assets/kabul/h8-1-not-ekle.png" alt="8.1 – Not Ekle yalnız onaylı geçmiş randevuda" width="600">

_8.1 – Not Ekle yalnız onaylı geçmiş randevuda_

<img src="assets/kabul/h8-2-not-kaydedildi.png" alt="8.2 – Not kaydedildi" width="600">

_8.2 – Not kaydedildi_

<img src="assets/kabul/h8-3-ogrenci-notu-gormez.png" alt="8.3 – Öğrenci notu görmüyor" width="600">

_8.3 – Öğrenci notu görmüyor_

**Sonuç:** H4, H5, H6, H7 ve H8'in bütün kabul ölçütleri sağlanıyor.

### Bulgular

- **Süresi geçen bekleyen talepler:** Öğretim üyesi onaylamadan tarihi geçen bir talep (30 Kasım 10:00) Geçmiş sekmesinde hâlâ "Beklemede" görünüyor. Kabul ölçütlerini bozmuyor, ama "Süresi doldu" gibi bir durumla gösterilmesi daha anlaşılır olur.

## H9 – Ofis saati silme, günü yeniden açma, öğretim üyesi iptali (#21)

- **Tarih:** 17.12.2026
- **Deneyen:** Tuba Hatun Aydın (ürün sahibi)
- **Ortam:** Sprint 2 ile aynı (`npm run build && npm start`, gerçek API)
- **Ekran görüntüleri:** Öğrenci ad ve e-postaları bulanıklaştırılmıştır (KVKK).

| # | Kabul ölçütü | Adım | Beklenen | Sonuç | Otomatik test |
| --- | --- | --- | --- | --- | --- |
| 9.1 | Aralıkta yaklaşan randevu varsa silinmez | Öğrenciyle 28 Aralık 10:00'ı al, Ayşe Kaya ile onayla; Pazartesi 10:00–11:00 için Sil | "Bu aralıkta 1 yaklaşan randevu var. Silmeden önce bu randevuları reddedin ya da iptal edin." | Geçti | `h9.test.js` |
| 9.2 | Randevusu olmayan aralık silinir ve dilimleri öğrenciye görünmez | Salı 19:15–19:45 için Sil | "Salı 19:15 – 19:45 aralığı silindi."; öğrenci listesinde Salı dilimleri yok | Geçti | `h9.test.js` |
| 9.3 | Kapatılan gün yeniden açılır, dilimleri geri gelir; iptal edilen randevu geri gelmez | Kapalı günlerde 21 Aralık için Yeniden Aç | "21 Aralık Pazartesi yeniden açıldı…"; öğrencide 21 Aralık dilimleri boş, eski randevu "İptal edildi" kalır | Geçti | `h9.test.js` |
| 9.4 | Öğretim üyesi onaylı randevuyu yalnız gerekçeyle iptal eder | 28 Aralık randevusunda İptal Et, gerekçe boş | "İptali Onayla" pasif kalır | Geçti | `h9.test.js` |
| 9.5 | İptal öğrencinin listesinde gerekçesiyle görünür, dilim boşalır | Gerekçe yazıp iptal et, öğrenci hesabıyla bak | 28 Aralık "İptal edildi", gerekçe görünür; 28 Aralık 10:00 yeniden boş | Geçti | `h9.test.js` |

<img src="assets/kabul/h9-1-silme-engellendi.png" alt="9.1 – Yaklaşan randevusu olan aralık silinmiyor" width="600">

_9.1 – Yaklaşan randevusu olan aralık silinmiyor_

<img src="assets/kabul/h9-2-aralik-silindi.png" alt="9.2 – Randevusu olmayan aralık silindi" width="600">

_9.2 – Randevusu olmayan aralık silindi_

<img src="assets/kabul/h9-3-gun-yeniden-acildi.png" alt="9.3 – Kapatılan gün yeniden açıldı" width="600">

_9.3 – Kapatılan gün yeniden açıldı_

<img src="assets/kabul/h9-4-iptal-gerekce-zorunlu.png" alt="9.4 – Gerekçe boşken İptali Onayla pasif" width="600">

_9.4 – Gerekçe boşken İptali Onayla pasif_

<img src="assets/kabul/h9-5-hoca-iptal.png" alt="9.5 – Onaylı randevu gerekçeyle iptal edildi" width="600">

_9.5 – Onaylı randevu gerekçeyle iptal edildi_

<img src="assets/kabul/h9-6-ogrenci-gorunum.png" alt="9.3 / 9.5 – Öğrenci tarafı: 21 Aralık dilimleri geri geldi, 28 Aralık iptali gerekçesiyle görünüyor" width="600">

_9.3 / 9.5 – Öğrenci tarafı: 21 Aralık dilimleri geri geldi, 28 Aralık iptali gerekçesiyle görünüyor_

**Sonuç:** H9'un bütün kabul ölçütleri sağlanıyor.
