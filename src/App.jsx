import { useState } from 'react';
import NavBar from './components/NavBar.jsx';
import { DataProvider, useData } from './context/DataContext.jsx';
import LeavePlanner from './pages/LeavePlanner.jsx';
import Setup from './pages/Setup.jsx';
import Today from './pages/Today.jsx';

function AppShell() {
  const [activeTab, setActiveTab] = useState('home');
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
        {activeTab === 'home' && <Today onNavigate={setActiveTab} />}
        {activeTab === 'plan' && <LeavePlanner onNavigate={setActiveTab} />}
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
