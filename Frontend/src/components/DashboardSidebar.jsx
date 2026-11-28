import { NavLink } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import Brand from './Brand.jsx';
import Icon from './Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navigation = [
  { to: '/', label: 'Overview', icon: 'grid', end: true },
  { to: '/transactions', label: 'Transactions', icon: 'card' },
  { to: '/budgets', label: 'Budgets', icon: 'chart' },
  { to: '/categories', label: 'Categories', icon: 'tag' },
  { to: '/ai-assistant', label: 'AI Assistant', icon: 'spark' },
];

export default function DashboardSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <aside className="sidebar">
      <Brand />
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
            {item.count && <span className="nav-count">{item.count}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="upgrade-card">
          <div className="upgrade-icon"><Icon name="spark" size={18} /></div>
          <strong>Make money make sense.</strong>
          <p>Your finances, a little more together.</p>
          <a href="#overview">Explore insights <span>↗</span></a>
        </div>
        <a className="nav-item" href="#settings"><Icon name="settings" /><span>Settings</span></a>
        <div className="profile-row">
          <div className="avatar">{user?.name?.slice(0, 1).toUpperCase() || 'U'}</div>
          <div className="profile-meta"><strong>{user?.name || 'Your account'}</strong><span>{user?.email || 'Personal account'}</span></div>
          <button className="icon-button logout-button" aria-label="Sign out" onClick={handleLogout}><Icon name="logout" size={16} /></button>
        </div>
      </div>
    </aside>
  );
}
