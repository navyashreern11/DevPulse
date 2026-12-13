import { Link } from 'react-router-dom';

function EmptyState({ title, message, actionLabel, actionTo }) {
  return (
    <section className="empty-state">
      <span className="empty-state__mark" aria-hidden="true">+</span>
      <h2>{title}</h2>
      <p>{message}</p>
      {actionLabel && actionTo && (
        <Link className="button button--primary" to={actionTo}>
          {actionLabel}
        </Link>
      )}
    </section>
  );
}

export default EmptyState;
