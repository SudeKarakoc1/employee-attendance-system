# Mimari bileşen ve hesaplama sözleşmeleri güncellendi

- **Tarih:** 2026-12-14
- **Yazan:** Öğrenci 1 (Yakup Tekeli)
- **Agent:** Codex
- **Dal (branch):** ogrenci1/docs-architecture-contracts
- **Rubrik maddesi:** Madde 3, 4, 6 (mimari ve ortak sözleşmeler)

## Ne değişti
- Klasör ağacına admin devam kaydı düzenleme bileşeni `AttendanceEditModal.jsx` eklendi.
- `StatSummaryCard({ title, value, hint })` bileşen imzası ve `hint` davranışı dokümante edildi.
- `calcDailyHours` dönüş sözleşmesine mevcut koddaki `total` alanı eklendi.
- `buildPayrollRow` dönüş sözleşmesinde `absentDays` alanının `string[]` olduğu belirtildi.

## Değişen / eklenen dosyalar
- `docs/ARCHITECTURE.md`
- `docs/changelog/2026-12-14-ogrenci1-mimari-sozlesmeler.md`

## Diğer öğrencileri etkileyen değişiklikler
- Ö2'nin `calcDailyHours` sözleşmesi artık `{ regular, overtime, night, total }` dönüşünü açıkça gösteriyor.
- Ö3'ün `StatSummaryCard` ve `buildPayrollRow` sözleşmeleri gerçek uygulamayla eşleştirildi; `absentDays`, `"YYYY-MM-DD"` değerlerinden oluşan bir dizidir.
- Ö3'e ait `AttendanceEditModal.jsx` klasör ağacına eklendi.

## Alınan kararlar
- `docs/ARCHITECTURE.md` §3, §7.5, §9.2 ve §9.3 mevcut uygulama sözleşmeleriyle eşleştirildi.
- Yeni iş kuralı kararı alınmadı; gece mesaisi katsayısı ve net maaş kesinti oranı açık karar olarak kaldı.

## Açık sorular / sonraki adım
- Gece mesaisi ×1.25 ve net maaşta %15 kesinti için ekip onayı hâlâ bekleniyor.
