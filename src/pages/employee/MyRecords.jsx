// Sahip: Öğrenci 2 ////KARYA/////
// Çalışanın kendi geçmiş devam/mesai kayıtlarını filtreleme ve listeleme sayfası

/* ============================================================================
   1) BU DOSYA NEDEN GEREKLİ?
      Çalışanın geçmişteki tüm giriş-çıkış kayıtlarını tarih aralığı seçerek süzmesi,
      toplam mesaisini ve hangi hafta içi iş günlerinde işe gelmediğini (devamsızlık)
      görebilmesi için bu sayfa (`/employee/records`) gereklidir.

   2) İÇİNDE NE VAR?
      - Başlangıç ve Bitiş tarihi seçilen kontrollü form (`from`, `to` state'leri),
      - "Filtrele", "Temizle" ve tek tıkla çalışan "Bu Hafta" / "Bu Ay" butonları,
      - Toplam Çalışma, Normal Mesai, Fazla Mesai, Gece Vardiyası ve Devamsızlık özet kartları,
      - Devamsız günlerin tarihlerini gösteren kırmızı uyarı şeridi ve `AttendanceTable` tablosu var.

   3) HANGİ PROBLEMİ ÇÖZÜYOR?
      - Ters tarih girilmesi (bitiş < başlangıç) gibi kullanıcı hatalarını `isValidDate` ve `isBefore`
        ile yakalayıp hatalı API isteği atılmasını önlüyor.
      - Hafta sonlarını ve gelecekteki günleri otomatik eleyerek gerçek devamsız iş günlerini buluyor.

   📚 BU DOSYADA KULLANDIĞIMIZ REACT & JS DERSİ KAVRAMLARI (Hoca Sorarsa):
      - Controlled Components (Kontrollü Form Inputları): `<input value={from} onChange={...} />` ile form verisini React state'inde tutma.
      - Form Event Handling (`onSubmit` & `e.preventDefault()`): Sayfa yenilenmeden SPA mantığıyla filtreleme.
      - State (`useState`)          : `loading`, `records`, `from`, `to` olmak üzere 4 adet state.
      - Effect & Callback Hooks     : `useEffect` (ilk yükleme) ve `useCallback` (`fetchRecords`).
      - Component & Props Kullanımı : Filtrelenen `records` dizisini `AttendanceTable` bileşenine `props` olarak geçme.
      - Conditional Rendering (`&&` ve `? :`): Tarih seçiliyse 5. kartı (Devamsızlık) ve devamsızlık varsa kırmızı uyarı şeridini çizme.
   ============================================================================ */

// [NAMED IMPORT]: Tarih doğrulama fonksiyonlarımızı, React Hook'larını, Context'leri ve hesap motorumuzu alıyoruz
import { isValidDate, isBefore } from '../../utils/validators';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';
import { getByUser } from '../../services/attendanceService';

// [DEFAULT IMPORT]: Süslü parantez yok; ortak tablo bileşenimizi içeri aktarıyoruz
import AttendanceTable from '../../components/attendance/AttendanceTable';

import { sumHours, getAbsentDays } from '../../utils/timeCalculations';
import { toDateStr } from '../../utils/dateUtils';
import './EmployeePages.css';

