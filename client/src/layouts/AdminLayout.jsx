// client/src/layouts/AdminLayout.jsx
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

const links = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/crud', label: 'Services & Portfolio' },
  { to: '/admin/hiring', label: 'Hiring & 25-MCQ' },
  { to: '/admin/candidates', label: 'Candidate Records' },
  { to: '/admin/inquiries', label: 'Client Inquiries' },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div>
          <div className="admin-logo-row" style={{ marginBottom: 20 }}>
            <span className="auth-brand-badge" aria-hidden="true">N</span>
            <span className="auth-brand-text">NovaStack<span>.</span></span>
            <span className="admin-pill">Admin</span>
          </div>

          <nav className="admin-nav" aria-label="Admin Navigation">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? 'is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="admin-actions">
          <Link to="/" className="auth-back-link">← Public Site</Link>
          <button type="button" onClick={handleLogout} className="admin-logout-btn">
            Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}