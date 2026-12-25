# Yeni görsel tema (sıcak palet, DM Sans, düz CSS)

- **Tarih:** 2026-12-25
- **Yazan:** Öğrenci 3 (Sude)
- **Agent:** Antigravity
- **Dal (branch):** develop (kullanıcı onayıyla yeni dal açılmadan doğrudan `develop` üzerinde çalışıldı)
- **Rubrik maddesi:** Ö3 alanı + ekip onaylı genel görsel tema

## Ne değişti
- `index.html` dosyasına Google Fonts `DM Sans` (400, 500, 600, 700) bağlantısı eklendi; `src/styles/index.css` içinde `:root` fontu `'DM Sans', system-ui, sans-serif` olarak ayarlandı ve `button`, `input`, `select`, `textarea` elemanlarının bu fontu devralması sağlandı.
- Yeni sıcak renk paleti (`#FFF8F3` arka plan, `#FFFFFF` yüzey, `#F0DDD0` kenarlık, `#2D1B12` metin, `#7A5C4A` ikincil metin, `#C2410C` / `#9A3412` ana renk, `#B42318` tehlike, `#E0C8B8` input kenarlığı, `#F7EAE0` tablo satır çizgisi) CSS değişkenleriyle tanımlandı.
- Yan menü (`220px`, `#2D1B12` zemin, `#F5E6DC` metin, `#FB923C` süs saat ikonu, `#C2410C` aktif öğe) ve üst bar (beyaz zemin, `#F0DDD0` alt kenarlık) yeni temaya uyarlandı.
- Tüm sayfa ve bileşenlere ortak tema kuralları uygulandı: `32px` sayfa iç boşluğu, `26px` sayfa başlığı, `12px` köşeli ve `20px` iç boşluklu düz kartlar, `8px` köşeli ve en az `44px` yüksekliğinde buton/input'lar, `14px` yatay kaydırmalı tablolar, tam yuvarlak `12px` durum etiketleri, `30px` kalın özet kart değerleri, `48px` kalın `#C2410C` canlı sayaç ve `400px` ortalanmış giriş/kayıt/hata kartları.
- Mobil uyumlu düzen ve `ExportButtons.css` içindeki `@media print` yazdırma kuralları (çıktıda üst bar ve yan menünün gizlenmesi) korundu.
- `EmployeeDashboard.jsx` ve `MyRecords.jsx` içindeki görünüm amaçlı satır içi `style` tanımları yeni `src/pages/employee/EmployeePages.css` dosyasına taşındı; state, hook, event handler ve veri akışı kodlarına dokunulmadı.

## Değişen / eklenen dosyalar
- `index.html`
- `src/styles/index.css`
- `src/components/layout/Layout.css`
- `src/components/layout/Sidebar.jsx`
- `src/components/ui/Modal.css`
- `src/components/ui/ToastAlert.css`
- `src/components/ui/StatSummaryCard.css`
- `src/components/attendance/ClockInOutCard.css`
- `src/components/attendance/ClockInOutCard.jsx`
- `src/components/attendance/AttendanceTable.css`
- `src/components/attendance/AttendanceTable.jsx`
- `src/components/admin/ExportButtons.css`
- `src/pages/employee/EmployeePages.css` (yeni)
- `src/pages/employee/EmployeeDashboard.jsx`
- `src/pages/employee/MyRecords.jsx`
- `src/pages/admin/AdminDashboard.css`
- `src/pages/admin/ManageEmployees.css`
- `src/pages/admin/PayrollReport.css`
- `src/pages/admin/AttendanceReport.css`
- `src/pages/auth/Login.jsx`
- `src/pages/auth/Register.jsx`
- `src/pages/NotFound.jsx`
- `src/pages/Unauthorized.jsx`
- `docs/ARCHITECTURE.md`
- `docs/changelog/2026-12-25-ogrenci3-yeni-tema.md` (yeni)

## Diğer öğrencileri etkileyen değişiklikler
Ekip onayı doğrultusunda yalnızca görsel tema kapsamında Öğrenci 1 ve Öğrenci 2 dosyalarında stil ve sarmalayıcı değişiklikleri yapıldı. Hiçbir fonksiyon imzası, rota, servis, context, util, `data/db.json` alanı, bağımlılık veya Türkçe metin değiştirilmedi.

