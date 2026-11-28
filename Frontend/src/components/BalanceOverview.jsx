import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icons.jsx';
import { formatCurrency } from '../formatters.js';

function getMonthlyFlow(transactions) {
  const today = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const totals = transactions.reduce((result, transaction) => {
      const transactionDate = new Date(transaction.date);
      if (`${transactionDate.getFullYear()}-${transactionDate.getMonth()}` === key) {
        result[transaction.type] += transaction.amountPaise;
      }
      return result;
    }, { income: 0, expense: 0 });
    return {
      label: new Intl.DateTimeFormat('en', { month: 'short' }).format(date),
      ...totals,
    };
  });
}

export default function BalanceOverview({ transactions = [] }) {
  const navigate = useNavigate();
  const flow = useMemo(() => getMonthlyFlow(transactions), [transactions]);
  const income = transactions.reduce((sum, item) => sum + (item.type === 'income' ? item.amountPaise : 0), 0);
  const expense = transactions.reduce((sum, item) => sum + (item.type === 'expense' ? item.amountPaise : 0), 0);
  const balance = income - expense;
  const maxFlow = Math.max(1, ...flow.flatMap((item) => [item.income, item.expense]));

  return (
    <article className="balance-overview-card" data-reveal>
      <div className="balance-card-top">
        <div className="balance-status"><span /> ACCOUNT OVERVIEW</div>
        <span className="balance-date">{new Intl.DateTimeFormat('en-IN', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }).format(new Date())}</span>
      </div>
      <div className="balance-main">
        <div>
          <span className="balance-caption">Available balance</span>
          <strong className="balance-value">{formatCurrency(balance)}</strong>
          <span className="balance-description">Income minus expenses across your recorded transactions</span>
        </div>
        <button type="button" className="balance-add-button" onClick={() => navigate('/transactions?new=1')}>
          <Icon name="plus" size={16} /> Add transaction
        </button>
      </div>
      <div className="balance-flow">
        <div className="balance-flow-legend">
          <span><i className="flow-income-dot" /> Income</span>
          <span><i className="flow-expense-dot" /> Expenses</span>
        </div>
        <div className="balance-flow-bars" aria-label="Income and expenses over the last six months">
          {flow.map((item) => (
            <div className="balance-flow-month" key={item.label}>
              <div className="balance-flow-pair">
                <span className="flow-income-bar" style={{ height: `${Math.max(4, (item.income / maxFlow) * 34)}px` }} />
                <span className="flow-expense-bar" style={{ height: `${Math.max(4, (item.expense / maxFlow) * 34)}px` }} />
              </div>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
