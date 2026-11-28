import Icon from './Icons.jsx';
import { formatCurrency } from '../formatters.js';

export default function SummaryCards({ transactions = [] }) {
  const income = transactions.reduce((sum, item) => sum + (item.type === 'income' ? item.amountPaise : 0), 0);
  const expense = transactions.reduce((sum, item) => sum + (item.type === 'expense' ? item.amountPaise : 0), 0);
  const summaries = [
    { title: 'Total balance', amount: income - expense, icon: 'wallet' },
    { title: 'Total income', amount: income, icon: 'arrow' },
    { title: 'Total expenses', amount: expense, icon: 'arrow', expense: true },
  ];

  return (
    <section className="summary-grid" aria-label="Account summary" data-reveal>
      {summaries.map((summary) => (
        <article className="summary-card" key={summary.title}>
          <div className="summary-top">
            <span>{summary.title}</span>
            <span className={`summary-icon${summary.expense ? ' expense-icon' : ''}`}><Icon name={summary.icon} size={19} /></span>
          </div>
          <div className="summary-amount">{formatCurrency(summary.amount)}</div>
          <div className="summary-foot">
            <span>{transactions.length} recorded {transactions.length === 1 ? 'transaction' : 'transactions'}</span>
          </div>
        </article>
      ))}
    </section>
  );
}
