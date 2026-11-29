# Çalışan Portalı ve Devam Takip Motoru Tamamlandı

- **Tarih:** 2026-11-28
- **Yazan:** Öğrenci 2 (Karya)
- **Agent:** Antigravity
- **Dal (branch):** karya/clock-in-out
- **Rubrik maddesi:** Madde 2, 5, 7

## Ne değişti
- **Aşama 1 (Doğrulama ve Hesaplama Motoru):**
  - `src/utils/validators.js`: Tarih format ve takvim kontrolü (`isValidDate`) ile zaman sıralaması doğrulaması (`isBefore`) eklendi.
  - `src/utils/timeCalculations.js`: Süre farkı (`diffInMinutes`), saate çevirme (`minutesToHours`), metin formatlama (`formatDuration`), günlük normal/mesai/gece hesabı (`calcDailyHours`), kümülatif toplam (`sumHours`), iş günleri tespiti (`getWorkingDays`), devamsız gün bulma (`getAbsentDays`) ve çakışma kontrolü (`hasOverlap`) saf JS fonksiyonları olarak yazıldı ve test edildi.
- **Aşama 2 (Servis Katmanı):**
  - `src/services/attendanceService.js`: json-server ile iletişim kuran `getByUser`, `getAll`, `getOpenRecord`, `clockIn`, `clockOut`, `update`, `remove` fonksiyonları tamamlandı. Çifte giriş engeli ve otomatik tarih damgalama mekanizmaları kuruldu.
- **Aşama 3 (Arayüz Bileşenleri):**
  - `src/components/attendance/ClockInOutCard.jsx` (+ `ClockInOutCard.css`): Aktif kayda göre dinamik çalışan durum rozeti, saniye saniye işleyen canlı çalışma sayacı, `useAlert` onay/bilgi toast'ları ve giriş/çıkış butonları geliştirildi.
  - `src/components/attendance/AttendanceTable.jsx` (+ `AttendanceTable.css`): Giriş-çıkış saatleri, süreler, mesai rozetleri, BEM metodolojisiyle stillendirilmiş ve `readOnly` parametresiyle hem çalışan hem yönetici kullanımına uygun tablo bileşeni yazıldı.
- **Aşama 4 (Sayfalar ve Entegrasyon):**
  - `src/pages/employee/EmployeeDashboard.jsx`: Çalışan ana paneli; giriş-çıkış kartı, bugünkü çalışma/mesai özeti ve son hareketler tablosu ile entegre edildi.
  - `src/pages/employee/MyRecords.jsx`: Çalışanın geçmiş devam kayıtlarını başlangıç/bitiş tarihine göre filtreleyebildiği, "Bu Hafta" ve "Bu Ay" hızlı filtrelerini kullanabildiği, toplam çalışma/mesai saatlerini ve devamsız gün listesini görebildiği sayfa tamamlandı.

## Değişen / eklenen dosyalar
- `src/utils/validators.js`
- `src/utils/timeCalculations.js`
- `src/services/attendanceService.js`
- `src/components/attendance/ClockInOutCard.jsx`
- `src/components/attendance/ClockInOutCard.css`
- `src/components/attendance/AttendanceTable.jsx`
- `src/components/attendance/AttendanceTable.css`
- `src/pages/employee/EmployeeDashboard.jsx`
- `src/pages/employee/MyRecords.jsx`
- `docs/changelog/2026-11-28-ogrenci2-calisan-portali-ve-devam-motoru.md`

## Diğer öğrencileri etkileyen değişiklikler
- **Öğrenci 3 için hazır API ve Fonksiyonlar:**
  - `attendanceService.getAll({ from, to })`: Yönetici devam ve bordro raporları için tüm personelin kayıtlarını çeker.
  - `attendanceService.update(id, data)` & `remove(id)`: Yönetici için yoklama kaydı düzenleme ve silme desteği hazır.
  - `timeCalculations.sumHours(records)`: Bordro ve maaş hesabı (`salaryEngine.js`) için personelin normal, fazla mesai ve gece çalışma saati toplamlarını verir.
  - `timeCalculations.getAbsentDays(records, from, to)`: Devam/devamsızlık raporlarında gelmeyen personelin günlerini tespit etmek için kullanılabilir.
  - `AttendanceTable`: `readOnly={false}` prop'u verilerek yönetici sayfalarında doğrudan tekrar kullanılabilir (onEdit ve onDelete callback'leri mevcuttur).

## Alınan kararlar
- Yok. `docs/ARCHITECTURE.md` içindeki tüm veri modellerine, saat dilimsiz ISO formatlarına, import kurallarına ve fonksiyon imzalarına %100 sadık kalındı.

## Açık sorular / sonraki adım
- Yok. Öğrenci 2'ye ait tüm aşamalar, bileşenler ve sayfalar başarıyla tamamlandı ve derleme doğrulaması yapıldı.
