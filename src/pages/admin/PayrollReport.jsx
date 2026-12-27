// Sahip: Öğrenci 3
// Bordro raporu: tarih aralığına göre çalışan bazında brüt/net özet
// React hook'ları, kullanıcı/devam servisleri, uyarı context'i, sabitler, doğrulama, saf JS bordro motoru ve UI bileşenleri.
import { useEffect, useState } from 'react';
import * as userService from '../../services/userService';
import * as attendanceService from '../../services/attendanceService';
import { useAlert } from '../../context/AlertContext';
import { CURRENCY, ROLES } from '../../utils/constants';
import { toDateStr } from '../../utils/dateUtils';
import { isValidDate, isBefore } from '../../utils/validators';
import { buildPayrollRow } from '../../utils/salaryEngine';
import StatSummaryCard from '../../components/ui/StatSummaryCard';
import ExportButtons from '../../components/admin/ExportButtons';
import './PayrollReport.css';

// Brüt ve net tutarları Türkçe TRY para biçiminde göstermek için biçimlendirici.
const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: CURRENCY,
});

// Saat değerlerini 2 ondalıklı metne çevirir (geçersizse 0.00).
const formatHours = (h) => (Number(h) || 0).toFixed(2);

// Varsayılan başlangıç tarihi: içinde bulunulan ayın ilk günü (YYYY-MM-DD).
function firstDayOfMonth() {
  const now = new Date();
  return toDateStr(new Date(now.getFullYear(), now.getMonth(), 1));
}

// Çalışanları ve seçilen aralıktaki devam kayıtlarını paralel çeker, bordro satırlarını oluşturur.
async function fetchPayroll(from, to) {
  // Kullanıcılar ve tarih aralığındaki devam kayıtları paralel isteklerle çekilir.
  const [users, records] = await Promise.all([
    userService.getAll(),
    attendanceService.getAll({ from, to }),
  ]);

  // Bordro yalnızca employee rolündeki çalışanlar için hesaplanır (admin kapsam dışıdır).
  const employees = users.filter((u) => u.role === ROLES.EMPLOYEE);

  // Devam kayıtlarını sayısal userId'ye göre grupla.
  const byUser = new Map();
  for (const record of records) {
    const key = Number(record.userId);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push(record);
  }

  // Her çalışan için saf JS salaryEngine.buildPayrollRow ile brüt/net bordro satırı üretilir.
  const rows = employees.map((emp) =>
    buildPayrollRow(emp, byUser.get(Number(emp.id)) ?? [], from, to),
  );

  // Seçilen aralıkta çalışanlara ait hiç kayıt olup olmadığını anlamak için kayıt sayısı hesaplanır.
  const employeeIds = new Set(employees.map((e) => Number(e.id)));
  const recordCount = records.filter((r) => employeeIds.has(Number(r.userId))).length;

  // Aralıktaki açık kaydı (clockOut === null) olan çalışan adları.
  const openIds = new Set(
    records.filter((r) => r.clockOut === null).map((r) => Number(r.userId)),
  );
  const openNames = employees
    .filter((e) => openIds.has(Number(e.id)))
    .map((e) => e.name);

  // Alt toplamlar yalnızca satırlardan toplanır; yeniden hesaplama yapılmaz.
  const totals = rows.reduce(
    (acc, row) => ({
      regular: acc.regular + row.regular,
      overtime: acc.overtime + row.overtime,
      night: acc.night + row.night,
      gross: acc.gross + row.gross,
      net: acc.net + row.net,
      absent: acc.absent + row.absentDays.length,
    }),
    { regular: 0, overtime: 0, night: 0, gross: 0, net: 0, absent: 0 },
  );

  // Bordro tablosu, özet kartlar ve uyarı kutusu için hesaplanan tüm verileri döndürür.
  return {
    from,
    to,
    rows,
    totals,
    openNames,
    employeeCount: employees.length,
    recordCount,
  };
}

