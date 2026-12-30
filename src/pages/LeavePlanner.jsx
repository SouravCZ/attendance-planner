import { useMemo, useState } from 'react';
import StatusBadge from '../components/StatusBadge.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatPct } from '../logic/attendance.js';
import { addDays, formatDisplayDate } from '../logic/dates.js';
import { simulateLeave } from '../logic/simulate.js';

export default function LeavePlanner({ onNavigate }) {
  const { state, today, sessions } = useData();
  const [dateInput, setDateInput] = useState(() => addDays(today, 1));
  const [selectedDates, setSelectedDates] = useState([]);

  const isConfigured =
    Boolean(state.semester.startDate && state.semester.lastClassDate) &&
    state.subjects.length > 0;

  const addDate = (e) => {
    e.preventDefault();
    if (!dateInput || dateInput < today) return;
    setSelectedDates((prev) =>
      prev.includes(dateInput) ? prev : [...prev, dateInput].sort()
    );
  };

  const removeDate = (d) => {
    setSelectedDates((prev) => prev.filter((item) => item !== d));
  };

  const simulation = useMemo(
    () =>
      simulateLeave({
        dates: selectedDates,
        sessions,
        marks: state.marks,
        subjects: state.subjects,
        baselines: state.baselines,
        minPercentage: state.semester.minPercentage,
        today,
      }),
    [selectedDates, sessions, state.marks, state.subjects, state.baselines, state.semester.minPercentage, today]
  );

  if (!isConfigured) {
    return (
      <section className="page">
        <div className="card empty-state">
          <h2>Ask before you bunk</h2>
          <p className="helper-text">
            Set up your semester and subjects first to check whether you can miss upcoming dates.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate?.('setup')}>
            Go to Setup
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="section-header">
        <h2>Ask before you bunk</h2>
        <span className="muted-date">Target {state.semester.minPercentage}%</span>
      </header>

      <div className="card">
        <p className="helper-text">
          Pick one or more future dates to check if you can miss them. Simulation only — nothing is
          saved.
        </p>

        <form className="inline-form" onSubmit={addDate}>
          <label className="sr-only" htmlFor="leave-date-input">
            Future date to simulate skipping
          </label>
          <input
            id="leave-date-input"
            type="date"
            min={today}
            max={state.semester.lastClassDate || undefined}
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary">
            Add date
          </button>
        </form>

        {selectedDates.length > 0 && (
          <div className="chip-list">
            {selectedDates.map((d) => (
              <span key={d} className="date-chip">
                {formatDisplayDate(d)}
                <button
                  type="button"
                  className="chip-remove"
                  aria-label={`Remove ${d}`}
                  onClick={() => removeDate(d)}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSelectedDates([])}
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {selectedDates.length > 0 && simulation.length === 0 && (
        <p className="card empty-line">
          No unmarked classes scheduled on the selected date(s).
        </p>
      )}

      {simulation.length > 0 && (
        <div className="stack">
          {simulation.map((item) => (
            <article key={item.subject.id} className="card sim-card">
              <div className="subject-card-header">
                <div>
                  <h3>{item.subject.name}</h3>
                  <span className="helper-text">
                    Skipping {item.skippedCount} {item.skippedCount === 1 ? 'class' : 'classes'} (wt{' '}
                    {item.skippedWeight})
                  </span>
                </div>
                <StatusBadge
                  label={
                    !item.reachableAfter
                      ? 'Cannot reach target'
                      : item.afterBudget <= 2
                        ? 'Risky'
                        : 'Safe'
                  }
                />
              </div>

              <div className="sim-grid">
                <div>
                  <span className="metric-label">Projected % (before → after)</span>
                  <div>
                    <strong>{formatPct(item.beforeProjectedPct)}</strong> →{' '}
                    <strong className={!item.reachableAfter ? 'text-danger' : ''}>
                      {formatPct(item.afterProjectedPct)}
                    </strong>
                  </div>
                </div>
                <div>
                  <span className="metric-label">Skip budget (before → after)</span>
                  <div>
                    <strong>{item.beforeBudget}</strong> →{' '}
                    <strong className={item.afterBudget < 0 ? 'text-danger' : ''}>
                      {item.afterBudget}
                    </strong>
                  </div>
                </div>
              </div>

              {!item.reachableAfter ? (
                <p className="notice notice-danger">
                  <strong>No, you cannot miss these.</strong> Skipping drops you below{' '}
                  {state.semester.minPercentage}% even if you attend every other remaining class.
                </p>
              ) : (
                <div className="notice notice-info">
                  <strong>Yes, you can miss these</strong> (remaining buffer: {item.afterBudget}).
                  {item.neededWeight === 0 ? (
                    <p className="plan-subtext">
                      You already meet the minimum required classes without attending more.
                    </p>
                  ) : (
                    <>
                      <p className="plan-subtext">
                        Upcoming classes to attend ({item.neededWeight} weight needed):
                      </p>
                      <ul className="plan-class-list">
                        {item.mustAttendClasses.map((cls) => (
                          <li key={cls.id}>
                            {formatDisplayDate(cls.date)}
                            {cls.time ? ` • ${cls.time}` : ''} (wt {cls.weight})
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
