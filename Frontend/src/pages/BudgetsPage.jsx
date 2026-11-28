import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios.js';
import Icon from '../components/Icons.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { amountToPaise, formatCurrency } from '../formatters.js';

const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

function getErrorMessage(error) {
  return error.response?.data?.message || 'Something went wrong. Please try again.';
}

export default function BudgetsPage() {
  const [month, setMonth] = useState(currentMonth);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    const [year, selectedMonth] = month.split('-').map(Number);
    setLoading(true);
    setError('');
    try {
      const [budgetResponse, categoryResponse] = await Promise.all([
        api.get('/budgets', { params: { month: selectedMonth, year } }),
        api.get('/categories'),
      ]);
      setBudgets(budgetResponse.data.budgets);
      setCategories(categoryResponse.data.categories.expense);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { loadData(); }, [loadData]);

  async function saveBudget(event) {
    event.preventDefault();
    const amountPaise = amountToPaise(amount);
    if (!amountPaise || !category) {
      setError('Choose an expense category and enter a valid amount.');
      return;
    }
    const [year, selectedMonth] = month.split('-').map(Number);
    setSaving(true);
    setError('');
    try {
      await api.post('/budgets', { category, amountPaise, month: selectedMonth, year });
      setAmount('');
      await loadData();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function removeBudget(budget) {
    if (!window.confirm(`Remove the ${budget.category} budget for this month?`)) return;
    setError('');
    try {
      await api.delete(`/budgets/${budget._id}`);
      await loadData();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <WorkspaceLayout
      title="Budgets"
      description="Set a monthly spending limit and keep your goals in sight."
    >
      <section className="workspace-overview">
        <div className="panel budget-editor">
          <div className="workspace-panel-heading">
            <div><h2>Set a category budget</h2><p>Budgets apply to expenses in the selected month.</p></div>
            <label className="filter-field">Month
              <input type="month" value={month} onChange={(event) => {
                if (event.target.value) setMonth(event.target.value);
              }} />
            </label>
          </div>
          <form className="budget-form" onSubmit={saveBudget}>
            <label>Expense category
              <select required value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="" disabled>Select category</option>
                {categories.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>
            </label>
            <label>Monthly limit (₹)
              <input type="number" min="0.01" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="e.g. 10000" />
            </label>
            <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save budget'}</button>
          </form>
          {error && <p className="inline-alert" role="alert">{error}</p>}
        </div>
        <div className="budget-summary-card">
          <span className="summary-icon"><Icon name="chart" size={20} /></span>
          <span>Active budgets</span>
          <strong>{budgets.length}</strong>
          <small>for {new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))}</small>
        </div>
      </section>

      <section className="panel workspace-panel budget-list-panel">
        <div className="workspace-panel-heading">
          <div><h2>Monthly budgets</h2><p>Spending progress updates as you add expenses.</p></div>
        </div>
        {loading ? (
          <div className="workspace-state">Loading budgets…</div>
        ) : budgets.length === 0 ? (
          <div className="workspace-state empty-state">
            <span className="empty-state-icon"><Icon name="chart" size={22} /></span>
            <strong>No budgets for this month</strong>
            <p>Create a budget above to track category spending.</p>
          </div>
        ) : (
          <div className="managed-budget-list">
            {budgets.map((budget) => {
              const percent = budget.amountPaise ? (budget.spentPaise / budget.amountPaise) * 100 : 0;
              const progressClass = percent >= 100 ? 'over' : percent >= 80 ? 'near' : '';
              return (
                <article className="managed-budget" key={budget._id}>
                  <div className="managed-budget-top">
                    <span className="budget-icon mint"><Icon name="tag" size={16} /></span>
                    <div className="managed-budget-copy">
                      <strong>{budget.category}</strong>
                      <span>{formatCurrency(budget.spentPaise)} spent of {formatCurrency(budget.amountPaise)}</span>
                    </div>
                    <strong className={`managed-budget-percent ${progressClass}`}>{Math.round(percent)}%</strong>
                    <button className="text-button danger-text" onClick={() => removeBudget(budget)}>Remove</button>
                  </div>
                  <div className="progress-track managed-progress"><span className={progressClass} style={{ width: `${Math.min(percent, 100)}%` }} /></div>
                  {percent >= 100 && <p className="budget-status over">You are over this budget by {formatCurrency(budget.spentPaise - budget.amountPaise)}.</p>}
                  {percent >= 80 && percent < 100 && <p className="budget-status near">You are getting close to this monthly limit.</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </WorkspaceLayout>
  );
}