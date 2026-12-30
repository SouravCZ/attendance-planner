import SubjectCard from '../components/SubjectCard.jsx';
import { useData } from '../context/DataContext.jsx';

export default function Subjects({ onNavigate }) {
  const { state, subjectStatsMap, unmarkedPastCount } = useData();

  if (state.subjects.length === 0) {
    return (
      <section className="page">
        <div className="card empty-state">
          <h2>No subjects yet</h2>
          <p>Add your subjects and baseline counts in Setup to track attendance.</p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('setup')}>
            Go to Setup
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="section-header">
        <h2>Subjects</h2>
        <span className="muted-date">Target: {state.semester.minPercentage}%</span>
      </header>

      {unmarkedPastCount > 0 && (
        <div className="alert alert-warn" role="alert">
          <div>
            <strong>{unmarkedPastCount} unmarked past {unmarkedPastCount === 1 ? 'class' : 'classes'}</strong>{' '}
            currently treated as missed.
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('history')}>
            Review History
          </button>
        </div>
      )}

      <div className="stack">
        {state.subjects.map((subject) => (
          <SubjectCard
            key={subject.id}
            subject={subject}
            stats={subjectStatsMap[subject.id]}
            minPercentage={state.semester.minPercentage}
          />
        ))}
      </div>
    </section>
  );
}
