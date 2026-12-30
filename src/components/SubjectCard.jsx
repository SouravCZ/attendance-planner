import StatusBadge from './StatusBadge.jsx';
import { formatPct } from '../logic/attendance.js';

export default function SubjectCard({ subject, stats, minPercentage }) {
  const heldTotal = stats.H + stats.U;
  let statusLabel = 'Safe';
  if (!stats.hasData) {
    statusLabel = 'Unmarked';
  } else if (!stats.isReachable) {
    statusLabel = 'Cannot reach target';
  } else if (stats.skipBudget <= 2) {
    statusLabel = 'Risky';
  }

  return (
    <article className="card subject-card">
      <div className="subject-card-header">
        <div>
          <h3>
            {subject.name}{' '}
            {subject.code && <span className="muted-code">{subject.code}</span>}
          </h3>
        </div>
        <StatusBadge label={statusLabel} />
      </div>

      <div className="subject-metrics">
        <div className="metric">
          <span className="metric-label">Current</span>
          <strong className="metric-value">{formatPct(stats.currentPercentage)}</strong>
        </div>
        <div className="metric">
          <span className="metric-label">Attended / Held</span>
          <strong className="metric-value">
            {stats.A} / {heldTotal}
          </strong>
        </div>
        <div className="metric">
          <span className="metric-label">Remaining</span>
          <strong className="metric-value">{stats.R}</strong>
        </div>
        <div className="metric">
          <span className="metric-label">Skip budget</span>
          <strong className={`metric-value ${stats.skipBudget < 0 ? 'text-danger' : ''}`}>
            {stats.skipBudget}
          </strong>
        </div>
      </div>

      {stats.U > 0 && (
        <p className="notice notice-warn">
          {stats.U} past {stats.U === 1 ? 'weight' : 'weights'} unmarked (counted as missed).
        </p>
      )}

      {!stats.isReachable && stats.T > 0 && (
        <p className="notice notice-danger">
          Cannot reach {minPercentage}%. Highest possible:{' '}
          <strong>{formatPct(stats.highestPossiblePercentage)}</strong>
        </p>
      )}

      {stats.isReachable && stats.hasData && stats.consecutiveNeeded > 0 && (
        <p className="notice notice-info">
          Below {minPercentage}%. Attend{' '}
          <strong>{stats.consecutiveNeeded}</strong> consecutive{' '}
          {stats.consecutiveNeeded === 1 ? 'class weight' : 'class weights'} to recover.
        </p>
      )}
    </article>
  );
}
