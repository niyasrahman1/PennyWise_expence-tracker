import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios.js';
import Icon from '../components/Icons.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { formatCurrency, formatDate } from '../formatters.js';

const today = new Date();
const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

function monthRange(month) {
  if (!month) return {};
  const [year, monthNumber] = month.split('-').map(Number);
  const endDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return {
    from: `${month}-01T00:00:00.000Z`,
    to: `${month}-${String(endDay).padStart(2, '0')}T23:59:59.999Z`,
  };
}

function getErrorMessage(error) {
  return error.response?.data?.message || 'Something went wrong. Please try again.';
}

export default function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState({ expense: [], income: [] });
  const [month, setMonth] = useState(currentMonth);
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanningBill, setScanningBill] = useState(false);
  const [scanToast, setScanToast] = useState(null);
  const billInputRef = useRef(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const params = { ...monthRange(month) };
      if (type) params.type = type;
      if (category) params.category = category;
      const [transactionResponse, categoryResponse] = await Promise.all([
        api.get('/transactions', { params }),
        api.get('/categories'),
      ]);
      setTransactions(transactionResponse.data.transactions);
      setCategories(categoryResponse.data.categories);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [month, type, category]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormError('');
      setShowForm(true);
    }
  }, [searchParams]);

  const visibleTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return transactions;
    return transactions.filter((item) => (
      `${item.note} ${item.category} ${item.type}`.toLowerCase().includes(query)
    ));
  }, [transactions, search]);

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setFormError('');
    if (searchParams.has('new')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('new');
      nextParams.delete('type');
      nextParams.delete('category');
      setSearchParams(nextParams, { replace: true });
    }
  }

  function openNewForm() {
    setEditing(null);
    setFormError('');
    setShowForm(true);
  }

  function openEditForm(transaction) {
    setEditing(transaction);
    setFormError('');
    setShowForm(true);
  }

  async function saveTransaction(payload) {
    setSaving(true);
    setFormError('');
    try {
      if (editing?._id) {
        await api.put(`/transactions/${editing._id}`, payload);
      } else {
        await api.post('/transactions', payload);
      }
      closeForm();
      await loadData();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function removeTransaction(transaction) {
    const label = transaction.note || transaction.category;
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    setPageError('');
    try {
      await api.delete(`/transactions/${transaction._id}`);
      await loadData();
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  }

  const initialValue = editing || (searchParams.get('new') === '1' ? {
    type: searchParams.get('type') || 'expense',
    category: searchParams.get('category') || '',
  } : null);

  function showToast(message, isError = false) {
    setScanToast({ message, isError });
    window.setTimeout(() => {
      setScanToast(null);
    }, 4500);
  }

  async function handleBillUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setScanningBill(true);
    setPageError('');
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      const result = await worker.recognize(file);
      await worker.terminate();

      const extractedText = result?.data?.text || '';
      const response = await api.post('/transactions/scan-bill', { text: extractedText });
      const created = response.data.transaction;
      showToast(
        `Bill saved: ${created.note || created.category} (${formatCurrency(created.amountPaise)}) under ${created.category}`,
      );
      await loadData();
    } catch (error) {
      showToast(getErrorMessage(error), true);
    } finally {
      setScanningBill(false);
    }
  }

  return (
    <WorkspaceLayout
      title="Transactions"
      description="Every income and expense, easy to find and manage."
      action={(
        <div className="heading-action-group">
          <input
            ref={billInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={handleBillUpload}
          />
          <button
            type="button"
            className="scan-bill-button"
            disabled={scanningBill}
            onClick={() => billInputRef.current?.click()}
          >
            <Icon name="camera" size={16} />
            {scanningBill ? 'Scanning bill…' : 'Scan bill'}
          </button>
          <button type="button" className="primary-button" onClick={openNewForm}>
            <Icon name="plus" size={17} /> Add transaction
          </button>
        </div>
      )}
    >
      <section className="panel workspace-panel">
        <div className="workspace-toolbar">
          <div className="workspace-filters">
            <label className="filter-field">Month
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
            </label>
            <label className="filter-field">Type
              <select value={type} onChange={(event) => { setType(event.target.value); setCategory(''); }}>
                <option value="">All types</option>
                <option value="expense">Expenses</option>
                <option value="income">Income</option>
              </select>
            </label>
            <label className="filter-field">Category
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {(type ? categories[type] : [...new Set([...categories.expense, ...categories.income])])
                  .map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <label className="table-search">
            <Icon name="search" size={16} />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search transactions" />
          </label>
        </div>
        {pageError && <p className="inline-alert" role="alert">{pageError}</p>}
        {loading ? (
          <div className="workspace-state" aria-live="polite">Loading transactions…</div>
        ) : visibleTransactions.length === 0 ? (
          <div className="workspace-state empty-state">
            <span className="empty-state-icon"><Icon name="card" size={22} /></span>
            <strong>No transactions found</strong>
            <p>{search || type || category ? 'Try adjusting your filters.' : 'Add your first transaction to get started.'}</p>
            {!search && !type && !category && <button className="secondary-button" onClick={openNewForm}>Add transaction</button>}
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Type</th><th className="amount-cell">Amount</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {visibleTransactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td className="table-primary-cell">
                      <span className={`transaction-icon ${transaction.type === 'income' ? 'mint' : 'peach'}`}><Icon name={transaction.type === 'income' ? 'arrow' : 'card'} size={16} /></span>
                      <span><strong>{transaction.note || transaction.category}</strong><small>{transaction.note ? transaction.category : transaction.type}</small></span>
                    </td>
                    <td>{transaction.category}</td>
                    <td>{formatDate(transaction.date)}</td>
                    <td><span className={`type-pill ${transaction.type}`}>{transaction.type}</span></td>
                    <td className={`amount-cell table-amount ${transaction.type === 'income' ? 'positive' : ''}`}>{transaction.type === 'expense' ? '−' : '+'}{formatCurrency(transaction.amountPaise)}</td>
                    <td className="row-actions">
                      <button type="button" className="secondary-button compact-button" onClick={() => openEditForm(transaction)}>Edit</button>
                      <button type="button" className="text-button danger-text" onClick={() => removeTransaction(transaction)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {showForm && (
        <TransactionForm
          key={editing?._id || `new-${initialValue?.type || 'expense'}-${initialValue?.category || ''}`}
          initialValue={initialValue}
          categories={categories}
          onSubmit={saveTransaction}
          onCancel={closeForm}
          submitting={saving}
          error={formError}
        />
      )}
      {scanToast && (
        <div className={`scan-toast${scanToast.isError ? ' error' : ''}`} role="status">
          {scanToast.message}
        </div>
      )}
    </WorkspaceLayout>
  );
}