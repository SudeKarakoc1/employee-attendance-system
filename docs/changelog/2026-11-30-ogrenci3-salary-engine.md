# Bordro hesap motoru (salaryEngine.js)

- **Tarih:** 2026-11-30
- **Yazan:** Öğrenci 3 (Sude)
- **Agent:** Antigravity
- **Dal (branch):** `Sude/salary-engine` (Not: `docs/ARCHITECTURE.md` §12'deki `ogrenci3/...` adlandırma biçiminden bilerek farklı)
- **Rubrik maddesi:** Madde 5, 8, 9 (Ö3 alanı)

## Ne değişti
- `src/utils/salaryEngine.js` içindeki TODO satırı kaldırılarak `docs/ARCHITECTURE.md` §9.3 imzalarına uygun saf JS bordro motoru yazıldı (`calcGrossSalary`, `calcNetSalary`, `buildPayrollRow`).
- Katsayılar `src/utils/constants.js` dosyasından okunur; koda sabit sayı gömülmedi:
  - `WORK_HOURS_PER_DAY` (`8`) ve `OVERTIME_MULTIPLIER` (`1.5`): §10'da onaylı.
  - `NIGHT_SHIFT.multiplier` (`1.25`) ve `DEDUCTION_RATE` (`0.15`): §10'da **öneri (onaysız)**, ekip onayı bekliyor.
- **Gece / fazla mesai çakışması (Yaklaşım B, §10'a uygun):**
  - Fazla mesai dilimindeki gece saati, `sumHours` ile aynı kuralla (§10) **kullanıcı + gün bazında** hesaplanır: `overtimeNightHours(records)` kayıtları `userId` + gün anahtarıyla gruplar, her günün kayıtlarını `clockIn`'e göre sıralar ve günlük `WORK_HOURS_PER_DAY` (8 saat) kotasını kayıt kayıt tüketir. Kotayı aşan kısım için `{ clockIn: toLocalIso(clockIn + kalan kota), clockOut }` sentetik kaydı Ö2'nin `calcDailyHours` fonksiyonuyla ölçülür. Kotayı aşmayan kayıtlar ile `clockOut` değeri null olan kayıtlar fazla mesai gece saatine katkı vermez.
  - `calcGrossSalary` fonksiyonuna yalnızca fazla mesaiyle çakışmayan gece saati (`regularNight = max(0, totalNight - overtimeNight)`) verilir; böylece fazla mesaiye düşen gece saatleri yalnızca yüksek katsayı olan `OVERTIME_MULTIPLIER` (`1.5×`) ile ödenir, gece primi eklenmez.
  - Rakamlı örnekler (100 TL/saat):
    - `22:00–02:00` (4s normal, 0s mesai, 4s gece): brüt `500`, net `425`.
    - `14:00–23:00` (8s normal, 1s mesai, 1s gece — mesaiye düşüyor): brüt `950`, net `807.5` (Yaklaşım A olsaydı brüt `975` olurdu).
    - `18:00–04:00` (8s normal, 2s mesai, 6s gece — 2s'i mesaide): brüt `1200`, net `1020` (Yaklaşım A olsaydı brüt `1250` olurdu).
    - `12:00–17:00` + `19:00–24:00` aynı gün (5s + 5s; 8s normal, 2s mesai, 2s gece — hepsi mesaide): brüt `1100`, net `935` (Yaklaşım A olsaydı veya kayıt bazlı hesapta brüt `1150` çıkardı; Ö2 review'unda bulundu).
- **Diğer kurallar ve uç durumlar:**
  - `buildPayrollRow` kayıtları `from`–`to` aralığına (uç günler dahil) filtreler. Tarih `r.date || r.clockIn.slice(0, 10)` ile alınır; karşılaştırma §4.3 gereği `new Date('YYYY-MM-DDT00:00:00')` ile yapılır. Gece yarısını geçen vardiya giriş gününe sayılır.
  - `r.userId` ve `user.id` ikisi de tanımlı ve sayısal olarak farklıysa kayıt dışarıda bırakılır.
  - `clockOut === null` olan açık kayıtlar `0` saat sayılır; ancak o gün `getAbsentDays` tarafından devamsız sayılmaz.
  - `hourlyRate` yok, negatif, `NaN`, `Infinity` veya `0` ise brüt ve net `0` döner; hata fırlatılmaz (admin `hourlyRate: 0` dahil).
  - Parasal değerler 2 ondalığa yuvarlanır. Geçersiz `from`/`to` için saatler `0`, `absentDays` `[]` döner.
  - `calcNetSalary(gross, deductionRate = DEDUCTION_RATE)` içinde yalnızca `deductionRate === undefined` durumunda varsayılan `DEDUCTION_RATE` kullanılır; `null`, `''`, sayı olmayan, sonlu olmayan veya `0–1` aralığı dışındaki değerler geçersiz sayılır ve sonuç `0` döner.
  - Devamsızlık için ayrıca kesinti yapılmaz.

### Test durumu
- `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors.` — 36 dosya, 104 kural, 34ms.
- `npm run build` (`vite build`): `✓ 115 modules transformed.` ve `✓ built in 436ms`.
- Elle test: Önceki 22 satırlık doğrulama düzeltmeden ÖNCE yapılmıştı ve düzeltme sonrası yeniden çalıştırılmadı. Düzeltme sonrası `buildPayrollRow` ile 5 senaryo elle çalıştırıldı ve beklenen brüt değerlerle eşleşti (beklenen/gerçek):
  - Parçalı vardiya `12:00–17:00` + `19:00–24:00` → `1100` (net `935`)
  - Aynı kayıtlar ters sırada verildiğinde → `1100`
  - `22:00–02:00` → `500`
  - `14:00–23:00` → `950`
  - `18:00–04:00` → `1200`
- Komutları kullanıcı çalıştırdı; ajan çalıştırmadı.

## Değişen / eklenen dosyalar
- `src/utils/salaryEngine.js`
- `docs/changelog/2026-11-30-ogrenci3-salary-engine.md`

## Diğer öğrencileri etkileyen değişiklikler
- `src/utils/salaryEngine.js` yeni export'lar ekledi: `calcGrossSalary`, `calcNetSalary`, `buildPayrollRow` (imzalar `docs/ARCHITECTURE.md` §9.3 ile birebir aynı).
- `buildPayrollRow` dönüşündeki `absentDays` alanının tipi `string[]` (`["YYYY-MM-DD", ...]`, `getAbsentDays` çıktısı) olarak belirlendi (§9.3 tip belirtmiyordu).
- `calcGrossSalary` fonksiyonundaki `nightHours` parametresi "fazla mesaiyle çakışmayan gece saati" anlamında tanımlandı ve JSDoc ile belgelendi.
- `src/utils/timeCalculations.js` (Ö2) ve `src/utils/dateUtils.js` (Ö1) yalnızca `.js` uzantısıyla import edildi, değiştirilmedi.
- `src/utils/salaryEngine.js` artık Ö2'nin `timeCalculations.js` dosyasından `diffInMinutes` fonksiyonunu da import ediyor (dosya değiştirilmedi).
- `main` dalı (Ö2'nin çalışan portalı değişiklikleri dahil) `Sude/salary-engine` dalına merge edildi; çakışma çıkmadı.
- Ortak dosyalarda (`AppRoutes.jsx`, `constants.js`, `index.css`, `data/db.json`, `package.json`) değişiklik yapılmadı; yeni bağımlılık eklenmedi.

## Alınan kararlar
- Kullanıcı onayıyla 4 tasarım kararı netleştirildi:
  1. Gece/mesai çakışması: Yaklaşım B (sentetik kayıtla fazla mesai dilimindeki gece saati ayrılır; gece mesaisi `1.5×` kalır).
  2. `absentDays` tipi: `string[]` (`AttendanceReport` tarih listesini doğrudan kullanır, `PayrollReport` sayıyı `.length` ile alır).
  3. `userId` filtresi: `r.userId` ve `user.id` ikisi de tanımlı ve farklıysa kayıt filtrelenir.
  4. `calcNetSalary` `deductionRate` doğrulaması: yalnızca `undefined` varsayılan `DEDUCTION_RATE` kullanır; `null`, `''`, sayı olmayan veya `0–1` dışı değerlerde sonuç `0` olur.
  5. Ö2'nin PR #6 review'u üzerine `overtimeNightHours`, kayıt bazlı mantık yerine gün bazlı kota mantığına çevrildi; `timeCalculations.js` değiştirilmedi.
- `docs/ARCHITECTURE.md` güncellenmedi (Ö1'in dosyası; öneriler "Açık sorular" bölümüne yazıldı).

## Açık sorular / sonraki adım
- Gece katsayısı (`×1.25`, §10 öneri), net kesinti oranı (`%15`, §10 öneri) ve seçilen çakışma yaklaşımı B henüz **onaysızdır**; ekip onayı bekliyor (`docs/ARCHITECTURE.md` §13).
- `row.night` alanında **toplam gece saati** (`sumHours().night`) gösterilir; brüt hesapta ise yalnızca **fazla mesaiyle çakışmayan gece saati** kullanılır. Bu nedenle satırdaki `regular`, `overtime` ve `night` değerleriyle brüt elle yeniden hesaplanırsa farklı çıkabilir (spec dışı alan eklenmedi).
- Yaklaşım B yalnızca `NIGHT_SHIFT.multiplier <= OVERTIME_MULTIPLIER` (şu an `1.25 <= 1.5`) olduğu sürece §10 kuralına uygundur; gece katsayısı fazla mesai katsayısını aşarsa formül güncellenmelidir.
- `sumHours` artık kullanıcı + gün bazında hesaplıyor ve `salaryEngine.js` aynı kuralı kullanıyor (Ö2 review'una cevap). `calcDailyHours` ise hâlâ tek kayıt üzerinden çalışıyor; aynı gün birden çok kayıt varsa her kayıt için ayrı 8 saat normal hakkı verir. `calcDailyHours` kayıt satırı bazında gösterim için kullanılırsa ekrandaki mesai değeri `sumHours` toplamıyla tutarsız görünebilir. Ö2'ye bilgi; `timeCalculations.js`'e dokunulmadı.
- `docs/ARCHITECTURE.md` için Ö1'e güncelleme önerisi: §9.2 `calcDailyHours` dönüş tipinde `total` alanı yazmıyor (kod `{ regular, overtime, night, total }` döndürüyor); §9.3'te `absentDays` tipinin `string[]` olduğu ve `calcGrossSalary` `nightHours` parametresinin çakışmayan gece saatini ifade ettiği eklenebilir.
- Sonraki adım: Elle test geçti ve kullanıcı onayladı; commit'ler atıldı. Düzeltme ve main merge'ü sonrası push + Ö2'ye PR yorumu bekliyor.
