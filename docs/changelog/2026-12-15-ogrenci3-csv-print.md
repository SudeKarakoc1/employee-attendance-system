# Bordro ve Devam Raporu: CSV indir ve Yazdır

- **Tarih:** 2026-12-15
- **Yazan:** Öğrenci 3 (Sude)
- **Agent:** Antigravity
- **Dal (branch):** `Sude/gelistirmeler`
- **Rubrik maddesi:** Ö3 alanı (raporlar)

## Ne değişti
- `src/utils/csvExport.js` oluşturuldu (saf JS, React/DOM/import yok):
  - `buildCsv(headers, rows)` fonksiyonu eklendi: ayraç `;`, satır sonu `\r\n`, BOM eklemez.
  - Sonlu `number` değerler `toFixed(2)` ve ondalık virgül (`,`) ile Türkçe Excel biçimine çevrilir; sonlu olmayan sayılar boş string olur.
  - Metin hücrelerde `;`, `"`, `\n`, `\r` varsa çift tırnağa alınır ve iç tırnaklar `""` yapılır.
  - Formül enjeksiyonu koruması eklendi: `/^[=+\-@\t\r]/` ile başlayan metinlerin başına `'` eklenir (metin tam olarak `'-'` ise hariç).
- `src/components/admin/ExportButtons.jsx` ve `src/components/admin/ExportButtons.css` oluşturuldu:
  - `ExportButtons({ filename, headers, rows })` bileşeni `.exportbar.print-hide` kapsayıcısı içinde `CSV indir` ve `Yazdır` (`btn btn--ghost`) butonlarını render eder.
  - CSV indirme: `buildCsv(headers, rows)` çıktısının başına UTF-8 BOM (`\uFEFF`) eklenip `Blob` + `URL.createObjectURL` + geçici `<a download>` ile indirilir; `useAlert()` ile başarı/hata bildirimi gösterilir.
  - Yazdırma: `window.print()` çağrılır.
  - `ExportButtons.css` içinde yalnızca `@media print` altında `.print-hide`, `.navbar`, `.sidebar` gizlenir; `.layout`, `.layout__body`, `.layout__main` tam genişlik için sıfırlanır; `.card` gölgesi kaldırılır ve tablo satırlarına `tr { break-inside: avoid; page-break-inside: avoid; }` uygulanır.
- `src/pages/admin/PayrollReport.jsx` güncellendi:
  - Veri bulunan dalda (`report.recordCount > 0`), uyarı bloğundan sonra ve tablodan önce `ExportButtons` eklendi (`bordro_${report.from}_${report.to}.csv`).
  - `Devamsız gün` sütunu (satırlar ve toplam) ondalıklı (`3,00`) yazılmaması için `String(...)` olarak geçirildi; diğer saat ve tutar değerleri ham `number` olarak bırakıldı.
  - Tarih filtresi `<form>` elemanına `print-hide` eklendi.
- `src/pages/admin/AttendanceReport.jsx` güncellendi:
  - Veri bulunan dalda, uyarı bloğundan sonra ve çalışan seçici öncesinde `ExportButtons` eklendi (`devam_raporu_${report.from}_${report.to}.csv`).
  - `Gelinen gün` ve `Devamsız gün` değerleri (satırlar ve toplam) `String(...)` olarak geçirildi; `Toplam saat` ham `number`, `Devam oranı` `formatRate(...)` ile metin olarak bırakıldı.
  - Tarih formu, çalışan seçici kapsayıcısı (`.attreport__select`), tablodaki `İşlem` `<th>`, satırlardaki işlem `<td>`, `tfoot` içindeki boş `<td />` ve detay kartı (`.attreport__detail`) üzerine `print-hide` eklendi.

## Değişen / eklenen dosyalar
- `src/utils/csvExport.js` (yeni)
- `src/components/admin/ExportButtons.jsx` (yeni)
- `src/components/admin/ExportButtons.css` (yeni)
- `src/pages/admin/PayrollReport.jsx`
- `src/pages/admin/AttendanceReport.jsx`
- `docs/changelog/2026-12-15-ogrenci3-csv-print.md` (yeni)

## Diğer öğrencileri etkileyen değişiklikler
Yok (ortak dosyaya dokunulmadı; Layout dosyaları değiştirilmedi, yalnızca mevcut class adları `@media print` içinde hedeflendi).

