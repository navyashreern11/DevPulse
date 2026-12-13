import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';
import RiskBadge from '../components/RiskBadge';
import StatCard from '../components/StatCard';
import { getAnalyses } from '../services/api';

function DashboardPage() {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setHistory(await getAnalyses({ page: 1, limit: 1 }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const latest = history?.items?.[0];
  const impacted = latest?.impactedFiles || [];
  const directCount = impacted.filter((file) => file.impact === 'direct').length;
  const indirectCount = impacted.filter((file) => file.impact === 'indirect').length;

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow">Developer intelligence</p>
          <h1>Change with confidence.</h1>
          <p>
            Understand what a code change touches before it reaches your users.
          </p>
        </div>
        <Link className="button button--primary" to="/analyze">
          Analyze a change
        </Link>
      </section>

      {error && <ErrorMessage message={error} onRetry={loadDashboard} />}
      {loading && <LoadingState label="Loading your analysis overview" />}

      {!loading && !error && (
        <>
          <section className="stats-grid" aria-label="Analysis overview">
            <StatCard
              label="Total analyses"
              value={history?.pagination?.total ?? 0}
              detail="Saved analysis reports"
            />
            <StatCard
              label="Latest risk score"
              value={latest?.riskAssessment?.score ?? '--'}
              detail={latest ? 'Out of 100' : 'Run an analysis to get started'}
              accent="blue"
            />
            <article className="stat-card stat-card--violet">
              <p className="eyebrow">Latest risk level</p>
              <div className="stat-card__badge">
                <RiskBadge level={latest?.riskAssessment?.level} />
              </div>
              <p className="stat-card__detail">
                {latest ? latest.riskAssessment?.range : 'No saved risk assessment'}
              </p>
            </article>
            <StatCard
              label="Latest impacted files"
              value={latest ? impacted.length : '--'}
              detail={latest ? `${directCount} direct / ${indirectCount} indirect` : 'No analysis yet'}
              accent="amber"
            />
          </section>

          {latest ? (
            <section className="panel latest-panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Most recent report</p>
                  <h2>Latest analysis</h2>
                </div>
                <Link
                  className="text-link"
                  to={`/history/${latest._id}`}
                >
                  Open report
                </Link>
              </div>
              <div className="latest-panel__summary">
                <div>
                  <span className="eyebrow">Changed files</span>
                  <strong>{(latest.changedFiles || []).length}</strong>
                </div>
                <div>
                  <span className="eyebrow">Unresolved imports</span>
                  <strong>{(latest.unresolvedImports || []).length}</strong>
                </div>
                <div>
                  <span className="eyebrow">Analyzed</span>
                  <strong>{formatDate(latest.createdAt)}</strong>
                </div>
              </div>
              <ul className="simple-file-list latest-files">
                {(latest.changedFiles || []).map((filePath) => (
                  <li key={filePath}><code>{filePath}</code></li>
                ))}
              </ul>
            </section>
          ) : (
            <EmptyState
              title="Your dashboard is ready"
              message="Run your first analysis to see real dependency and risk insights here."
              actionLabel="Start an analysis"
              actionTo="/analyze"
            />
          )}
        </>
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

export default DashboardPage;
