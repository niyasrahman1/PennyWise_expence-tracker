import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import Brand from './Brand.jsx';
import Icon from './Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navigation = [
  { to: '/', label: 'Overview', shortLabel: 'Home', icon: 'grid', end: true },
  { to: '/transactions', label: 'Transactions', shortLabel: 'Txns', icon: 'card' },
  { to: '/savings', label: 'Savings', shortLabel: 'Savings', icon: 'piggy' },
  { to: '/budgets', label: 'Budgets', shortLabel: 'Budgets', icon: 'chart' },
  { to: '/categories', label: 'Categories', shortLabel: 'Cats', icon: 'tag' },
];

const mobileNavigation = [
  { to: '/', label: 'Home', icon: 'grid', end: true },
  { to: '/transactions', label: 'Txns', icon: 'card' },
  { to: '/savings', label: 'Savings', icon: 'piggy' },
  { to: '/budgets', label: 'Budgets', icon: 'chart' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

export default function DashboardSidebar() {
  const { user } = useAuth();
  const [tappedKey, setTappedKey] = useState('');

  function handleNavTap(key) {
    setTappedKey(key);
    window.setTimeout(() => {
      setTappedKey((current) => (current === key ? '' : current));
    }, 360);
  }

  return (
    <>
      <aside className="sidebar">
        <Brand />
        <div className="sidebar-menu" id="desktop-navigation">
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
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <NavLink className="profile-section" to="/profile" aria-label="Open profile">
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

      {createPortal(
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {mobileNavigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              aria-label={item.label}
              className={({ isActive }) =>
                `mobile-nav-btn${isActive ? ' active' : ''}${tappedKey === item.to ? ' tapped' : ''}`
              }
              onClick={() => handleNavTap(item.to)}
            >
              <span className="mobile-nav-icon">
                <Icon name={item.icon} size={20} />
              </span>
              <span className="mobile-nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>,
        document.body,
      )}
    </>
  );
}
