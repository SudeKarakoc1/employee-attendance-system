// Sahip: Öğrenci 3
// Çalışan yönetimi (listeleme, ekleme, düzenleme, silme)
// React hook'ları, kullanıcı CRUD servisi, oturum/uyarı context'leri, sabitler, tarih yardımcısı ve çalışan form modalı.
import { useCallback, useEffect, useState } from 'react';
import * as userService from '../../services/userService';
import { SEED_ADMIN_ID } from '../../services/userService';
import { useAlert } from '../../context/AlertContext';
import { useAuth } from '../../context/AuthContext';
import { CURRENCY, ROLES } from '../../utils/constants';
import { toLocalIso } from '../../utils/dateUtils';
import EmployeeFormModal from '../../components/admin/EmployeeFormModal';
import './ManageEmployees.css';

// Saatlik ücretleri Türkçe para birimi formatında (örn. ₺350,00) göstermek için biçimlendirici.
const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: CURRENCY,
});

// Veritabanındaki rol değerlerini arayüzde Türkçe etiketlere çevirir.
const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Yönetici',
  [ROLES.EMPLOYEE]: 'Çalışan',
};

// Çalışan yönetimi sayfası (/admin/employees): listeleme, ekleme, düzenleme ve onaylı cascade silme.
export default function ManageEmployees() {
  // Oturumdaki kullanıcı (kendi hesabını silmeyi engellemek için) ve merkezi toast/onay modalı fonksiyonları.
  const { user } = useAuth();
  const { showAlert, confirm } = useAlert();

  // Kullanıcı listesi, yüklenme ve hata durumları.
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Ekle/düzenle modalının açık/kapalı durumu ve düzenlenen çalışan kaydı (yeni eklemede null).
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Kullanıcı listesini sunucudan yeniler; useCallback ile referansı kararlı tutulur (tekrar dene + CRUD sonrası).
  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await userService.getAll();
      setEmployees(data);
    } catch (err) {
      setError(err.message || 'Çalışanlar yüklenemedi');
    } finally {
      setLoading(false);
    }
  }, []);

  // Sayfa ilk açıldığında tüm kullanıcıları çeker; active bayrağı unmount sonrası state güncellemesini önler.
  useEffect(() => {
    let active = true;
    userService
      .getAll()
      .then((data) => {
        if (active) setEmployees(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Çalışanlar yüklenemedi');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Korunan seed admin ve oturumdaki adminin kendi hesabı için güvenlik yardımcıları.
  const isSeedAdmin = (emp) => Number(emp.id) === SEED_ADMIN_ID;
  const isSelf = (emp) => Number(user?.id) === Number(emp.id);

  // Yeni çalışan ekleme modalını boş form ile açar.
  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  // Seçilen çalışanın bilgileriyle düzenleme modalını açar.
  const openEdit = (emp) => {
    setEditing(emp);
    setFormOpen(true);
  };

  // Modalı kapatır ve düzenleme seçimini sıfırlar.
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  // EmployeeFormModal gönderildiğinde e-posta tekilliğini kontrol edip ekleme veya güncelleme isteği atar.
  const handleSubmit = async (payload) => {
    // E-posta başka bir kullanıcıda kayıtlıysa err.field='email' ekleyerek modalın ilgili alan altına hata yazmasını sağlar.
    if (payload.email) {
      const existing = await userService.getByEmail(payload.email);
      if (existing && (!editing || Number(existing.id) !== Number(editing.id))) {
        const err = new Error('Bu e-posta adresi başka bir kullanıcıya ait');
        err.field = 'email';
        throw err;
      }
    }

    // Düzenleme modunda seed admin kilidini doğrulayıp PATCH atar; yeni kayıtta daima employee rolü ve yerel ISO tarih ekler.
    if (editing) {
      if (isSeedAdmin(editing) && (payload.email !== undefined || payload.password !== undefined)) {
        const msg = 'Sistem yöneticisinin e-postası ve şifresi değiştirilemez';
        showAlert(msg, 'warning');
        throw new Error(msg);
      }
      await userService.update(editing.id, payload);
      showAlert('Çalışan güncellendi', 'success');
    } else {
      await userService.create({
        ...payload,
        role: ROLES.EMPLOYEE,
        createdAt: toLocalIso(),
      });
      showAlert('Çalışan eklendi', 'success');
    }

    // Başarılı kayıt sonrası modal kapatılır ve tablo sunucudan yenilenir.
    closeForm();
    await loadEmployees();
  };

  // Sil butonuna basıldığında seed admin ve kendi hesabı korumasını kontrol eder, onay modalı sonrası cascade silme yapar.
  const handleDelete = async (emp) => {
    if (isSeedAdmin(emp)) {
      showAlert('Sistem yöneticisi silinemez', 'warning');
      return;
    }

    if (isSelf(emp)) {
      showAlert('Kendi hesabınızı silemezsiniz', 'warning');
      return;
    }

    // Geri alınamaz işlem için merkezi kırmızı tehlike onay penceresi açılır (window.confirm kullanılmaz).
    const ok = await confirm({
      title: 'Çalışanı sil',
      message: `${emp.name} ve tüm devam kayıtları silinecek. Bu işlem geri alınamaz. Devam edilsin mi?`,
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      danger: true,
    });

    if (!ok) return;

    // userService.remove önce çalışanın tüm devam kayıtlarını, ardından kullanıcıyı siler (cascade delete).
    try {
      await userService.remove(emp.id);
      showAlert('Çalışan silindi', 'success');
      await loadEmployees();
    } catch (err) {
      showAlert(err.message || 'Çalışan silinemedi', 'error');
    }
  };

  // Sayfa başlığı, durum mesajları, kullanıcı tablosu ve çalışan ekle/düzenle modalını render eder.
  return (
    <section className="page">
      {/* Başlık ve yeni çalışan ekleme butonu */}
      <header className="manage-employees__header">
        <h1>Çalışan Yönetimi</h1>
        <button type="button" className="btn" onClick={openCreate}>
          Çalışan Ekle
        </button>
      </header>

      {/* Yükleniyor, hata (tekrar dene) ve boş liste durumları */}
      {loading && <p className="muted">Yükleniyor…</p>}

      {!loading && error && (
        <div className="card manage-employees__error">
          <p>{error}</p>
          <button type="button" className="btn btn--ghost" onClick={loadEmployees}>
            Tekrar dene
          </button>
        </div>
      )}

      {!loading && !error && employees.length === 0 && (
        <p className="muted">Henüz kayıtlı çalışan yok.</p>
      )}

      {/* Kullanıcılar tablosu */}
      {!loading && !error && employees.length > 0 && (
        <div className="employees-table-wrap">
          <table className="employees-table">
            <thead>
              <tr>
                <th>Ad Soyad</th>
                <th>E-posta</th>
                <th>Rol</th>
                <th>Unvan</th>
                <th>Saatlik Ücret</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                // Seed admin ve oturumdaki kullanıcının kendi satırı silmeye karşı kilitli işaretlenir.
                const locked = isSeedAdmin(emp) || isSelf(emp);
                const lockReason = isSeedAdmin(emp)
                  ? 'Sistem yöneticisi silinemez'
                  : 'Kendi hesabınızı silemezsiniz';

                return (
                  <tr key={emp.id}>
                    <td>{emp.name}</td>
                    <td>{emp.email}</td>
                    <td>{ROLE_LABELS[emp.role] ?? emp.role}</td>
                    <td>{emp.position || '—'}</td>
                    <td>{currencyFormatter.format(Number(emp.hourlyRate) || 0)}</td>
                    <td>
                      {/* Düzenle/Sil butonları; kilitli satırlarda aria-disabled, tooltip ve Korumalı rozeti gösterilir. */}
                      <div className="employees-table__actions">
                        <button
                          type="button"
                          className="btn btn--ghost"
                          onClick={() => openEdit(emp)}
                        >
                          Düzenle
                        </button>
                        <button
                          type="button"
                          className={`btn btn--danger${locked ? ' is-locked' : ''}`}
                          aria-disabled={locked || undefined}
                          title={locked ? lockReason : undefined}
                          onClick={() => handleDelete(emp)}
                        >
                          Sil
                        </button>
                        {locked && <span className="badge">Korumalı</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* key={editing ? editing.id : 'new'} modal her açılışta sıfırdan mount edilerek form state'ini temizler. */}
      {formOpen && (
        <EmployeeFormModal
          key={editing ? editing.id : 'new'}
          open
          employee={editing}
          isSeedAdmin={editing ? isSeedAdmin(editing) : false}
          onClose={closeForm}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  );
}
