const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'plan', label: 'Plan' },
  { id: 'setup', label: 'Setup' },
];

export default function NavBar({ activeTab, onChangeTab, unmarkedPastCount }) {
  return (
    <nav className="navbar" aria-label="Primary navigation">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`nav-btn ${isActive ? 'is-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onChangeTab(tab.id)}
          >
            <span>{tab.label}</span>
            {tab.id === 'home' && unmarkedPastCount > 0 && (
              <span className="nav-pill" title={`${unmarkedPastCount} unmarked past classes`}>
                {unmarkedPastCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
