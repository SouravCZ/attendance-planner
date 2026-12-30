import StatusBadge from './StatusBadge.jsx';
import {
  calculateClassProjection,
  formatPct,
  getClassSkipLabel,
} from '../logic/attendance.js';

export default function ClassCard({
  session,
  subject,
  stats,
  mark,
  showActions = false,
  onMark,
}) {
  const skipLabel = stats ? getClassSkipLabel(stats.skipBudget, session.weight) : 'No data';

  const markLabel =
    mark === 'present'
      ? 'Present'
      : mark === 'absent'
        ? 'Absent'
        : mark === 'cancelled'
          ? 'Cancelled'
          : null;

  const { attendPct, skipPct, diffPct } = calculateClassProjection(
    stats,
    session.weight,
    mark || null
  );

  const formattedDiff =
    diffPct === null
      ? null
      : `${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(2)}%`;

  return (
    <article className="card class-card">
      <div className="class-card-top">
        <div>
          <div className="class-title">
            <strong>{subject?.name || 'Unknown Subject'}</strong>
            {subject?.code && <span className="muted-code">{subject.code}</span>}
          </div>
          <div className="class-meta">
            <span>{session.time || 'Time unset'}</span>
            <span>Wt {session.weight}</span>
            {session.source === 'extra' && (
              <span className="tag-chip">{session.label || 'Extra class'}</span>
            )}
            {session.swappedFrom !== null && session.swappedFrom !== undefined && (
              <span className="tag-chip">Swapped day</span>
            )}
          </div>
        </div>
        <div className="class-badges">
          {markLabel ? <StatusBadge label={markLabel} /> : <StatusBadge label={skipLabel} />}
        </div>
      </div>

      {stats && attendPct !== null && skipPct !== null && (
        <div className="projection-line">
          <span>
            Attend: <strong>{formatPct(attendPct)}</strong>
          </span>
          <span>
            Skip: <strong>{formatPct(skipPct)}</strong>
          </span>
          {formattedDiff && (
            <span className="muted-diff">({formattedDiff})</span>
          )}
        </div>
      )}

      {showActions && onMark && (
        <div className="mark-actions" role="group" aria-label={`Mark ${subject?.name || 'class'}`}>
          <button
            type="button"
            className={`btn btn-tap ${mark === 'present' ? 'btn-present active' : ''}`}
            aria-pressed={mark === 'present'}
            onClick={() => onMark(session.id, mark === 'present' ? null : 'present')}
          >
            Present
          </button>
          <button
            type="button"
            className={`btn btn-tap ${mark === 'absent' ? 'btn-absent active' : ''}`}
            aria-pressed={mark === 'absent'}
            onClick={() => onMark(session.id, mark === 'absent' ? null : 'absent')}
          >
            Absent
          </button>
          <button
            type="button"
            className={`btn btn-tap ${mark === 'cancelled' ? 'btn-cancelled active' : ''}`}
            aria-pressed={mark === 'cancelled'}
            onClick={() => onMark(session.id, mark === 'cancelled' ? null : 'cancelled')}
          >
            Cancelled
          </button>
        </div>
      )}
    </article>
  );
}
