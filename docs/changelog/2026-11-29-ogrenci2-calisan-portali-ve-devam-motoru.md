# Çalışan Portalı, Tablo Tutarlılığı ve Gün Bazlı Mesai Düzeltmesi

- **Tarih:** 2026-11-29
- **Yazan:** Öğrenci 2 (Karya)
- **Agent:** Antigravity
- **Dal (branch):** karya/clock-in-out
- **Rubrik maddesi:** Madde 2, 5, 7

## Ne değişti
- **PR #1–#3 özeti (önceki merge edilen PR'ların geçmiş kaydı):**
  - PR #1: `src/utils/validators.js` (`isValidDate`, `isBefore`) ve `src/utils/timeCalculations.js` (temel süre, mesai, gece vardiyası, iş günü, devamsızlık ve çakışma fonksiyonları) eklendi.
  - PR #2: `src/services/attendanceService.js` (`getByUser`, `getAll`, `getOpenRecord`, `clockIn`, `clockOut`, `update`, `remove`) tamamlandı.
  - PR #3: `src/components/attendance/ClockInOutCard.jsx` (+ `.css`) ve `AttendanceTable.jsx` (+ `.css`) ilk sürümleri oluşturuldu.
- **Bu PR (#4) kapsamındaki değişiklikler:**
  - `src/utils/constants.js` (ortak dosya): `STALE_OPEN_RECORD_HOURS = 16` sabiti eklendi.
  - `src/utils/timeCalculations.js`:
    - `sumHours(records)` kayıtları **kullanıcı ve gün bazında (`userId + record.date`) gruplayarak** topluyor. Aynı kullanıcının aynı gün içinde birden fazla giriş-çıkış yapması durumunda (örn. 5s + 5s) günlük 8 saati aşan kısım (2s) fazla mesai olarak hesaplanıyor; farklı kullanıcıların aynı gündeki kayıtları birbirine karışmıyor (`ARCHITECTURE.md` §10).
    - `calcNightHours` içindeki sabit sayılar (`22`, `6`) kaldırılıp `constants.js`'teki `NIGHT_SHIFT` sabitine bağlandı.
  - `src/services/attendanceService.js`:
    - `clockOut(recordId)` içinde `PATCH` öncesinde kaydın zaten kapatılmış olup olmadığı (`current.clockOut !== null`) kontrol ediliyor; kapanmışsa hata fırlatılarak saatin ezilmesi engelleniyor.
  - `src/components/attendance/ClockInOutCard.jsx`:
    - `clockOutDisabled` prop desteği eklendi; eşiği aşan açık kayıtlarda "Çıkış Yap" butonu pasif hale getiriliyor ve bilgilendirme metni gösteriliyor. Hata durumunda `onSuccess()` çağrılarak ekran güncel duruma döndürülüyor.
  - `src/components/attendance/AttendanceTable.jsx` (+ `.css`):
    - Satır bazlı normal/fazla mesai kırılımı `(userId, date)` bazında kronolojik ve birikimli hesaplanacak şekilde (`buildRowBreakdowns`) güncellendi; böylece tablo satırları `sumHours` özet kartlarıyla %100 tutarlı hale geldi.
  - `src/pages/employee/EmployeeDashboard.jsx`:
    - Çalışan ana paneli (giriş-çıkış kartı, bugünkü özet, son 5 gün tablosu) tamamlandı.
    - Dakikada bir güncellenen `now` ile `STALE_OPEN_RECORD_HOURS` (16 saat) eşiğini aşan açık kayıtlar tespit edilip hem uyarı bandı gösteriliyor hem de `ClockInOutCard` çıkış butonu kilitleniyor (gece vardiyası yanlış alarm vermiyor).
    - Son hareketler tablosu gün bölünmesini önlemek için son 5 güne ait tüm kayıtları listeliyor.
  - `src/pages/employee/MyRecords.jsx`:
    - Tarih aralığı filtresi, hızlı filtreler ("Bu Hafta", "Bu Ay"), saat özet kartları ve devamsız gün uyarı şeridi tamamlandı.
    - Tarih doğrulama ve karşılaştırma işlemleri `isValidDate` ve `isBefore` (`new Date`) ile yapılıyor (`ARCHITECTURE.md` §4.3); fazla mesai 0 iken `+0 saat` yerine `0 saat` gösteriliyor.

## Değişen / eklenen dosyalar
- `src/utils/constants.js`
- `src/utils/timeCalculations.js`
- `src/services/attendanceService.js`
- `src/components/attendance/ClockInOutCard.jsx`
- `src/components/attendance/AttendanceTable.jsx`
- `src/components/attendance/AttendanceTable.css`
- `src/pages/employee/EmployeeDashboard.jsx`
- `src/pages/employee/MyRecords.jsx`
- `docs/changelog/2026-11-29-ogrenci2-calisan-portali-ve-devam-motoru.md`

## Diğer öğrencileri etkileyen değişiklikler
- **`src/utils/constants.js` (ortak dosya):** `STALE_OPEN_RECORD_HOURS = 16` sabiti eklendi.
- **`src/services/attendanceService.js` (`clockOut`):** `clockOut(recordId)` imzası değişmedi; ancak artık zaten kapatılmış (`clockOut !== null`) bir kayıt için çağrıldığında hata fırlatıyor.
- **`sumHours(records)` davranış değişikliği (Öğrenci 3 / `salaryEngine.js` için önemli):**
  - `sumHours` kayıtları kullanıcı ve gün bazında (`userId + record.date`) gruplar. Farklı kullanıcıların kayıtları birbirine karışmaz. Aynı kullanıcı aynı gün 5s + 5s çalışırsa `{ regular: 8, overtime: 2, night: 0, total: 10 }` döner. `calcDailyHours` imzası değişmedi.
- **`calcDailyHours(record)` dönüş alanı:**
  - `{ regular, overtime, night, total }` alanlarını döndürür (`total` alanı `ARCHITECTURE.md` §9.2'de henüz yazılı değil; bir sonraki PR'da işlenecek).
- **`AttendanceTable` bileşeni:**
  - `readOnly={false}` ile Admin tarafında da kullanılabilir; gün bazlı mesai hesabı `userId + date` ayrımını gözetir.
- `data/db.json` üzerinde net bir değişiklik bırakılmadı (orijinal seed korundu).

## Alınan kararlar
- Yok. Mimari doküman güncellemeleri bir sonraki PR'a bırakıldı.

## Doğrulama
- `npm run lint` (`oxlint`): 0 hata, 0 uyarı.
- `npm run build` (`vite build`): Hatasız derlendi.
- `sumHours` (aynı kullanıcı 5s+5s → 8 normal + 2 mesai; farklı kullanıcılar 5s+5s → 10 normal + 0 mesai) ve `calcNightHours` (`NIGHT_SHIFT`) çıktıları Node.js CLI üzerinden manuel doğrulandı.

## Açık sorular / sonraki adım
- `STALE_OPEN_RECORD_HOURS = 16` bir öneridir, ekip onayı bekliyor. `ARCHITECTURE.md` §9.5 / §10'a bir sonraki PR'da işlenecek.
- Gece mesaisi (`22:00–06:00`, ×1.25) ile fazla mesai (×1.5) çakıştığında `night` alanının fazla mesaiye denk gelmeyen gece saatlerini döndürmesi ve `ARCHITECTURE.md` §9.2 (`total` alanı), §9.5, §10, §13 güncellemeleri bir sonraki PR'da birlikte yapılacak.
