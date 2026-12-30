import ClassCard from '../components/ClassCard.jsx';
import { useData } from '../context/DataContext.jsx';
import { addDays, formatDisplayDate } from '../logic/dates.js';
import { getHolidayLabel } from '../logic/sessions.js';

export default function Today({ onNavigate }) {
  const {
    state,
    today,
    sessions,
    subjectStatsMap,
    unmarkedPastCount,
    setMark,
    loadDemo,
  } = useData();

  const tomorrow = addDays(today, 1);
  const subjectById = Object.fromEntries(state.subjects.map((s) => [s.id, s]));

  const todaySessions = sessions.filter((s) => s.date === today);
  const tomorrowSessions = sessions.filter((s) => s.date === tomorrow);

  const todayHoliday = getHolidayLabel(today, state.holidays);
  const tomorrowHoliday = getHolidayLabel(tomorrow, state.holidays);

  const isConfigured =
    Boolean(state.semester.startDate && state.semester.lastClassDate) &&
    state.subjects.length > 0;

  if (!isConfigured) {
    return (
      <section className="page">
        <div className="card empty-state">
          <h2>Set up your semester</h2>
          <p>
            Add your semester dates, subjects, weekly routine, and baseline counts in Setup — or
            load sample data to try it out first.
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

  return (
    <section className="page">
      {unmarkedPastCount > 0 && (
        <div className="alert alert-warn" role="alert">
          <div>
            <strong>{unmarkedPastCount} past {unmarkedPastCount === 1 ? 'class is' : 'classes are'} unmarked.</strong>{' '}
            Unmarked past classes are counted as missed.
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('history')}>
            Mark in History
          </button>
        </div>
      )}

      <div className="day-section">
        <header className="section-header">
          <h2>Today</h2>
          <span className="muted-date">{formatDisplayDate(today)}</span>
        </header>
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
    </section>
  );
}
