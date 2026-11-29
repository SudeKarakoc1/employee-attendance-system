// Sahip: Öğrenci 3
// Çalışan ekle/düzenle formu (Modal üzerinde)
import { useState } from 'react';
import Modal from '../ui/Modal';
import { useAlert } from '../../context/AlertContext';
import { isRequired, isValidEmail, validatePassword } from '../../utils/validators';

export default function EmployeeFormModal({ open, employee, isSeedAdmin = false, onClose, onSubmit }) {
  const { showAlert } = useAlert();
  const isEdit = Boolean(employee);

  const [values, setValues] = useState(() => ({
    name: employee?.name ?? '',
    email: employee?.email ?? '',
    password: '',
    position: employee?.position ?? '',
    hourlyRate:
      employee?.hourlyRate !== undefined && employee?.hourlyRate !== null
        ? String(employee.hourlyRate)
        : '',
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

  const validate = () => {
    const nextErrors = {};

    if (!isRequired(values.name)) {
      nextErrors.name = 'Ad Soyad zorunlu';
    }

    if (!isSeedAdmin) {
      if (!isRequired(values.email)) {
        nextErrors.email = 'E-posta zorunlu';
      } else if (!isValidEmail(values.email)) {
        nextErrors.email = 'Geçerli bir e-posta girin';
      }
    }

    if (!isEdit) {
      if (!isRequired(values.password)) {
        nextErrors.password = 'Şifre zorunlu';
      } else {
        const result = validatePassword(values.password);
        if (!result.valid) {
          nextErrors.password = result.errors.join(', ');
        }
      }
    } else if (!isSeedAdmin && isRequired(values.password)) {
      const result = validatePassword(values.password);
      if (!result.valid) {
        nextErrors.password = result.errors.join(', ');
      }
    }

    if (!isRequired(values.hourlyRate)) {
      nextErrors.hourlyRate = 'Saatlik ücret zorunlu';
    } else {
      const rate = Number(values.hourlyRate);
      if (Number.isNaN(rate) || rate < 0) {
        nextErrors.hourlyRate = 'Saatlik ücret 0 veya daha büyük bir sayı olmalı';
      }
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      name: values.name.trim(),
      position: values.position.trim(),
      hourlyRate: Number(values.hourlyRate),
    };

    if (!isSeedAdmin) {
      payload.email = values.email.trim().toLowerCase();
      if (isRequired(values.password)) {
        payload.password = values.password;
      }
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      showAlert(err.message || 'Kaydedilemedi', 'error');
      if (err.field) {
        setErrors((prev) => ({ ...prev, [err.field]: err.message }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? 'Çalışanı Düzenle' : 'Çalışan Ekle'}
      onClose={submitting ? undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={submitting}>
            İptal
          </button>
          <button type="submit" form="employee-form" className="btn" disabled={submitting}>
            {submitting ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </>
      }
    >
      <form id="employee-form" className="form" onSubmit={handleSubmit} noValidate>
        <div className="form__field">
          <label htmlFor="employee-name">Ad Soyad</label>
          <input
            id="employee-name"
            name="name"
            type="text"
            value={values.name}
            onChange={handleChange}
            autoComplete="name"
          />
          {errors.name && <span className="form__error">{errors.name}</span>}
        </div>

        <div className="form__field">
          <label htmlFor="employee-email">E-posta</label>
          <input
            id="employee-email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            disabled={isSeedAdmin}
            autoComplete="email"
          />
          {isSeedAdmin && <span className="muted">Sistem yöneticisinin e-postası değiştirilemez</span>}
          {errors.email && <span className="form__error">{errors.email}</span>}
        </div>

        <div className="form__field">
          <label htmlFor="employee-password">Şifre</label>
          <input
            id="employee-password"
            name="password"
            type="password"
            value={values.password}
            onChange={handleChange}
            disabled={isSeedAdmin}
            autoComplete="new-password"
          />
          {isSeedAdmin && <span className="muted">Sistem yöneticisinin şifresi değiştirilemez</span>}
          {isEdit && !isSeedAdmin && <span className="muted">Boş bırakılırsa şifre değişmez</span>}
          {errors.password && <span className="form__error">{errors.password}</span>}
        </div>

        <div className="form__field">
          <label htmlFor="employee-position">Unvan</label>
          <input
            id="employee-position"
            name="position"
            type="text"
            value={values.position}
            onChange={handleChange}
          />
          {errors.position && <span className="form__error">{errors.position}</span>}
        </div>

        <div className="form__field">
          <label htmlFor="employee-hourlyRate">Saatlik ücret (TRY)</label>
          <input
            id="employee-hourlyRate"
            name="hourlyRate"
            type="number"
            min="0"
            step="0.01"
            value={values.hourlyRate}
            onChange={handleChange}
          />
          {errors.hourlyRate && <span className="form__error">{errors.hourlyRate}</span>}
        </div>
      </form>
    </Modal>
  );
}
