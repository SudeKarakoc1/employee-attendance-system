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
import { STALE_OPEN_RECORD_HOURS } from '../../utils/constants';
import './EmployeePages.css';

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

  // Şimdiki zaman dakikada bir güncellenir (gece yarısı ve eşik kontrolü için)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const todayStr = toDateStr(now);
  const todayRecords = records.filter((r) => r.date === todayStr);
  const todaySummary = sumHours(todayRecords);

  // Açık kayıt eşikten uzun süredir açıksa "unutulmuş" say
  const hasStaleOpenRecord = Boolean(
    openRecord &&
      (now.getTime() - new Date(openRecord.clockIn).getTime()) / 3600000 > STALE_OPEN_RECORD_HOURS,
  );

  // Son 5 GÜN: aynı günün kayıtları bölünmesin (tablo ile özet tutarlı kalsın)
  const recentDates = [...new Set(records.map((r) => r.date))].slice(0, 5);
  const recentRecords = records.filter((r) => recentDates.includes(r.date));

  return (
    <section className="page">
      <header className="emp-page__header">
        <h1>Hoş Geldiniz, {user?.name || 'Çalışan'}</h1>
        <p className="muted">
          {user?.position || 'Personel'} &bull; Saatlik Ücret: {user?.hourlyRate || 0} TL
        </p>
      </header>

      {loading ? (
        <p className="muted">Yükleniyor...</p>
      ) : (
        <div className="emp-dash__stack">
          {/* ÇIKIŞI UNUTULMUŞ AÇIK KAYIT UYARISI */}
          {hasStaleOpenRecord && (
            <div role="alert" className="emp-alert emp-alert--warning">
              <strong>Uyarı:</strong> {openRecord.date} tarihinde başlayan kaydınız{' '}
              {STALE_OPEN_RECORD_HOURS} saatten uzun süredir açık. Kaydın kapatılması ve saat
              düzeltmesi için lütfen yöneticinize başvurun.
            </div>
          )}

          {/* ÜST BÖLÜM: Giriş/Çıkış Kartı ve Günlük Özet Kartları */}
          <div className="emp-dash__grid">
            {/* Giriş / Çıkış Butonu ve Canlı Sayaç */}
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

          {/* ALT BÖLÜM: Son Hareketler Tablosu */}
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
