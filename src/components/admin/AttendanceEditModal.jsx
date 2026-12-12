// Sahip: Öğrenci 3
// Devam kaydı düzenleme formu (admin, Modal üzerinde). Giriş/çıkış/not günceller.
import { useState } from 'react';
import Modal from '../ui/Modal';
import { useAlert } from '../../context/AlertContext';
import * as attendanceService from '../../services/attendanceService';
import { isRequired, isBefore } from '../../utils/validators';
import { hasOverlap } from '../../utils/timeCalculations';

// "YYYY-MM-DDTHH:mm:ss" değerini datetime-local input'u için "YYYY-MM-DDTHH:mm" yapar.
const toInputValue = (iso) => (iso ? String(iso).slice(0, 16) : '');

// Input değeri orijinalin ilk 16 karakteriyle aynıysa orijinal değeri (saniyeleriyle) korur,
// değiştiyse sonuna ":00" ekler. Boş input → null.
function toIsoValue(inputValue, originalIso) {
  if (!inputValue) return null;
  if (originalIso && inputValue === toInputValue(originalIso)) return originalIso;
  return `${inputValue}:00`;
}

export default function AttendanceEditModal({ open, record, onClose, onSaved }) {
  const { showAlert } = useAlert();

  // Form state'i record'dan başlatılır; üst bileşen key={record.id} ile her açılışta yeniden kurar.
  const [values, setValues] = useState(() => ({
    clockIn: toInputValue(record?.clockIn),
    clockOut: toInputValue(record?.clockOut),
    note: record?.note ?? '',
  }));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !record) return;

    // Nihai değerler: doğrulamalar ve istek bu değerlerle yapılır.
    const clockIn = toIsoValue(values.clockIn, record.clockIn);
    const clockOut = toIsoValue(values.clockOut, record.clockOut);

    const nextErrors = {};
    if (!isRequired(values.clockIn)) {
      nextErrors.clockIn = 'Giriş zamanı zorunlu';
    } else if (clockOut && !isBefore(clockIn, clockOut)) {
      nextErrors.clockOut = 'Çıkış zamanı girişten sonra olmalı';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showAlert(Object.values(nextErrors)[0], 'warning');
      return;
    }

    setSubmitting(true);
    try {
      // Çalışanın tüm kayıtları (tarih filtresi yok); düzenlenen kayıt listeden çıkarılır.
      const all = await attendanceService.getByUser(record.userId);
      const others = all.filter((r) => Number(r.id) !== Number(record.id));

      if (hasOverlap({ clockIn, clockOut }, others)) {
        const hasOtherOpen = !clockOut && others.some((r) => r.clockOut === null);
        const msg = hasOtherOpen
          ? 'Bu çalışanın zaten açık bir kaydı var'
          : 'Bu kayıt çalışanın başka bir kaydıyla çakışıyor';
        setErrors(hasOtherOpen ? { clockOut: msg } : { clockIn: msg });
        showAlert(msg, 'warning');
        return;
      }

      await attendanceService.update(record.id, {
        date: clockIn.slice(0, 10),
        clockIn,
        clockOut,
        note: values.note.trim(),
      });
      onSaved?.();
    } catch (err) {
      // Modal açık kalır, girilen değerler korunur.
      showAlert(err.message || 'Kayıt güncellenemedi', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Devam Kaydını Düzenle"
      onClose={submitting ? undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={submitting}>
            İptal
          </button>
          <button type="submit" form="attendance-edit-form" className="btn" disabled={submitting}>
            {submitting ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </>
      }
    >
      <form id="attendance-edit-form" className="form" onSubmit={handleSubmit} noValidate>
        <div className="form__field">
          <label htmlFor="attedit-clockIn">Giriş</label>
          <input
            id="attedit-clockIn"
            name="clockIn"
            type="datetime-local"
            value={values.clockIn}
            onChange={handleChange}
          />
          {errors.clockIn && <span className="form__error">{errors.clockIn}</span>}
        </div>

        <div className="form__field">
          <label htmlFor="attedit-clockOut">Çıkış</label>
          <input
            id="attedit-clockOut"
            name="clockOut"
            type="datetime-local"
            value={values.clockOut}
            onChange={handleChange}
          />
          <span className="muted">Boş bırakılırsa kayıt açık kalır</span>
          {errors.clockOut && <span className="form__error">{errors.clockOut}</span>}
        </div>

        <div className="form__field">
          <label htmlFor="attedit-note">Not</label>
          <input
            id="attedit-note"
            name="note"
            type="text"
            value={values.note}
            onChange={handleChange}
          />
        </div>
      </form>
    </Modal>
  );
}
