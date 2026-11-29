// Sahip: Öğrenci 2 /KARYA/
// Çalışan Ana Paneli: Clock in/out kartı + bugünkü özet + son hareketler

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';
import { getByUser, getOpenRecord } from '../../services/attendanceService';
import ClockInOutCard from '../../components/attendance/ClockInOutCard';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import { toDateStr } from '../../utils/dateUtils';
import { sumHours } from '../../utils/timeCalculations';
import { isBefore } from '../../utils/validators';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const { showAlert } = useAlert();

  const [loading, setLoading] = useState(true);
  const [openRecord, setOpenRecord] = useState(null);
  const [records, setRecords] = useState([]);

  // Kullanıcının verilerini (açık kayıt ve geçmiş kayıtlar) API'den çekme
  const loadDashboardData = useCallback(async () => {
    if (!user?.id) return;
    try {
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

  useEffect(() => {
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
    return () => {
      ignore = true;
    };
  }, [user, showAlert]);

  // Bugünün tarihi ve bugüne ait kayıtlar
  const [todayStr] = useState(() => toDateStr(new Date()));
  const todayRecords = records.filter((r) => r.date === todayStr);
  const todaySummary = sumHours(todayRecords);

  // Dünden veya daha eski bir günden kalma çıkışı unutulmuş açık kayıt var mı?
  const hasStaleOpenRecord = Boolean(
    openRecord && isBefore(`${openRecord.date}T00:00:00`, `${todayStr}T00:00:00`),
  );


  // Son 5 hareket
  const recentRecords = records.slice(0, 5);

  return (
    <section className="page">
      <header style={{ marginBottom: '1.5rem' }}>
        <h1>Hoş Geldiniz, {user?.name || 'Çalışan'}</h1>
        <p className="muted">
          {user?.position || 'Personel'} &bull; Saatlik Ücret: {user?.hourlyRate || 0} TL
        </p>
      </header>

      {loading ? (
        <p className="muted">Yükleniyor...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

          {/* ÇIKIŞI UNUTULMUŞ AÇIK KAYIT UYARISI */}
          {hasStaleOpenRecord && (
            <div
              role="alert"
              style={{
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #f59e0b',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius)',
                fontSize: '0.925rem',
              }}
            >
              <strong>Uyarı:</strong> {openRecord.date} tarihinden çıkış yapılmamış açık bir
              kaydınız bulunuyor. Çıkış yapabilir veya saat düzeltmesi için yöneticinize
              başvurabilirsiniz.
            </div>
          )}


          {/* ÜST BÖLÜM: Giriş/Çıkış Kartı ve Günlük Özet Kartları */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
              alignItems: 'start',
            }}
          >
            {/* Giriş / Çıkış Butonu ve Canlı Sayaç */}
            <ClockInOutCard
              openRecord={openRecord}
              onSuccess={loadDashboardData}
            />

            {/* Bugünkü Çalışma Özeti Kartı */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Bugünkü Özet ({todayStr})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                  <span className="muted">Toplam Çalışma:</span>
                  <strong>{todaySummary.total} saat</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                  <span className="muted">Normal Mesai:</span>
                  <span>{todaySummary.regular} saat</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                  <span className="muted">Fazla Mesai:</span>
                  <span style={{ color: todaySummary.overtime > 0 ? 'var(--color-warning)' : 'inherit', fontWeight: todaySummary.overtime > 0 ? '600' : 'normal' }}>
                    {todaySummary.overtime > 0 ? `+${todaySummary.overtime} saat` : '0 saat'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="muted">Gece Vardiyası:</span>
                  <span>{todaySummary.night > 0 ? `${todaySummary.night} saat` : '0 saat'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ALT BÖLÜM: Son Hareketler Tablosu */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2>Son Hareketler</h2>
              <span className="muted" style={{ fontSize: '0.875rem' }}>Son 5 kayıt listeleniyor</span>
            </div>
            <AttendanceTable records={recentRecords} readOnly={true} />
          </div>
        </div>
      )}
    </section>
  );
}
