import Icon from './Icons.jsx';
import { formatCurrency } from '../formatters.js';

function getMonths(transactions) {
  const today = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const totals = transactions.reduce((result, transaction) => {
      const transactionDate = new Date(transaction.date);
      const transactionKey = `${transactionDate.getFullYear()}-${String(transactionDate.getMonth() + 1).padStart(2, '0')}`;
      if (transactionKey === key) result[transaction.type] += transaction.amountPaise;
      return result;
    }, { income: 0, expense: 0 });
    return { label: new Intl.DateTimeFormat('en', { month: 'short' }).format(date), ...totals };
  });
}

function compactAmount(amountPaise) {
  const amount = amountPaise / 100;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(0)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return formatCurrency(amountPaise);
}

export default function CashFlowChart({ transactions = [] }) {
  const months = getMonths(transactions);
  const maxAmount = Math.max(0, ...months.flatMap((item) => [item.income, item.expense]));
  const barScale = maxAmount || 1;
  const axisLabels = [1, 0.75, 0.5, 0.25, 0].map((fraction) => compactAmount(maxAmount * fraction));

  return (
    <article className="panel trend-panel" data-reveal>
      <div className="panel-header">
        <div><h2>Cash flow</h2><p>Your income and expenses over time</p></div>
        <span className="chart-period">Last 6 months</span>
      </div>
      <div className="chart-legend"><span><i className="legend-income" /> Income</span><span><i className="legend-expense" /> Expenses</span></div>
      <div className="bar-chart">
        <div className="chart-y-labels">{axisLabels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
        <div className="bar-chart-body">
          <div className="chart-grid-lines"><i /><i /><i /><i /><i /></div>
          <div className="bar-groups">
            {months.map((month) => (
              <div className="bar-group" key={month.label}>
                <div className="bars">
                  <span className={`bar income-bar${month.income ? '' : ' empty-bar'}`} style={{ height: `${(month.income / barScale) * 90}%` }} />
                  <span className={`bar expense-bar${month.expense ? '' : ' empty-bar'}`} style={{ height: `${(month.expense / barScale) * 90}%` }} />
                </div>
                <span className="bar-label">{month.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
