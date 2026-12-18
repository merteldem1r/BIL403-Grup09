# Sprint 2

- **Hedef:** Randevunun onay, ret, iptal ve listeleme akışı çalışır; güvenlik ve kalite ölçümleri yapılır.
- **Tarihler:** 30.11.2026 – 13.12.2026 (H9 kapanışı sprint sonrasına, 18.12.2026'ya sarktı)
- **Katılımcılar:** Tuba (ürün sahibi), Mert (Scrum Master, backend), Yusuf (frontend)

> Bu not 18.12.2026'da GitHub verisinden (milestone, issue, PR, commit) yeniden oluşturuldu.
> Toplantı tutanakları tutulmadığı için aşağıdaki tarihli girdiler toplantı değil, **ilerleme kayıtlarıdır**.
> Değerlendirme ve retrospektif maddeleri yalnız PR açıklamalarındaki kanıtlara dayanır.

## Planlama

| Issue | Hikâye | Öncelik | Frontend | Backend | Test/Kabul |
| --- | --- | --- | --- | --- | --- |
| #4 | H4 – Randevu onaylama ve reddetme | Zorunlu | Yusuf | Mert | Tuba |
| #5 | H5 – Randevu iptali | Zorunlu | Yusuf | Mert | Tuba |
| #6 | H6 – Randevu listesi | Zorunlu | Yusuf | Mert | Tuba |
| #7 | H7 – İzinli günü kapatma | Önemli | Yusuf | Mert | Tuba |
| #8 | H8 – Görüşme notu | Önemli | Yusuf | Mert | Tuba |
| #21 | H9 – Eksik işlevler, güvenlik ve teslime hazırlık | Zorunlu | Yusuf | Mert | Tuba |

Kararlar:
- Sprint 2 backend'i Sprint 1 içinde, 24.11.2026'da önden bitirildi (PR #15–#22); sözleşme `docs/API.md`'de kesinleşti.
  Böylece Sprint 2'nin tamamı frontend entegrasyonu ve kabul testlerine ayrıldı.
- Düğmelerin etkin/pasif durumu için frontend kural hesaplamaz; sunucunun döndüğü `canDecide`, `canCancel`, `canAddNote`, `isPast` alanlarına bakar.
- #21'deki ürün kararları (Tuba, issue yorumu): randevusu olan ofis saati aralığı silinemez (`409`); düzenleme yerine "sil + yeniden ekle";
  gün yeniden açılınca iptal edilen randevular geri gelmez; "Önemli" maddeler bu sprintte yapılır.

## Toplantılar (ilerleme kayıtları)

### 10.12.2026
- **Bitenler:** PR #27 (H4 onay/ret ekranı), PR #28 (H5 öğrenci iptali), PR #30 (H6 yaklaşan/geçmiş listesi), PR #31 (H7 gün kapatma) birleştirildi.
  #4, #5, #6 kapatıldı.
- **Engeller:** #27 ve #28'in CI'ı client değişikliklerinden bağımsız olarak kırıldı. Sebep `main`'deki tarihe bağlı server testleriydi
  (her Perşembe ve Pazar, ayrıca dilim sınırına denk gelen dakikalarda). PR #29 ile düzeltildi; saat 7 gün × 6 saat sahte ayarlanarak doğrulandı.
- **Sıradakiler:** H8 görüşme notu ekranı, H9 düğmeleri.

### 12.12.2026
- **Bitenler:** PR #32 (H8 görüşme notu) birleştirildi; #7 kapatıldı.

### 15.12.2026
- **Bitenler:** PR #33 — Sprint 2 kabul testleri (H4–H8) `docs/ACCEPTANCE.md`'ye ekran görüntüleriyle yazıldı; #8 kapatıldı.

### 16.12.2026 – 17.12.2026
- **Bitenler:** PR #34 (H9 ofis saati silme, günü yeniden açma, öğretim üyesi iptali — frontend), PR #35 (H9 kabul testleri).

### 18.12.2026
- **Bitenler:** H9 backend kontrolü: production'da örnek hesap eklenmemesi ölçütü eksikti, tamamlandı;
  `vite` için yeni çıkan kritik `npm audit` uyarısı sürüm güncellemesiyle kapatıldı; `docs/QUALITY.md` ölçümleri yenilendi (97 test).
- **Sıradakiler:** #21'in kalan kutucuklarının işaretlenmesi ve kapatılması (Tuba), `docs/QUALITY.md` elle test listesi, final raporu.
- **Riskler:** Sprint 2 bitişi (13.12.2026) geçti, #21 hâlâ açık. Issue'larda atanan kişi alanı boş. Milestone'lar kapatılmadı.

## Değerlendirme — 18.12.2026

| Issue | Durum | Not |
| --- | --- | --- |
| #4 H4 | Bitti (10.12) | PR #16 (backend), PR #27 (frontend) |
| #5 H5 | Bitti (10.12) | PR #17, PR #28 |
| #6 H6 | Bitti (10.12) | PR #18, PR #30 |
| #7 H7 | Bitti (12.12) | PR #19, PR #31 |
| #8 H8 | Bitti (15.12) | PR #20, PR #32 |
| #21 H9 | Kapanışa hazır | PR #22, #26, #34, #35 ve 18.12 backend düzeltmesi; ürün sahibinin onayı bekleniyor |

Sprint hedefi karşılandı: onay, ret, iptal ve listeleme akışı gerçek API ile uçtan uca çalışıyor; güvenlik ve kalite ölçümleri `docs/QUALITY.md`'de.

## Retrospektif (PR kanıtlarından)

- **İyi gidenler:**
  - Backend'in ve API sözleşmesinin önden bitmesi frontend'i bekletmedi; her ekran tek PR ile, tek hikâyeye bağlı geldi (PR #27–#34).
  - Mock modu (PR #9) sayesinde frontend backend'den bağımsız ilerleyebildi; gerçek API'ye geçiş yalnız `VITE_USE_MOCK=false` ile oldu.
  - Kuralların sunucuda tutulması (`can*` alanları) frontend'de ek mantık gerektirmedi.
  - Kabul testleri ekran görüntüleriyle belgelendi (PR #24, #33, #35).
- **İyileştirilecekler:**
  - Saate ve haftanın gününe bağlı testler iki kez CI'ı kırdı (PR #25, #29); yerelde akşam çalıştırıldığı için fark edilmedi.
  - Sprint 2'de frontend işleri sprintin ikinci haftasında toplandı (10.12–16.12); H9 sprint bitişinden sonraya sarktı.
  - Toplantı notları düzenli tutulmadı; bu not sonradan GitHub verisinden yeniden oluşturuldu.
- **Eylem maddeleri:**
  - Zamana bağlı testlerde saat sahte ayarlanarak (haftanın her günü, dilim sınırları) doğrulama yapılır — PR #29'daki yöntem.
  - Bağımlılık güvenlik uyarıları için `npm audit` teslimden önce yeniden çalıştırılır.
