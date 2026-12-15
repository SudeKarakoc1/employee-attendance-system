# CSV dışa aktarma bileşen ve util sözleşmeleri belgelendi

- **Tarih:** 2026-12-15
- **Yazan:** Öğrenci 1 (Yakup Tekeli)
- **Agent:** Codex
- **Dal (branch):** ogrenci1/fix-guest-route-role
- **Rubrik maddesi:** Madde 3, 4, 6 (mimari ve ortak sözleşmeler)

## Ne değişti
- PR #12 ile eklenen `components/admin/ExportButtons.jsx`, `docs/ARCHITECTURE.md` §3 klasör ağacına eklendi.
- PR #12 ile eklenen `utils/csvExport.js`, §3 klasör ağacına eklendi.
- §9.6 altında `buildCsv(headers, rows)` imzası; noktalı virgül ayırıcı, ondalık virgül ve BOM sorumluluğu dokümante edildi.

## Değişen / eklenen dosyalar
- `docs/ARCHITECTURE.md`
- `docs/changelog/2026-12-15-ogrenci1-csv-export-mimarisi-2.md`

## Diğer öğrencileri etkileyen değişiklikler
- Ö3'ün `ExportButtons` bileşeni ve `buildCsv` util sözleşmesi mimari dokümanın klasör ağacı ve utils bölümüne eklendi.
- Fonksiyon imzası değiştirilmedi; doküman PR #12'deki mevcut uygulamayla eşleştirildi.

## Alınan kararlar
- `buildCsv` yalnızca CSV metnini üretir ve BOM eklemez; UTF-8 BOM indirme sırasında `ExportButtons` tarafından eklenir.
- `docs/ARCHITECTURE.md` §3 ve §9.6 güncellendi.

## Açık sorular / sonraki adım
- Yok.
