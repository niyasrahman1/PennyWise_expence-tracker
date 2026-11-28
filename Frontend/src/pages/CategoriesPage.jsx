import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import Icon from '../components/Icons.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { formatCurrency } from '../formatters.js';

const today = new Date();
const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

function monthRange(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const endDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return {
    from: `${month}-01T00:00:00.000Z`,
    to: `${month}-${String(endDay).padStart(2, '0')}T23:59:59.999Z`,
  };
}

export default function CategoriesPage() {
  const [month, setMonth] = useState(currentMonth);
  const [categories, setCategories] = useState({ expense: [], income: [] });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get('/categories'),
      api.get('/transactions', { params: monthRange(month) }),
    ]).then(([categoryResponse, transactionResponse]) => {
      if (!active) return;
      setCategories(categoryResponse.data.categories);
      setTransactions(transactionResponse.data.transactions);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || 'Unable to load categories.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [month]);

  const totals = useMemo(() => {
    const result = new Map();
    transactions.forEach((transaction) => {
      const key = `${transaction.type}:${transaction.category}`;
      const current = result.get(key) || { amountPaise: 0, count: 0 };
      current.amountPaise += transaction.amountPaise;
      current.count += 1;
      result.set(key, current);
    });
    return result;
  }, [transactions]);

  return (
    <WorkspaceLayout
      title="Categories"
      description="Browse your built-in categories and see this month's activity."
    >
      <div className="category-toolbar">
        <p>Categories are ready to use when you add a transaction.</p>
        <label className="filter-field">Activity month
          <input type="month" value={month} onChange={(event) => {
            if (event.target.value) setMonth(event.target.value);
          }} />
        </label>
      </div>
      {error && <p className="inline-alert" role="alert">{error}</p>}
      {loading ? <section className="panel workspace-state">Loading categories…</section> : (
        <div className="category-columns">
          {['expense', 'income'].map((type) => (
            <section className="panel category-panel" key={type}>
              <div className="workspace-panel-heading category-heading">
                <div>
                  <span className={`type-pill ${type}`}>{type === 'expense' ? 'Expenses' : 'Income'}</span>
                  <h2>{type === 'expense' ? 'Spending categories' : 'Income sources'}</h2>
                  <p>{categories[type].length} available categories</p>
                </div>
              </div>
              <div className="category-card-list">
                {categories[type].map((item) => {
                  const activity = totals.get(`${type}:${item}`) || { amountPaise: 0, count: 0 };
                  return (
                    <article className="category-card" key={item}>
                      <span className={`category-card-icon ${type}`}><Icon name={type === 'income' ? 'arrow' : 'tag'} size={17} /></span>
                      <span className="category-card-info">
                        <strong>{item}</strong>
                        <small>{activity.count} {activity.count === 1 ? 'transaction' : 'transactions'} this month</small>
                      </span>
                      <strong className={`category-total ${type}`}>{formatCurrency(activity.amountPaise)}</strong>
                      <Link
                        className="category-add-link"
                        to={`/transactions?new=1&type=${type}&category=${encodeURIComponent(item)}`}
                        aria-label={`Add ${type} transaction for ${item}`}
                        title={`Add ${type} transaction`}
                      >
                        <Icon name="plus" size={17} />
                      </Link>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
      <p className="category-note">These are the standard categories available in Pennywise. Create a transaction from any category using the + button.</p>
    </WorkspaceLayout>
  );
}