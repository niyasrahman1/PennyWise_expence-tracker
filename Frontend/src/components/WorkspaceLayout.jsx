import { useLocation } from 'react-router-dom';
import DashboardSidebar from './DashboardSidebar.jsx';
import WorkspaceSearch from './WorkspaceSearch.jsx';

export default function WorkspaceLayout({ title, description, action, children }) {
  const location = useLocation();

  return (
    <div className="app-shell dashboard-redesign">
      <DashboardSidebar />
      <main className="main-content workspace-page page-transition" key={location.pathname}>
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div>
          <div className="topbar-actions">
            <WorkspaceSearch />
            <span className="date-selector"><span className="date-dot" /> {new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date())}</span>
          </div>
        </header>
        <section className="page-heading workspace-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR MONEY, IN ONE PLACE</div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {action && <div className="workspace-heading-action">{action}</div>}
        </section>
        {children}
      </main>
    </div>
  );
}
