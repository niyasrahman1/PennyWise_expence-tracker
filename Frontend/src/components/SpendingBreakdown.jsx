import Icon from './Icons.jsx';
import { formatCurrency } from '../formatters.js';

const colors = ['#71977a', '#d4a47f', '#92aaa0', '#c8c9a0', '#8882a0'];
const circumference = 383;

export default function SpendingBreakdown({ transactions = [] }) {
  const expenses = transactions.reduce((totals, transaction) => {
    if (transaction.type === 'expense') {
      totals.set(transaction.category, (totals.get(transaction.category) || 0) + transaction.amountPaise);
    }
    return totals;
  }, new Map());
  const ordered = [...expenses.entries()].sort((a, b) => b[1] - a[1]);
  const topCategories = ordered.slice(0, 4);
  const rest = ordered.slice(4).reduce((sum, item) => sum + item[1], 0);
  const segments = rest ? [...topCategories, ['Other', rest]] : topCategories;
  const total = segments.reduce((sum, item) => sum + item[1], 0);
  let offset = 0;

  return (
    <article className="panel spending-panel" data-reveal>
      <div className="panel-header">
        <div><h2>Spending breakdown</h2><p>Where your money went</p></div>
        <button className="more-button" aria-label="More options">···</button>
      </div>
      {total > 0 ? <div className="donut-wrap">
        <svg className="donut-chart" viewBox="0 0 160 160" aria-label="Expense breakdown donut chart">
          <circle className="donut-track" cx="80" cy="80" r="61" />
          {segments.map(([category, amount], index) => {
            const length = (amount / total) * circumference;
            const dashOffset = offset;
            offset += length;
            return <circle key={category} className="donut-segment" cx="80" cy="80" r="61" style={{
              stroke: colors[index % colors.length],
              strokeDasharray: `${length} ${circumference - length}`,
              strokeDashoffset: -dashOffset,
            }} />;
          })}
        </svg>
        <div className="donut-center"><strong>{formatCurrency(total)}</strong><span>total spent</span></div>
      </div> : <div className="dashboard-empty spending-empty">No expenses recorded yet.</div>}
      {total > 0 && <div className="category-legend">
        {segments.map(([category, amount], index) => (
          <div key={category}><i style={{ backgroundColor: colors[index % colors.length] }} /><span>{category}</span><strong>{Math.round((amount / total) * 100)}%</strong></div>
        ))}
      </div>}
    </article>
  );
}
