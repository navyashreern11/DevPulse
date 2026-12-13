const riskClasses = {
  Low: 'risk-badge--low',
  Medium: 'risk-badge--medium',
  High: 'risk-badge--high',
  Critical: 'risk-badge--critical',
};

function RiskBadge({ level }) {
  if (!level) {
    return <span className="risk-badge risk-badge--empty">No analysis yet</span>;
  }

  return (
    <span className={`risk-badge ${riskClasses[level] || 'risk-badge--empty'}`}>
      <span className="risk-badge__dot" aria-hidden="true" />
      {level} risk
    </span>
  );
}

export default RiskBadge;