// Bordro raporu sayfası (/admin/payroll).
export default function PayrollReport() {
  // Hata ve tarih doğrulama uyarıları için merkezi uyarı context'i.
  const { showAlert } = useAlert();

  // Tarih input'larının anlık değerleri (yalnızca form onaylanınca sorguya aktarılır).
  const [fromInput, setFromInput] = useState(firstDayOfMonth);
  const [toInput, setToInput] = useState(() => toDateStr());
  // Aktif rapor sorgu aralığı; değiştiğinde useEffect yeni veriyi çeker.
  const [query, setQuery] = useState(() => ({
    from: firstDayOfMonth(),
    to: toDateStr(),
  }));
  // Hesaplanmış bordro raporu, yüklenme durumu ve olası hata mesajı.
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // query değiştiğinde bordro verisini çeker; active bayrağı eski asenkron cevabın güncel state'i ezmesini önler.
  useEffect(() => {
    let active = true;
    fetchPayroll(query.from, query.to)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err.message || 'Bordro raporu yüklenemedi';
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

  // Filtre formu gönderildiğinde tarihleri doğrular; geçerliyse yeni sorguyu tetikler.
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

  // Hata durumunda aynı aralıkla yeni nesne referansı oluşturarak useEffect'i yeniden çalıştırır.
  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setQuery((q) => ({ ...q }));
  };

  // Kartların alt metninde ve boş durum mesajında gösterilen dönem etiketi.
  const period = report ? `${report.from} – ${report.to}` : '';

  // Bordro sayfasını (filtreler, durumlar, özet kartlar, açık kayıt uyarısı, CSV/Yazdır ve tablo) render eder.
  return (
    <section className="page">
      {/* Sayfa başlığı */}
      <header className="payroll__header">
        <h1>Bordro Raporu</h1>
      </header>

      {/* Tarih filtresi; print-hide sınıfı yazdırma çıktısında formu gizler. */}
      <form className="payroll__filters print-hide" onSubmit={handleSubmit}>
        <div className="form__field">
          <label htmlFor="payroll-from">Başlangıç</label>
          <input
            id="payroll-from"
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
        </div>

        <div className="form__field">
          <label htmlFor="payroll-to">Bitiş</label>
          <input
            id="payroll-to"
            type="date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
          />
        </div>

        <button type="submit" className="btn" disabled={loading}>
          Raporu getir
        </button>
      </form>

      {/* Yükleniyor, hata ve boş veri durumları */}
      {loading && <p className="muted">Yükleniyor…</p>}

      {!loading && error && (
        <div className="card payroll__error">
          <p>{error}</p>
          <button type="button" className="btn btn--ghost" onClick={handleRetry}>
            Tekrar dene
          </button>
        </div>
      )}

      {!loading && !error && report && report.employeeCount === 0 && (
        <p className="muted">Kayıtlı çalışan yok.</p>
      )}

      {!loading && !error && report && report.employeeCount > 0 && report.recordCount === 0 && (
        <p className="muted">Seçilen aralıkta ({period}) hiç devam kaydı yok.</p>
      )}

      {/* Veri varsa özet kartlar, açık kayıt uyarısı, dışa aktarım butonları ve bordro tablosu gösterilir. */}
      {!loading && !error && report && report.employeeCount > 0 && report.recordCount > 0 && (
        <>
          <div className="payroll__stats">
            <StatSummaryCard
              title="Toplam brüt"
              value={currencyFormatter.format(report.totals.gross)}
              hint={period}
            />
            <StatSummaryCard
              title="Toplam net"
              value={currencyFormatter.format(report.totals.net)}
              hint={period}
            />
            <StatSummaryCard
              title="Toplam mesai"
              value={`${formatHours(report.totals.overtime)} saat`}
              hint={period}
            />
          </div>

          {/* Kapanmamış (clockOut: null) kaydı olan çalışanlar varsa erişilebilir role="alert" uyarısı gösterilir. */}
          {report.openNames.length > 0 && (
            <div className="payroll__warning" role="alert">
              <p>
                Açık kaydı olan çalışan: {report.openNames.join(', ')}. Çıkış yapılmamış kayıtlar
                bordroda 0 saat olarak hesaplanır (brüt ve nete katkısı yoktur); ancak o gün
                devamsız sayılmaz. Kayıt kapatıldıktan sonra raporu yeniden getirin.
              </p>
            </div>
          )}

          {/* Türkçe Excel uyumlu CSV indirme ve tarayıcı yazdırma butonları (satırlar + Toplam satırı). */}
          <ExportButtons
            filename={`bordro_${report.from}_${report.to}.csv`}
            headers={[
              'Ad Soyad',
              'Normal (saat)',
              'Mesai (saat)',
              'Gece (saat)',
              'Brüt (TRY)',
              'Net (TRY)',
              'Devamsız gün',
            ]}
            rows={[
              ...report.rows.map((row) => [
                row.name,
                row.regular,
                row.overtime,
                row.night,
                row.gross,
                row.net,
                String(row.absentDays.length),
              ]),
              [
                'Toplam',
                report.totals.regular,
                report.totals.overtime,
                report.totals.night,
                report.totals.gross,
                report.totals.net,
                String(report.totals.absent),
              ],
            ]}
          />

          {/* Çalışan bazında bordro satırları (tbody) ve genel toplam satırı (tfoot) */}
          <div className="payroll-table-wrap">
            <table className="payroll-table">
              <thead>
                <tr>
                  <th>Ad Soyad</th>
                  <th>Normal (saat)</th>
                  <th>Mesai (saat)</th>
                  <th>Gece (saat)</th>
                  <th>Brüt</th>
                  <th>Net</th>
                  <th>Devamsız gün</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => (
                  <tr key={row.userId}>
                    <td>{row.name}</td>
                    <td>{formatHours(row.regular)}</td>
                    <td>{formatHours(row.overtime)}</td>
                    <td>{formatHours(row.night)}</td>
                    <td>{currencyFormatter.format(row.gross)}</td>
                    <td>{currencyFormatter.format(row.net)}</td>
                    <td>{row.absentDays.length}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="payroll-table__total">
                  <td>Toplam</td>
                  <td>{formatHours(report.totals.regular)}</td>
                  <td>{formatHours(report.totals.overtime)}</td>
                  <td>{formatHours(report.totals.night)}</td>
                  <td>{currencyFormatter.format(report.totals.gross)}</td>
                  <td>{currencyFormatter.format(report.totals.net)}</td>
                  <td>{report.totals.absent}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
