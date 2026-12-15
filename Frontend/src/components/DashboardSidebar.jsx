import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Brand from './Brand.jsx';
import Icon from './Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navigation = [
  { to: '/', label: 'Overview', icon: 'grid', end: true },
  { to: '/transactions', label: 'Transactions', icon: 'card' },
  { to: '/budgets', label: 'Budgets', icon: 'chart' },
  { to: '/categories', label: 'Categories', icon: 'tag' },
];

export default function DashboardSidebar() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <aside className="sidebar">
      <Brand />
      <button
        type="button"
        className={`mobile-menu-button${menuOpen ? ' open' : ''}`}
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        aria-controls="mobile-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>
      {menuOpen && (
        <button
          type="button"
          className="mobile-menu-overlay"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className={`sidebar-menu${menuOpen ? ' open' : ''}`} id="mobile-navigation">
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              aria-label={item.label}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              end={item.end}
              key={item.label}
              to={item.to}
              title={item.label}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.count && <span className="nav-count">{item.count}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink className="profile-section" to="/profile" onClick={() => setMenuOpen(false)} aria-label="Open profile">
            <span className="profile-section-label">PROFILE</span>
            <div className="profile-row">
              <div className="avatar">{user?.name?.slice(0, 1).toUpperCase() || 'U'}</div>
              <div className="profile-meta">
                <strong>{user?.name || 'Your account'}</strong>
                <span>{user?.email || 'Personal account'}</span>
              </div>
              <span className="profile-link-arrow" aria-hidden="true">↗</span>
            </div>
          </NavLink>
        </div>
      </div>
    </aside>
  );
}
