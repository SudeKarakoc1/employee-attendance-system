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
      <header style={{ marginBottom: '1.5rem' }}>
        <h1>Devam ve Mesai Kayıtlarım</h1>
        <p className="muted">Geçmiş çalışma sürelerinizi, fazla mesailerinizi ve devam durumunuzu inceleyin.</p>
      </header>

      {/* FİLTRELEME ALANI */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <form onSubmit={handleFilter} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
          <div>
            <label htmlFor="filter-from" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }} className="muted">
              Başlangıç Tarihi
            </label>
            <input
              id="filter-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              style={{ padding: '0.5rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)' }}
            />
          </div>

          <div>
            <label htmlFor="filter-to" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }} className="muted">
              Bitiş Tarihi
            </label>
            <input
              id="filter-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              style={{ padding: '0.5rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn" style={{ padding: '0.5rem 1rem' }}>
              Filtrele
            </button>
            <button type="button" className="btn btn--ghost" onClick={handleReset} style={{ padding: '0.5rem 1rem' }}>
              Temizle
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
            <button type="button" className="btn btn--ghost" onClick={setThisWeek} style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}>
              Bu Hafta
            </button>
            <button type="button" className="btn btn--ghost" onClick={setThisMonth} style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}>
              Bu Ay
            </button>
          </div>
        </form>
      </div>

      {/* ÖZET KARTLARI */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
          <div className="muted" style={{ fontSize: '0.85rem' }}>Toplam Çalışma</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>{summary.total} saat</div>
        </div>

        <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
          <div className="muted" style={{ fontSize: '0.85rem' }}>Normal Mesai</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>{summary.regular} saat</div>
        </div>

        <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
          <div className="muted" style={{ fontSize: '0.85rem' }}>Fazla Mesai</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', color: summary.overtime > 0 ? 'var(--color-warning)' : 'inherit' }}>
            {summary.overtime > 0 ? `+${summary.overtime} saat` : '0 saat'}
          </div>
        </div>

        <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
          <div className="muted" style={{ fontSize: '0.85rem' }}>Gece Vardiyası</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', color: summary.night > 0 ? '#5b21b6' : 'inherit' }}>
            {summary.night} saat
          </div>
        </div>

        {from && to && (
          <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
            <div className="muted" style={{ fontSize: '0.85rem' }}>Devamsızlık</div>
            <div
              style={{
                fontSize: '1.5rem',
                fontWeight: 700,
                marginTop: '0.25rem',
                color: absentDays.length > 0 ? 'var(--color-danger)' : 'var(--color-success)',
              }}
            >
              {absentDays.length} gün
            </div>
          </div>
        )}
      </div>

      {/* DEVAMSIZLIK UYARI ŞERİDİ (Varsa) */}
      {absentDays.length > 0 && (
        <div
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius)',
            marginBottom: '1.5rem',
            fontSize: '0.9rem',
          }}
        >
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