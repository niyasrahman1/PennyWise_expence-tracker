import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import DashboardHeader from '../components/DashboardHeader.jsx';
import DashboardSidebar from '../components/DashboardSidebar.jsx';
import BalanceOverview from '../components/BalanceOverview.jsx';
import CashFlowChart from '../components/CashFlowChart.jsx';
import MonthlyBudgets from '../components/MonthlyBudgets.jsx';
import RecentTransactions from '../components/RecentTransactions.jsx';
import SpendingBreakdown from '../components/SpendingBreakdown.jsx';
import SummaryCards from '../components/SummaryCards.jsx';

export default function DashboardPage() {
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    const now = new Date();
    Promise.all([
      api.get('/transactions'),
      api.get('/budgets', { params: { month: now.getMonth() + 1, year: now.getFullYear() } }),
    ]).then(([transactionResponse, budgetResponse]) => {
      if (!active) return;
      setTransactions(transactionResponse.data.transactions);
      setBudgets(budgetResponse.data.budgets);
    }).catch((error) => {
      if (active) setLoadError(error.response?.data?.message || 'Unable to load your latest account activity.');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const revealElements = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      revealElements.forEach((element) => element.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealElements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="app-shell page-enter dashboard-redesign">
      <DashboardSidebar />
      <main className="main-content" id="overview">
        <DashboardHeader />
        <section className="dashboard-focus-grid">
          <BalanceOverview transactions={transactions} />
          <MonthlyBudgets budgets={budgets} />
        </section>
        {loadError && <p className="inline-alert dashboard-alert" role="alert">{loadError}</p>}
        <SummaryCards transactions={transactions} />
        <section className="analytics-grid">
          <CashFlowChart transactions={transactions} />
          <SpendingBreakdown transactions={transactions} />
        </section>
        <section className="lower-grid">
          <RecentTransactions transactions={transactions} />
        </section>
        <footer className="dashboard-footer"><span>Made for a little more peace of mind <span className="footer-heart">♥</span></span><span>All caught up <i /></span></footer>
      </main>
    </div>
  );
}
