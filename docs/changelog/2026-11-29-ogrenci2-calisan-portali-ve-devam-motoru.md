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
  - `src/utils/timeCalculations.js`:
    - `sumHours(records)` kayıtları artık tek tek değil, **kullanıcı ve gün bazında (`userId + record.date`) gruplayarak** topluyor. Aynı kullanıcının aynı gün içinde birden fazla giriş-çıkış yapması durumunda (örn. 5s + 5s) günlük 8 saati aşan kısım (2s) fazla mesai olarak hesaplanıyor; farklı kullanıcıların aynı gündeki kayıtları birbirine karışmıyor (`ARCHITECTURE.md` §10).
    - `calcNightHours` içindeki sabit sayılar (`22`, `6`) kaldırılıp `constants.js`'teki `NIGHT_SHIFT` sabitine bağlandı.
  - `src/components/attendance/AttendanceTable.jsx` (+ `.css`):
    - Satır bazlı normal/fazla mesai kırılımı `(userId, date)` bazında kronolojik ve birikimli hesaplanacak şekilde (`buildRowBreakdowns`) güncellendi; böylece tablo satırları `sumHours` özet kartlarıyla %100 tutarlı hale geldi.
  - `src/pages/employee/EmployeeDashboard.jsx`:
    - Çalışan ana paneli (giriş-çıkış kartı, bugünkü özet, son 5 hareket tablosu) tamamlandı.
    - Önceki günlerden kalma çıkışı unutulmuş açık kayıtlar (`openRecord.date < todayStr`) için `isBefore` ile kontrol edilerek ekranda uyarı bandı eklendi.
  - `src/pages/employee/MyRecords.jsx`:
    - Tarih aralığı filtresi, hızlı filtreler ("Bu Hafta", "Bu Ay"), saat özet kartları ve devamsız gün uyarı şeridi tamamlandı.
    - Tarih doğrulama ve karşılaştırma işlemleri `isValidDate` ve `isBefore` (`new Date`) ile yapılıyor (`ARCHITECTURE.md` §4.3); fazla mesai 0 iken `+0 saat` yerine `0 saat` gösteriliyor.
  - `data/db.json`: Yerel denemede oluşan test kayıtları temizlenerek dosya `main` dalındaki orijinal seed haline döndürüldü.

## Değişen / eklenen dosyalar
- `src/utils/timeCalculations.js`
- `src/components/attendance/AttendanceTable.jsx`
- `src/components/attendance/AttendanceTable.css`
- `src/pages/employee/EmployeeDashboard.jsx`
- `src/pages/employee/MyRecords.jsx`
- `docs/changelog/2026-11-29-ogrenci2-calisan-portali-ve-devam-motoru.md`

## Diğer öğrencileri etkileyen değişiklikler
- **`sumHours(records)` davranış değişikliği (Öğrenci 3 / `salaryEngine.js` için önemli):**
  - `sumHours` artık her kaydı ayrı ayrı değil, gün bazında (`record.date`) gruplayarak hesaplar. Aynı gün 5s + 5s çalışan biri için `{ regular: 8, overtime: 2, night: 0, total: 10 }` döner. `calcDailyHours` imzası değişmedi.
- **`calcDailyHours(record)` dönüş alanı:**
  - `{ regular, overtime, night, total }` alanlarını döndürür (`total` alanı `ARCHITECTURE.md` §9.2'de henüz yazılı değil; doküman güncellemesi not edildi).
- **`AttendanceTable` bileşeni:**
  - `readOnly={false}` ile Admin tarafında da kullanılabilir; gün bazlı mesai hesabı `userId` ayrımını da gözetir.
- `data/db.json` üzerinde net bir değişiklik bırakılmadı (orijinal seed korundu).

## Alınan kararlar
- Yok. `ARCHITECTURE.md` §10 (gece + fazla mesai çakışması) ve §9.2 (`total` alanı) ekip değerlendirmesine açık bırakıldı.

## Doğrulama
- `npm run lint` (`oxlint`): 0 hata, 0 uyarı.
- `npm run build` (`vite build`): Hatasız derlendi.
- `sumHours` (5s + 5s gün içi bölünmüş vardiya) ve `calcNightHours` (`NIGHT_SHIFT`) çıktıları Node.js CLI üzerinden manuel doğrulandı (repoda ayrı otomatik test dosyası bulunmamaktadır).

## Açık sorular / sonraki adım
- **Öğrenci 3 ile karar bekliyor:** Gece mesaisi (`22:00–06:00`, ×1.25) ile fazla mesai (×1.5) çakıştığında yüksek katsayının uygulanabilmesi için `sumHours` çıktısına `nightOvertime` (çakışan saat) alanı mı eklensin, yoksa `night` alanı fazla mesai dışındaki gece saatlerini mi döndürsün? Karar netleşince `timeCalculations.js` ve `ARCHITECTURE.md` §10 / §13 birlikte güncellenecek.
- `ARCHITECTURE.md` §9.2 içine `calcDailyHours` dönüşündeki `total` alanı eklenecek.
