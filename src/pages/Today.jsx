import { Fragment, useMemo, useRef, useState } from 'react';
import ClassCard from '../components/ClassCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatPct, sortSubjectsRiskiestFirst } from '../logic/attendance.js';
import { addDays, formatDisplayDate } from '../logic/dates.js';
import { getHolidayLabel } from '../logic/sessions.js';

export default function Today({ onNavigate }) {
  const {
    state,
    today,
    sessions,
    subjectStatsMap,
    unmarkedPastCount,
    lastBulkUndo,
    setMark,
    setBulkMarks,
    undoBulkMark,
    loadDemo,
  } = useData();

  const [expandedSubjectId, setExpandedSubjectId] = useState(null);
  const subjectsSectionRef = useRef(null);

  const tomorrow = addDays(today, 1);
  const subjectById = useMemo(
    () => Object.fromEntries(state.subjects.map((s) => [s.id, s])),
    [state.subjects]
  );

  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === today),
    [sessions, today]
  );
  const tomorrowSessions = useMemo(
    () => sessions.filter((s) => s.date === tomorrow),
    [sessions, tomorrow]
  );

  const sortedSubjects = useMemo(
    () => sortSubjectsRiskiestFirst(state.subjects, subjectStatsMap),
    [state.subjects, subjectStatsMap]
  );

  const todayHoliday = getHolidayLabel(today, state.holidays);
  const tomorrowHoliday = getHolidayLabel(tomorrow, state.holidays);

  const isConfigured =
    Boolean(state.semester.startDate && state.semester.lastClassDate) &&
    state.subjects.length > 0;

  const handleJumpToUnmarked = () => {
    const firstWithUnmarked = sortedSubjects.find(
      (sub) => (subjectStatsMap[sub.id]?.U || 0) > 0
    );
    if (firstWithUnmarked) {
      setExpandedSubjectId(firstWithUnmarked.id);
    }
    subjectsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!isConfigured) {
    return (
      <section className="page">
        <div className="card empty-state">
          <h2>Set up your semester</h2>
          <p className="helper-text">
            Add your semester dates, subjects, routine, and baseline counts in Setup — or load
            demo data to explore first.
          </p>
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('setup')}>
              Go to Setup
            </button>
            <button type="button" className="btn" onClick={loadDemo}>
              Load demo data
            </button>
          </div>
        </div>
      </section>
    );
  }

  const todayIds = todaySessions.map((s) => s.id);

  return (
    <section className="page">
      {unmarkedPastCount > 0 && (
        <div className="alert alert-warn" role="alert">
          <div>
            <strong>
              {unmarkedPastCount} past {unmarkedPastCount === 1 ? 'class is' : 'classes are'} unmarked.
            </strong>{' '}
            Counted as missed until marked.
          </div>
          <button type="button" className="btn btn-sm" onClick={handleJumpToUnmarked}>
            Mark them
          </button>
        </div>
      )}

      {lastBulkUndo && (
        <div className="alert alert-info" role="status">
          <span>Marked today&apos;s classes as {lastBulkUndo.label}.</span>
          <button type="button" className="btn btn-sm" onClick={undoBulkMark}>
            Undo
          </button>
        </div>
      )}

      <div className="day-section">
        <header className="section-header">
          <h2>Today</h2>
          <span className="muted-date">{formatDisplayDate(today)}</span>
        </header>

        {todaySessions.length > 0 && (
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setBulkMarks(todayIds, 'present', 'All present')}
            >
              All present
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setBulkMarks(todayIds, 'cancelled', 'All cancelled')}
            >
              All cancelled
            </button>
          </div>
        )}

        {todayHoliday && (
          <p className="notice notice-info">Holiday / No-class: {todayHoliday}</p>
        )}
        {todaySessions.length === 0 ? (
          <p className="card empty-line">No classes scheduled today.</p>
        ) : (
          <div className="stack">
            {todaySessions.map((session) => (
              <ClassCard
                key={session.id}
                session={session}
                subject={subjectById[session.subjectId]}
                stats={subjectStatsMap[session.subjectId]}
                mark={state.marks[session.id]}
                showActions
                onMark={setMark}
              />
            ))}
          </div>
        )}
      </div>

      <div className="day-section">
        <header className="section-header">
          <h2>Tomorrow</h2>
          <span className="muted-date">{formatDisplayDate(tomorrow)}</span>
        </header>
        {tomorrowHoliday && (
          <p className="notice notice-info">Holiday / No-class: {tomorrowHoliday}</p>
        )}
        {tomorrowSessions.length === 0 ? (
          <p className="card empty-line">No classes scheduled tomorrow.</p>
        ) : (
          <div className="stack">
            {tomorrowSessions.map((session) => (
              <ClassCard
                key={session.id}
                session={session}
                subject={subjectById[session.subjectId]}
                stats={subjectStatsMap[session.subjectId]}
                mark={state.marks[session.id]}
              />
            ))}
          </div>
        )}
      </div>

      <div className="day-section" ref={subjectsSectionRef}>
        <header className="section-header">
          <h2>Subjects</h2>
          <span className="muted-date">Riskiest first • Target {state.semester.minPercentage}%</span>
        </header>

        <div
          className="card table-card"
          tabIndex={0}
          role="region"
          aria-label="Subjects attendance summary"
        >
          <table className="subject-table">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                <th scope="col">Att / Held</th>
                <th scope="col">Current</th>
                <th scope="col">Budget</th>
              </tr>
            </thead>
            <tbody>
              {sortedSubjects.map((subject) => {
                const stats = subjectStatsMap[subject.id];
                const isExpanded = expandedSubjectId === subject.id;
                const heldTotal = stats.H + stats.U;

                let rowStatus = 'Safe';
                if (!stats.hasData) rowStatus = 'Unmarked';
                else if (!stats.isReachable) rowStatus = 'Cannot reach target';
                else if (stats.skipBudget <= 2) rowStatus = 'Risky';

                const subjectHistory = sessions
                  .filter((s) => s.subjectId === subject.id && (s.date < today || state.marks[s.id]))
                  .slice()
                  .reverse();

                return (
                  <Fragment key={subject.id}>
                    <tr className={isExpanded ? 'is-expanded-row' : ''}>
                      <th scope="row">
                        <button
                          type="button"
                          className="row-toggle-btn"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedSubjectId(isExpanded ? null : subject.id)
                          }
                        >
                          <span className="row-subject-name">{subject.name}</span>
                          <StatusBadge label={rowStatus} />
                        </button>
                      </th>
                      <td>
                        {stats.A} / {heldTotal}
                      </td>
                      <td>{formatPct(stats.currentPercentage)}</td>
                      <td className={stats.skipBudget < 0 ? 'text-danger' : ''}>
                        <strong>{stats.skipBudget}</strong>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="detail-row">
                        <td colSpan={4}>
                          <div className="subject-detail-panel">
                            <div className="detail-summary">
                              <span>
                                Remaining: <strong>{stats.R}</strong>
                              </span>
                              {stats.U > 0 && (
                                <span className="text-warn">
                                  Unmarked past: <strong>{stats.U}</strong>
                                </span>
                              )}
                            </div>

                            {!stats.isReachable && stats.T > 0 && (
                              <p className="notice notice-danger">
                                Cannot reach {state.semester.minPercentage}%. Highest possible:{' '}
                                <strong>{formatPct(stats.highestPossiblePercentage)}</strong>
                              </p>
                            )}

                            {stats.isReachable && stats.hasData && stats.consecutiveNeeded > 0 && (
                              <p className="notice notice-info">
                                Attend <strong>{stats.consecutiveNeeded}</strong> consecutive{' '}
                                {stats.consecutiveNeeded === 1 ? 'class weight' : 'class weights'} to
                                reach {state.semester.minPercentage}%.
                              </p>
                            )}

                            <div className="history-block">
                              <strong className="history-heading">Class History</strong>
                              {subjectHistory.length === 0 ? (
                                <p className="helper-text">No past or marked classes yet.</p>
                              ) : (
                                <ul className="history-list">
                                  {subjectHistory.map((s) => {
                                    const m = state.marks[s.id];
                                    const mLabel =
                                      m === 'present'
                                        ? 'Present'
                                        : m === 'absent'
                                          ? 'Absent'
                                          : m === 'cancelled'
                                            ? 'Cancelled'
                                            : 'Unmarked';
                                    return (
                                      <li key={s.id} className="history-item">
                                        <div className="history-item-meta">
                                          <span>{formatDisplayDate(s.date)}</span>
                                          {s.time && <span>{s.time}</span>}
                                          <span>Wt {s.weight}</span>
                                          <StatusBadge label={mLabel} />
                                        </div>
                                        <div className="mark-actions">
                                          <button
                                            type="button"
                                            className={`btn btn-sm ${m === 'present' ? 'btn-present active' : ''}`}
                                            onClick={() => setMark(s.id, 'present')}
                                          >
                                            Present
                                          </button>
                                          <button
                                            type="button"
                                            className={`btn btn-sm ${m === 'absent' ? 'btn-absent active' : ''}`}
                                            onClick={() => setMark(s.id, 'absent')}
                                          >
                                            Absent
                                          </button>
                                          <button
                                            type="button"
                                            className={`btn btn-sm ${m === 'cancelled' ? 'btn-cancelled active' : ''}`}
                                            onClick={() => setMark(s.id, 'cancelled')}
                                          >
                                            Cancelled
                                          </button>
                                          {m && (
                                            <button
                                              type="button"
                                              className="btn btn-sm"
                                              onClick={() => setMark(s.id, null)}
                                            >
                                              Clear
                                            </button>
                                          )}
                                        </div>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
