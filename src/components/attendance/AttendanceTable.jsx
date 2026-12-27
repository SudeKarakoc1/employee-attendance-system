// Sahip: Öğrenci 2 ///////////KARYA//////////
// Attendance kayıt listesi tablosu (readOnly destekli)

/* ============================================================================
   1) BU DOSYA NEDEN GEREKLİ?
      Çalışanın veya yöneticinin geçmiş giriş-çıkış saatlerini alt alta düzenli bir
      tablo halinde ekranda görebilmesi için bu bileşene (Component) ihtiyacımız var.

   2) İÇİNDE NE VAR?
      - Saatleri "09:02" şekline çeviren yardımcı fonksiyon (`formatTimeOnly`),
      - Aynı gün parça parça çalışıldıysa (örneğin sabah 5s + akşam 5s) günlük 8 saat
        kotasını takip edip fazla mesaiyi doğru satıra yazan fonksiyon (`buildRowBreakdowns`),
      - Ve dışarıdan `props` alarak tabloyu çizen `AttendanceTable` React bileşeni var.

   3) HANGİ PROBLEMİ ÇÖZÜYOR?
      - Yeniden Kullanılabilirlik (Reusable Component): Aynı tabloyu iki kere yazmadık!
        Çalışan sayfasında `readOnly={true}` gönderiyoruz -> Düzenle/Sil gizleniyor (güvenlik).
        Yönetici sayfasında `readOnly={false}` gönderiyoruz -> Düzenle/Sil butonları açılıyor.
      - Parçalı vardiyalarda tablo satırları ile üstteki Özet Kartlarının birbirini tutmama
        problemini günlük kota hesabı ile tamamen çözüyor.

   📚 BU DOSYADA KULLANDIĞIMIZ REACT & JS DERSİ KAVRAMLARI (Hoca Sorarsa):
      - Named Import (`import { ... }`)     : Bir dosyadan birden çok fonksiyonu isimle seçip alma.
      - Default Export (`export default`)   : Bu dosyanın ana React bileşenini dışarı aktarma.
      - Props & Destructuring & Default Prop: Üst bileşenden veri alma (`{ records = [], readOnly = true }`).
      - Stateless / Presentational Component: Kendi içinde `useState` tutmayan, sadece gelen `props`'u çizen bileşen.
      - Conditional Rendering (`? :` ve `&&`): Duruma göre farklı etiket gösterme veya sütun gizleme.
      - List Rendering (`.map` ve `key`)    : Dizideki kayıtları `<tr>` satırlarına çevirme ve `key={record.id}`.
      - Callback Props (`onEdit`, `onDelete`): Alt bileşenden üst bileşene tıklama olayını haber verme.
   ============================================================================ */

// [NAMED IMPORT - İsimli İçe Aktarma]:
// Süslü parantez { } kullanıyoruz çünkü `timeCalculations.js` içinde birden fazla fonksiyon
// `export function ...` (Named Export) ile dışarı açılmış; içinden lazım olan 4 tanesini seçiyoruz.
import {
  calcDailyHours,
  formatDuration,
  diffInMinutes,
  minutesToHours,
} from '../../utils/timeCalculations';

// [NAMED IMPORT]: `constants.js` dosyasından günlük normal çalışma saati sabitini (8) alıyoruz.
import { WORK_HOURS_PER_DAY } from '../../utils/constants';

// [CSS IMPORT]: Bu bileşene ait BEM tasarım kurallarını sayfaya bağlıyoruz.
import './AttendanceTable.css';

/**
 * [YARDIMCI SAF JS FONKSİYONU]:
 * Uzun ISO tarih metninden ("2026-10-20T09:02:00") sadece saat ve dakikayı ("09:02") ayıklar.
 * Başında `export` YOK çünkü bu fonksiyon sadece bu dosyanın içinde kullanılıyor (dışarıya kapalı).
 */
