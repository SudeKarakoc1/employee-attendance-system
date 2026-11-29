// Sahip: Öğrenci 2 ///////////KARYA//////////
// Attendance kayıt listesi tablosu (readOnly destekli)

import {
  calcDailyHours,
  formatDuration,
  diffInMinutes,
  minutesToHours,
} from '../../utils/timeCalculations';
import { WORK_HOURS_PER_DAY } from '../../utils/constants';
import './AttendanceTable.css';
/**
 * ISO tarih metninden sadece saat kısmını (HH:mm) alır.
 * @param {string|null} isoString 
 * @returns {string}
 */
function formatTimeOnly(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}
/**BURASI DÜZELTİLDİ 
 * Aynı gün (ve aynı kullanıcı) içindeki kayıtları kronolojik sıraya koyarak
 * günlük 8 saatlik kotaya göre her satırın normal/fazla mesai kırılımını hesaplar.
 * Böylece tablo satırları sumHours() çıktısıyla %100 tutarlı olur.
 */
function buildRowBreakdowns(records) {
  const maxRegularMins = WORK_HOURS_PER_DAY * 60;
  const groups = new Map();

  for (const record of records) {
    if (!record || !record.clockIn || record.clockOut === null) continue;
    const dateKey = record.date || record.clockIn.slice(0, 10);
    const groupKey = `${record.userId ?? 'u'}_${dateKey}`;
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(record);
  }

  const breakdowns = new Map();

  for (const dayRecords of groups.values()) {
    const sorted = [...dayRecords].sort(
      (a, b) => new Date(a.clockIn).getTime() - new Date(b.clockIn).getTime(),
    );
    let usedRegularMins = 0;

    for (const record of sorted) {
      const mins = diffInMinutes(record.clockIn, record.clockOut);
      const remainingQuota = Math.max(0, maxRegularMins - usedRegularMins);
      const regularMins = Math.min(mins, remainingQuota);
      const overtimeMins = Math.max(0, mins - regularMins);
      usedRegularMins += regularMins;

      const { night } = calcDailyHours(record);
      breakdowns.set(record.id, {
        regular: minutesToHours(regularMins),
        overtime: minutesToHours(overtimeMins),
        night,
      });
    }
  }

  return breakdowns;
}



export default function AttendanceTable({
  records = [],
  readOnly = true,
  onEdit,
  onDelete,
}) {
  if (!Array.isArray(records) || records.length === 0) {
    return (
      <div className="attendance-table-container">
        <div className="attendance-table__empty">Henüz gösterilecek bir devam kaydı bulunmuyor.</div>
      </div>
    );
  }
  const rowBreakdowns = buildRowBreakdowns(records);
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
            {!readOnly && <th>İşlemler</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((record) => {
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
                  {isOpen ? (
                    <span className="attendance-tag attendance-tag--active">Devam Ediyor</span>
                  ) : (
                    formatTimeOnly(record.clockOut)
                  )}
                </td>
                <td>{isOpen ? '-' : formatDuration(durationMins)}</td>
                <td>{isOpen ? '-' : `${daily.regular}s`}</td>
                <td>
                  {daily.overtime > 0 ? (
                    <span className="attendance-tag attendance-tag--overtime">+{daily.overtime}s</span>
                  ) : (
                    '-'
                  )}
                </td>
                <td>
                  {daily.night > 0 ? (
                    <span className="attendance-tag attendance-tag--night">{daily.night}s</span>
                  ) : (
                    '-'
                  )}
                </td>
                <td>{record.note || '-'}</td>
                {!readOnly && (
                  <td>
                    <div className="attendance-table__actions">
                      {onEdit && (
                        <button
                          type="button"
                          className="btn btn--ghost"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                          onClick={() => onEdit(record)}
                        >
                          Düzenle
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          className="btn btn--danger"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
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