## Alınan kararlar
- `docs/ARCHITECTURE.md` güncellenmedi (sahip Öğrenci 1; ekleme isteği aşağıda bildirildi).
- Yazdırma kuralları Layout dosyalarına dokunmamak için `ExportButtons.css` içindeki `@media print` bloğuna yazıldı.
- `AttendanceReport.jsx` tablosunda sütun hizasını korumak için `tfoot` satırındaki boş `<td />` hücresine de `print-hide` eklendi.
- Gün sayıları (gelinen gün, devamsız gün) CSV'de `3,00` yerine tamsayı görünmesi için `String(...)` ile metin olarak geçirildi.

## Bilinen sınırlar
- CSV çıktısı yalnızca özet satırlarını ve toplam satırını içerir; seçili çalışanın detay kayıtları CSV'ye dahil değildir.
- CSV biçimi Türkçe Excel için ayraç `;` ve UTF-8 BOM (`\uFEFF`) kullanır.
- `ExportButtons.css` içindeki `@media print` kuralları global sınıf adlarını hedeflediğinden, bileşen yüklendikten sonra Vite CSS paketi içinde aktif olur (ekran görünümünü etkilemez).

## Test
Doğrulananlar (Chrome, seed veri, Ekim 2026 aralığı):
- `npm run lint`: 0 uyarı, 0 hata (39 dosya). `npm run build`: 125 modül.
- `csvExport.js` UTF-8 olarak doğru okunuyor (Türkçe karakterler bozulmuyor).
- Bordro CSV: `bordro_2026-10-01_2026-10-31.csv` iniyor; değerler ekranla aynı (Ayşe 6497,75 / 5523,09, Mehmet 2625,00 / 2231,25, toplam 9122,75 / 7754,34, devamsız 41). Ayraç `;`, ondalık virgül.
- Devam Raporu CSV: `devam_raporu_2026-10-01_2026-10-31.csv` iniyor; Ayşe 2/20/%9/17,71, Mehmet 1/21/%5/8,5, toplam 3/41/%7/26,21. Gün sayıları tamsayı (3,00 değil).
- Her iki CSV Excel'de açıldı: sütunlar ayrı, Türkçe karakterler doğru, sayılar sayı olarak algılanıyor.
- Yazdırma önizlemesi (Chrome): Bordro ve Devam Raporu'nda Navbar, Sidebar, tarih formu, CSV/Yazdır butonları gizli; Devam Raporu'nda İşlem sütunu gizli; Ayşe'nin detayı açıkken yazdırınca detay kartı önizlemede yok. Her iki rapor tek sayfada.
- Devam Raporu'nda kayıtsız aralıkta (2026-11-01 – 2026-11-05) CSV/Yazdır butonları görünmüyor.
- Bordro sayfasının ekran görünümü bozulmadı; butonlar tablonun üstünde sağda.

Doğrulanmayanlar:
- Bordro sayfasında boş durum (Devam Raporu'nda doğrulandı, aynı koşulu kullanıyor).
- Devam Raporu'nun veri varken normal ekran düzeni (ekran görüntüsüyle kontrol edilmedi).
- "CSV dosyası indirildi" bildiriminin görüntülenmesi.
- Microsoft Edge.
- Gerçek yazıcıdan çıktı (yalnızca Chrome önizlemesi görüldü).
- Mobil genişlik (kapsam dışı).

Gözlem: Bordro tablosunda dar sütunlar yüzünden "Ad Soyad" yazdırmada iki satıra bölünebiliyor; Yatay düzen seçilince düzeliyor, kod değişikliği yapılmadı.

## Açık sorular / sonraki adımlar
- Yakup'tan (Öğrenci 1) istek: `docs/ARCHITECTURE.md` §3 klasör yapısına `components/admin/ExportButtons.jsx` ve `utils/csvExport.js` satırları, §9'a ise `buildCsv(headers, rows)` fonksiyon imzası eklensin.
- Hatırlatma (Ö1 – `routes/GuestRoute.jsx`): giriş sonrası yönlendirmede `location.state.from` rol kontrolü yapılmadan kullanılıyor (önceki kayıtta da not edildi).
