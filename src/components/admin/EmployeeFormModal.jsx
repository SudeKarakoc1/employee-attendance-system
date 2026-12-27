// Sahip: Öğrenci 3
// Çalışan ekle/düzenle formu (Modal üzerinde)
// React state hook'u, ortak Modal bileşeni, toast uyarı context'i ve saf JS form doğrulayıcıları.
import { useState } from 'react';
import Modal from '../ui/Modal';
import { useAlert } from '../../context/AlertContext';
import { isRequired, isValidEmail, validatePassword } from '../../utils/validators';

// Çalışan ekleme ve düzenleme formunu ortak Modal içinde sunan kontrollü form bileşeni.
// Props: open (açıklık), employee (düzenlenen kayıt veya null), isSeedAdmin (kilit), onClose, onSubmit.
export default function EmployeeFormModal({ open, employee, isSeedAdmin = false, onClose, onSubmit }) {
  // Kayıt sırasında oluşan hataları toast olarak göstermek için merkezi uyarı sistemi.
  const { showAlert } = useAlert();
  // employee prop'u doluysa düzenleme, boşsa yeni ekleme modunda çalışır.
  const isEdit = Boolean(employee);

  // Form alanları lazy initializer ile ilk mount anında mevcut çalışandan doldurulur; hourlyRate input için string yapılır.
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
  // Alan adı -> hata mesajı eşlemesini tutar (örn. { email: '...' }).
  const [errors, setErrors] = useState({});
  // Kayıt isteği sürerken butonları kilitleyip çift gönderimi engeller.
  const [submitting, setSubmitting] = useState(false);

  // Her input değişiminde ilgili form değerini günceller ve o alanın mevcut doğrulama hatasını temizler.
  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  // Tüm form alanlarını mod ve yetki kurallarına göre doğrular; hata nesnesi döndürür.
  const validate = () => {
    const nextErrors = {};

    // Ad Soyad her modda zorunludur.
    if (!isRequired(values.name)) {
      nextErrors.name = 'Ad Soyad zorunlu';
    }

    // Seed admin'in e-postası kilitli olduğu için yalnızca diğer kullanıcılarda e-posta doğrulanır.
    if (!isSeedAdmin) {
      if (!isRequired(values.email)) {
        nextErrors.email = 'E-posta zorunlu';
      } else if (!isValidEmail(values.email)) {
        nextErrors.email = 'Geçerli bir e-posta girin';
      }
    }

    // Yeni eklemede şifre zorunlu; düzenlemede (seed admin değilse) yalnızca yeni şifre girildiyse kurallar kontrol edilir.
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

    // Saatlik ücret zorunlu ve 0 veya daha büyük geçerli bir sayı olmalıdır.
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

  // Form gönderildiğinde doğrulamayı çalıştırır, temiz payload oluşturur ve üst bileşenin onSubmit fonksiyonunu çağırır.
  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    // Ortak güncellenebilir alanlar temizlenerek (trim / Number) payload'a konur.
    const payload = {
      name: values.name.trim(),
      position: values.position.trim(),
      hourlyRate: Number(values.hourlyRate),
    };

    // Seed admin değilse normalize edilmiş e-posta ve (boş değilse) şifre payload'a eklenir.
    if (!isSeedAdmin) {
      payload.email = values.email.trim().toLowerCase();
      if (isRequired(values.password)) {
        payload.password = values.password;
      }
    }

    // İstek boyunca submitting kilidi açılır; servis hatası gelirse toast gösterilir ve err.field varsa ilgili input altına yazılır.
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

  // Modal çerçevesini ve içindeki formu render eder.
  // onClose={submitting ? undefined : onClose} kayıt sürerken modalın kapanmasını engeller;
  // footer'daki submit butonu form="employee-form" ile form dışından gönderimi tetikler.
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
      {/* noValidate ile tarayıcı balonları kapatılır; doğrulama mesajları özel validate() ile gösterilir. */}
      <form id="employee-form" className="form" onSubmit={handleSubmit} noValidate>
        {/* Ad Soyad alanı */}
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

        {/* E-posta alanı; seed admin düzenlenirken kilitlenir ve bilgilendirme metni gösterilir. */}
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

        {/* Şifre alanı; seed admin'de kilitli, diğer kullanıcıların düzenlemesinde boş bırakılırsa korunur. */}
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

        {/* Unvan alanı (isteğe bağlı metin alanı) */}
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

        {/* Saatlik brüt ücret alanı (TRY) */}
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