// [DEFAULT EXPORT - Kayıtlarım Sayfası Bileşeni]:
export default function MyRecords() {
  // [CONTEXT HOOKS]: Oturumdaki çalışanı (`user.id`) ve bildirim (`showAlert`) fonksiyonunu çekiyoruz
  const { user } = useAuth();
  const { showAlert } = useAlert();

  // ==========================================================================
  // [STATE TANIMLARI - useState]:
  // `from` ve `to` state'leri aşağıdaki `<input type="date">` kutularına doğrudan bağlıdır (Controlled Input).
  // ==========================================================================
  const [loading, setLoading] = useState(true); // Yükleniyor durumu
  const [records, setRecords] = useState([]);   // Tabloda ve özet kartlarında gösterilen kayıt listesi
  const [from, setFrom] = useState('');         // Başlangıç tarihi input değeri ("YYYY-MM-DD")
  const [to, setTo] = useState('');             // Bitiş tarihi input değeri ("YYYY-MM-DD")

  // [USECALLBACK + CRUD -> READ (Filtreli Kayıt Okuma)]:
  // `attendanceService.getByUser` aracılığıyla `GET /attendance?userId=...&date_gte=...&date_lte=...` isteği atar
  const fetchRecords = useCallback(
    async (filterParams = {}) => {
      if (!user?.id) return;
      try {
        setLoading(true);
        const data = await getByUser(user.id, filterParams);
        setRecords(data || []);
      } catch (err) {
        showAlert(err.message || 'Kayıtlar yüklenirken bir hata oluştu', 'error');
      } finally {
        setLoading(false);
      }
    },
    [user, showAlert]
  );

  // [USEEFFECT]: Sayfa ilk açıldığında hiçbir tarih sınırı olmadan çalışanın tüm kayıtlarını getirir
  useEffect(() => {
    let ignore = false;
    async function init() {
      if (!user?.id) return;
      try {
        const data = await getByUser(user.id);
        if (!ignore) setRecords(data || []);
      } catch (err) {
        if (!ignore) showAlert(err.message || 'Kayıtlar yüklenirken bir hata oluştu', 'error');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [user, showAlert]);

  // [FORM SUBMIT HANDLER]: "Filtrele" butonuna basıldığında çalışır
  const handleFilter = (e) => {
    // `e.preventDefault()` ÇOK ÖNEMLİ: HTML formunun sayfayı yenileyip React state'ini sıfırlamasını engeller!
    e?.preventDefault();

    // Doğrulama 1 & 2: Girilen tarihler takvimde var olan geçerli birer gün mü?
    if (from && !isValidDate(from)) {
      showAlert('Geçerli bir başlangıç tarihi girin', 'warning');
      return;
    }
    if (to && !isValidDate(to)) {
      showAlert('Geçerli bir bitiş tarihi girin', 'warning');
      return;
    }
    // Doğrulama 3: Bitiş tarihi başlangıç tarihinden önce mi girilmiş? (Ters tarih kontrolü -> sarı Toast uyarısı)
    if (from && to && isBefore(`${to}T00:00:00`, `${from}T00:00:00`)) {
      showAlert('Başlangıç tarihi bitiş tarihinden büyük olamaz', 'warning');
      return;
    }
    // Doğrulamalar geçtiyse seçili tarih aralığındaki kayıtları sunucudan getir
    fetchRecords({ from: from || undefined, to: to || undefined });
  };

  // "Temizle" butonu: Input state'lerini sıfırlar ve tüm kayıtları yeniden yükler
  const handleReset = () => {
    setFrom('');
    setTo('');
    fetchRecords();
  };

  // Hızlı Filtre 1 – "Bu Hafta": Haftanın Pazartesi gününü bulup Pazartesi -> Bugün aralığını filtreler
  // (JS `getDay()` Pazar'ı 0 verdiği için Pazar günü -6, diğer günlerde `1 - day` ile Pazartesi'ye ulaşılır)
  const setThisWeek = () => {
    const now = new Date();
    const day = now.getDay(); // 0: Pazar, 1: Pazartesi
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);

    const fromDate = toDateStr(monday);
    const toDate = toDateStr(now);
    setFrom(fromDate);
    setTo(toDate);
    fetchRecords({ from: fromDate, to: toDate });
  };

  // Hızlı Filtre 2 – "Bu Ay": İçinde bulunulan ayın 1. gününden (`new Date(yıl, ay, 1)`) bugüne kadar filtreler
  const setThisMonth = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const fromDate = toDateStr(firstDay);
    const toDate = toDateStr(now);
    setFrom(fromDate);
    setTo(toDate);
    fetchRecords({ from: fromDate, to: toDate });
  };

  // [SAF JS HESAPLAMA MOTORU ÇAĞRILARI]:
  // Ekrandaki kayıtlardan toplam/normal/fazla mesai/gece saatlerini ve (aralık seçiliyse) devamsız iş günlerini üretir
  const summary = sumHours(records);
  const absentDays = from && to ? getAbsentDays(records, from, to) : [];

  return (
    <section className="page">
      <header className="emp-page__header">
        <h1>Devam ve Mesai Kayıtlarım</h1>
        <p className="muted">Geçmiş çalışma sürelerinizi, fazla mesailerinizi ve devam durumunuzu inceleyin.</p>
      </header>

      {/* FİLTRELEME ALANI: [CONTROLLED COMPONENT (Kontrollü Form)]
          `value={from}` ile input'un değeri state'ten okunur, `onChange` ile her seçimde state güncellenir. */}
      <div className="card emp-filter">
        <form onSubmit={handleFilter} className="emp-filter__form">
          <div>
            <label htmlFor="filter-from" className="muted emp-filter__label">
              Başlangıç Tarihi
            </label>
            <input
              id="filter-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-to" className="muted emp-filter__label">
              Bitiş Tarihi
            </label>
            <input
              id="filter-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          <div className="emp-filter__actions">
            <button type="submit" className="btn">
              Filtrele
            </button>
            <button type="button" className="btn btn--ghost" onClick={handleReset}>
              Temizle
            </button>
          </div>

          <div className="emp-filter__quick">
            <button type="button" className="btn btn--ghost" onClick={setThisWeek}>
              Bu Hafta
            </button>
            <button type="button" className="btn btn--ghost" onClick={setThisMonth}>
              Bu Ay
            </button>
          </div>
        </form>
      </div>

      {/* ÖZET KARTLARI: `summary` nesnesinden gelen saat verilerini kartlara basar */}
      <div className="emp-stats">
        <div className="card emp-stat">
          <div className="muted emp-stat__label">Toplam Çalışma</div>
          <div className="emp-stat__value">{summary.total} saat</div>
        </div>

        <div className="card emp-stat">
          <div className="muted emp-stat__label">Normal Mesai</div>
          <div className="emp-stat__value">{summary.regular} saat</div>
        </div>

        <div className="card emp-stat">
          <div className="muted emp-stat__label">Fazla Mesai</div>
          <div className={summary.overtime > 0 ? 'emp-stat__value emp-stat__value--warning' : 'emp-stat__value'}>
            {summary.overtime > 0 ? `+${summary.overtime} saat` : '0 saat'}
          </div>
        </div>

        <div className="card emp-stat">
          <div className="muted emp-stat__label">Gece Vardiyası</div>
          <div className={summary.night > 0 ? 'emp-stat__value emp-stat__value--night' : 'emp-stat__value'}>
            {summary.night} saat
          </div>
        </div>

        {/* [CONDITIONAL RENDERING (`&&`)]: Yalnızca başlangıç ve bitiş tarihi seçildiğinde 5. kart olan Devamsızlık kartı görünür */}
        {from && to && (
          <div className="card emp-stat">
            <div className="muted emp-stat__label">Devamsızlık</div>
            <div
              className={
                absentDays.length > 0
                  ? 'emp-stat__value emp-stat__value--danger'
                  : 'emp-stat__value emp-stat__value--ok'
              }
            >
              {absentDays.length} gün
            </div>
          </div>
        )}
      </div>

      {/* [WARNING MECHANISM - Rubrik Madde 4]: Devamsız iş günü varsa kırmızı uyarı şeridinde tarihleri listeler */}
      {absentDays.length > 0 && (
        <div className="emp-alert emp-alert--danger">
          <strong>Dikkat:</strong> Seçilen aralıkta kaydınız bulunmayan çalışma günleri: {absentDays.join(', ')}
        </div>
      )}

      {/* [COMPONENT & PROPS KULLANIMI - Rubrik Madde 7]:
          Yükleme bittiğinde `AttendanceTable` alt bileşenine `records` ve `readOnly={true}` prop'larını aktarır */}
      {loading ? (
        <p className="muted">Kayıtlar yükleniyor...</p>
      ) : (
        <AttendanceTable records={records} readOnly={true} />
      )}
    </section>
  );
}
