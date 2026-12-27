// Sahip: Öğrenci 2 /KARYA/
// Çalışan Ana Paneli: Clock in/out kartı + bugünkü özet + son hareketler

/* ============================================================================
   1) BU DOSYA NEDEN GEREKLİ?
      Çalışan giriş yaptığında karşılaştığı ana sayfa (`/employee`) burasıdır.
      Alt bileşenleri (`ClockInOutCard` ve `AttendanceTable`) bir araya toplayan,
      veritabanından veriyi çekip alt bileşenlere `props` olarak dağıtan üst (Parent) bileşendir.

   2) İÇİNDE NE VAR?
      - Çalışanın adını, iş unvanını ve saatlik ücretini gösteren üst başlık,
      - 16 saati aşmış unutulmuş bir açık kayıt varsa çıkan sarı uyarı kutusu (`role="alert"`),
      - Sol tarafta `ClockInOutCard` bileşeni, sağ tarafta `Bugünkü Özet` kartı,
      - Alt tarafta son 5 günün hareketlerini gösteren `AttendanceTable` bileşeni var.

   3) HANGİ PROBLEMİ ÇÖZÜYOR?
      - Veriyi tek merkezden (`Promise.all`) çekip hem Giriş/Çıkış kartını hem Özet kartını
        hem de Tabloyu aynı anda besliyor; giriş veya çıkış yapıldığı anda tüm ekran senkron yenileniyor.
      - Gece vardiyasını (22:00-06:00) yanlışlıkla "unutulmuş kayıt" sanmamak için gün değişimine değil,
        tam 16 saatlik süre farkına bakarak güvenli kilit uyguluyor.

   📚 BU DOSYADA KULLANDIĞIMIZ REACT & JS DERSİ KAVRAMLARI (Hoca Sorarsa):
      - Named Import (`{ useState, useEffect, useCallback }`) FARKI Default Import (`ClockInOutCard`).
      - Parent -> Child Props Aktarımı : Alt bileşenlere veri ve fonksiyon (`openRecord`, `onSuccess`, `readOnly`) yollama.
      - State (`useState`)             : `loading`, `openRecord`, `records`, `now` olmak üzere 4 farklı state.
      - Side Effect (`useEffect`)      : Sayfa ilk açıldığında (mount) API'den veri çekme + 1 dakikalık saat güncelleme.
      - Memoization (`useCallback`)    : Alt bileşene prop olarak verilen `loadDashboardData` fonksiyonunu hafızada sabitleme.
      - Context Hooks                  : `useAuth()` ve `useAlert()`.
      - Vanilla JS (ES6+)              : `Promise.all`, `Array.filter`, `Array.map`, `new Set(...)`, Spread `...`, Optional Chaining `?.`.
   ============================================================================ */

// [NAMED IMPORT]: Süslü parantez `{ }` var çünkü `react` paketinden birden çok Hook seçip alıyoruz
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';
import { getByUser, getOpenRecord } from '../../services/attendanceService';

// [DEFAULT IMPORT]: Süslü parantez YOK! Çünkü `ClockInOutCard.jsx` ve `AttendanceTable.jsx` dosyaları
// dışarıya `export default` ile tek bir ana bileşen çıkarıyor.
import ClockInOutCard from '../../components/attendance/ClockInOutCard';
import AttendanceTable from '../../components/attendance/AttendanceTable';

// [NAMED IMPORT]: Saf JS yardımcı (`utils/`) dosyalarımızdan tarih, mesai toplama ve 16 saat sabitini alıyoruz
import { toDateStr } from '../../utils/dateUtils';
import { sumHours } from '../../utils/timeCalculations';
import { STALE_OPEN_RECORD_HOURS } from '../../utils/constants';
import './EmployeePages.css';

