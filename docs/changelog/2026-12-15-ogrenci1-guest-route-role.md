# GuestRoute rol uyumsuz geri dönüşü engellendi

- **Tarih:** 2026-12-15
- **Yazan:** Öğrenci 1 (Yakup Tekeli)
- **Agent:** Codex
- **Dal (branch):** ogrenci1/fix-guest-route-role
- **Rubrik maddesi:** Madde 3, 4, 6 (auth ve rol tabanlı yönlendirme)

## Ne değişti
- `GuestRoute`, `location.state.from.pathname` hedefini kullanmadan önce giriş yapan kullanıcının rol rotasıyla uyumlu olup olmadığını kontrol edecek şekilde düzeltildi.
- Admin için yalnızca `/admin` ve `/admin/*`; employee için yalnızca `/employee` ve `/employee/*` geri dönüş hedefi kabul ediliyor.
- Önceki oturumdan kalan hedef yeni kullanıcının rolüyle uyumsuzsa kullanıcı `HOME_BY_ROLE[user.role]` paneline yönlendiriliyor.
- Bilinmeyen veya eksik rol durumundaki mevcut `/login` güvenli dönüşü korundu.
- `docs/ARCHITECTURE.md` içindeki `GuestRoute` yönlendirme kuralı yeni davranışla eşleştirildi.

## Değişen / eklenen dosyalar
- `src/routes/GuestRoute.jsx`
- `docs/ARCHITECTURE.md`
- `docs/changelog/2026-12-15-ogrenci1-guest-route-role.md`

## Diğer öğrencileri etkileyen değişiklikler
- Çıkıştan sonra farklı rolle giriş yapıldığında önceki rolün sayfasına gidilip 403 görülmesi engellendi.
- Rota, context veya fonksiyon imzası değişmedi; yeni bağımlılık eklenmedi.

## Alınan kararlar
- `state.from` hedefinin rol uyumu, kullanıcının `HOME_BY_ROLE` köküyle aynı olması veya bu kökün `/` ile başlayan alt rotası olması üzerinden belirlenir.
- Rol uyumsuz hedefler için 403 sayfasına göndermek yerine kullanıcının kendi ana paneli güvenli varsayılan kabul edildi.
- `docs/ARCHITECTURE.md` §7.3 güncellendi.

## Test
- `npm run lint`: başarılı, uyarı ve hata yok.
- `npm run build`: başarılı, 122 modül dönüştürüldü.
- Tarayıcıda employee hedefi (`/employee`) açıkken admin ile giriş yapıldı; `/admin` yönetici paneline yönlendirildi.
- Tarayıcıda admin hedefi (`/admin`) açıkken Ayşe employee hesabıyla giriş yapıldı; `/employee` çalışan paneline yönlendirildi.
- Aynı role ait alt rota dönüşleri korundu: Ayşe → `/employee/records`, admin → `/admin/payroll`.
- Testlerde yalnızca GET istekleri oluştu; `data/db.json` değişmedi.

## Açık sorular / sonraki adım
- Yok.
