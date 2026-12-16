# Employee Attendance System

Employee attendance tracking, working hours and payroll reporting system.

Advanced Web Design with React dersi, Proje-8. Çalışan giriş-çıkış kaydı, maaş hesabı için çalışma süresi hesaplama ve devam raporları.

> Mimari ve kurallar için `docs/ARCHITECTURE.md`, AI ajanları için `AGENTS.md`.

## Kurulum (Öğrenci 1)

### Gereksinimler

| Araç    | Sürüm                           | Kontrol          |
|---------|---------------------------------|------------------|
| Node.js | **22.12 veya üzeri**            | `node --version` |
| npm     | 10 veya üzeri (Node ile gelir)  | `npm --version`  |
| Git     | Güncel bir sürüm                | `git --version`  |

Node 22 şart: `concurrently` 10 ve Vite 8 daha eski sürümlerde çalışmaz. Sürüm yükseltmek için nvm kullananlar `nvm install 22 && nvm use 22`, Windows kullananlar nodejs.org'dan LTS kurulumunu yapabilir.

### Adımlar

```bash
git clone https://github.com/SudeKarakoc1/employee-attendance-system.git
cd employee-attendance-system
npm install
npm run dev
```

Tarayıcıda http://localhost:5173 adresini aç ve aşağıdaki test hesaplarından biriyle giriş yap.

`npm run dev` iki süreci birlikte başlatır:

| Süreç        | Adres                  | Görev                                        |
|--------------|------------------------|----------------------------------------------|
| Vite (React) | http://localhost:5173  | Arayüz, anlık yenileme                       |
| json-server  | http://localhost:3001  | REST API, `data/db.json` dosyasını sunar     |

### Komutlar

| Komut             | Ne yapar                                                                 |
|-------------------|--------------------------------------------------------------------------|
| `npm run dev`     | Vite + json-server birlikte (günlük geliştirme)                          |
| `npm run client`  | Sadece Vite                                                              |
| `npm run server`  | Sadece json-server                                                       |
| `npm run build`   | `dist/` altına üretim derlemesi                                          |
| `npm run preview` | Üretim derlemesini yerelde sunar; `npm run server` ayrıca çalışmalı      |
| `npm run lint`    | oxlint ile kod kontrolü                                                  |

### Test hesapları

| Rol      | E-posta            | Şifre       |
|----------|--------------------|-------------|
| admin    | admin@eas.local    | Admin123!   |
| employee | ayse@eas.local     | Ayse123!    |
| employee | mehmet@eas.local   | Mehmet123!  |

Yeni çalışan hesabı için Kayıt Ol sayfası kullanılır; admin hesabı yalnızca seed veriden gelir.

### Veritabanı

- Veritabanı `data/db.json` dosyasıdır. json-server bu dosyayı okur ve her değişikliği doğrudan dosyaya yazar; ayrı bir kurulum gerekmez.
- Seed veri: 1 admin, 2 çalışan, 3 devam kaydı. Admin hesabı silinmez, şifresi değiştirilmez.
- Seed veriyi sıfırlamak için sunucuyu durdurup `git checkout -- data/db.json` çalıştır.
- Şifreler ders projesi olduğu için düz metin tutulur. Gerçek bir sistemde hash'lenmesi gerekir.
- API uçları: `GET`/`POST` `http://localhost:3001/users`, `GET`/`PATCH`/`DELETE` `/users/:id`; aynı yapı `/attendance` için geçerli. Ayrıntı: `docs/ARCHITECTURE.md` §8.

### Sık karşılaşılan sorunlar

- **Girişte "Sunucuya ulaşılamıyor" uyarısı.** json-server çalışmıyor. `npm run server` ya da `npm run dev` ile başlat.
- **`EADDRINUSE :3001` hatası.** Port dolu. macOS/Linux'ta `lsof -i :3001` ile süreci bul ve `kill` et; Windows'ta `netstat -ano | findstr 3001` ile PID'yi bul, `taskkill /PID <pid> /F`.
- **Vite 5174'te açıldı.** 5173 doluydu, Vite otomatik olarak sonraki portu seçer. Terminaldeki adresi kullan, sorun değil.
- **`npm run dev` hemen kapanıyor veya engine uyarısı veriyor.** Node sürümü 22'nin altında. Node 22.12+ kur.
- **Giriş yapmadan panele düşüyor veya oturum tuhaf davranıyor.** Tarayıcıda eski `eas_session` kaydı kalmış. DevTools > Application > Local Storage altından sil.
- **İlk açılışta sayfa kendini yeniliyor.** Vite bağımlılık önbelleği bozulmuş. `rm -rf node_modules/.vite` sonra tekrar `npm run dev`.

