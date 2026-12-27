// Sahip: Öğrenci 3
// Özet kart: başlık, değer ve isteğe bağlı açıklama (hint)
// Kartın düzen ve tipografi stilleri.
import './StatSummaryCard.css';

// Yeniden kullanılabilir özet (KPI) kart bileşeni; title (başlık), value (değer) ve opsiyonel hint (açıklama) prop'larını alır.
export default function StatSummaryCard({ title, value, hint }) {
  // Kart gövdesini render eder; hint yalnızca doluysa koşullu olarak DOM'a eklenir.
  return (
    <div className="stat-card">
      <p className="stat-card__title">{title}</p>
      <p className="stat-card__value">{value}</p>
      {/* İsteğe bağlı alt açıklama (örn. tarih aralığı) sadece tanımlıysa gösterilir. */}
      {hint && <p className="stat-card__hint">{hint}</p>}
    </div>
  );
}
