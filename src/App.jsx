import { useState } from 'react';
import NavBar from './components/NavBar.jsx';
import { DataProvider, useData } from './context/DataContext.jsx';
import History from './pages/History.jsx';
import LeavePlanner from './pages/LeavePlanner.jsx';
import Setup from './pages/Setup.jsx';
import Subjects from './pages/Subjects.jsx';
import Today from './pages/Today.jsx';

function AppShell() {
  const [activeTab, setActiveTab] = useState('today');
  const { state, unmarkedPastCount } = useData();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="app-title">Attendance Planner</h1>
          {state.semester.name && (
            <p className="app-subtitle">
              {state.semester.name} • Min {state.semester.minPercentage}%
            </p>
          )}
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'today' && <Today onNavigate={setActiveTab} />}
        {activeTab === 'subjects' && <Subjects onNavigate={setActiveTab} />}
        {activeTab === 'leave' && <LeavePlanner />}
        {activeTab === 'history' && <History />}
        {activeTab === 'setup' && <Setup />}
      </main>

      <NavBar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        unmarkedPastCount={unmarkedPastCount}
      />
    </div>
  );
}

export default function App() {
  return (
    <DataProvider>
      <AppShell />
    </DataProvider>
  );
}
