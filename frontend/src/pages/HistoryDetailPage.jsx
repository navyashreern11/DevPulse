import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AnalysisResult from '../components/AnalysisResult';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';
import { getAnalysis } from '../services/api';

function HistoryDetailPage() {
  const { id } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAnalysis = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setAnalysis(await getAnalysis(id));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  return (
    <div className="page-stack">
      <Link className="back-link" to="/history">Back to history</Link>
      {error && <ErrorMessage message={error} onRetry={loadAnalysis} />}
      {loading && <LoadingState label="Loading saved analysis" />}
      {!loading && !error && analysis && (
        <>
          <section className="page-intro">
            <div>
              <p className="eyebrow">Saved report</p>
              <h1>Analysis details</h1>
              <p>{formatDate(analysis.createdAt)}</p>
            </div>
          </section>
          <AnalysisResult analysis={analysis} />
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

export default HistoryDetailPage;