### Geliştirme akışı

- `main` dalı korumalıdır. `ogrenciN/konu` biçiminde bir daldan PR açılır.
- Her PR `docs/changelog/` altına bir kayıt içerir; şablon `docs/changelog/_TEMPLATE.md`.
- Commit mesajı: `feat(auth): ...`, `fix(attendance): ...`, `docs: ...`.
- AI ajanı (Claude Code, Cursor, Copilot vb.) kullanıyorsan `AGENTS.md` otomatik okunur; ajana hangi öğrenci olduğunu söyle.
- Teslim öncesi `npm run lint` ve `npm run build` temiz olmalı.

## Roller

| İşlem                                  | admin | employee                         |
|----------------------------------------|:-----:|:--------------------------------:|
| Giriş / çıkış (login, logout)          |  ✔    |  ✔                               |
| Kayıt Ol ile hesap açma                |  –    |  ✔ (girişsiz, yalnızca employee) |
| Clock in / clock out                   |  –    |  ✔ (yalnızca kendisi)            |
| Kendi devam kayıtlarını görme          |  –    |  ✔                               |
| Tüm devam kayıtlarını görme            |  ✔    |  –                               |
| Devam kaydı düzenleme / silme          |  ✔    |  –                               |
| Çalışan ekleme / düzenleme / silme     |  ✔    |  –                               |
| Bordro ve devam raporları              |  ✔    |  –                               |
| Yönetici paneli                        |  ✔    |  –                               |

- Admin clock in / clock out yapmaz.
- Çalışan kendi kaydını düzenleyemez ve silemez (sahte mesai önlemi); düzeltme için yöneticiye başvurur.
- Seed admin (`admin@eas.local`) silinemez, e-postası ve şifresi değiştirilemez. Admin kendi hesabını da silemez.
- Yetki rota düzeyinde `ProtectedRoute` ile kontrol edilir; yanlış rol `/unauthorized` sayfasına yönlenir. Ayrıntı: `docs/ARCHITECTURE.md` §5–§6.

## Özellikler

### Çalışan portalı

- **Panel** (`/employee`): Clock in / clock out butonu, açık kayıt için canlı sayaç; bugünkü özet (toplam, normal, fazla mesai, gece saati); son 5 günün kayıtları.
- **Unutulmuş kayıt uyarısı:** Açık kayıt 16 saatten uzun süredir açıksa uyarı çıkar ve clock out devre dışı kalır; kapatma için yöneticiye başvurulur (eşik `STALE_OPEN_RECORD_HOURS`, öneri).
- **Kayıtlarım** (`/employee/records`): Tarih aralığı filtresi, Temizle, "Bu Hafta" / "Bu Ay" hızlı filtreleri; toplam, normal, fazla mesai ve gece saati kartları; aralık seçiliyse devamsız gün sayısı ve tarihleri. Tablo salt okunurdur.

### Admin paneli

- **Yönetici Paneli** (`/admin`): Tarih aralığı seçimi (varsayılan: ayın ilk günü – bugün). Kartlar: toplam çalışan, bugün giriş yapan, açık kayıt, toplam çalışma saati, fazla mesai, ortalama devam oranı. Günlük çalışma trendi: her iş günü için saat çubuğu ve o gün kaydı olan kişi sayısı (en fazla son 31 iş günü). Çalışanlar, Bordro ve Devam Raporu için hızlı erişim.
- **Çalışanlar** (`/admin/employees`): Kullanıcı listesi (ad, e-posta, rol, unvan, saatlik ücret). Modal formla ekleme ve düzenleme; e-posta benzersizliği ve şifre kuralı kontrol edilir, düzenlemede boş bırakılan şifre değişmez. Silme onay penceresiyle yapılır ve çalışanın tüm devam kayıtlarını da siler. Seed admin ve oturumdaki admin "Korumalı" işaretlidir.
- **Bordro** (`/admin/payroll`): Tarih aralığına göre çalışan başına normal, fazla mesai ve gece saati, brüt, net, devamsız gün; toplam satırı. Toplam brüt, toplam net ve toplam mesai kartları. Açık kaydı olan çalışanlar için uyarı.
- **Devam Raporu** (`/admin/attendance`): Çalışan başına gelinen gün, devamsız gün, devam oranı, toplam saat; toplam satırı. Toplam devamsız gün, ortalama devam oranı, toplam çalışma saati ve açık kayıt kartları. "Detay" ile seçilen çalışanın devamsız tarihleri ve kayıt tablosu açılır; kayıt buradan **düzenlenir** (giriş, çıkış, not; çakışma kontrolüyle) veya onayla **silinir**.
- **CSV indir / Yazdır** (Bordro ve Devam Raporu, veri varken): CSV Türkçe Excel uyumludur (ayraç `;`, ondalık virgül, UTF-8 BOM); dosya adı `bordro_<başlangıç>_<bitiş>.csv` veya `devam_raporu_<başlangıç>_<bitiş>.csv`. Yazdır, tarayıcının yazdırma penceresini açar; menü, filtreler ve butonlar çıktıda gizlenir.

