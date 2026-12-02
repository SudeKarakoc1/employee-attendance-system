// Sahip: Öğrenci 3
// Özet kart: başlık, değer ve isteğe bağlı açıklama (hint)
import './StatSummaryCard.css';

export default function StatSummaryCard({ title, value, hint }) {
  return (
    <div className="stat-card">
      <p className="stat-card__title">{title}</p>
      <p className="stat-card__value">{value}</p>
      {hint && <p className="stat-card__hint">{hint}</p>}
    </div>
  );
}
