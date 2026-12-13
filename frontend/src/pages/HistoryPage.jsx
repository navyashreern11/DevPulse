import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';
import Pagination from '../components/Pagination';
import RiskBadge from '../components/RiskBadge';
import { getAnalyses } from '../services/api';

function HistoryPage() {
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setHistory(await getAnalyses({ page, limit: 20 }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const items = history?.items || [];
  const pagination = history?.pagination;

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow">Saved reports</p>
          <h1>Analysis history</h1>
          <p>Revisit previous impact maps and risk assessments.</p>
        </div>
        <span className="count-pill">{pagination?.total ?? '--'} total</span>
      </section>

      {error && <ErrorMessage message={error} onRetry={loadHistory} />}
      {loading && <LoadingState label="Loading analysis history" />}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="No saved analyses yet"
          message="Your completed analyses will appear here."
          actionLabel="Analyze a change"
          actionTo="/analyze"
        />
      )}

      {!loading && !error && items.length > 0 && (
        <section className="panel history-panel">
          <div className="history-list">
            {items.map((item) => (
              <Link
                className="history-row"
                key={item._id}
                to={`/history/${item._id}`}
              >
                <div className="history-row__main">
                  <strong>{formatDate(item.createdAt)}</strong>
                  <span>
                    {(item.changedFiles || []).length} changed
                    {' / '}
                    {(item.impactedFiles || []).length} impacted
                  </span>
                </div>
                <div className="history-row__files">
                  {(item.changedFiles || []).slice(0, 2).map((filePath) => (
                    <code key={filePath}>{filePath}</code>
                  ))}
                  {(item.changedFiles || []).length > 2 && (
                    <small>+{item.changedFiles.length - 2} more</small>
                  )}
                </div>
                <div className="history-row__risk">
                  <strong>{item.riskAssessment?.score ?? '--'}</strong>
                  <RiskBadge level={item.riskAssessment?.level} />
                </div>
                <span className="history-row__arrow" aria-hidden="true">View</span>
              </Link>
            ))}
          </div>
          <Pagination
            page={pagination?.page ?? page}
            totalPages={pagination?.totalPages ?? 0}
            onPageChange={setPage}
            disabled={loading}
          />
        </section>
      )}
    </div>
  );
}

function formatDate(value) {
  if (!value) {
    return 'Date unavailable';
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

export default HistoryPage;
