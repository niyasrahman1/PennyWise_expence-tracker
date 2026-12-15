import { useNavigate } from 'react-router-dom';
import Icon from '../components/Icons.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initial = user?.name?.slice(0, 1).toUpperCase() || 'U';

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <WorkspaceLayout
      title="Profile"
      description="Manage your account and sign out securely."
    >
      <section className="profile-page-grid">
        <article className="panel profile-details-card">
          <div className="profile-details-header">
            <div className="profile-large-avatar">{initial}</div>
            <div>
              <span className="profile-kicker">PERSONAL ACCOUNT</span>
              <h2>{user?.name || 'Your account'}</h2>
            </div>
          </div>
          <dl className="profile-details-list">
            <div>
              <dt><Icon name="user" size={17} /> Full name</dt>
              <dd>{user?.name || 'Not available'}</dd>
            </div>
            <div>
              <dt><Icon name="mail" size={17} /> Email address</dt>
              <dd>{user?.email || 'Not available'}</dd>
            </div>
          </dl>
        </article>
        <aside className="panel profile-session-card">
          <span className="profile-session-icon"><Icon name="lock" size={20} /></span>
          <h2>Session security</h2>
          <p>Sign out from this device whenever you finish using Pennywise.</p>
          <button type="button" className="profile-logout-button" onClick={handleLogout}>
            <Icon name="logout" size={17} />
            Sign out
          </button>
        </aside>
      </section>
    </WorkspaceLayout>
  );
}
