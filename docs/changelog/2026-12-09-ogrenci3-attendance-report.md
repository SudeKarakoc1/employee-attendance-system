# Devam raporu sayfası (AttendanceReport)

- **Tarih:** 2026-12-09
- **Yazan:** Öğrenci 3 (Sude)
- **Agent:** Antigravity
- **Dal (branch):** `Sude/attendance-report` (Not: `docs/ARCHITECTURE.md` §12'deki `ogrenci3/...` adlandırma biçiminden bilerek farklı)
- **Rubrik maddesi:** Madde 5, 8, 9 (Ö3 alanı)

## Ne değişti
- `src/pages/admin/AttendanceReport.jsx` placeholder yerine salt okunur devam/devamsızlık raporu sayfası olarak geliştirildi (`PayrollReport.jsx` kalıbı izlendi):
  - Başlangıç (`from`, varsayılan ayın ilk günü) ve bitiş (`to`, varsayılan bugün) tarih filtre formu ve "Raporu getir" butonu. Gönderimde `isValidDate` ve `isBefore` doğrulamaları yapılır; hatalıysa `useAlert().showAlert(..., 'warning')` ile uyarılır ve API isteği atılmaz.
  - `userService.getAll()` ve `attendanceService.getAll({ from, to })` paralel çekilir; yalnızca `ROLES.EMPLOYEE` kullanıcıları rapora alınır ve kayıtlar sayısal `userId` ile gruplanır.
  - Beklenen iş günleri `getWorkingDays(from, to)` çıktısından bugüne kadar (`<= toDateStr()`) olan günlerle hesaplanır; devamsız günler `getAbsentDays`, toplam çalışma saati `sumHours(userRecords).total` üzerinden alınır.
  - 4 adet `StatSummaryCard` ("Toplam devamsız gün", "Ortalama devam oranı", "Toplam çalışma saati", "Açık kayıt") her zaman tüm çalışanlar üzerinden hesaplanır.
  - `clockOut === null` açık kayıtlar varsa `role="alert"` uyarı bandı gösterilir.
  - Özet tablosunda tüm çalışanlar ve `tfoot` toplam satırı yer alır; her satırda "Detay" butonu bulunur.
  - İstemci tarafı çalışan seçici (`<select>`) ve satırdaki "Detay" butonu aynı `selectedUserId` state'ini yönetir; bir çalışan seçildiğinde alt bölümde çalışanın devamsız tarih listesi ve `<AttendanceTable records={...} readOnly />` gösterilir. Rapor yenilendiğinde seçili çalışan yeni raporda yoksa seçim sıfırlanır.
  - Yükleniyor, hata (kart içinde mesaj + "Tekrar dene" + `showAlert(..., 'error')`) ve boş durumlar ("Kayıtlı çalışan yok.", "Seçilen aralıkta (...) hiç devam kaydı yok.") eklendi.
- `src/pages/admin/AttendanceReport.css` oluşturuldu (`attreport__` ve `attreport-table` sınıf öneki, yatay kaydırılabilir tablo, yalnızca mevcut tema CSS değişkenleri).

## Değişen / eklenen dosyalar
- `src/pages/admin/AttendanceReport.jsx`
- `src/pages/admin/AttendanceReport.css`
- `docs/changelog/2026-12-09-ogrenci3-attendance-report.md`

## Diğer öğrencileri etkileyen değişiklikler
Yok (ortak dosyalara dokunulmadı; rota, menü ve mevcut servis/util imzaları değiştirilmedi).

## Alınan kararlar
- `docs/ARCHITECTURE.md` güncellenmedi (mimari veya imza değişikliği yok).
- Beklenen gün sayısı seçilen aralıktaki bugüne kadar olan iş günleri olarak tüm çalışanlar için ortak hesaplandı; gelecek günler sayılmadı.
- Üstteki 4 özet kartı her zaman tüm çalışanlar üzerinden hesaplanır; çalışan seçiciden etkilenmez.

## Test
Kullanıcı tarafından elle doğrulandı (agent lint/build/dev çalıştırmadı).

- `npm run lint`: 0 uyarı, 0 hata, 36 dosya. `npm run build`: başarılı, 120 modül.
- Tarayıcı, `/admin/attendance`, 2026-10-20 – 2026-10-21 (seed veri): Ayşe 2/2 gün, %100, 17.71 saat; Mehmet 1/2 gün, %50, 8.50 saat, devamsız 2026-10-21; toplam devamsız 1, ortalama devam %75, toplam 26.21 saat, açık kayıt 0. Beklenen değerlerle tuttu.
- Çalışan seçici ile satırdaki "Detay" butonu senkron çalıştı; "Tüm çalışanlar" seçilince detay kapandı.
- `from > to`: uyarı bildirimi çıktı ve sayfa önceki sonucu göstermeye devam etti.
- Boş aralık (2026-12-01 – 2026-12-02): "Seçilen aralıkta (...) hiç devam kaydı yok." mesajı göründü.
- json-server kapalıyken: hata kartı, kırmızı bildirim ve "Tekrar dene" göründü; sunucu açılınca "Tekrar dene" raporu getirdi.
- Açık kayıt (clockOut: null) uyarı bandı bu sayfada denenmedi.

## Açık sorular / sonraki adım
- `from` tarihinden önce açılıp hâlâ açık kalan kayıtlar `date_gte` filtresi nedeniyle rapora girmez (bilinen sınır, `PayrollReport` ile aynı).
- Rapor salt okunurdur; admin kayıt düzenleme/silme ayrı iş paketi olarak yapılacaktır.
- Varsayılan tarih aralığı içinde bulunulan ay olduğu için seed verisiyle boş görünür; test için `2026-10-20 – 2026-10-21` aralığı seçilmelidir.
