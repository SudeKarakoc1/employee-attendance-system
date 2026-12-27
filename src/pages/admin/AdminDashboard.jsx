// Sahip: Öğrenci 3
// Yönetici paneli: tarih aralığına göre özet kartlar, günlük çalışma trendi ve hızlı erişim
// React hook'ları, yönlendirme linki, servis katmanı, uyarı context'i, sabitler, tarih/süre yardımcıları ve özet kart bileşeni.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as userService from '../../services/userService';
import * as attendanceService from '../../services/attendanceService';
import { useAlert } from '../../context/AlertContext';
import { ROLES, ROUTES } from '../../utils/constants';
import { toDateStr } from '../../utils/dateUtils';
import { isValidDate, isBefore } from '../../utils/validators';
import { getWorkingDays, getAbsentDays, sumHours } from '../../utils/timeCalculations';
import StatSummaryCard from '../../components/ui/StatSummaryCard';
import './AdminDashboard.css';

// Günlük çalışma trendinde gösterilecek en fazla iş günü sayısı.
const TREND_LIMIT = 31;

// Saat değerini her zaman 2 ondalıklı metne çevirir (geçersizse 0.00).
const formatHours = (h) => (Number(h) || 0).toFixed(2);

// Oranı tam sayı yüzdeye çevirir; null ise "-".
const formatRate = (rate) => (rate === null ? '-' : `%${Math.round(rate * 100)}`);

// Varsayılan başlangıç tarihi: içinde bulunulan ayın ilk günü (YYYY-MM-DD).
function firstDayOfMonth() {
  const now = new Date();
  return toDateStr(new Date(now.getFullYear(), now.getMonth(), 1));
}

// Çalışanları, seçili aralık kayıtlarını ve bugünün kayıtlarını paralel çeker; özet ve trend verisini hesaplar.
async function fetchDashboard(from, to) {
  // Bugünün YYYY-MM-DD tarihi; hem bugünkü giriş sorgusu hem gelecek gün filtresi için kullanılır.
  const todayStr = toDateStr();
  // Tüm kullanıcılar, seçili aralık kayıtları ve bugünün kayıtları bekleme süresini azaltmak için paralel çekilir.
  const [users, records, todayRecords] = await Promise.all([
    userService.getAll(),
    attendanceService.getAll({ from, to }),
    attendanceService.getAll({ from: todayStr, to: todayStr }),
  ]);

  // Raporlar yalnızca employee rolünü kapsar; hızlı üyelik kontrolü için kimlikler Set içinde tutulur.
  const employees = users.filter((u) => u.role === ROLES.EMPLOYEE);
  const employeeIds = new Set(employees.map((e) => Number(e.id)));
  const employeeRecords = records.filter((r) => employeeIds.has(Number(r.userId)));
  const todayEmployeeRecords = todayRecords.filter((r) => employeeIds.has(Number(r.userId)));

  // Seçili aralıktaki çalışan kayıtlarını sayısal userId'ye göre grupla.
  const byUser = new Map();
  for (const record of employeeRecords) {
    const key = Number(record.userId);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push(record);
  }

  // Beklenen iş günleri: aralıktaki iş günlerinden bugüne kadar olanlar (gelecek günler sayılmaz).
  const workingDays = getWorkingDays(from, to).filter((d) => d <= todayStr);
  const expectedDays = workingDays.length;

  // AttendanceReport ile tutarlı olacak şekilde çalışan bazında hesaplayıp topla.
  const totals = employees.reduce(
    (acc, emp) => {
      const userRecords = byUser.get(Number(emp.id)) ?? [];
      const absentDays = getAbsentDays(userRecords, from, to);
      const attendedDays = Math.max(0, expectedDays - absentDays.length);
      const hours = sumHours(userRecords);
      return {
        attended: acc.attended + attendedDays,
        expected: acc.expected + expectedDays,
        hours: acc.hours + hours.total,
        overtime: acc.overtime + hours.overtime,
      };
    },
    { attended: 0, expected: 0, hours: 0, overtime: 0 },
  );

  // Beklenen gün toplamı 0 ise sıfıra bölünmeyi önlemek için ortalama oran null bırakılır.
  const averageRate = totals.expected > 0 ? totals.attended / totals.expected : null;
  // Seçili aralıkta henüz çıkış yapılmamış (clockOut === null) açık kayıt sayısı.
  const openCount = employeeRecords.filter((r) => r.clockOut === null).length;
  // Bugün birden fazla giriş yapan çalışanı tek saymak için Set ile benzersiz kişi sayısı hesaplanır.
  const todayCount = new Set(todayEmployeeRecords.map((r) => Number(r.userId))).size;

  // Günlük çalışma trendi: çalışan kayıtlarını tarih bazında grupla.
  const byDate = new Map();
  for (const record of employeeRecords) {
    const dateKey = record.date || (record.clockIn && record.clockIn.slice(0, 10));
    if (!dateKey) continue;
    if (!byDate.has(dateKey)) byDate.set(dateKey, []);
    byDate.get(dateKey).push(record);
  }

  // Her iş günü için o günün toplam çalışma saatini ve benzersiz çalışan sayısını çıkarır.
  const allTrend = workingDays.map((date) => {
    const list = byDate.get(date) ?? [];
    return {
      date,
      hours: sumHours(list).total,
      people: new Set(list.map((r) => Number(r.userId))).size,
    };
  });

  // İş günü sayısı TREND_LIMIT'i aşarsa yalnızca en güncel 31 iş günü alınır.
  const trendTruncated = allTrend.length > TREND_LIMIT;
  const trend = trendTruncated ? allTrend.slice(-TREND_LIMIT) : allTrend;
  // Çubuk genişliklerini oransal (%0–100) ölçeklemek için trenddeki en yüksek günlük saat bulunur.
  const maxHours = Math.max(0, ...trend.map((t) => t.hours));

  // Sayfanın render için ihtiyaç duyduğu tüm özet ve trend verilerini tek nesnede döndürür.
  return {
    from,
    to,
    todayStr,
    employeeCount: employees.length,
    recordCount: employeeRecords.length,
    todayCount,
    openCount,
    totals,
    averageRate,
    trend,
    trendTruncated,
    maxHours,
  };
}

