// Saf JS bordro hesabı. React import edilmez.
// Sahip: Öğrenci 3
// Brüt/net bordro hesabı — docs/ARCHITECTURE.md §9.3 ve §10.
// DİKKAT: Gece katsayısı (NIGHT_SHIFT.multiplier) ve kesinti oranı (DEDUCTION_RATE) §10'da ÖNERİ
// durumundadır, ekip onayı bekliyor. Değerler constants.js'ten okunur, burada sayı gömülmez.

// İş kuralı sabitleri (günlük normal saat, fazla mesai/gece katsayıları, kesinti oranı), tarih ve süre yardımcıları.
import { WORK_HOURS_PER_DAY, OVERTIME_MULTIPLIER, NIGHT_SHIFT, DEDUCTION_RATE } from './constants.js';
import { toLocalIso } from './dateUtils.js';
import { calcDailyHours, sumHours, getAbsentDays, diffInMinutes } from './timeCalculations.js';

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

// Fazla mesai dilimine (günlük ilk WORK_HOURS_PER_DAY saatten sonrası) düşen gece saatleri.
// sumHours ile aynı kural (§10): kayıtlar kullanıcı + gün bazında gruplanır, her günün kayıtları
// kronolojik sıralanır ve günlük kota kayıt kayıt tüketilir. Kotayı aşan kısım için, Ö2'nin
// calcDailyHours fonksiyonu sentetik bir kayıtla çağrılır; timeCalculations.js'e dokunulmaz.
function overtimeNightHours(records) {
  // Geçerli ve kapanmış kayıtları "kullanıcı_tarih" anahtarıyla gün bazında gruplar.
  const groups = {};
  for (const r of records) {
    // Boş veya henüz çıkış yapılmamış (açık) kayıtlar mesai hesabına dahil edilmez.
    if (!r || !r.clockIn || !r.clockOut) continue;
    const key = `${r.userId ?? 'u'}_${recordDateKey(r)}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  }

  // Günlük normal çalışma kotası dakika cinsinden (varsayılan 8 × 60 = 480 dk).
  const quotaMinutes = WORK_HOURS_PER_DAY * 60;
  let total = 0;
  for (const group of Object.values(groups)) {
    // Aynı gündeki birden fazla vardiya kaydını giriş saatine göre kronolojik sıralar.
    group.sort((a, b) => new Date(a.clockIn) - new Date(b.clockIn));
    let workedMinutes = 0;
    for (const r of group) {
      // Bu kaydın toplam süresi ve gün içindeki kalan normal çalışma kotası hesaplanır.
      const duration = diffInMinutes(r.clockIn, r.clockOut);
      const remainingQuota = Math.max(0, quotaMinutes - workedMinutes);
      // Kayıt kalan normal kotayı aşıyorsa, kotanın bittiği andan çıkışa kadar olan dilim fazla mesaidir.
      if (duration > remainingQuota) {
        // Fazla mesainin başladığı zaman damgası bulunup sentetik bir kayıtla yalnızca gece saati ölçülür.
        const start = new Date(r.clockIn).getTime() + remainingQuota * 60 * 1000;
        total += calcDailyHours({ clockIn: toLocalIso(new Date(start)), clockOut: r.clockOut }).night;
      }
      // Sonraki kayıtlar için o gün çalışılan toplam süreye eklenir.
      workedMinutes += duration;
    }
  }
  return total;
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
  // Parametre nesnesi eksik/null gelse bile güvenli biçimde alanları ayıklar.
  const { regularHours, overtimeHours, nightHours, hourlyRate } = params || {};
  // Saatlik ücret geçersiz veya 0 ise gereksiz hesaplama yapmadan 0 döner.
  const rate = toSafeNumber(hourlyRate);
  if (rate === 0) return 0;
  // Normal saat zaten ×1 ödendiği için gece saatine yalnızca ek prim katsayısı (1.25 - 1 = 0.25) uygulanır.
  const nightPremium = Math.max(0, NIGHT_SHIFT.multiplier - 1);
  // Toplam brüt ücret hesaplanır ve kuruş hassasiyeti için 2 ondalığa yuvarlanır.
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
  // Kesinti oranı sayı değilse, sonlu değilse veya [0, 1] aralığı dışındaysa 0 döner.
  if (
    typeof deductionRate !== 'number' ||
    !Number.isFinite(deductionRate) ||
    deductionRate < 0 ||
    deductionRate > 1
  ) {
    return 0;
  }
  // Kesinti sonrası net tutarı hesaplayıp 2 ondalığa yuvarlar.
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
  // Kullanıcı bilgilerini, tarih sınırlarını ve kayıt dizisini eksik/hatalı girdilere karşı güvenli okur.
  const userId = user && user.id !== undefined && user.id !== null ? user.id : null;
  const name = user && typeof user.name === 'string' ? user.name : '';
  const fromTime = dayTime(from);
  const toTime = dayTime(to);
  const list = Array.isArray(records) ? records : [];

  // Başlangıç veya bitiş geçersizse boş liste; aksi halde çalışana ait ve [from, to] aralığındaki kayıtları filtreler.
  const inRange =
    fromTime === null || toTime === null
      ? []
      : list.filter((r) => {
          if (!r) return false;
          // Kayıtta farklı bir userId varsa başka çalışanın kaydını bu satıra karıştırmaz.
          if (
            userId !== null &&
            r.userId !== undefined &&
            r.userId !== null &&
            Number(r.userId) !== Number(userId)
          ) {
            return false;
          }
          // Kaydın gün bilgisini zaman damgasına çevirip uç günler dahil aralıkta mı kontrol eder.
          const t = dayTime(recordDateKey(r));
          return t !== null && t >= fromTime && t <= toTime;
        });

  // Aralıktaki toplam normal/fazla mesai/gece saatlerini hesaplar.
  const hours = sumHours(inRange);
  // Fazla mesaiye denk gelen gece saatlerini ayırır; çifte prim önlemek için toplam geceden düşer.
  const overtimeNight = round2(overtimeNightHours(inRange));
  const regularNight = round2(Math.max(0, hours.night - overtimeNight));

  // Brüt hesapta yalnızca fazla mesaiyle çakışmayan gece saatleri (regularNight) gece primi alır.
  const gross = calcGrossSalary({
    regularHours: hours.regular,
    overtimeHours: hours.overtime,
    nightHours: regularNight,
    hourlyRate: user ? user.hourlyRate : 0,
  });
  // Varsayılan kesinti oranıyla net maaşı hesaplar.
  const net = calcNetSalary(gross);

  // Rapor tablosu ve CSV dışa aktarımı için standart bordro satırı nesnesini döndürür.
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
