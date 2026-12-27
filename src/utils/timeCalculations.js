// Saf JS süre/mesai hesapları. React import edilmez, tarih kütüphanesi kullanılmaz.
// Sahip: KARYAA
// TODO (Ö2): diffInMinutes, minutesToHours, formatDuration, calcDailyHours, sumHours,
//            getWorkingDays, getAbsentDays, hasOverlap — docs/ARCHITECTURE.md §9.2

/* ============================================================================
   EK AÇIKLAMA — PROJE MİMARİSİ VE HOCA SORULARI:
   - [VANILLA JS / PURE FUNCTIONS (Rubrik Madde 1)]: React, DOM veya tarih kütüphanesi yok.
     Aynı girdiye hep aynı çıktıyı verir; doğrudan Node.js ile test edilebilir.
   - [NAMED EXPORT & NAMED IMPORT]: 8 ana fonksiyon `export function` ile dışarı açılır;
     diğer dosyalar `{ sumHours, getAbsentDays }` şeklinde isimle seçip alır.
   - `calcNightHours` başında `export` olmadığı için sadece bu dosya içinde çalışan yardımcıdır.
   - Tüm süre hesapları yuvarlama hatasını önlemek için önce tam sayı dakika üzerinden yapılır.
   ============================================================================ */

// [NAMED IMPORT]: Sabitler ve tarih yardımcısını Vite olmadan Node'da da çalışsın diye `.js` uzantısıyla alırız.
import { WORK_HOURS_PER_DAY, WORKING_DAYS, NIGHT_SHIFT } from './constants.js';
import { toDateStr } from './dateUtils.js';

/**
 * [NAMED EXPORT 1 — Süre Farkı]:
 * İki ISO zaman damgası arasındaki farkı dakika olarak hesaplar.
 * @param {string} startIso 
 * @param {string} endIso 
 * @returns {number} dakika cinsinden süre
 */
export function diffInMinutes(startIso, endIso) {  //giriş çıkış saati arasındaki farkı dışaaktaran fonk.
  if (!startIso || !endIso) return 0; //Parametrelerden biri bile boş (null, undefined, "") gelirse hata vermek yerine 0 dakika döndürür.
  const start = new Date(startIso).getTime(); //Başlangıç ve bitiş ISO metinlerini tarih nesnesine çevirip milisaniye dönüştürür.
  // Bitiş zamanını da aynı şekilde milisaniyeye (epoch ms) çevirir.
  const end = new Date(endIso).getTime();
  // `end <= start` kontrolü: çıkış girişten önceyse veya eşitse negatif süre yerine 0 döndürür.
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) { //baslangıc not a num.0 dondur
    return 0;
  }
  // `1000 * 60 = 60.000 ms = 1 dk`: milisaniye farkını dakikaya çevirip en yakın tam dakikaya yuvarlar.
  return Math.round((end - start) / (1000 * 60)); //farkı milisan. bulur
}

/**
 * [NAMED EXPORT 2 — Dakika → Saat Dönüşümü]:
 * Dakika değerini 2 ondalıklı saat değerine dönüştürür.
 * @param {number} minutes 
 * @returns {number} saat (örn: 90 -> 1.5, 500 -> 8.33)
 */
export function minutesToHours(minutes) {
  // String olarak gelebilecek değeri ("90" gibi) sayıya çevirir.
  const mins = Number(minutes);
  // Negatif veya sayı olmayan (NaN) girdilerde 0 döndürerek bozuk hesaplamayı önler.
  if (Number.isNaN(mins) || mins <= 0) return 0; //eğer sayıya dönüşemiyorsa 0 dondur
  // Önemli detay: `toFixed(2)` STRING döndürür ("8.33"); başındaki `Number(...)` onu tekrar sayıya (8.33) çevirir.
  return Number((mins / 60).toFixed(2));   //saati bul 60 böl ve son 2 rakamı gösterir
}

/**
 * [NAMED EXPORT 3 — Okunaklı Süre Formatlama]:
 * Dakikayı "8s 30dk" veya "45dk" şeklinde insan okuyabilir formata çevirir.
 * @param {number} minutes 
 * @returns {string}
 */
