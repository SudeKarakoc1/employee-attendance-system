// Sahip: Öğrenci 3
// Devam raporu: tarih aralığına göre çalışan bazında devam/devamsızlık özeti; detayda kayıt düzenleme/silme (admin)
// React hook'ları, kullanıcı/devam servisleri, uyarı context'i, sabitler, tarih/süre yardımcıları ve alt bileşenler.
import { useEffect, useState } from 'react';
import * as userService from '../../services/userService';
import * as attendanceService from '../../services/attendanceService';
import { useAlert } from '../../context/AlertContext';
import { ROLES } from '../../utils/constants';
import { toDateStr } from '../../utils/dateUtils';
import { isValidDate, isBefore } from '../../utils/validators';
import { getWorkingDays, getAbsentDays, sumHours } from '../../utils/timeCalculations';
import StatSummaryCard from '../../components/ui/StatSummaryCard';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import AttendanceEditModal from '../../components/admin/AttendanceEditModal';
import ExportButtons from '../../components/admin/ExportButtons';
import './AttendanceReport.css';

// Saat değerlerini 2 ondalıklı metne çevirir (geçersizse 0.00).
const formatHours = (h) => (Number(h) || 0).toFixed(2);

// Oranı tam sayı yüzdeye çevirir; null ise "-".
const formatRate = (rate) => (rate === null ? '-' : `%${Math.round(rate * 100)}`);

// Varsayılan başlangıç tarihi: içinde bulunulan ayın ilk günü (YYYY-MM-DD).
function firstDayOfMonth() {
  const now = new Date();
  return toDateStr(new Date(now.getFullYear(), now.getMonth(), 1));
}

// Çalışanları ve seçilen aralıktaki devam kayıtlarını paralel çeker, devam satırlarını oluşturur.
async function fetchAttendanceReport(from, to) {
  // Kullanıcılar ve seçili aralıktaki tüm devam kayıtları paralel olarak çekilir.
  const [users, records] = await Promise.all([
    userService.getAll(),
    attendanceService.getAll({ from, to }),
  ]);

  // Rapor yalnızca employee rolündeki çalışanları kapsar.
  const employees = users.filter((u) => u.role === ROLES.EMPLOYEE);

  // Devam kayıtlarını sayısal userId'ye göre grupla.
  const byUser = new Map();
  for (const record of records) {
    const key = Number(record.userId);
    if (!byUser.has(key)) byUser.set(key, []);
    byUser.get(key).push(record);
  }

  // Beklenen günler: aralıktaki iş günlerinden bugüne kadar olanlar (gelecek günler sayılmaz).
  const todayStr = toDateStr();
  const expectedDays = getWorkingDays(from, to).filter((d) => d <= todayStr).length;

  // Her çalışan için devamsız günler, gelinen gün, devam oranı, toplam saat ve detay kayıtları hesaplanır.
  const rows = employees.map((emp) => {
    const userRecords = byUser.get(Number(emp.id)) ?? [];
    const absentDays = getAbsentDays(userRecords, from, to);
    const attendedDays = Math.max(0, expectedDays - absentDays.length);
    return {
      userId: Number(emp.id),
      name: emp.name,
      absentDays,
      expectedDays,
      attendedDays,
      rate: expectedDays > 0 ? attendedDays / expectedDays : null,
      totalHours: sumHours(userRecords).total,
      records: userRecords,
    };
  });

  // Yalnızca çalışanlara ait kayıtlar ayıklanır (admin veya silinmiş kullanıcı kayıtları hariç tutulur).
  const employeeIds = new Set(employees.map((e) => Number(e.id)));
  const employeeRecords = records.filter((r) => employeeIds.has(Number(r.userId)));

  // Açık kayıtlar (clockOut === null) ve bu kayıtlara sahip çalışan adları.
  const openRecords = employeeRecords.filter((r) => r.clockOut === null);
  const openIds = new Set(openRecords.map((r) => Number(r.userId)));
  const openNames = employees.filter((e) => openIds.has(Number(e.id))).map((e) => e.name);

  // Toplamlar yalnızca satırlardan toplanır; yeniden hesaplama yapılmaz.
  const totals = rows.reduce(
    (acc, row) => ({
      absent: acc.absent + row.absentDays.length,
      attended: acc.attended + row.attendedDays,
      expected: acc.expected + row.expectedDays,
      hours: acc.hours + row.totalHours,
    }),
    { absent: 0, attended: 0, expected: 0, hours: 0 },
  );
  // Genel ortalama devam oranı; beklenen gün 0 ise sıfıra bölünmeyi önlemek için null döner.
  const averageRate = totals.expected > 0 ? totals.attended / totals.expected : null;

  // Özet kartlar, tablo, uyarı ve detay görünümü için rapor nesnesini döndürür.
  return {
    from,
    to,
    rows,
    totals,
    averageRate,
    openNames,
    openCount: openRecords.length,
    employeeCount: employees.length,
    recordCount: employeeRecords.length,
  };
}

