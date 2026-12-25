// Sahip: Öğrenci 2 ////KARYA/////
// Çalışanın kendi geçmiş devam/mesai kayıtlarını filtreleme ve listeleme sayfası
import { isValidDate, isBefore } from '../../utils/validators';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';
import { getByUser } from '../../services/attendanceService';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import { sumHours, getAbsentDays } from '../../utils/timeCalculations';
import { toDateStr } from '../../utils/dateUtils';
import './EmployeePages.css';

export default function MyRecords() {
  const { user } = useAuth();
  const { showAlert } = useAlert();

  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // Kayıtları filtreye göre API'den getirme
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

  // İlk açılışta tüm kayıtları getir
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

  // Filtreleme butonuna basıldığında
  const handleFilter = (e) => {
    e?.preventDefault();
    if (from && !isValidDate(from)) {
      showAlert('Geçerli bir başlangıç tarihi girin', 'warning');
      return;
    }
    if (to && !isValidDate(to)) {
      showAlert('Geçerli bir bitiş tarihi girin', 'warning');
      return;
    }
    if (from && to && isBefore(`${to}T00:00:00`, `${from}T00:00:00`)) {
      showAlert('Başlangıç tarihi bitiş tarihinden büyük olamaz', 'warning');
      return;
    }
    fetchRecords({ from: from || undefined, to: to || undefined });
  };

  // Filtreyi temizleme (Tümü)
  const handleReset = () => {
    setFrom('');
    setTo('');
    fetchRecords();
  };

  // Hızlı Filtre: Bu Hafta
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

  // Hızlı Filtre: Bu Ay
  const setThisMonth = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const fromDate = toDateStr(firstDay);
    const toDate = toDateStr(now);
    setFrom(fromDate);
    setTo(toDate);
    fetchRecords({ from: fromDate, to: toDate });
  };

  // Özet saat hesapları
  const summary = sumHours(records);

  // Devamsız gün tespiti (eğer bir tarih aralığı filtrelendiyse)
  const absentDays = from && to ? getAbsentDays(records, from, to) : [];

  return (
    <section className="page">
      <header className="emp-page__header">
        <h1>Devam ve Mesai Kayıtlarım</h1>
        <p className="muted">Geçmiş çalışma sürelerinizi, fazla mesailerinizi ve devam durumunuzu inceleyin.</p>
      </header>

      {/* FİLTRELEME ALANI */}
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

      {/* ÖZET KARTLARI */}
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

      {/* DEVAMSIZLIK UYARI ŞERİDİ (Varsa) */}
      {absentDays.length > 0 && (
        <div className="emp-alert emp-alert--danger">
          <strong>Dikkat:</strong> Seçilen aralıkta kaydınız bulunmayan çalışma günleri: {absentDays.join(', ')}
        </div>
      )}

      {/* TABLO */}
      {loading ? (
        <p className="muted">Kayıtlar yükleniyor...</p>
      ) : (
        <AttendanceTable records={records} readOnly={true} />
      )}
    </section>
  );
}