export function formatDuration(minutes) {  //turkce metne cevirir
  const mins = Math.max(0, Math.round(Number(minutes) || 0));  //hatalıysa 0 yapar
  const hours = Math.floor(mins / 60); //Dakikayı 60'a böler ve küsuratı aşağı yuvarlayarak tam saat kısmını bulu
  const remainingMins = mins % 60; // bolumdan kaklan kısmı bulur

  if (hours === 0 && remainingMins === 0) return '0dk'; //Hem saat hem dakika 0 ise -> '0dk' döner.
  if (hours === 0) return `${remainingMins}dk`;//Saat 0 ise (1 saatten az çalışılmışsa) -> Sadece dakikayı yazar: '45dk'.
  if (remainingMins === 0) return `${hours}s`;//Kalan dakika 0 ise (tam saat çalışılmışsa) -> Gereksiz yere '0dk' yazmaz, sadece saati yazar: '8s'.
  return `${hours}s ${remainingMins}dk`; //İkisi de sıfırdan büyükse -> İkisini yan yana yazar: '8s 30dk'

}
/////////////////////aşama 1 in devamı/////////////////////////////////////
/**
 * [PRIVATE HELPER — `export` olmadığı için dışarıdan import edilemez]:
 * Verilen bir kaydın 22:00 - 06:00 arasına denk gelen gece saatlerini hesaplar.
 * @param {string} startIso 
 * @param {string} endIso 
 * @returns {number} gece saati
 */
function calcNightHours(startIso, endIso) { //sadeec dosya içinde kulanılan yardımcı fonk.
  const start = new Date(startIso); //Gelen giriş (startIso) ve çıkış (endIso)
  const end = new Date(endIso);  // metinlerini Date nesnesine çevirir. 
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return 0;  //Eğer tarihlerden biri geçersizse (NaN) veya çıkış saati giriş saatinden önce/eşitse hata vermemek için direkt 0 döndürür.
  }

  // Sabit sayı (22 / 6) gömmek yerine `constants.js` içindeki `NIGHT_SHIFT = { start: '22:00', end: '06:00' }` okunur.
  // `.split(':')[0]` metni ikiye bölüp saat kısmını alır ('22' / '06'), `Number(...)` sayıya (22 / 6) çevirir.
  const nightStartHour = Number(NIGHT_SHIFT.start.split(':')[0]);
  const nightEndHour = Number(NIGHT_SHIFT.end.split(':')[0]);



  let nightMinutes = 0;  //gece vardiyası sayacı
  // Başlangıçtan bitişe dakika dakika değil, 15'er dakikalık adımlarla veya milisaniye aralıklarıyla kontrol
  // Hassas ve performanslı yöntem: Her dakikanın yerel saatine bakmak
  // Orijinal `start` nesnesini bozmamak için (mutation önleme) yeni bir kopya `Date` oluşturuyoruz.
  const current = new Date(start.getTime());
  while (current < end) {  //şimdiki saat çıkış saatine gelene kadar çalışan
    const hour = current.getHours();  //o anki dakikanın hangi saat olduğu 0-24
    // 22:00 - 23:59 arası VEYA 00:00 - 05:59 arası gece vardiyasıdır
    if (hour >= nightStartHour || hour < nightEndHour) { //gecemesaisi
      nightMinutes += 1;
    }
    current.setMinutes(current.getMinutes() + 1);// saati 1 dk ileri sarar
  }

  return Number((nightMinutes / 60).toFixed(2)); // saate cevirdik ve 2 basamagını aldık
}

/**
 * [NAMED EXPORT 4 — Tek Kayıt Mesai Kırılımı]:
 * Tek bir attendance kaydından normal, mesai ve gece saatlerini hesaplar.
 * @param {{ clockIn: string, clockOut: string | null }} record 
 * @returns {{ regular: number, overtime: number, night: number, total: number }}
 */
