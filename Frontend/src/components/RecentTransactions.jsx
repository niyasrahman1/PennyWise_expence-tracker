import { Link } from 'react-router-dom';
import Icon from './Icons.jsx';
import { formatCurrency, formatDate } from '../formatters.js';

export default function RecentTransactions({ transactions = [] }) {
  return (
    <article className="panel transactions-panel" id="transactions" data-reveal>
      <div className="panel-header transactions-heading">
        <div><h2>Recent transactions</h2><p>A little activity at a glance</p></div>
        <div className="transaction-controls">
          <Link className="text-link" to="/transactions">View all <span>↗</span></Link>
        </div>
      </div>
      <div className="transaction-table">
        <div className="table-head"><span>TRANSACTION</span><span>CATEGORY</span><span>DATE</span><span>AMOUNT</span></div>
        {transactions.slice(0, 5).map((transaction) => (
          <div className="transaction-row" key={transaction._id}>
            <div className="transaction-name">
              <span className={`transaction-icon ${transaction.type === 'income' ? 'mint' : 'peach'}`}><Icon name={transaction.type === 'income' ? 'arrow' : 'card'} size={17} /></span>
              <strong>{transaction.note || transaction.category}</strong>
            </div>
            <span className="transaction-category">{transaction.category}</span>
            <span className="transaction-date">{formatDate(transaction.date)}</span>
            <strong className={`transaction-amount ${transaction.type === 'income' ? 'positive' : ''}`}>{transaction.type === 'income' ? '+' : '−'}{formatCurrency(transaction.amountPaise)}</strong>
          </div>
        ))}
        {transactions.length === 0 && <div className="dashboard-empty">No transactions yet. <Link to="/transactions?new=1">Add your first one</Link>.</div>}
      </div>
    </article>
  );
}