// Yönetici ana panel sayfası (/admin).
export default function AdminDashboard() {
  // Hata ve doğrulama uyarılarını toast olarak göstermek için merkezi uyarı context'i.
  const { showAlert } = useAlert();

  // Tarih input'larının anlık değerleri (kullanıcı yazarken hemen istek atılmaz).
  const [fromInput, setFromInput] = useState(firstDayOfMonth);
  const [toInput, setToInput] = useState(() => toDateStr());
  // Onaylanmış sorgu aralığı; yalnızca form gönderildiğinde veya yenilemede değişerek veri çekimini tetikler.
  const [query, setQuery] = useState(() => ({
    from: firstDayOfMonth(),
    to: toDateStr(),
  }));
  // Hesaplanmış panel verisi, yüklenme durumu ve olası hata mesajı.
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // query değiştiğinde panel verisini çeker; active bayrağı unmount/race condition sırasında eski cevabın state'i ezmesini önler.
  useEffect(() => {
    let active = true;
    fetchDashboard(query.from, query.to)
      .then((data) => {
        if (!active) return;
        setReport(data);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err.message || 'Yönetici paneli yüklenemedi';
        setError(msg);
        showAlert(msg, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, showAlert]);

  // Tarih filtresi gönderildiğinde geçerlilik ve sıralama kontrolü yapar; uygunsa yeni sorguyu başlatır.
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidDate(fromInput) || !isValidDate(toInput)) {
      showAlert('Geçerli bir başlangıç ve bitiş tarihi girin', 'warning');
      return;
    }
    if (isBefore(toInput, fromInput)) {
      showAlert('Başlangıç tarihi bitiş tarihinden sonra olamaz', 'warning');
      return;
    }
    setLoading(true);
    setError(null);
    setQuery({ from: fromInput, to: toInput });
  };

  // Hata sonrası aynı aralık için yeni nesne referansı ({ ...q }) oluşturarak useEffect'i yeniden tetikler.
  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setQuery((q) => ({ ...q }));
  };

  // Özet kartların alt açıklamasında ve trend başlığında gösterilen dönem metni.
  const period = report ? `${report.from} – ${report.to}` : '';

  // Sayfa arayüzünü (filtreler, durum ekranları, özet kartlar, günlük trend ve hızlı erişim) render eder.
  return (
    <section className="page">
      {/* Sayfa başlığı */}
      <header className="admindash__header">
        <h1>Yönetici Paneli</h1>
      </header>

      {/* Tarih aralığı filtre formu */}
      <form className="admindash__filters" onSubmit={handleSubmit}>
        <div className="form__field">
          <label htmlFor="admindash-from">Başlangıç</label>
          <input
            id="admindash-from"
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
        </div>

        <div className="form__field">
          <label htmlFor="admindash-to">Bitiş</label>
          <input
            id="admindash-to"
            type="date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
          />
        </div>

        <button type="submit" className="btn" disabled={loading}>
          Raporu getir
        </button>
      </form>

      {/* Yükleniyor, hata (tekrar dene) ve boş çalışan durumları */}
      {loading && <p className="muted">Yükleniyor…</p>}

      {!loading && error && (
        <div className="card admindash__error">
          <p>{error}</p>
          <button type="button" className="btn btn--ghost" onClick={handleRetry}>
            Tekrar dene
          </button>
        </div>
      )}

      {!loading && !error && report && report.employeeCount === 0 && (
        <p className="muted">Kayıtlı çalışan yok.</p>
      )}

      {/* Veri yüklendiyse 6 özet KPI kartı ve günlük çalışma trend grafiği gösterilir. */}
      {!loading && !error && report && report.employeeCount > 0 && (
        <>
          <div className="admindash__stats">
            <StatSummaryCard title="Toplam çalışan" value={report.employeeCount} />
            <StatSummaryCard
              title="Bugün giriş yapan"
              value={`${report.todayCount} / ${report.employeeCount}`}
              hint={report.todayStr}
            />
            <StatSummaryCard title="Açık kayıt" value={report.openCount} hint={period} />
            <StatSummaryCard
              title="Toplam çalışma saati"
              value={`${formatHours(report.totals.hours)} saat`}
              hint={period}
            />
            <StatSummaryCard
              title="Fazla mesai"
              value={`${formatHours(report.totals.overtime)} saat`}
              hint={period}
            />
            <StatSummaryCard
              title="Ortalama devam oranı"
              value={formatRate(report.averageRate)}
              hint={period}
            />
          </div>

          {/* Kütüphanesiz saf CSS yatay çubuk grafiği; en yüksek güne göre % genişlik hesaplanır. */}
          <div className="card admindash__trend">
            <h2>Günlük çalışma trendi</h2>
            {report.recordCount === 0 ? (
              <p className="muted">Seçilen aralıkta ({period}) hiç devam kaydı yok.</p>
            ) : (
              <>
                <ul className="admindash__trend-list">
                  {report.trend.map((item) => {
                    // Çubuğun yüzde genişliği; maxHours 0 ise sıfıra bölünmeyi önlemek için 0 döner.
                    const widthPct =
                      report.maxHours > 0 ? (item.hours / report.maxHours) * 100 : 0;
                    return (
                      <li key={item.date} className="admindash__trend-row">
                        <span className="admindash__trend-date">{item.date}</span>
                        <div className="admindash__bar-track">
                          <div className="admindash__bar" style={{ width: `${widthPct}%` }} />
                        </div>
                        <span className="admindash__trend-hours">
                          {formatHours(item.hours)} saat
                        </span>
                        <span className="admindash__trend-people">{item.people} kişi</span>
                      </li>
                    );
                  })}
                </ul>
                {/* Aralık 31 iş gününü aştıysa kırpma bilgisi not olarak gösterilir. */}
                {report.trendTruncated && (
                  <p className="muted admindash__note">Son 31 iş günü gösteriliyor.</p>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* Diğer yönetici sayfalarına ROUTES sabitleri üzerinden hızlı geçiş bağlantıları */}
      <div className="card admindash__quick">
        <h2>Hızlı erişim</h2>
        <div className="admindash__links">
          <Link to={ROUTES.MANAGE_EMPLOYEES} className="btn btn--ghost">
            Çalışanlar
          </Link>
          <Link to={ROUTES.PAYROLL} className="btn btn--ghost">
            Bordro
          </Link>
          <Link to={ROUTES.ATTENDANCE_REPORT} className="btn btn--ghost">
            Devam Raporu
          </Link>
        </div>
      </div>
    </section>
  );
}