export function calcDailyHours(record) {  //Eğer kayıt boşsa veya çalışan 
  if (!record || !record.clockIn || !record.clockOut) {  //henüz çıkış yapmamışsa 
    return { regular: 0, overtime: 0, night: 0, total: 0 }; //(clockOut değeri null ise),
  } // hesaplama yapılamayacağı için tüm değerleri 0 olan varsayılan bir nesne döndürür.

  const totalMinutes = diffInMinutes(record.clockIn, record.clockOut); //toplan çalışma dk
  const totalHours = minutesToHours(totalMinutes); //saat değerini getirdi çağırdı diğer dosyadan

  // `Math.min`: çalışılan saat 8'den küçükse kendisi, büyükse en fazla günlük normal limit (8) alınır.
  const regular = Math.min(totalHours, WORK_HOURS_PER_DAY); //normal mesai saati
  // `Math.max(0, ...)`: 8'den az çalışıldığında negatif fazla mesai çıkmasını engeller; 2 ondalığa yuvarlar.
  const overtime = Number(Math.max(0, totalHours - WORK_HOURS_PER_DAY).toFixed(2)); //fazlası
  const night = calcNightHours(record.clockIn, record.clockOut);//gece

  // `total` alanı toplam saati tek yerde taşır (Ö3'ün `salaryEngine` ve raporları da bu çıktıyı kullanır).
  return {
    regular: Number(regular.toFixed(2)),
    overtime,
    night,
    total: totalHours,
  };
}

/**
 * [NAMED EXPORT 5 — Kullanıcı + Gün Bazlı Toplam Saat & Mesai Hesabı]:
 * Birden çok attendance kaydının saatlerini toplar.
 * @param {Array<{ clockIn: string, clockOut: string | null }>} records 
 * @returns {{ regular: number, overtime: number, night: number, total: number }}
 */
export function sumHours(records) { //bir çalışanın 1 haftalık veya 1 aylık tüm 
  // griş çıkış  = array değilse yaad boşsa 0
  if (!Array.isArray(records) || records.length === 0) {
    return { regular: 0, overtime: 0, night: 0, total: 0 }; // bir çalışanın 1 haftalık-aylık kayıtlaır
  }

  // Kullanıcı + gün bazında grupla: Aynı kullanıcının aynı gündeki parçalı kayıtlarını birleştirir (§10)
  // Anahtarda `userId` olma sebebi: Admin raporunda farklı çalışanların (ör. Ayşe 5s + Mehmet 5s) aynı gündeki kayıtları birleşip sahte mesai çıkmasın!
  const byUserDate = {};
  for (const record of records) {
    // Boş veya henüz kapanmamış (açık) kayıtlar hesaba katılmaz, sıradaki kayda geçilir.
    if (!record || !record.clockIn || !record.clockOut) continue;
    // Gün anahtarı: `date` varsa doğrudan kullanılır, yoksa `clockIn` metninin ilk 10 karakteri ("YYYY-MM-DD") kesilir.
    const dateKey = record.date || record.clockIn.slice(0, 10);
    // Nullish coalescing (`??`): `userId` undefined/null ise varsayılan `'u'` kullanılır; örnek anahtar: "2_2026-12-25".
    const groupKey = `${record.userId ?? 'u'}_${dateKey}`;
    // Bu kullanıcı + gün için henüz birikim nesnesi yoksa 0 ile başlatılır.
    if (!byUserDate[groupKey]) {
      byUserDate[groupKey] = { totalMinutes: 0, nightHours: 0 };
    }
    // Parçalı vardiyaların dakikalarını ve gece saatlerini aynı günlük sepette toplar.
    byUserDate[groupKey].totalMinutes += diffInMinutes(record.clockIn, record.clockOut);
    byUserDate[groupKey].nightHours += calcNightHours(record.clockIn, record.clockOut);
  }

  // Tüm günlerden birikecek genel toplam sayaçları:
  let totalRegular = 0;
  let totalOvertime = 0;
  let totalNight = 0;
  let grandTotalHours = 0;

  // `Object.values()` nesnenin değerlerini diziye çevirir; destructuring ile `{ totalMinutes, nightHours }` doğrudan açılır.
  for (const { totalMinutes, nightHours } of Object.values(byUserDate)) {
    // Günlük toplam dakika saate çevrilir; ardından günlük 8 saat kotası tek sefer uygulanır (5s + 5s -> 8 normal + 2 mesai).
    const dayHours = minutesToHours(totalMinutes);
    const dayRegular = Math.min(dayHours, WORK_HOURS_PER_DAY);
    const dayOvertime = Math.max(0, dayHours - WORK_HOURS_PER_DAY);

    totalRegular += dayRegular;
    totalOvertime += dayOvertime;
    totalNight += nightHours;
    grandTotalHours += dayHours;
  }

  // Floating-point (0.1 + 0.2 = 0.30000000000000004) kaymalarını temizlemek için 2 ondalığa yuvarlanıp Number() ile sayı döndürülür.
  return {
    regular: Number(totalRegular.toFixed(2)),
    overtime: Number(totalOvertime.toFixed(2)),
    night: Number(totalNight.toFixed(2)),
    total: Number(grandTotalHours.toFixed(2)),
  };
}


