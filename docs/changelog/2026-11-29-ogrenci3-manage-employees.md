# Çalışan yönetimi (CRUD) ve userService cascade silme

- **Tarih:** 2026-11-29
- **Yazan:** Öğrenci 3 (Sude)
- **Agent:** Antigravity
- **Dal (branch):** `Sude/employee-pages` (Not: `docs/ARCHITECTURE.md` §12'deki `ogrenci3/...` adlandırma biçiminden farklı)
- **Rubrik maddesi:** Madde 5, 8, 9 (Ö3 alanı)

## Ne değişti
- `src/services/userService.js` genişletildi:
  - `SEED_ADMIN_ID = 1` sabiti dışa aktarıldı.
  - `update(id, patch)` içinde seed admin (`id === 1`) için `email` veya `password` değiştirme girişimi hata fırlatacak şekilde korundu.
  - `remove(id)` içine seed admin silme koruması ve ARCHITECTURE.md §4.3 gereği cascade silme eklendi: `attendanceService`'e bağımlı olmadan `api.js` üzerinden `GET /attendance?userId=...` ile kayıtlar bulunup sıralı şekilde `DELETE /attendance/:id` yapılır; 404 dışındaki hatalar yukarı fırlatılır ve bu durumda kullanıcı silinmez.
- `src/components/admin/EmployeeFormModal.jsx` oluşturuldu:
  - Mevcut `Modal`, `.form` ve `.btn` sınıfları kullanılarak çalışan ekleme ve düzenleme formu yazıldı.
  - `validators.js` içindeki `isRequired`, `isValidEmail`, `validatePassword` fonksiyonları kullanıldı (`validators.js`'e dokunulmadı).
  - Düzenlemede şifre boş bırakılırsa payload'a eklenmez ve mevcut şifre korunur.
  - Seed admin düzenlenirken e-posta ve şifre alanları `disabled` ve bilgilendirme metinli yapılır; ad, unvan ve saatlik ücret düzenlenebilir kalır.
  - `hourlyRate` sayısal ve `>= 0` olacak şekilde doğrulanır; e-posta küçük harfe çevrilir.
- `src/pages/admin/ManageEmployees.jsx` ve `src/pages/admin/ManageEmployees.css` oluşturuldu:
  - Çalışan listesi tablosu, yükleniyor, hata ("Tekrar dene" ile) ve boş liste durumları eklendi.
  - Ekleme ve düzenlemede `userService.getByEmail` ile e-posta benzersizliği kontrol edilir (düzenlemede mevcut kullanıcının kendi kaydı hariç tutulur).
  - Silme işleminde `useAlert().confirm({ danger: true })` ile onay alınır; başarı/uyarı/hata mesajları `showAlert` ile gösterilir.
  - Seed admin (`id === 1`) ve oturumdaki admin (`Number(user.id) === Number(emp.id)`) için Sil butonu arayüzde kilitli (`aria-disabled`, `.is-locked`, "Korumalı" etiketi) gösterilir ve tıklandığında uyarı verilir.

## Değişen / eklenen dosyalar
- `src/services/userService.js`
- `src/components/admin/EmployeeFormModal.jsx`
- `src/pages/admin/ManageEmployees.jsx`
- `src/pages/admin/ManageEmployees.css`
- `docs/changelog/2026-11-29-ogrenci3-manage-employees.md`

## Diğer öğrencileri etkileyen değişiklikler
- `src/services/userService.js` yeni bir export ekledi: `SEED_ADMIN_ID` (`1`). Mevcut fonksiyon imzaları (`getAll`, `getById`, `getByEmail`, `create`, `update`, `remove`) değişmedi.
- `userService.update(id, patch)` artık `id === 1` için `email` veya `password` alanı gönderildiğinde hata fırlatır.
- `userService.remove(id)` artık `id === 1` için hata fırlatır ve silinen kullanıcının `attendance` kayıtlarını da `api.js` üzerinden doğrudan siler (Ö2'nin `attendanceService.js` dosyasına bağımlılık eklenmedi).
- Ortak dosyalarda (`AppRoutes.jsx`, `constants.js`, `index.css`, `data/db.json`, `package.json`) değişiklik yapılmadı; `/admin/employees` rotası ve `MENU_ITEMS` satırı zaten mevcuttu. Yeni bağımlılık eklenmedi.

## Alınan kararlar
- Kullanıcı onayıyla seed admin'in şifresinin yanında e-postası da (`admin@eas.local`) kilitlendi; ad, unvan ve saatlik ücret düzenlenebilir bırakıldı.
- Korumalı satırlardaki (seed admin ve oturumdaki admin) Sil butonu `disabled` yerine `aria-disabled="true"` + `.is-locked` ile görsel olarak kilitlendi, böylece tıklandığında `showAlert` ile kullanıcıya neden silinemediği bildirilebiliyor.
- E-posta benzersizliği kontrolü `ManageEmployees` sayfasında `userService.getByEmail` üzerinden yapıldı; çakışma hatası hem toast olarak hem e-posta alanının altında gösterilir.
- `docs/ARCHITECTURE.md` bu adımda güncellenmedi (Ö1'e öneri: §8.2 `userService.js` bölümüne `SEED_ADMIN_ID` ve seed admin koruması notu eklenebilir).

## Doğrulama
- `npm run lint` (`oxlint`): 0 hata, 0 uyarı (36 dosya, 104 kural).
- `npm run build` (`vite build`): başarılı.
- Kod incelemesi tamamlandı (e-posta benzersizliği, seed admin koruması, kendini silme engeli, boş şifreyle düzenleme, cascade silme).

### Doğrulandı (elle test, 2026-11-29, Öğrenci 3)
- Giriş ve `/admin/employees` sayfası açıldı, seed kullanıcılar listelendi.
- Geçerli çalışan ekleme: başarı toast'ı, modal kapanması, e-postanın küçük harfe çevrilmesi ve `data/db.json` içinde doğru alanlar (`id` sayı, `role: "employee"`, `createdAt`, `hourlyRate` sayı, `password` düz metin) doğrulandı.
- Geçersiz veri uyarıları: boş alan, geçersiz e-posta, zayıf şifre ve negatif saatlik ücret durumları doğrulandı.
- E-posta çakışması: ekleme ve düzenlemede (küçük/büyük harf dahil) hem toast hem alan altı hata gösterildi, modal açık kaldı; kendi e-postasıyla kaydetme çakışma sayılmadı; diğer kullanıcının e-postası değişmedi.
- Düzenleme: şifre boşken şifre değişmedi; yeni geçerli şifre `data/db.json`'a yazıldı; zayıf şifre üç hata mesajıyla engellendi ve `data/db.json` değişmedi.
- Silme: Vazgeç ile iptal edildi; gerçek silmede cascade çalıştı (silinen kullanıcının attendance kayıtları silindi, diğer kullanıcıların kayıtları korundu: 5 kayıttan 3'e).
- `confirm()` modalı: ESC ve dış alana tıklama ile kapandı, silme tetiklenmedi (Ö1'in modalı ilk kez gerçek kullanımda test edildi, sorun yok).
- Seed admin (`id === 1`): Sil butonu kilitli, "Korumalı" etiketi ve "Sistem yöneticisi silinemez" uyarısı görüldü; düzenlemede e-posta ve şifre kilitli, ad değiştirilebiliyor; `data/db.json` içinde `admin@eas.local` / `Admin123!` değişmedi.
- Hata durumu: `json-server` kapalıyken liste sayfasında "Sunucuya ulaşılamıyor..." mesajı ve "Tekrar dene" butonu görüldü; sunucu açılınca "Tekrar dene" ile liste geri geldi.
- `json-server` kapalıyken ekleme denemesi: hata toast'ı gösterildi, modal açık kaldı, girilen veriler korundu ve sayfa çökmedi.

### Denenemedi
- Boş liste durumu (seed admin silinemediği için liste boşalmıyor).
- Yükleniyor durumu (lokalde çok hızlı geçtiği için gözlemlenemedi).
- Kendini silme engeli ayrı bir admin hesabıyla (giriş yapılan hesap zaten seed admin olduğu için birlikte test edildi).
- `json-server` kapalıyken düzenleme ve silme denemesi.

### Gözlem (hata değil)
- Dar pencerede Düzenle/Sil butonları alt alta ve Ad Soyad iki satıra kırılıyor. Tam ekranda kontrol edilmedi.

Test verileri `data/db.json`'dan `git checkout` ile geri alındı.

## Açık sorular / sonraki adım
- Admin kendi adını veya unvanını düzenlediğinde `AuthContext` içindeki oturum bilgisi (`localStorage`) yeniden giriş yapana kadar güncellenmez; bunun çözümü Ö1'in `AuthContext.jsx` dosyasına bağlı olduğu için dokunulmadı.
- AlertContext `confirm()` modalı ilk kez Ö3 silme işleminde gerçek kullanımda test edildi (onay, Vazgeç, ESC, dış alana tıklama); sorun bulunmadı. Ö1'e bilgi.
- Denenemeyen durumlar (boş liste, yükleniyor, ayrı admin hesabıyla kendini silme, `json-server` kapalıyken düzenleme/silme) ileride test edilebilir.
- Dar ekran tablo düzeni için isteğe bağlı CSS iyileştirmesi değerlendirilebilir.
- Commit oluşturuldu; push ve PR için kullanıcı onayı bekleniyor.
