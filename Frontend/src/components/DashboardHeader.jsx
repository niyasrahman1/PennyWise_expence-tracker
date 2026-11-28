import { useAuth } from '../context/AuthContext.jsx';
import WorkspaceSearch from './WorkspaceSearch.jsx';

export default function DashboardHeader() {
  const { user } = useAuth();
  const today = new Date();
  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(today).toUpperCase();
  const hour = today.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <header className="topbar">
        <div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div>
        <div className="topbar-actions">
          <WorkspaceSearch />
          <div className="date-selector"><span className="date-dot" /> {new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(today)}</div>
        </div>
      </header>
      <section className="page-heading" data-reveal>
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> {dateLabel}</div>
          <h1>{greeting}, {user?.name?.split(' ')[0] || 'there'} <span className="wave">✳</span></h1>
          <p>Here’s what’s happening with your money.</p>
        </div>
      </section>
    </>
  );
}
