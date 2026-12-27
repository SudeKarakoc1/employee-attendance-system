// users koleksiyonu CRUD. docs/ARCHITECTURE.md §8.2
// Sahip: Öğrenci 1 oluşturdu, Öğrenci 3 genişletir.
// Öğrenci 3: remove cascade + seed admin koruması
// Merkezi axios istemcisi; tüm HTTP istekleri bu instance üzerinden json-server'a gider.
import { api } from './api.js';

// Sistemdeki korunan ana yöneticinin (seed admin) sabit kimliği; silinemez ve giriş bilgileri değiştirilemez.
export const SEED_ADMIN_ID = 1;

// E-posta karşılaştırma ve kayıt tutarlılığı için baş/son boşlukları temizler ve küçük harfe çevirir.
const normalizeEmail = (email) => String(email ?? '').trim().toLowerCase();

// Tüm kullanıcıları GET /users ile getirir.
export async function getAll() {
  const { data } = await api.get('/users');
  return data;
}

// Verilen sayısal id'ye sahip tek kullanıcıyı GET /users/:id ile getirir.
export async function getById(id) {
  const { data } = await api.get(`/users/${id}`);
  return data;
}

/** Tek kullanıcı veya null döner. */
export async function getByEmail(email) {
  // E-posta normalize edilerek sorgu parametresiyle aranır; json-server dizi döndürür.
  const { data } = await api.get('/users', { params: { email: normalizeEmail(email) } });
  // Eşleşen ilk kaydı döner; kayıt yoksa undefined yerine null döner.
  return data[0] ?? null;
}

// Yeni kullanıcı oluşturur; e-posta normalize edilerek POST /users ile kaydedilir.
export async function create(user) {
  const { data } = await api.post('/users', { ...user, email: normalizeEmail(user.email) });
  return data;
}

// Kullanıcı bilgilerini kısmi olarak (PATCH) günceller; seed admin'in e-posta ve şifresini korur.
export async function update(id, patch) {
  // Seed admin (id: 1) için e-posta veya şifre güncelleme girişimini servis katmanında engeller.
  if (Number(id) === SEED_ADMIN_ID && (patch.password !== undefined || patch.email !== undefined)) {
    throw new Error('Sistem yöneticisinin e-postası ve şifresi değiştirilemez');
  }
  // Yalnızca e-posta alanı gönderildiyse normalize ederek istek gövdesini hazırlar.
  const body = patch.email ? { ...patch, email: normalizeEmail(patch.email) } : patch;
  const { data } = await api.patch(`/users/${id}`, body);
  return data;
}

// Kullanıcıyı ve ona bağlı tüm devam kayıtlarını (cascade delete) veritabanından siler.
export async function remove(id) {
  // Karşılaştırma ve sorgu tutarlılığı için id sayısal tipe çevrilir.
  const userId = Number(id);
  // Seed admin (id: 1) hiçbir koşulda silinemez.
  if (userId === SEED_ADMIN_ID) {
    throw new Error('Sistem yöneticisi silinemez');
  }
  // ARCHITECTURE §4.3: önce attendance kayıtları silinir. attendanceService'e bağımlı değil (Ö2 dosyası).
  // json-server'da otomatik ON DELETE CASCADE olmadığından yetim kayıt kalmaması için kullanıcının kayıtları çekilir.
  const { data: records } = await api.get('/attendance', { params: { userId } });
  // Her devam kaydı sırayla silinir; kayıt başka bir işlemde zaten silindiyse 404 yutulur, diğer hatalar fırlatılır.
  for (const record of records) {
    try {
      await api.delete(`/attendance/${record.id}`);
    } catch (err) {
      if (err?.response?.status !== 404) {
        throw err;
      }
    }
  }
  // İlişkili tüm attendance kayıtları temizlendikten sonra kullanıcı kaydı silinir.
  await api.delete(`/users/${userId}`);
}