// [DEFAULT EXPORT - Sayfa Bileşeni (Parent / Container Component)]:
// AppRoutes.jsx dosyası `/employee` adresine girildiğinde bu bileşeni ekrana çizer.
export default function EmployeeDashboard() {
  // [CUSTOM HOOK - Context API]: Giriş yapmış çalışanın bilgilerini (`id`, `name`, `position`, `hourlyRate`) alır
  const { user } = useAuth();
  const { showAlert } = useAlert();

  // ==========================================================================
  // [STATE TANIMLARI - useState]:
  // State değiştiğinde React bu sayfayı ve içindeki alt bileşenleri otomatik yeniden çizer (re-render).
  // ==========================================================================
  const [loading, setLoading] = useState(true);       // 1. State: Veriler sunucudan gelene kadar "Yükleniyor..." göstermek için
  const [openRecord, setOpenRecord] = useState(null); // 2. State: Açık mesai kaydı (varsa nesne, yoksa `null`) -> ClockInOutCard'a prop gider
  const [records, setRecords] = useState([]);         // 3. State: Tüm giriş-çıkış kayıtları dizisi -> Özet kartı ve Tabloyu besler

  // [USECALLBACK HOOK + PROMISE.ALL]:
  // Bu fonksiyonu `ClockInOutCard` alt bileşenine `onSuccess={loadDashboardData}` prop'u olarak veriyoruz.
  // Her render'da fonksiyon yeniden oluşturulmasın diye `useCallback` ile sarmaladık.
  const loadDashboardData = useCallback(async () => {
    // [OPTIONAL CHAINING `?.`]: `user` null ise hata vermeden güvenle çık
    if (!user?.id) return;
    try {
      // [CRUD -> READ (Paralel Veri Çekme)]:
      // İki ayrı GET isteğini sırayla beklemek yerine `Promise.all` ile aynı anda başlatıp cevabı birlikte alıyoruz
      const [open, all] = await Promise.all([
        getOpenRecord(user.id),
        getByUser(user.id),
      ]);
      setOpenRecord(open);
      setRecords(all || []);
    } catch (err) {
      showAlert(err.message || 'Veriler yüklenirken bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showAlert]);

  // [USEEFFECT - Component Mount (Sayfa İlk Açılışında Veri Çekme) & Cleanup]:
  useEffect(() => {
    // `ignore` kilidi: Veri henüz yoldayken kullanıcı başka sayfaya tıklarsa eski verinin state'e yazılmasını önler
    let ignore = false;
    async function fetchData() {
      if (!user?.id) return;
      try {
        const [open, all] = await Promise.all([
          getOpenRecord(user.id),
          getByUser(user.id),
        ]);
        if (!ignore) {
          setOpenRecord(open);
          setRecords(all || []);
        }
      } catch (err) {
        if (!ignore) showAlert(err.message || 'Veriler yüklenirken bir hata oluştu', 'error');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    fetchData();
    // Cleanup fonksiyonu: Sayfadan çıkılırken çalışır
    return () => {
      ignore = true;
    };
  }, [user, showAlert]);

  // [4. STATE + USEEFFECT ZAMANLAYICI]:
  // Şimdiki zamanı (`now`) dakikada bir günceller; böylece gece yarısı geçildiğinde tarih ve 16 saat kilidi canlı güncellenir
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // [VANILLA JS VERİ TÜRETME - Array.filter & Saf JS Hesaplama]:
  const todayStr = toDateStr(now); // Bugünü "YYYY-MM-DD" formatına çevir
  const todayRecords = records.filter((r) => r.date === todayStr); // Kayıtlardan sadece bugünkileri süz
  const todaySummary = sumHours(todayRecords); // Bugünün toplam, normal, fazla mesai ve gece saatlerini hesapla

  // [16 SAAT UNUTULMUŞ AÇIK KAYIT HESABI]:
  // Milisaniye farkını 3.600.000'e (1 saat = 3.600.000 ms) bölüp 16 saati (`STALE_OPEN_RECORD_HOURS`) aşıp aşmadığına bakar
  const hasStaleOpenRecord = Boolean(
    openRecord &&
      (now.getTime() - new Date(openRecord.clockIn).getTime()) / 3600000 > STALE_OPEN_RECORD_HOURS,
  );

  // [ES6 SET & SPREAD (`...`) İLE SON 5 GÜNÜ FİLTRELEME]:
  // `new Set(...)` aynı güne ait birden çok kaydın tarihini teke düşürür; `.slice(0, 5)` ile son 5 çalışılan günü alırız.
  // Böylece aynı gündeki sabah ve akşam vardiyaları birbirinden kopmadan tabloda birlikte görünür.
  const recentDates = [...new Set(records.map((r) => r.date))].slice(0, 5);
  const recentRecords = records.filter((r) => recentDates.includes(r.date));

  return (
    <section className="page">
      {/* ÜST KARŞILAMA BAŞLIĞI: JSX içinde `{ }` kullanarak kullanıcının adını, unvanını ve saatlik ücretini yazdırıyoruz */}
      <header className="emp-page__header">
        <h1>Hoş Geldiniz, {user?.name || 'Çalışan'}</h1>
        <p className="muted">
          {user?.position || 'Personel'} &bull; Saatlik Ücret: {user?.hourlyRate || 0} TL
        </p>
      </header>

      {/* [CONDITIONAL RENDERING (`loading ? ... : ...`)]: Veri gelene kadar Yükleniyor, gelince ana ekran */}
      {loading ? (
        <p className="muted">Yükleniyor...</p>
      ) : (
        <div className="emp-dash__stack">
          {/* [WARNING MECHANISM - Rubrik Madde 4]: Açık kayıt 16 saati aştıysa ekranda sarı uyarı bandı gösterir */}
          {hasStaleOpenRecord && (
            <div role="alert" className="emp-alert emp-alert--warning">
              <strong>Uyarı:</strong> {openRecord.date} tarihinde başlayan kaydınız{' '}
              {STALE_OPEN_RECORD_HOURS} saatten uzun süredir açık. Kaydın kapatılması ve saat
              düzeltmesi için lütfen yöneticinize başvurun.
            </div>
          )}

          {/* ÜST BÖLÜM: Giriş/Çıkış Kartı ve Bugünkü Özet Kartı */}
          <div className="emp-dash__grid">
            {/* [COMPONENT & PROPS KULLANIMI - Rubrik Madde 7]:
                Parent (EmployeeDashboard) -> Child (ClockInOutCard) bileşenine 3 adet prop aktarıyor! */}
            <ClockInOutCard
              openRecord={openRecord}
              onSuccess={loadDashboardData}
              clockOutDisabled={hasStaleOpenRecord}
            />

            {/* Bugünkü Çalışma Özeti Kartı */}
            <div className="card emp-summary">
              <h3 className="emp-summary__title">Bugünkü Özet ({todayStr})</h3>
              <div className="emp-summary__list">
                <div className="emp-summary__row">
                  <span className="muted">Toplam Çalışma:</span>
                  <strong>{todaySummary.total} saat</strong>
                </div>
                <div className="emp-summary__row">
                  <span className="muted">Normal Mesai:</span>
                  <span>{todaySummary.regular} saat</span>
                </div>
                <div className="emp-summary__row">
                  <span className="muted">Fazla Mesai:</span>
                  <span className={todaySummary.overtime > 0 ? 'emp-overtime--active' : undefined}>
                    {todaySummary.overtime > 0 ? `+${todaySummary.overtime} saat` : '0 saat'}
                  </span>
                </div>
                <div className="emp-summary__row">
                  <span className="muted">Gece Vardiyası:</span>
                  <span>{todaySummary.night > 0 ? `${todaySummary.night} saat` : '0 saat'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ALT BÖLÜM: [COMPONENT & PROPS KULLANIMI - Rubrik Madde 7]:
              `AttendanceTable` alt bileşenine `records` listesini ve `readOnly={true}` güvenlik prop'unu gönderiyoruz */}
          <div>
            <div className="emp-section__header">
              <h2>Son Hareketler</h2>
              <span className="muted emp-section__hint">Son 5 gün listeleniyor</span>
            </div>
            <AttendanceTable records={recentRecords} readOnly={true} />
          </div>
        </div>
      )}
    </section>
  );
}
