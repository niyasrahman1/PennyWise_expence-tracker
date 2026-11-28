import { Link } from 'react-router-dom';
import Icon from './Icons.jsx';
import { formatCurrency } from '../formatters.js';

export default function MonthlyBudgets({ budgets = [] }) {
  const spent = budgets.reduce((sum, budget) => sum + budget.spentPaise, 0);
  const limit = budgets.reduce((sum, budget) => sum + budget.amountPaise, 0);
  const percent = limit ? (spent / limit) * 100 : 0;
  const gaugeLength = Math.min(percent, 100) * 2.36;

  return (
    <article className="panel goal-panel" id="budgets" data-reveal>
      <div className="panel-header">
        <div><h2>Monthly budget</h2><p>Your spending plan at a glance</p></div>
        <Link className="goal-edit-link" to="/budgets">Edit</Link>
      </div>
      {limit > 0 ? (
      <>
      <div className="goal-gauge">
        <svg viewBox="0 0 180 105" role="img" aria-label={`${Math.round(percent)} percent of monthly budget used`}>
          <path className="goal-gauge-track" d="M 15 92 A 75 75 0 0 1 165 92" />
          <path className={`goal-gauge-value${percent >= 100 ? ' over' : ''}`} d="M 15 92 A 75 75 0 0 1 165 92" style={{ strokeDasharray: `${gaugeLength} 236` }} />
        </svg>
        <div className="goal-gauge-center">
          <strong>{Math.round(percent)}%</strong>
          <span>{formatCurrency(spent)} of {formatCurrency(limit)}</span>
        </div>
      </div>
      <div className="goal-day-bars" aria-label="Monthly spending by category">
        {budgets.slice(0, 5).map((budget) => {
          const ratio = budget.amountPaise ? Math.min((budget.spentPaise / budget.amountPaise) * 100, 100) : 0;
          return (
            <div className="goal-day" key={budget._id} title={`${budget.category}: ${Math.round(ratio)}%`}>
              <div className="goal-day-track"><i style={{ height: `${Math.max(ratio, 4)}%` }} /></div>
              <span>{budget.category.slice(0, 3)}</span>
            </div>
          );
        })}
      </div>
      <div className="goal-budget-list">
      <div className="budget-list">
        {budgets.slice(0, 3).map((budget) => {
          const budgetPercent = budget.amountPaise ? (budget.spentPaise / budget.amountPaise) * 100 : 0;
          return (
          <div className="budget-item" key={budget._id}>
            <div className="budget-topline">
              <span className="budget-icon mint"><Icon name="tag" size={16} /></span>
              <div className="budget-name"><strong>{budget.category}</strong><span>{formatCurrency(budget.spentPaise)} <small>of {formatCurrency(budget.amountPaise)}</small></span></div>
              <span className={`budget-percent${budgetPercent >= 80 ? ' near-limit' : ''}`}>{Math.round(budgetPercent)}%</span>
            </div>
            <div className="progress-track"><span className={budgetPercent >= 80 ? 'progress-near' : ''} style={{ width: `${Math.min(budgetPercent, 100)}%` }} /></div>
            {budgetPercent >= 80 && <div className="budget-note"><span>!</span> {budgetPercent >= 100 ? 'Monthly budget reached' : 'You’re close to your monthly limit'}</div>}
          </div>
          );
        })}
        {budgets.length === 0 && <div className="dashboard-empty">No monthly budgets yet.</div>}
      </div>
      </div>
      </>
      ) : (
        <div className="goal-empty">
          <span className="empty-state-icon"><Icon name="chart" size={20} /></span>
          <p>Set a budget to keep your monthly spending on track.</p>
          <Link className="manage-budgets" to="/budgets">Create a budget <span>→</span></Link>
        </div>
      )}
    </article>
  );
}
