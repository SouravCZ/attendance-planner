import { useMemo, useState } from 'react';
import StatusBadge from '../components/StatusBadge.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatDisplayDate } from '../logic/dates.js';

export default function History() {
  const { state, today, sessions, setMark } = useData();
  const [filter, setFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');

  const subjectById = Object.fromEntries(state.subjects.map((s) => [s.id, s]));

  const pastOrMarkedSessions = useMemo(() => {
    return sessions
      .filter((s) => {
        const mark = state.marks[s.id];
        const isPast = s.date < today;
        if (!isPast && !mark) return false;
        if (subjectFilter !== 'all' && s.subjectId !== subjectFilter) return false;
        if (filter === 'unmarked') return isPast && !mark;
        if (filter === 'marked') return Boolean(mark);
        return true;
      })
      .slice()
      .reverse();
  }, [sessions, state.marks, today, filter, subjectFilter]);

  return (
    <section className="page">
      <header className="section-header">
        <h2>History</h2>
        <span className="muted-date">{pastOrMarkedSessions.length} shown</span>
      </header>

      <div className="card filter-bar">
        <label>
          <span>Status</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All past &amp; marked</option>
            <option value="unmarked">Unmarked past</option>
            <option value="marked">Marked only</option>
          </select>
        </label>
        <label>
          <span>Subject</span>
          <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="all">All subjects</option>
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {pastOrMarkedSessions.length === 0 ? (
        <p className="card empty-line">No matching classes in history.</p>
      ) : (
        <div className="stack">
          {pastOrMarkedSessions.map((session) => {
            const subject = subjectById[session.subjectId];
            const mark = state.marks[session.id];
            const badgeLabel =
              mark === 'present'
                ? 'Present'
                : mark === 'absent'
                  ? 'Absent'
                  : mark === 'cancelled'
                    ? 'Cancelled'
                    : 'Unmarked';

            return (
              <article key={session.id} className="card class-card">
                <div className="class-card-top">
                  <div>
                    <div className="class-title">
                      <strong>{subject?.name || 'Unknown Subject'}</strong>
                      {subject?.code && <span className="muted-code">{subject.code}</span>}
                    </div>
                    <div className="class-meta">
                      <span>{formatDisplayDate(session.date)}</span>
                      {session.time && <span>{session.time}</span>}
                      <span>Weight: {session.weight}</span>
                    </div>
                  </div>
                  <StatusBadge label={badgeLabel} />
                </div>

                <div className="mark-actions">
                  <button
                    type="button"
                    className={`btn btn-sm ${mark === 'present' ? 'btn-present active' : ''}`}
                    onClick={() => setMark(session.id, 'present')}
                  >
                    Present
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${mark === 'absent' ? 'btn-absent active' : ''}`}
                    onClick={() => setMark(session.id, 'absent')}
                  >
                    Absent
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${mark === 'cancelled' ? 'btn-cancelled active' : ''}`}
                    onClick={() => setMark(session.id, 'cancelled')}
                  >
                    Cancelled
                  </button>
                  {mark && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setMark(session.id, null)}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
