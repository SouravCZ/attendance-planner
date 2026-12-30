import { useMemo, useState } from 'react';
import StatusBadge from '../components/StatusBadge.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatPct } from '../logic/attendance.js';
import { addDays, formatDisplayDate } from '../logic/dates.js';
import { simulateLeave } from '../logic/simulate.js';

export default function LeavePlanner() {
  const { state, today, sessions } = useData();
  const [dateInput, setDateInput] = useState(() => addDays(today, 1));
  const [selectedDates, setSelectedDates] = useState([]);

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

  return (
    <section className="page">
      <header className="section-header">
        <h2>Leave Planner</h2>
        <span className="muted-date">Simulation only</span>
      </header>

      <div className="card">
        <p className="helper-text">
          Pick one or more future dates to see the combined impact of skipping all unmarked classes
          on those days. Nothing is saved.
        </p>

        <form className="inline-form" onSubmit={addDate}>
          <label className="sr-only" htmlFor="leave-date-input">
            Future date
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
                    Skipping {item.skippedCount} {item.skippedCount === 1 ? 'class' : 'classes'} (weight {item.skippedWeight})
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
                  <span className="metric-label">Skip budget</span>
                  <div>
                    <strong>{item.beforeBudget}</strong> →{' '}
                    <strong className={item.afterBudget < 0 ? 'text-danger' : ''}>
                      {item.afterBudget}
                    </strong>
                  </div>
                </div>
                <div>
                  <span className="metric-label">Projected final %</span>
                  <div>
                    <strong>{formatPct(item.beforeProjectedPct)}</strong> →{' '}
                    <strong className={!item.reachableAfter ? 'text-danger' : ''}>
                      {formatPct(item.afterProjectedPct)}
                    </strong>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
