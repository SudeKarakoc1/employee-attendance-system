// users koleksiyonu CRUD. docs/ARCHITECTURE.md §8.2
// Sahip: Öğrenci 1 oluşturdu, Öğrenci 3 genişletir.
// Öğrenci 3: remove cascade + seed admin koruması
import { api } from './api.js';

export const SEED_ADMIN_ID = 1;

const normalizeEmail = (email) => String(email ?? '').trim().toLowerCase();

export async function getAll() {
  const { data } = await api.get('/users');
  return data;
}

export async function getById(id) {
  const { data } = await api.get(`/users/${id}`);
  return data;
}

/** Tek kullanıcı veya null döner. */
export async function getByEmail(email) {
  const { data } = await api.get('/users', { params: { email: normalizeEmail(email) } });
  return data[0] ?? null;
}

export async function create(user) {
  const { data } = await api.post('/users', { ...user, email: normalizeEmail(user.email) });
  return data;
}

export async function update(id, patch) {
  if (Number(id) === SEED_ADMIN_ID && (patch.password !== undefined || patch.email !== undefined)) {
    throw new Error('Sistem yöneticisinin e-postası ve şifresi değiştirilemez');
  }
  const body = patch.email ? { ...patch, email: normalizeEmail(patch.email) } : patch;
  const { data } = await api.patch(`/users/${id}`, body);
  return data;
}

export async function remove(id) {
  const userId = Number(id);
  if (userId === SEED_ADMIN_ID) {
    throw new Error('Sistem yöneticisi silinemez');
  }
  // ARCHITECTURE §4.3: önce attendance kayıtları silinir. attendanceService'e bağımlı değil (Ö2 dosyası).
  const { data: records } = await api.get('/attendance', { params: { userId } });
  for (const record of records) {
    try {
      await api.delete(`/attendance/${record.id}`);
    } catch (err) {
      if (err?.response?.status !== 404) {
        throw err;
      }
    }
  }
  await api.delete(`/users/${userId}`);
}