- **Ortak / Öğrenci 1 dosyaları:**
  - `index.html`: Google Fonts DM Sans bağlantısı eklendi.
  - `src/styles/index.css`: Yeni renk/etiket/köşe değişkenleri eklendi; `--shadow: none` yapıldı; `.btn--danger` tablo ve satır içi silme butonları için beyaz zemin + `#E0C8B8` kenarlık + `#B42318` metin olarak güncellendi (onay modalı altındaki `.modal__footer .btn--danger` ise `Modal.css` içinde dolu `#B42318` zemin + beyaz yazı olarak tanımlandı). Ortak tablo kuralları ile `.tag`, `.auth-card`, `.status-card` sınıfları eklendi.
  - `src/components/layout/Layout.css` ve `Sidebar.jsx`: Koyu yan menü ve beyaz üst bar stilleri uygulandı; `Sidebar.jsx` içine yalnızca süs amaçlı saat SVG ikonu eklendi (`Navbar.jsx` değiştirilmedi).
  - `src/components/ui/Modal.css` ve `ToastAlert.css`: Modal, onay penceresi ve toast stilleri yeni temaya uyarlandı.
  - `src/pages/auth/Login.jsx`, `Register.jsx`, `src/pages/NotFound.jsx`, `Unauthorized.jsx`: İçerikler `.auth-card` (hata sayfalarında `.auth-card status-card`) içine sarıldı; `Login.jsx` kartının üstüne süs amaçlı saat SVG ikonu eklendi.
- **Öğrenci 2 dosyaları:**
  - `src/components/attendance/ClockInOutCard.css` ve `ClockInOutCard.jsx`: `48px` kalın `#C2410C` canlı sayaç ve yeni etiket stilleri uygulandı; açık kayıt notundaki satır içi `style` yerine `.clock-card__note` sınıfı kullanıldı; kullanıcı onayıyla "Çıkış Yap (Clock Out)" butonu mockup'taki gibi dolu turuncu olacak şekilde `btn btn--danger clock-card__btn` → `btn clock-card__btn` olarak güncellendi.
  - `src/components/attendance/AttendanceTable.css` ve `AttendanceTable.jsx`: Tablo yeni kart ve satır temasına uyarlandı; Düzenle/Sil butonlarındaki satır içi küçük `padding`/`fontSize` stili kaldırılarak global `44px` `.btn` yüksekliği geçerli kılındı.
  - `src/pages/employee/EmployeePages.css` (yeni), `EmployeeDashboard.jsx`, `MyRecords.jsx`: Satır içi görünüm stilleri `emp-*` CSS sınıflarına taşındı ve iki bileşene `./EmployeePages.css` import'u eklendi.

## Alınan kararlar
- `docs/ARCHITECTURE.md` §13 "Stil yaklaşımı" kararı **Düz CSS (2026-12-25)** olarak güncellendi.
- `docs/ARCHITECTURE.md` üst satırdaki "Son güncelleme" bilgisi, §2 teknoloji tablosundaki `Stil` notu ve §3 klasör ağacı (`pages/employee/EmployeePages.css`) güncellendi.

## Açık sorular / sonraki adım
- **Mockup'ta olup uygulamada bulunmayan ve kapsam dışı bırakılan eksik özellikler:**
  - `ManageEmployees`: İsim/rol arama kutusu, "Today" durum sütunu/etiketleri, "Hours (month)" ve "Overtime" sütunları, başlık altı açıklama metni.
  - `EmployeeDashboard`: Today / This month / Overtime özet kartları (uygulamada aylık toplam yerine günlük özet listesi bulunuyor), son kayıtlar tablosunda "Status" sütunu, saate göre selamlama başlığı.
  - `Login`: "Attendance" marka başlığı, alt açıklama metni ve input placeholder'ları.
  - `Sidebar`: "Sign out" menü öğesi (uygulamada çıkış butonu üst barda tutuluyor).
- **`ClockInOutCard` çıkış butonu:** Karar: dolu turuncu (`btn clock-card__btn`), kullanıcı onayıyla uygulandı.
- **Doğrulama:** `npm run lint` (0 uyarı, 0 hata) ve `npm run build` (hatasız) geçti; `git status` ve `git diff` ile `data/`, `src/services/`, `src/utils/`, `src/context/`, `src/routes/`, `package.json`, `vite.config.js` ve `Navbar.jsx` dosyalarının değişmediği doğrulandı. Değişiklikler `develop` dalında commit edildi; push işlemi kullanıcı testi sonrasında ayrıca talep edildiğinde yapılacak.
