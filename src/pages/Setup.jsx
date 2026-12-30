import { useRef, useState } from 'react';
import ConfirmBox from '../components/ConfirmBox.jsx';
import { useData } from '../context/DataContext.jsx';
import { WEEKDAYS, getWeekdayLabel } from '../logic/dates.js';
import { exportStateToJson, parseImportedJson } from '../storage/backup.js';

export default function Setup() {
  const {
    state,
    updateSemester,
    addSubject,
    deleteSubject,
    addRoutineSlot,
    deleteRoutineSlot,
    addHoliday,
    deleteHoliday,
    setBaseline,
    addExtraClass,
    deleteExtraClass,
    addSwappedDay,
    deleteSwappedDay,
    loadDemo,
    replaceState,
    resetAll,
  } = useData();

  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');

  const [slotWeekday, setSlotWeekday] = useState(1);
  const [slotTime, setSlotTime] = useState('09:00');
  const [slotSubjectId, setSlotSubjectId] = useState('');
  const [slotWeight, setSlotWeight] = useState(1);

  const [holStart, setHolStart] = useState('');
  const [holEnd, setHolEnd] = useState('');
  const [holLabel, setHolLabel] = useState('');

  const [extraDate, setExtraDate] = useState('');
  const [extraTime, setExtraTime] = useState('16:00');
  const [extraSubjectId, setExtraSubjectId] = useState('');
  const [extraWeight, setExtraWeight] = useState(1);
  const [extraLabel, setExtraLabel] = useState('');

  const [swapDate, setSwapDate] = useState('');
  const [swapWeekday, setSwapWeekday] = useState(1);
  const [swapLabel, setSwapLabel] = useState('');

  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const fileInputRef = useRef(null);
  const subjectById = Object.fromEntries(state.subjects.map((s) => [s.id, s]));

  const handleAddSubject = (e) => {
    e.preventDefault();
    if (!subName.trim()) return;
    addSubject({ name: subName, code: subCode });
    setSubName('');
    setSubCode('');
  };

  const handleAddSlot = (e) => {
    e.preventDefault();
    const targetSubject = slotSubjectId || state.subjects[0]?.id;
    if (!targetSubject) return;
    addRoutineSlot({
      weekday: Number(slotWeekday),
      time: slotTime,
      subjectId: targetSubject,
      weight: Number(slotWeight) || 1,
    });
  };

  const handleAddHoliday = (e) => {
    e.preventDefault();
    if (!holStart) return;
    addHoliday({ startDate: holStart, endDate: holEnd || holStart, label: holLabel });
    setHolStart('');
    setHolEnd('');
    setHolLabel('');
  };

  const handleAddExtra = (e) => {
    e.preventDefault();
    const targetSubject = extraSubjectId || state.subjects[0]?.id;
    if (!extraDate || !targetSubject) return;
    addExtraClass({
      date: extraDate,
      time: extraTime,
      subjectId: targetSubject,
      weight: Number(extraWeight) || 1,
      label: extraLabel,
    });
    setExtraDate('');
    setExtraLabel('');
  };

  const handleAddSwap = (e) => {
    e.preventDefault();
    if (!swapDate) return;
    addSwappedDay({
      date: swapDate,
      followWeekday: Number(swapWeekday),
      label: swapLabel,
    });
    setSwapDate('');
    setSwapLabel('');
  };

  const handleExport = () => {
    const json = exportStateToJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImportSuccess('');
    try {
      const text = await file.text();
      const imported = parseImportedJson(text);
      replaceState(imported);
      setImportSuccess('Backup imported.');
    } catch (err) {
      setImportError(err.message || 'Could not import JSON.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section className="page">
      <header className="section-header">
        <h2>Setup</h2>
        <button type="button" className="btn btn-sm" onClick={loadDemo}>
          Load demo data
        </button>
      </header>

      <div className="card form-section">
        <h3>Semester</h3>
        <div className="form-grid">
          <label>
            <span>Semester name</span>
            <input
              type="text"
              placeholder="e.g. Spring 2026"
              value={state.semester.name}
              onChange={(e) => updateSemester({ name: e.target.value })}
            />
          </label>
          <label>
            <span>Minimum %</span>
            <input
              type="number"
              min="1"
              max="100"
              value={state.semester.minPercentage}
              onChange={(e) => updateSemester({ minPercentage: Number(e.target.value) || 75 })}
            />
          </label>
          <label>
            <span>Start date</span>
            <input
              type="date"
              value={state.semester.startDate}
              onChange={(e) => updateSemester({ startDate: e.target.value })}
            />
          </label>
          <label>
            <span>Last class date</span>
            <input
              type="date"
              value={state.semester.lastClassDate}
              onChange={(e) => updateSemester({ lastClassDate: e.target.value })}
            />
          </label>
        </div>
      </div>

      <div className="card form-section">
        <h3>Subjects</h3>
        <form className="inline-form" onSubmit={handleAddSubject}>
          <input
            type="text"
            placeholder="Subject name"
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Code (optional)"
            value={subCode}
            onChange={(e) => setSubCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Add
          </button>
        </form>

        {state.subjects.length > 0 && (
          <ul className="item-list">
            {state.subjects.map((s) => (
              <li key={s.id} className="item-row">
                <span>
                  <strong>{s.name}</strong> {s.code && <span className="muted-code">{s.code}</span>}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => deleteSubject(s.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card form-section">
        <h3>Baseline Counts</h3>
        <p className="helper-text">
          Classes held and attended up to the &ldquo;counts as of&rdquo; date. Sessions are generated starting the day after.
        </p>
        {state.subjects.length === 0 ? (
          <p className="helper-text">Add subjects above first.</p>
        ) : (
          <div className="stack">
            {state.subjects.map((s) => {
              const b = state.baselines[s.id] || { held: 0, attended: 0, asOfDate: '' };
              return (
                <div key={s.id} className="baseline-row">
                  <strong>{s.name}</strong>
                  <div className="form-grid-3">
                    <label>
                      <span>Held</span>
                      <input
                        type="number"
                        min="0"
                        value={b.held}
                        onChange={(e) =>
                          setBaseline(s.id, { ...b, held: Number(e.target.value) || 0 })
                        }
                      />
                    </label>
                    <label>
                      <span>Attended</span>
                      <input
                        type="number"
                        min="0"
                        value={b.attended}
                        onChange={(e) =>
                          setBaseline(s.id, { ...b, attended: Number(e.target.value) || 0 })
                        }
                      />
                    </label>
                    <label>
                      <span>Counts as of</span>
                      <input
                        type="date"
                        value={b.asOfDate}
                        onChange={(e) =>
                          setBaseline(s.id, { ...b, asOfDate: e.target.value })
                        }
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card form-section">
        <h3>Weekly Routine</h3>
        {state.subjects.length === 0 ? (
          <p className="helper-text">Add subjects above first.</p>
        ) : (
          <>
            <form className="form-grid" onSubmit={handleAddSlot}>
              <label>
                <span>Weekday</span>
                <select value={slotWeekday} onChange={(e) => setSlotWeekday(e.target.value)}>
                  {WEEKDAYS.map((w) => (
                    <option key={w.value} value={w.value}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Time</span>
                <input
                  type="time"
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                />
              </label>
              <label>
                <span>Subject</span>
                <select
                  value={slotSubjectId || state.subjects[0]?.id || ''}
                  onChange={(e) => setSlotSubjectId(e.target.value)}
                >
                  {state.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Weight</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={slotWeight}
                  onChange={(e) => setSlotWeight(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary">
                Add class slot
              </button>
            </form>

            {state.routine.length > 0 && (
              <ul className="item-list">
                {state.routine.map((r) => (
                  <li key={r.id} className="item-row">
                    <span>
                      <strong>{getWeekdayLabel(r.weekday)}</strong> {r.time || ''} —{' '}
                      {subjectById[r.subjectId]?.name || 'Unknown'} (wt {r.weight})
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => deleteRoutineSlot(r.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="card form-section">
        <h3>Holidays &amp; No-Class Periods</h3>
        <form className="form-grid" onSubmit={handleAddHoliday}>
          <label>
            <span>Start date</span>
            <input
              type="date"
              value={holStart}
              onChange={(e) => setHolStart(e.target.value)}
              required
            />
          </label>
          <label>
            <span>End date (optional)</span>
            <input
              type="date"
              value={holEnd}
              min={holStart || undefined}
              onChange={(e) => setHolEnd(e.target.value)}
            />
          </label>
          <label>
            <span>Label</span>
            <input
              type="text"
              placeholder="e.g. Exam Break"
              value={holLabel}
              onChange={(e) => setHolLabel(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Add holiday
          </button>
        </form>

        {state.holidays.length > 0 && (
          <ul className="item-list">
            {state.holidays.map((h) => (
              <li key={h.id} className="item-row">
                <span>
                  <strong>{h.label}</strong>:{' '}
                  {h.endDate && h.endDate !== h.startDate
                    ? `${h.startDate} to ${h.endDate}`
                    : h.startDate}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => deleteHoliday(h.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card form-section">
        <h3>Extra Classes</h3>
        {state.subjects.length === 0 ? (
          <p className="helper-text">Add subjects above first.</p>
        ) : (
          <>
            <form className="form-grid" onSubmit={handleAddExtra}>
              <label>
                <span>Date</span>
                <input
                  type="date"
                  value={extraDate}
                  onChange={(e) => setExtraDate(e.target.value)}
                  required
                />
              </label>
              <label>
                <span>Time</span>
                <input
                  type="time"
                  value={extraTime}
                  onChange={(e) => setExtraTime(e.target.value)}
                />
              </label>
              <label>
                <span>Subject</span>
                <select
                  value={extraSubjectId || state.subjects[0]?.id || ''}
                  onChange={(e) => setExtraSubjectId(e.target.value)}
                >
                  {state.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Weight</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={extraWeight}
                  onChange={(e) => setExtraWeight(e.target.value)}
                />
              </label>
              <label>
                <span>Label (optional)</span>
                <input
                  type="text"
                  placeholder="Makeup"
                  value={extraLabel}
                  onChange={(e) => setExtraLabel(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary">
                Add extra class
              </button>
            </form>

            {state.extraClasses.length > 0 && (
              <ul className="item-list">
                {state.extraClasses.map((ex) => (
                  <li key={ex.id} className="item-row">
                    <span>
                      <strong>{ex.date}</strong> {ex.time} —{' '}
                      {subjectById[ex.subjectId]?.name || 'Unknown'} (wt {ex.weight})
                      {ex.label ? ` • ${ex.label}` : ''}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => deleteExtraClass(ex.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="card form-section">
        <h3>Swapped Days</h3>
        <form className="form-grid" onSubmit={handleAddSwap}>
          <label>
            <span>Date</span>
            <input
              type="date"
              value={swapDate}
              onChange={(e) => setSwapDate(e.target.value)}
              required
            />
          </label>
          <label>
            <span>Follows routine of</span>
            <select value={swapWeekday} onChange={(e) => setSwapWeekday(e.target.value)}>
              {WEEKDAYS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Label (optional)</span>
            <input
              type="text"
              placeholder="e.g. Saturday follows Monday"
              value={swapLabel}
              onChange={(e) => setSwapLabel(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Add swap
          </button>
        </form>

        {state.swappedDays.length > 0 && (
          <ul className="item-list">
            {state.swappedDays.map((sw) => (
              <li key={sw.id} className="item-row">
                <span>
                  <strong>{sw.date}</strong> → {getWeekdayLabel(sw.followWeekday)}
                  {sw.label ? ` (${sw.label})` : ''}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => deleteSwappedDay(sw.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card form-section">
        <h3>Backup &amp; Reset</h3>
        <div className="btn-row">
          <button type="button" className="btn" onClick={handleExport}>
            Export JSON
          </button>
          <label className="btn file-btn">
            Import JSON
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              hidden
            />
          </label>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmResetOpen(true)}
          >
            Reset all data
          </button>
        </div>
        {importError && <p className="notice notice-danger">{importError}</p>}
        {importSuccess && <p className="notice notice-info">{importSuccess}</p>}
      </div>

      <ConfirmBox
        open={confirmResetOpen}
        title="Reset all attendance data?"
        message="This will permanently clear your semester, subjects, routine, holidays, and marks from this browser."
        confirmLabel="Reset data"
        destructive
        onConfirm={() => {
          resetAll();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </section>
  );
}