//////////////////////SON 3 FONKSİYONU//////////////////////
////getWorkingDay//////////getAbsentDay/////////hasOverlap/////////


/**
 * [NAMED EXPORT 6 — İki Tarih Arasındaki İş Günleri]:
 * Belirtilen tarih aralığındaki çalışma günlerini (Pazartesi-Cuma) listeler.
 * @param {string} from "YYYY-MM-DD"
 * @param {string} to "YYYY-MM-DD"
 * @returns {string[]} ["YYYY-MM-DD", ...]
 */
export function getWorkingDays(from, to) { // iki tarih arası iş günü benirleme
  if (!from || !to) return []; //eğer iki tarihten biri boşsa boş döndür
  // `'T00:00:00'` eklemek tarihi UTC yerine YEREL gece yarısında yorumlar; saat dilimi farkıyla gün kaymasını önler.
  const start = new Date(from + 'T00:00:00'); //saat dilimi nesnesi
  const end = new Date(to + 'T00:00:00');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];  //notanum. ise yada başlangıc>bitiş ise bos dondurur
  }

  // Sonuç iş günü tarihlerinin ("YYYY-MM-DD") biriktirileceği boş dizi.
  const days = [];
  // `start` nesnesini bozmamak için (immutable yaklaşım) döngüde kullanılacak ayrı bir kopya oluşturulur.
  const current = new Date(start.getTime());  //boş day arrayi
  while (current <= end) { // başlangıç-bitiş gününü gezer
    const dayOfWeek = current.getDay(); // 0: Pazar, 1: Pazartesi ... 6: Cumartesi o gün haftanın kaçıncı günü
    // `WORKING_DAYS` ([1, 2, 3, 4, 5] = Pzt-Cum) içinde yer alıyorsa hafta içi iş günüdür; hafta sonu (0 ve 6) elenir.
    if (WORKING_DAYS.includes(dayOfWeek)) {// 
      days.push(toDateStr(current));//days dizisine ekler formata cevirirp
    }
    current.setDate(current.getDate() + 1);//takvimi 1 gün ileri sarar
  }
  return days;
}

/**
 * [NAMED EXPORT 7 — Devamsız İş Günleri Tespiti]:
 * Belirtilen aralıkta çalışanın gelmediği (devamsız) iş günlerini listeler.
 * Kural: Bugünden sonraki gelecek günler devamsızlık sayılmaz.
 * @param {Array<{ date: string }>} records 
 * @param {string} from "YYYY-MM-DD"
 * @param {string} to "YYYY-MM-DD"
 * @returns {string[]} Devamsız günlerin listesi ["YYYY-MM-DD", ...]
 */
export function getAbsentDays(records, from, to) { //yukarıdaki getWorkingDays fonksiyonunu
  const workingDays = getWorkingDays(from, to);// çağırarak belirtilen aralıktaki tüm iş günlerini alır.
  if (workingDays.length === 0) return [];// Hiç iş günü yoksa boş dizi döndürür

  const todayStr = toDateStr(new Date());//Bugünün tarihini "YYYY-MM-DD" formatında alır
  // ES6 `Set` kullanma sebebi: 1) Aynı gün birden fazla kayıt olsa bile tarihi tekilleştirir.
  // 2) `attendedDates.has(day)` sorgusu dizi taramaktan (includes) çok daha hızlıdır (O(1)).
  const attendedDates = new Set(//çalışanın geldiği gün kümesi set()
    (Array.isArray(records) ? records : []).map((r) => r.date || (r.clockIn && r.clockIn.slice(0, 10)))
  );//kayıttan saati çıkarıp günü tarihi alır. r date varsa direkt al yoksa ilk 10

  // Sadece bugüne kadar olan ve kaydı bulunmayan çalışma günlerini filtrele
  return workingDays.filter((day) => day <= todayStr && !attendedDates.has(day));
}//day <= todayStr: O gün bugün veya geçmiş bir gün olmalı (yarın veya haftaya olan günler henüz yaşanmadığı için elenir).
//!attendedDates.has(day): Çalışanın geldiği günler kümesinde (attendedDates) bu tarih bulunmamalı.
/**
 * [NAMED EXPORT 8 — Vardiya Çakışma Kontrolü (Admin düzenleme ve veri bütünlüğü)]:
 * Yeni veya güncellenen bir kaydın mevcut kayıtlarla saat çakışması yapıp yapmadığını denetler.
 * @param {{ id?: number, clockIn: string, clockOut?: string | null }} newRecord 
 * @param {Array<{ id: number, clockIn: string, clockOut: string | null }>} existingRecords 
 * @returns {boolean} Çakışma varsa true, yoksa false
 */
