# README: Roller, Özellikler, İş Kuralları ve Bilinen Sınırlar

- **Tarih:** 2026-12-15
- **Yazan:** Öğrenci 3 (Sude)
- **Agent:** Antigravity
- **Dal (branch):** `Sude/gelistirmeler`
- **Rubrik maddesi:** Ö3 alanı (README); rubrik madde metinleri henüz yok (ARCHITECTURE §13)

## Ne değişti
- README'ye `Roller` (ARCHITECTURE §5'e dayalı yetki tablosu ve kurallar), `Özellikler` (çalışan portalı ve admin paneli), `İş Kuralları` (§10 ve `constants.js`) ve `Bilinen Sınırlar` bölümleri eklendi.
- README'ye yalnızca kodda okunarak doğrulanan özellikler yazıldı. Gece mesaisi çarpanı, net kesinti oranı ve gece/fazla mesai çakışma kuralı "Öneri, ekip onayı bekliyor" olarak etiketlendi.
- `Ekran Görüntüleri` bölümü `<!-- TODO (Ö3) -->` olarak bırakıldı. Kurulum (Ö1) ve Ekip bölümlerine dokunulmadı.

## Değişen / eklenen dosyalar
- `README.md`
- `docs/changelog/2026-12-15-ogrenci3-readme.md` (yeni)

## Diğer öğrencileri etkileyen değişiklikler
Yok.

## Alınan kararlar
- `docs/ARCHITECTURE.md` güncellenmedi.
- Unutulmuş açık kayıt uyarısı (`STALE_OPEN_RECORD_HOURS`, 16 saat) kodda olduğu için Özellikler'e "öneri" etiketiyle yazıldı.

## Açık sorular / sonraki adım
- Gece mesaisi çarpanı (×1.25), net maaş kesinti oranı (%15) ve Yaklaşım B (fazla mesaiye düşen gece saatlerine ayrıca gece primi eklenmemesi) için ekip kararı bekleniyor (ARCHITECTURE §13).
- Rubrik madde metinleri Öğrenci 1'den bekleniyor.
- Ekran görüntüleri sonra eklenecek.
- Ö1/Ö2'ye: `constants.js` içindeki `STALE_OPEN_RECORD_HOURS = 16` (öneri) ARCHITECTURE §9.5 ve §10'da yer almıyor; dokümana eklenmesi veya karara bağlanması gerekiyor.

## Test
Doğrulananlar (kod okuma ile):
- README'deki özelliklerin kodda olduğu şu dosyalar okunarak kontrol edildi: `src/pages/admin/AdminDashboard.jsx`, `ManageEmployees.jsx`, `PayrollReport.jsx`, `AttendanceReport.jsx`; `src/components/admin/EmployeeFormModal.jsx`, `AttendanceEditModal.jsx`, `ExportButtons.jsx`; `src/pages/employee/EmployeeDashboard.jsx`, `MyRecords.jsx`; `src/components/attendance/ClockInOutCard.jsx`; `src/utils/constants.js`, `salaryEngine.js`, `timeCalculations.js`, `csvExport.js`; `src/services/userService.js`, `attendanceService.js`.
- `constants.js` sabit değerleri ARCHITECTURE §9.5 ve §10 ile aynı.

Doğrulanmayanlar:
- Uygulama çalıştırılmadı (`npm run dev`, `npm run lint`, `npm run build` çalıştırılmadı).
- Cascade silme tarayıcıda test edilmedi.
- Microsoft Edge'de test edilmedi.
