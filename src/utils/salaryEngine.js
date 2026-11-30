// Saf JS bordro hesabı. React import edilmez.
// Sahip: Öğrenci 3
// Brüt/net bordro hesabı — docs/ARCHITECTURE.md §9.3 ve §10.
// DİKKAT: Gece katsayısı (NIGHT_SHIFT.multiplier) ve kesinti oranı (DEDUCTION_RATE) §10'da ÖNERİ
// durumundadır, ekip onayı bekliyor. Değerler constants.js'ten okunur, burada sayı gömülmez.

import { WORK_HOURS_PER_DAY, OVERTIME_MULTIPLIER, NIGHT_SHIFT, DEDUCTION_RATE } from './constants.js';
import { toLocalIso } from './dateUtils.js';
import { calcDailyHours, sumHours, getAbsentDays } from './timeCalculations.js';

const MS_PER_HOUR = 60 * 60 * 1000;

// Sonlu ve pozitif değilse 0 döner (NaN, Infinity, negatif, undefined → 0).
function toSafeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Parasal değerler için 2 ondalığa yuvarlar.
function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Kaydın ait olduğu gün: r.date, yoksa clockIn'in ilk 10 karakteri.
// Gece yarısını geçen vardiya giriş gününe sayılır (§4.3).
function recordDateKey(record) {
  if (record.date) return record.date;
  return typeof record.clockIn === 'string' ? record.clockIn.slice(0, 10) : null;
}

// "YYYY-MM-DD" → yerel gece yarısı zaman damgası; geçersizse null. (§4.3: karşılaştırma Date ile yapılır)
function dayTime(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const t = new Date(`${dateStr}T00:00:00`).getTime();
  return Number.isNaN(t) ? null : t;
}

// Kaydın fazla mesai dilimine (ilk WORK_HOURS_PER_DAY saatten sonrası) düşen gece saatleri.
// Ö2'nin calcDailyHours fonksiyonu, giriş + 8 saatten başlayan sentetik bir kayıtla çağrılır;
// böylece timeCalculations.js'e dokunmadan çakışan gece saati ölçülür.
function overtimeNightHours(record) {
  // Toplam süre 8 saati aşmıyorsa (veya clockOut yoksa) sentetik kayıt kurulmaz.
  if (calcDailyHours(record).overtime <= 0) return 0;
  const start = new Date(record.clockIn).getTime();
  const synthetic = {
    clockIn: toLocalIso(new Date(start + WORK_HOURS_PER_DAY * MS_PER_HOUR)),
    clockOut: record.clockOut,
  };
  return calcDailyHours(synthetic).night;
}

/**
 * Brüt maaşı hesaplar.
 * Formül: hourlyRate × (regularHours + overtimeHours × OVERTIME_MULTIPLIER
 *                       + nightHours × (NIGHT_SHIFT.multiplier − 1))
 * @param {object} params
 * @param {number} params.regularHours  Normal saat (içindeki gece saatleri dahil)
 * @param {number} params.overtimeHours Fazla mesai saati (içindeki gece saatleri dahil)
 * @param {number} params.nightHours    Fazla mesaiyle ÇAKIŞMAYAN gece saati. Bu saatlere yalnızca gece
 *   primi (NIGHT_SHIFT.multiplier − 1) eklenir. Fazla mesaiye düşen gece saatleri buraya VERİLMEZ;
 *   onlar yüksek katsayı olan OVERTIME_MULTIPLIER ile ödenir (§10). Bu yaklaşım
 *   NIGHT_SHIFT.multiplier ≤ OVERTIME_MULTIPLIER iken doğrudur.
 * @param {number} params.hourlyRate    Saatlik brüt ücret; yok/negatif/NaN/0 ise sonuç 0 (hata fırlatılmaz)
 * @returns {number} 2 ondalıklı brüt tutar
 */
export function calcGrossSalary(params) {
  const { regularHours, overtimeHours, nightHours, hourlyRate } = params || {};
  const rate = toSafeNumber(hourlyRate);
  if (rate === 0) return 0;
  const nightPremium = Math.max(0, NIGHT_SHIFT.multiplier - 1);
  const gross =
    rate *
    (toSafeNumber(regularHours) +
      toSafeNumber(overtimeHours) * OVERTIME_MULTIPLIER +
      toSafeNumber(nightHours) * nightPremium);
  return round2(gross);
}

/**
 * Net maaş: gross × (1 − deductionRate).
 * Yalnızca deductionRate verilmezse (undefined) DEDUCTION_RATE kullanılır. null, '', sayı olmayan,
 * sonlu olmayan veya 0–1 aralığı dışındaki oran geçersizdir → 0. Geçersiz brüt 0 sayılır.
 * @param {number} gross
 * @param {number} [deductionRate=DEDUCTION_RATE]
 * @returns {number} 2 ondalıklı net tutar
 */
export function calcNetSalary(gross, deductionRate = DEDUCTION_RATE) {
  if (
    typeof deductionRate !== 'number' ||
    !Number.isFinite(deductionRate) ||
    deductionRate < 0 ||
    deductionRate > 1
  ) {
    return 0;
  }
  return round2(toSafeNumber(gross) * (1 - deductionRate));
}

/**
 * Bir çalışanın from–to (uç günler dahil) aralığı için bordro satırı.
 * - Kayıtlar tarihe (r.date || clockIn.slice(0,10)) göre filtrelenir; gece yarısı vardiyası giriş gününe sayılır.
 * - r.userId ve user.id ikisi de tanımlı ve farklıysa kayıt dışarıda bırakılır.
 * - clockOut === null olan kayıt 0 saat sayılır (ama o gün devamsız sayılmaz).
 * - night: toplam gece saati (gösterim). Brüt hesapta yalnızca fazla mesaiyle çakışmayan gece saati kullanılır.
 * - absentDays: devamsız iş günleri, ["YYYY-MM-DD", ...]. Devamsızlık için ayrıca kesinti yapılmaz.
 * @returns {{ userId, name, regular, overtime, night, gross, net, absentDays: string[] }}
 */
export function buildPayrollRow(user, records, from, to) {
  const userId = user && user.id !== undefined && user.id !== null ? user.id : null;
  const name = user && typeof user.name === 'string' ? user.name : '';
  const fromTime = dayTime(from);
  const toTime = dayTime(to);
  const list = Array.isArray(records) ? records : [];

  const inRange =
    fromTime === null || toTime === null
      ? []
      : list.filter((r) => {
          if (!r) return false;
          if (
            userId !== null &&
            r.userId !== undefined &&
            r.userId !== null &&
            Number(r.userId) !== Number(userId)
          ) {
            return false;
          }
          const t = dayTime(recordDateKey(r));
          return t !== null && t >= fromTime && t <= toTime;
        });

  const hours = sumHours(inRange);
  const overtimeNight = round2(inRange.reduce((acc, r) => acc + overtimeNightHours(r), 0));
  const regularNight = round2(Math.max(0, hours.night - overtimeNight));

  const gross = calcGrossSalary({
    regularHours: hours.regular,
    overtimeHours: hours.overtime,
    nightHours: regularNight,
    hourlyRate: user ? user.hourlyRate : 0,
  });
  const net = calcNetSalary(gross);

  return {
    userId,
    name,
    regular: hours.regular,
    overtime: hours.overtime,
    night: hours.night,
    gross,
    net,
    absentDays: getAbsentDays(inRange, from, to),
  };
}