export function hasOverlap(newRecord, existingRecords) {
  if (!newRecord || !newRecord.clockIn || !Array.isArray(existingRecords)) {
    return false;//Yeni kayıtta giriş saati (clockIn) yoksa veya mevcut kayıtlar
  }// bir dizi değilse çakışma kontrolü yapılamayacağı için false döndürür.

  const newStart = new Date(newRecord.clockIn).getTime();
  const newEnd = newRecord.clockOut ? new Date(newRecord.clockOut).getTime() : null;

  if (Number.isNaN(newStart) || (newEnd !== null && Number.isNaN(newEnd))) {
    return false;
  }//Yeni kaydın başlangıç (newStart) ve varsa bitiş (newEnd) saatini milisaniyeye çevirir.
  // Eğer çalışan yeni giriş yapıyorsa ve henüz çıkış yapmadıysa newEnd değeri null olarak tutulur.
  // `Array.some()`: dizide koşulu sağlayan en az 1 eleman bulduğu anda `true` döndürüp aramayı erken bitirir.
  return existingRecords.some((existing) => {//mevcut kayıtlardan 1ibile varsa true(çakışma)
    //yoksa false çakışma yok
    // // Kendi kendisiyle karşılaştırmayı atla (düzenleme işlemlerinde)
    if (newRecord.id && existing.id === newRecord.id) {
      return false;//mevcut kayıt saatini düzenlerken problem olmasın diye
    }

    // Karşılaştırılan MEVCUT (`existing`) kaydın başlangıç ve (varsa) bitiş saatini milisaniyeye çevirir.
    const existStart = new Date(existing.clockIn).getTime();
    const existEnd = existing.clockOut ? new Date(existing.clockOut).getTime() : null;
    //Yeni kaydın başlangıç (newStart) ve varsa bitiş (newEnd) saatini milisaniyeye çevirir. 
    if (Number.isNaN(existStart)) return false;//Eğer çalışan yeni giriş yapıyorsa ve henüz çıkış yapmadıysa newEnd değeri null olarak tutulur.

    // Durum 1: Yeni kayıt açık bir kayıt (clockOut henüz yok, yeni clock-in yapılıyor)
    if (newEnd === null) {//çıkış yoksa çalışan içerde
      if (existEnd === null) return true; // Zaten başka bir açık kayıt var
      // `<` kullanıldığı için eski kayıt tam 12:00'de bitip yeni kayıt tam 12:00'de başlıyorsa çakışma sayılmaz.
      return newStart >= existStart && newStart < existEnd; // Yeni giriş eski bir aralığın içine düşüyor
    }

    // Durum 2: Mevcut kayıt açık bir kayıt
    if (existEnd === null) {
      return newEnd > existStart;
    }//Eklenmek istenen kapalı kaydın bitiş saati (newEnd), hala açık olan 
    //vardiyanın başlangıç saatinden (existStart) sonraya taşıyorsa çakışma vardır (true).


    // Durum 3: İki kapalı aralığın çakışma formülü [A, B] ve [C, D] -> A < D && B > C
    return newStart < existEnd && newEnd > existStart;
  });
}//Yeni kaydın başlangıcı mevcut kaydın bitişinden önceyse (newStart < existEnd) VE
// yeni kaydın bitişi mevcut kaydın başlangıcından sonraysa (newEnd > existStart),
//bu iki vardiya birbirinin üzerine biniyor demektir ve true döner.
// (Not: Biri tam 12:00'de bitip diğeri tam 12:00'de başlıyorsa < ve > kullanıldığı için çakışma sayılmaz, izin verilir.)