function formatTimeOnly(isoString) {
  // Saat bilgisi boşsa (örneğin çalışan henüz çıkış yapmadıysa `null` gelir) ekrana '-' koy
  if (!isoString) return '-';
  // Metni JavaScript Date (Tarih) nesnesine çevir
  const d = new Date(isoString);
  // Eğer geçersiz/bozuk bir tarih metni geldiyse uygulama çökmesin diye '-' döndür
  if (Number.isNaN(d.getTime())) return '-';
  // Türkiye saat formatında 2 haneli saat ve dakika ("09:02") üret
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

/**BURASI DÜZELTİLDİ 
 * [VANILLA JS HESAPLAMA FONKSİYONU - Map, Spread (...), Array.sort]:
 * Aynı gün (ve aynı kullanıcı) içindeki kayıtları sabahtan akşama sıraya koyarak
 * günlük 8 saatlik (480 dk) kotaya göre her satırın normal ve fazla mesai saatini hesaplar.
 * Böylece tablo satırları ile üstteki Özet Kartları (`sumHours`) %100 aynı sonucu verir.
 */
function buildRowBreakdowns(records) {
  // Günlük 8 saatlik normal çalışma hakkını dakikaya çeviriyoruz (8 * 60 = 480 dakika)
  const maxRegularMins = WORK_HOURS_PER_DAY * 60;
  // ES6 `Map` veri yapısı: Kayıtları "kullanıcıID_tarih" etiketine göre gruplamak için kullanıyoruz
  const groups = new Map();

  for (const record of records) {
    // Kayıt boşsa veya henüz çıkış yapılmamışsa (`clockOut === null`) mesai hesabına katmadan atla
    if (!record || !record.clockIn || record.clockOut === null) continue;
    // Kaydın gününü al (date alanı yoksa clockIn metninin ilk 10 karakterini yani YYYY-MM-DD kes)
    const dateKey = record.date || record.clockIn.slice(0, 10);
    // [TEMPLATE LITERAL]: Admin tablosunda farklı çalışanlar karışmasın diye `userId_tarih` anahtarı üretiyoruz
    const groupKey = `${record.userId ?? 'u'}_${dateKey}`;
    // Bu kişi ve gün için henüz liste açılmadıysa boş bir dizi `[]` oluştur
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    // Kaydı o günün grubuna ekle
    groups.get(groupKey).push(record);
  }

  // Her kaydın kendi `record.id` numarasının karşısına hesap sonucunu yazacağımız Map
  const breakdowns = new Map();

  for (const dayRecords of groups.values()) {
    // [SPREAD OPERATOR `...` ve ARRAY.SORT]:
    // Orijinal diziyi bozmamak için `[...dayRecords]` ile kopyalayıp giriş saatine göre eskiden yeniye sıralıyoruz
    const sorted = [...dayRecords].sort(
      (a, b) => new Date(a.clockIn).getTime() - new Date(b.clockIn).getTime(),
    );
    // O gün 480 dakikalık normal mesai kotasının kaç dakikasını kullandığımızı takip eden sayaç
    let usedRegularMins = 0;

    for (const record of sorted) {
      // Bu vardiyada giriş ile çıkış arasında kaç dakika çalışılmış?
      const mins = diffInMinutes(record.clockIn, record.clockOut);
      // Günlük 480 dakikadan geriye ne kadar normal mesai hakkı kalmış?
      const remainingQuota = Math.max(0, maxRegularMins - usedRegularMins);
      // Çalışılan sürenin kalan hakka sığan kısmı "Normal Mesai" olur
      const regularMins = Math.min(mins, remainingQuota);
      // Normal hakkı aşıp dışarı taşan kısım ise "Fazla Mesai" olur
      const overtimeMins = Math.max(0, mins - regularMins);
      // Kullanılan normal dakikayı sayaca ekle (aynı gün ikinci bir kayıt varsa kalan hak üzerinden hesaplansın)
      usedRegularMins += regularMins;

      // [OBJECT DESTRUCTURING]: `calcDailyHours` sonucunun içinden sadece `night` (gece saati) alanını çekiyoruz
      const { night } = calcDailyHours(record);
      // Sonuçları dakikadan saate çevirip bu satırın `record.id` numarasıyla kaydediyoruz
      breakdowns.set(record.id, {
        regular: minutesToHours(regularMins),
        overtime: minutesToHours(overtimeMins),
        night,
      });
    }
  }

  return breakdowns;
}

// ============================================================================
// [DEFAULT EXPORT - Varsayılan Dışa Aktarma]:
// `export default` kullandığımız için başka sayfalar bu bileşeni süslü parantez OLMADAN
// `import AttendanceTable from '...'` şeklinde içeri aktarır.
//
// [PROPS, DESTRUCTURING VE DEFAULT PROPS (Varsayılan Prop Değerleri)]:
// Üst sayfadan (EmployeeDashboard, MyRecords veya Admin AttendanceReport) gelen `props` paketini
// parametre içinde `{ records = [], readOnly = true, onEdit, onDelete }` diyerek açıyoruz:
// - `records = []`    : Gösterilecek kayıt dizisi (verilmezse varsayılan boş dizi `[]` olur, hata vermez).
// - `readOnly = true` : Salt-okunur mod (verilmezse varsayılan `true` olur; Düzenle/Sil gizlenir).
// - `onEdit`          : Yönetici "Düzenle"ye tıkladığında üst sayfaya haber veren callback fonksiyon prop'u.
// - `onDelete`        : Yönetici "Sil"e tıkladığında üst sayfaya haber veren callback fonksiyon prop'u.
//
// Not: Bu bileşenin içinde hiç `useState` YOKTUR (Stateless / Presentational Component).
// Veriyi tamamen üst bileşenden `props` yoluyla alır ve sadece ekrana çizer.
// ============================================================================
export default function AttendanceTable({
  records = [],
  readOnly = true,
  onEdit,
  onDelete,
}) {
  // [EARLY RETURN / BOŞ DURUM KONTROLÜ]:
  // Eğer kayıt listesi boşsa tablo başlıklarını çizmek yerine kullanıcı dostu bir boş durum mesajı döndürür.
  if (!Array.isArray(records) || records.length === 0) {
    return (
      <div className="attendance-table-container">
        <div className="attendance-table__empty">Henüz gösterilecek bir devam kaydı bulunmuyor.</div>
      </div>
    );
  }

  // Tablo çizilmeden hemen önce kayıtların normal/fazla mesai/gece saatlerini hesaplatıyoruz
  const rowBreakdowns = buildRowBreakdowns(records);

  // [JSX RETURN]: HTML'e benzeyen ama içinde `{ }` ile JavaScript yazabildiğimiz React görünüm çıktısı
  return (
    <div className="attendance-table-container">
      <table className="attendance-table">
        <thead>
          <tr>
            <th>Tarih</th>
            <th>Giriş</th>
            <th>Çıkış</th>
            <th>Toplam Süre</th>
            <th>Normal</th>
            <th>Fazla Mesai</th>
            <th>Gece</th>
            <th>Not</th>
            {/* [CONDITIONAL RENDERING - Mantıksal VE `&&` ile Koşullu Gösterim]:
                `!readOnly` doğruysa (yani yönetici ekranındaysak) "İşlemler" sütun başlığını çizer;
                çalışan ekranında `readOnly` true olduğu için bu sütun hiç çizilmez. */}
            {!readOnly && <th>İşlemler</th>}
          </tr>
        </thead>
        <tbody>
          {/* [LIST RENDERING (.map) VE KEY PROP KULLANIMI]:
              React'te bir diziyi ekrana basmak için `.map()` kullanılır.
              Her `<tr>` satırına benzersiz `key={record.id}` vermek ZORUNLUDUR; çünkü React Virtual DOM
              bir kayıt değiştiğinde tüm tabloyu silip baştan çizmek yerine bu `key` sayesinde sadece o satırı günceller. */}
          {records.map((record) => {
            // Çıkış saati `null` ise çalışan hâlâ içeride çalışıyor demektir
            const isOpen = record.clockOut === null;
            const daily = isOpen
              ? { regular: 0, overtime: 0, night: 0 }
              : rowBreakdowns.get(record.id) || { regular: 0, overtime: 0, night: 0 };
            const durationMins = isOpen ? 0 : diffInMinutes(record.clockIn, record.clockOut);
            return (
              <tr key={record.id}>
                <td><strong>{record.date}</strong></td>
                <td>{formatTimeOnly(record.clockIn)}</td>
                <td>
                  {/* [CONDITIONAL RENDERING - Ternary Operatörü `koşul ? doğruysa : yanlışsa`]:
                      Kayıt açıksa yeşil "Devam Ediyor" rozeti, kapalıysa çıkış saatini gösterir. */}
                  {isOpen ? (
                    <span className="attendance-tag attendance-tag--active">Devam Ediyor</span>
                  ) : (
                    formatTimeOnly(record.clockOut)
                  )}
                </td>
                <td>{isOpen ? '-' : formatDuration(durationMins)}</td>
                <td>{isOpen ? '-' : `${daily.regular}s`}</td>
                <td>
                  {/* Fazla mesai 0'dan büyükse sarı `+Xs` rozeti göster, değilse `-` göster */}
                  {daily.overtime > 0 ? (
                    <span className="attendance-tag attendance-tag--overtime">+{daily.overtime}s</span>
                  ) : (
                    '-'
                  )}
                </td>
                <td>
                  {/* Gece çalışması 0'dan büyükse gece rozeti göster, değilse `-` göster */}
                  {daily.night > 0 ? (
                    <span className="attendance-tag attendance-tag--night">{daily.night}s</span>
                  ) : (
                    '-'
                  )}
                </td>
                <td>{record.note || '-'}</td>
                {/* [CONDITIONAL RENDERING & CALLBACK PROPS]:
                    Yönetici ekranındaysak Düzenle ve Sil butonlarını göster.
                    `onClick={() => onEdit(record)}` ile tıklanan satırın verisini üst bileşene geri göndeririz (Child -> Parent iletişimi). */}
                {!readOnly && (
                  <td>
                    <div className="attendance-table__actions">
                      {onEdit && (
                        <button
                          type="button"
                          className="btn btn--ghost"
                          onClick={() => onEdit(record)}
                        >
                          Düzenle
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          className="btn btn--danger"
                          onClick={() => onDelete(record)}
                        >
                          Sil
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