Raporlar yalnızca `employee` rolündeki kullanıcıları kapsar.

## İş Kuralları

| Kural                          | Değer / Davranış                                                              | Durum                          |
|--------------------------------|-------------------------------------------------------------------------------|--------------------------------|
| Günlük normal çalışma          | 8 saat (`WORK_HOURS_PER_DAY`)                                                 | Kabul                          |
| Fazla mesai                    | Günde 8 saati aşan kısım, ×1.5 (`OVERTIME_MULTIPLIER`)                        | Kabul                          |
| Çalışma günleri                | Pazartesi–Cuma (`WORKING_DAYS`)                                               | Kabul                          |
| Devamsızlık                    | Çalışma günü olup hiç kaydı olmayan gün; gelecek günler sayılmaz              | Kabul                          |
| Açık kayıt                     | Kullanıcı başına en fazla 1; açık kayıt varken clock in engellenir            | Kabul                          |
| Para birimi                    | TRY (`CURRENCY`), `Intl.NumberFormat('tr-TR')`                                | Kabul                          |
| Gece mesaisi                   | 22:00–06:00 arası saatler, ×1.25 (`NIGHT_SHIFT`)                              | **Öneri, ekip onayı bekliyor** |
| Net maaş                       | Brüt × (1 − 0,15) (`DEDUCTION_RATE`)                                          | **Öneri, ekip onayı bekliyor** |
| Gece + fazla mesai çakışması   | Fazla mesaiye düşen gece saatleri yalnızca ×1.5 ile ödenir, ayrıca gece primi eklenmez | **Öneri, ekip onayı bekliyor** |

- Brüt = saatlik ücret × (normal saat + fazla mesai × 1.5 + fazla mesaiyle çakışmayan gece saati × 0.25).
- Bordrodaki "Gece (saat)" sütunu toplam gece saatini gösterir; brüte yalnızca fazla mesaiyle çakışmayan kısım prim olarak girer.
- Gece yarısını geçen vardiya giriş gününe sayılır. Devamsızlık için ayrıca kesinti yapılmaz.
- Değerler `src/utils/constants.js` içinden okunur; ayrıntı `docs/ARCHITECTURE.md` §10.

## Bilinen Sınırlar

- CSV dışa aktarma yalnızca özet satırlarını ve toplam satırını içerir; çalışan detay kayıtları dahil değildir.
- Kapanmamış (`clockOut: null`) kayıt 0 saat sayılır ve o gün devamsız sayılmaz. Bordro ve Devam Raporu bu durumda uyarı gösterir.
- Kayıtlar giriş gününe (`date`) göre filtrelenir; rapor başlangıç tarihinden önce açılıp hâlâ kapanmamış kayıtlar rapora girmez.
- Şifreler düz metin tutulur (bkz. Kurulum › Veritabanı).
- Çalışan silinince devam kayıtlarının da silinmesi (cascade) kod incelemesiyle sözleşmeye (`docs/ARCHITECTURE.md` §4.3, §8.2) uygundur; tarayıcıda test edilmemiştir.

## Ekran Görüntüleri
<!-- TODO (Ö3) -->

## Ekip
- Öğrenci 1: Mimari, Auth & Global Sistemler
- Öğrenci 2: Çalışan Portalı & Devamlılık Motoru
- Öğrenci 3: Admin Paneli, Bordro & Raporlama
