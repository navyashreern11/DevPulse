import DependencyGraph from './DependencyGraph';
import RiskBadge from './RiskBadge';

function AnalysisResult({ analysis }) {
  const impactedFiles = analysis.impactedFiles || [];
  const directImpacts = impactedFiles.filter((file) => file.impact === 'direct');
  const indirectImpacts = impactedFiles.filter((file) => file.impact === 'indirect');
  const risk = analysis.riskAssessment;

  return (
    <section className="analysis-result" aria-label="Analysis results">
      <div className="result-heading">
        <div>
          <p className="eyebrow">Analysis complete</p>
          <h2>Change impact report</h2>
        </div>
        <RiskBadge level={risk?.level} />
      </div>

      <div className="result-summary-grid">
        <article className="result-score">
          <p className="eyebrow">Risk score</p>
          <div className="result-score__number">
            {risk?.score ?? '--'}<span>/100</span>
          </div>
          <p>{risk?.explanation || 'No risk assessment was returned.'}</p>
        </article>
        <article className="panel result-count">
          <p className="eyebrow">Changed files</p>
          <strong>{(analysis.changedFiles || []).length}</strong>
          <span>{impactedFiles.length} impacted files</span>
        </article>
        <article className="panel result-count">
          <p className="eyebrow">Impact breakdown</p>
          <strong>{directImpacts.length} direct</strong>
          <span>{indirectImpacts.length} indirect</span>
        </article>
      </div>

      <DependencyGraph graph={analysis.graph} />

      <section className="panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Changed paths</p>
            <h2>Files in this change</h2>
          </div>
        </div>
        <ul className="simple-file-list">
          {(analysis.changedFiles || []).map((filePath) => (
            <li key={filePath}><code>{filePath}</code></li>
          ))}
        </ul>
      </section>

      <div className="impact-columns">
        <ImpactList title="Direct impact" files={directImpacts} />
        <ImpactList title="Indirect impact" files={indirectImpacts} />
      </div>

      <div className="result-columns">
        <section className="panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Score details</p>
              <h2>Risk factors</h2>
            </div>
          </div>
          {risk?.factors?.length ? (
            <ul className="factor-list">
              {risk.factors.map((factor) => (
                <li className="factor-item" key={factor.name}>
                  <div className="factor-item__top">
                    <strong>{formatFactorName(factor.name)}</strong>
                    <span>{factor.score} pts</span>
                  </div>
                  <p>{factor.explanation}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-copy">No risk factors were returned.</p>
          )}
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Needs attention</p>
              <h2>Unresolved imports</h2>
            </div>
            <span className="count-pill">
              {(analysis.unresolvedImports || []).length}
            </span>
          </div>
          {analysis.unresolvedImports?.length ? (
            <ul className="simple-file-list">
              {analysis.unresolvedImports.map((item, index) => (
                <li key={`${item.from}-${item.specifier}-${index}`}>
                  <code>{item.from}</code>
                  <span className="muted-copy">imports</span>
                  <code>{item.specifier}</code>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-copy">No unresolved relative imports.</p>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Suggested next steps</p>
            <h2>Testing checklist</h2>
          </div>
        </div>
        {analysis.testingChecklist?.length ? (
          <ol className="checklist">
            {analysis.testingChecklist.map((item, index) => (
              <li key={`${item.title}-${index}`}>
                <span className="checklist__number">{index + 1}</span>
                <div>
                  <strong>{item.title}</strong>
                  {(item.files || []).length > 0 && (
                    <p>{item.files.join(', ')}</p>
                  )}
                  {(item.imports || []).map((unresolved, importIndex) => (
                    <p key={`${unresolved.from}-${unresolved.specifier}-${importIndex}`}>
                      {unresolved.from} - {unresolved.specifier}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted-copy">No testing checklist was returned.</p>
        )}
      </section>
    </section>
  );
}

function ImpactList({ title, files }) {
  return (
    <section className="panel impact-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Affected files</p>
          <h2>{title}</h2>
        </div>
        <span className="count-pill">{files.length}</span>
      </div>
      {files.length ? (
        <ul className="impact-list">
          {files.map((file) => (
            <li key={file.path}>
              <code>{file.path}</code>
              <p>{file.reason}</p>
              {file.impactPath?.length > 0 && (
                <small className="impact-path">
                  {file.impactPath.join(' -> ')}
                </small>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted-copy">No files in this impact group.</p>
      )}
    </section>
  );
}

function formatFactorName(name = '') {
  return name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (letter) => letter.toUpperCase());
}

export default AnalysisResult;
