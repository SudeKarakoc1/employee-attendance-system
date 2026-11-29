// Sahip: Öğrenci 3
// Çalışan yönetimi (listeleme, ekleme, düzenleme, silme)
import { useCallback, useEffect, useState } from 'react';
import * as userService from '../../services/userService';
import { SEED_ADMIN_ID } from '../../services/userService';
import { useAlert } from '../../context/AlertContext';
import { useAuth } from '../../context/AuthContext';
import { CURRENCY, ROLES } from '../../utils/constants';
import { toLocalIso } from '../../utils/dateUtils';
import EmployeeFormModal from '../../components/admin/EmployeeFormModal';
import './ManageEmployees.css';

const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: CURRENCY,
});

const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Yönetici',
  [ROLES.EMPLOYEE]: 'Çalışan',
};

export default function ManageEmployees() {
  const { user } = useAuth();
  const { showAlert, confirm } = useAlert();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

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

  const isSeedAdmin = (emp) => Number(emp.id) === SEED_ADMIN_ID;
  const isSelf = (emp) => Number(user?.id) === Number(emp.id);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (payload) => {
    if (payload.email) {
      const existing = await userService.getByEmail(payload.email);
      if (existing && (!editing || Number(existing.id) !== Number(editing.id))) {
        const err = new Error('Bu e-posta adresi başka bir kullanıcıya ait');
        err.field = 'email';
        throw err;
      }
    }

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

    closeForm();
    await loadEmployees();
  };

  const handleDelete = async (emp) => {
    if (isSeedAdmin(emp)) {
      showAlert('Sistem yöneticisi silinemez', 'warning');
      return;
    }

    if (isSelf(emp)) {
      showAlert('Kendi hesabınızı silemezsiniz', 'warning');
      return;
    }

    const ok = await confirm({
      title: 'Çalışanı sil',
      message: `${emp.name} ve tüm devam kayıtları silinecek. Bu işlem geri alınamaz. Devam edilsin mi?`,
      confirmText: 'Sil',
      cancelText: 'Vazgeç',
      danger: true,
    });

    if (!ok) return;

    try {
      await userService.remove(emp.id);
      showAlert('Çalışan silindi', 'success');
      await loadEmployees();
    } catch (err) {
      showAlert(err.message || 'Çalışan silinemedi', 'error');
    }
  };

  return (
    <section className="page">
      <header className="manage-employees__header">
        <h1>Çalışan Yönetimi</h1>
        <button type="button" className="btn" onClick={openCreate}>
          Çalışan Ekle
        </button>
      </header>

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
