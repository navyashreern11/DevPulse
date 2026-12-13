function StatCard({ label, value, detail, accent = 'mint' }) {
  return (
    <article className={`stat-card stat-card--${accent}`}>
      <p className="eyebrow">{label}</p>
      <p className="stat-card__value">{value}</p>
      {detail && <p className="stat-card__detail">{detail}</p>}
    </article>
  );
}

export default StatCard;
