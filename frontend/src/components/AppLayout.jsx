import { NavLink, Outlet } from 'react-router-dom';

const links = [
  { to: '/', label: 'Overview', end: true },
  { to: '/analyze', label: 'New analysis' },
  { to: '/history', label: 'History' },
];

function AppLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="topbar">
        <NavLink className="brand" to="/" aria-label="DevPulse overview">
          <span className="brand-mark" aria-hidden="true">D</span>
          <span>
            <strong>DevPulse</strong>
            <small>Change intelligence</small>
          </span>
        </NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `nav-link${isActive ? ' nav-link--active' : ''}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <span className="topbar-status">
          <span className="status-dot" aria-hidden="true" />
          Dependency insights
        </span>
      </header>
      <main className="main-content" id="main-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>DevPulse</span>
        <span>Understand the ripple before the release.</span>
      </footer>
    </div>
  );
}

export default AppLayout;
