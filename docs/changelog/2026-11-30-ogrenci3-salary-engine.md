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
  - Her kayıtta toplam süre `WORK_HOURS_PER_DAY` (8 saat) eşiğini aşıyorsa, fazla mesai dilimindeki gece saati Ö2'nin `calcDailyHours` fonksiyonu `{ clockIn: toLocalIso(clockIn + 8 saat), clockOut }` sentetik kaydıyla çağrılarak ölçülür; 8 saati aşmayan (veya `clockOut` null olan) kayıtlarda sentetik kayıt kurulmaz ve 0 döner.
  - `calcGrossSalary` fonksiyonuna yalnızca fazla mesaiyle çakışmayan gece saati (`regularNight = max(0, totalNight - overtimeNight)`) verilir; böylece fazla mesaiye düşen gece saatleri yalnızca yüksek katsayı olan `OVERTIME_MULTIPLIER` (`1.5×`) ile ödenir, gece primi eklenmez.
  - Rakamlı örnekler (100 TL/saat):
    - `22:00–02:00` (4s normal, 0s mesai, 4s gece): brüt `500`, net `425`.
    - `14:00–23:00` (8s normal, 1s mesai, 1s gece — mesaiye düşüyor): brüt `950`, net `807.5` (Yaklaşım A olsaydı brüt `975` olurdu).
    - `18:00–04:00` (8s normal, 2s mesai, 6s gece — 2s'i mesaide): brüt `1200`, net `1020` (Yaklaşım A olsaydı brüt `1250` olurdu).
- **Diğer kurallar ve uç durumlar:**
  - `buildPayrollRow` kayıtları `from`–`to` aralığına (uç günler dahil) filtreler. Tarih `r.date || r.clockIn.slice(0, 10)` ile alınır; karşılaştırma §4.3 gereği `new Date('YYYY-MM-DDT00:00:00')` ile yapılır. Gece yarısını geçen vardiya giriş gününe sayılır.
  - `r.userId` ve `user.id` ikisi de tanımlı ve sayısal olarak farklıysa kayıt dışarıda bırakılır.
  - `clockOut === null` olan açık kayıtlar `0` saat sayılır; ancak o gün `getAbsentDays` tarafından devamsız sayılmaz.
  - `hourlyRate` yok, negatif, `NaN`, `Infinity` veya `0` ise brüt ve net `0` döner; hata fırlatılmaz (admin `hourlyRate: 0` dahil).
  - Parasal değerler 2 ondalığa yuvarlanır. Geçersiz `from`/`to` için saatler `0`, `absentDays` `[]` döner.
  - `calcNetSalary(gross, deductionRate = DEDUCTION_RATE)` içinde yalnızca `deductionRate === undefined` durumunda varsayılan `DEDUCTION_RATE` kullanılır; `null`, `''`, sayı olmayan, sonlu olmayan veya `0–1` aralığı dışındaki değerler geçersiz sayılır ve sonuç `0` döner.
  - Devamsızlık için ayrıca kesinti yapılmaz.

### Test durumu
- Yalnızca `npm run lint` ve `npm run build` çalıştırıldı:
  - `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors. Finished in 92ms on 36 files with 104 rules using 12 threads.`
  - `npm run build` (`vite build`): `✓ 109 modules transformed. ... ✓ built in 545ms`
- Elle test: node doğrulama komutuyla geçti (22/22 satır OK). (Komutu kullanıcı çalıştırdı; ajan çalıştırmadı.)

## Değişen / eklenen dosyalar
- `src/utils/salaryEngine.js`
- `docs/changelog/2026-11-30-ogrenci3-salary-engine.md`

## Diğer öğrencileri etkileyen değişiklikler
- `src/utils/salaryEngine.js` yeni export'lar ekledi: `calcGrossSalary`, `calcNetSalary`, `buildPayrollRow` (imzalar `docs/ARCHITECTURE.md` §9.3 ile birebir aynı).
- `buildPayrollRow` dönüşündeki `absentDays` alanının tipi `string[]` (`["YYYY-MM-DD", ...]`, `getAbsentDays` çıktısı) olarak belirlendi (§9.3 tip belirtmiyordu).
- `calcGrossSalary` fonksiyonundaki `nightHours` parametresi "fazla mesaiyle çakışmayan gece saati" anlamında tanımlandı ve JSDoc ile belgelendi.
- `src/utils/timeCalculations.js` (Ö2) ve `src/utils/dateUtils.js` (Ö1) yalnızca `.js` uzantısıyla import edildi, değiştirilmedi.
- Ortak dosyalarda (`AppRoutes.jsx`, `constants.js`, `index.css`, `data/db.json`, `package.json`) değişiklik yapılmadı; yeni bağımlılık eklenmedi.

## Alınan kararlar
- Kullanıcı onayıyla 4 tasarım kararı netleştirildi:
  1. Gece/mesai çakışması: Yaklaşım B (sentetik kayıtla fazla mesai dilimindeki gece saati ayrılır; gece mesaisi `1.5×` kalır).
  2. `absentDays` tipi: `string[]` (`AttendanceReport` tarih listesini doğrudan kullanır, `PayrollReport` sayıyı `.length` ile alır).
  3. `userId` filtresi: `r.userId` ve `user.id` ikisi de tanımlı ve farklıysa kayıt filtrelenir.
  4. `calcNetSalary` `deductionRate` doğrulaması: yalnızca `undefined` varsayılan `DEDUCTION_RATE` kullanır; `null`, `''`, sayı olmayan veya `0–1` dışı değerlerde sonuç `0` olur.
- `docs/ARCHITECTURE.md` güncellenmedi (Ö1'in dosyası; öneriler "Açık sorular" bölümüne yazıldı).

## Açık sorular / sonraki adım
- Gece katsayısı (`×1.25`, §10 öneri), net kesinti oranı (`%15`, §10 öneri) ve seçilen çakışma yaklaşımı B henüz **onaysızdır**; ekip onayı bekliyor (`docs/ARCHITECTURE.md` §13).
- `row.night` alanında **toplam gece saati** (`sumHours().night`) gösterilir; brüt hesapta ise yalnızca **fazla mesaiyle çakışmayan gece saati** kullanılır. Bu nedenle satırdaki `regular`, `overtime` ve `night` değerleriyle brüt elle yeniden hesaplanırsa farklı çıkabilir (spec dışı alan eklenmedi).
- Yaklaşım B yalnızca `NIGHT_SHIFT.multiplier <= OVERTIME_MULTIPLIER` (şu an `1.25 <= 1.5`) olduğu sürece §10 kuralına uygundur; gece katsayısı fazla mesai katsayısını aşarsa formül güncellenmelidir.
- Ö2'nin `calcDailyHours` fonksiyonu günlük 8 saat eşiğini gün başına değil kayıt başına uygular; aynı gün içinde iki ayrı kayıt varsa her biri ayrı 8 saat normal çalışma hakkı alır (Ö2'ye bilgi, `timeCalculations.js`'e dokunulmadı).
- `docs/ARCHITECTURE.md` için Ö1'e güncelleme önerisi: §9.2 `calcDailyHours` dönüş tipinde `total` alanı yazmıyor (kod `{ regular, overtime, night, total }` döndürüyor); §9.3'te `absentDays` tipinin `string[]` olduğu ve `calcGrossSalary` `nightHours` parametresinin çakışmayan gece saatini ifade ettiği eklenebilir.
- Sonraki adım: Elle test geçti ve kullanıcı onayladı; commit'ler atıldı. Push/PR kullanıcı onayı bekliyor.