// Devam ve devamsızlık raporu sayfası (/admin/attendance).
export default function AttendanceReport() {
  // Toast bildirimleri ve silme onay modalı için merkezi uyarı context'i.
  const { showAlert, confirm } = useAlert();

  // Tarih input'larının anlık değerleri (form gönderilene kadar istek atılmaz).
  const [fromInput, setFromInput] = useState(firstDayOfMonth);
  const [toInput, setToInput] = useState(() => toDateStr());
  // Onaylanmış sorgu tarih aralığı.
  const [query, setQuery] = useState(() => ({
    from: firstDayOfMonth(),
    to: toDateStr(),
  }));
  // Hesaplanmış devam raporu, yüklenme ve hata durumları.
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // '' = Tüm çalışanlar (detay gösterilmez); aksi halde seçili çalışanın id'si (string).
  const [selectedUserId, setSelectedUserId] = useState('');
  // Kayıt güncelleme/silme sonrası raporu yeniden yüklemek için artırılır.
  const [reloadKey, setReloadKey] = useState(0);
  // Düzenlenen devam kaydı; null ise düzenleme modalı kapalı.
  const [editingRecord, setEditingRecord] = useState(null);

  // query veya reloadKey değiştiğinde raporu çeker; active bayrağı eski cevabın güncel state'i ezmesini önler.
  useEffect(() => {
    let active = true;
    fetchAttendanceReport(query.from, query.to)
      .then((data) => {
        if (!active) return;
        setReport(data);
        // Seçili çalışan yeni raporda yoksa seçimi sıfırla.
        setSelectedUserId((prev) =>
          prev && !data.rows.some((r) => String(r.userId) === prev) ? '' : prev,
        );
      })
      .catch((err) => {
        if (!active) return;
        const msg = err.message || 'Devam raporu yüklenemedi';
        setError(msg);
        showAlert(msg, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, reloadKey, showAlert]);

  // Filtre formu gönderildiğinde tarihleri doğrular; geçerliyse yeni aralık sorgusunu başlatır.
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

  // Hata sonrası aynı aralık için yeni referans üreterek useEffect'i yeniden tetikler.
  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setQuery((q) => ({ ...q }));
  };

  // Özet kartların dönem metni ve detay panelinde gösterilecek seçili çalışan satırı.
  const period = report ? `${report.from} – ${report.to}` : '';
  const selectedRow =
    report && selectedUserId
      ? (report.rows.find((r) => String(r.userId) === selectedUserId) ?? null)
      : null;

  // AttendanceEditModal kaydı güncellediğinde modalı kapatır, reloadKey'i artırarak tüm raporu tazeler.
  const handleSaved = () => {
    setEditingRecord(null);
    setReloadKey((k) => k + 1);
    showAlert('Kayıt güncellendi', 'success');
  };

  // Detay tablosundan bir devam kaydını onay modalı ile siler ve reloadKey ile raporu yeniden yükler.
  const handleDelete = async (record) => {
    const name = selectedRow?.name ?? 'Çalışan';
    const ok = await confirm({
      title: 'Kaydı sil',
      message: `${name} adlı çalışanın ${record.date} tarihli kaydı silinecek. Bu işlem geri alınamaz. Devam edilsin mi?`,
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      danger: true,
    });
    if (!ok) return;
    try {
      await attendanceService.remove(record.id);
      setReloadKey((k) => k + 1);
      showAlert('Kayıt silindi', 'success');
    } catch (err) {
      showAlert(err.message || 'Kayıt silinemedi', 'error');
    }
  };

  // Sayfa arayüzünü (filtreler, kartlar, uyarı, dışa aktarım, çalışan seçici, tablo, detay paneli ve düzenleme modalı) render eder.
  return (
    <section className="page">
      {/* Sayfa başlığı */}
      <header className="attreport__header">
        <h1>Devam Raporu</h1>
      </header>

      {/* Tarih aralığı filtresi; print-hide yazdırma çıktısında formu gizler. */}
      <form className="attreport__filters print-hide" onSubmit={handleSubmit}>
        <div className="form__field">
          <label htmlFor="attreport-from">Başlangıç</label>
          <input
            id="attreport-from"
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
        </div>

        <div className="form__field">
          <label htmlFor="attreport-to">Bitiş</label>
          <input
            id="attreport-to"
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
        <div className="card attreport__error">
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

      {/* Veri varsa özet kartlar, açık kayıt uyarısı, CSV/Yazdır, çalışan filtresi, özet tablo ve detay kartı gösterilir. */}
      {!loading && !error && report && report.employeeCount > 0 && report.recordCount > 0 && (
        <>
          <div className="attreport__stats">
            <StatSummaryCard
              title="Toplam devamsız gün"
              value={report.totals.absent}
              hint={period}
            />
            <StatSummaryCard
              title="Ortalama devam oranı"
              value={formatRate(report.averageRate)}
              hint={period}
            />
            <StatSummaryCard
              title="Toplam çalışma saati"
              value={`${formatHours(report.totals.hours)} saat`}
              hint={period}
            />
            <StatSummaryCard
              title="Açık kayıt"
              value={report.openCount}
              hint={period}
            />
          </div>

          {/* Kapanmamış kaydı olan çalışanlar için role="alert" uyarı kutusu */}
          {report.openNames.length > 0 && (
            <div className="attreport__warning" role="alert">
              <p>
                Açık kaydı olan çalışan: {report.openNames.join(', ')}. Çıkış yapılmamış kayıtlar
                raporda 0 saat olarak hesaplanır; ancak o gün devamsız sayılmaz. Kayıt kapatıldıktan
                sonra raporu yeniden getirin.
              </p>
            </div>
          )}

          {/* Özet satırlarını ve Toplam satırını CSV indirir veya yazdırır. */}
          <ExportButtons
            filename={`devam_raporu_${report.from}_${report.to}.csv`}
            headers={['Ad Soyad', 'Gelinen gün', 'Devamsız gün', 'Devam oranı', 'Toplam saat']}
            rows={[
              ...report.rows.map((row) => [
                row.name,
                String(row.attendedDays),
                String(row.absentDays.length),
                formatRate(row.rate),
                row.totalHours,
              ]),
              [
                'Toplam',
                String(report.totals.attended),
                String(report.totals.absent),
                formatRate(report.averageRate),
                report.totals.hours,
              ],
            ]}
          />

          {/* Detay panelini açmak için çalışan seçici dropdown (tablodaki Detay butonuyla aynı state'i paylaşır). */}
          <div className="form__field attreport__select print-hide">
            <label htmlFor="attreport-employee">Çalışan</label>
            <select
              id="attreport-employee"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              <option value="">Tüm çalışanlar</option>
              {report.rows.map((row) => (
                <option key={row.userId} value={String(row.userId)}>
                  {row.name}
                </option>
              ))}
            </select>
          </div>

          {/* Çalışan bazında devam özeti tablosu (tbody) ve genel toplam satırı (tfoot) */}
          <div className="attreport-table-wrap">
            <table className="attreport-table">
              <thead>
                <tr>
                  <th>Ad Soyad</th>
                  <th>Gelinen gün</th>
                  <th>Devamsız gün</th>
                  <th>Devam oranı</th>
                  <th>Toplam saat</th>
                  <th className="print-hide">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => {
                  // Seçili çalışanın satırı görsel olarak vurgulanır ve Detay butonu aria-pressed ile işaretlenir.
                  const isSelected = String(row.userId) === selectedUserId;
                  return (
                    <tr
                      key={row.userId}
                      className={isSelected ? 'attreport-table__row--selected' : undefined}
                    >
                      <td>{row.name}</td>
                      <td>{row.attendedDays}</td>
                      <td>{row.absentDays.length}</td>
                      <td>{formatRate(row.rate)}</td>
                      <td>{formatHours(row.totalHours)}</td>
                      <td className="print-hide">
                        <button
                          type="button"
                          className="btn btn--ghost"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedUserId(String(row.userId))}
                        >
                          Detay
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="attreport-table__total">
                  <td>Toplam</td>
                  <td>{report.totals.attended}</td>
                  <td>{report.totals.absent}</td>
                  <td>{formatRate(report.averageRate)}</td>
                  <td>{formatHours(report.totals.hours)}</td>
                  <td className="print-hide" />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Seçili çalışanın devamsız tarihleri ve Ö2'nin AttendanceTable bileşeni (readOnly={false} ile admin düzenleme/silme modu) */}
          {selectedRow && (
            <div className="card attreport__detail print-hide">
              <h2>
                {selectedRow.name} – {period}
              </h2>
              <h3>Devamsız tarihler</h3>
              {selectedRow.absentDays.length === 0 ? (
                <p className="muted">Devamsız gün yok.</p>
              ) : (
                <ul className="attreport__absent-list">
                  {selectedRow.absentDays.map((day) => (
                    <li key={day}>{day}</li>
                  ))}
                </ul>
              )}
              <AttendanceTable
                records={selectedRow.records}
                readOnly={false}
                onEdit={setEditingRecord}
                onDelete={handleDelete}
              />
            </div>
          )}
        </>
      )}

      {/* Düzenleme modalı; key={editingRecord.id} farklı kayıt seçildiğinde form state'ini sıfırdan kurar. */}
      {editingRecord && (
        <AttendanceEditModal
          key={editingRecord.id}
          open
          record={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
