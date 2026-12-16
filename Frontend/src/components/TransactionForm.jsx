import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../api/axios.js';
import Icon from './Icons.jsx';
import { amountToPaise, formatCurrency } from '../formatters.js';

function dateValue(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  return new Date(value).toISOString().slice(0, 10);
}

export default function TransactionForm({
  initialValue,
  categories,
  onSubmit,
  onCancel,
  submitting,
  error,
}) {
  const [type, setType] = useState(initialValue?.type || 'expense');
  const [category, setCategory] = useState(initialValue?.category || '');
  const [amount, setAmount] = useState(
    initialValue?.amountPaise ? (initialValue.amountPaise / 100).toFixed(2) : '',
  );
  const [note, setNote] = useState(initialValue?.note || '');
  const [date, setDate] = useState(dateValue(initialValue?.date));
  const budgetKey = type === 'expense' && category && date ? `${date.slice(0, 7)}:${category}` : '';
  const [monthlyBudget, setMonthlyBudget] = useState(null);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [budgetError, setBudgetError] = useState('');
  const [budgetLoadedKey, setBudgetLoadedKey] = useState('');
  const [budgetRetry, setBudgetRetry] = useState(0);
  const [showBudgetConfirm, setShowBudgetConfirm] = useState(false);
  const options = categories[type] || [];

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (type !== 'expense' || !category || !date) {
      setMonthlyBudget(null);
      setBudgetLoading(false);
      setBudgetError('');
      setBudgetLoadedKey('');
      return () => { active = false; };
    }

    const [year, month] = date.split('-').map(Number);
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
      setMonthlyBudget(null);
      setBudgetLoading(false);
      setBudgetError('Choose a valid transaction date to check its monthly budget.');
      setBudgetLoadedKey('');
      return () => { active = false; };
    }

    setMonthlyBudget(null);
    setBudgetError('');
    setBudgetLoadedKey('');
    setBudgetLoading(true);
    api.get('/budgets', { params: { month, year } })
      .then((response) => {
        if (!active) return;
        const selectedBudget = response.data.budgets.find((budget) => budget.category === category) || null;
        setMonthlyBudget(selectedBudget);
        setBudgetLoadedKey(`${date.slice(0, 7)}:${category}`);
      })
      .catch((requestError) => {
        if (active) {
          setBudgetError(requestError.response?.data?.message || 'Unable to check this category’s monthly budget.');
        }
      })
      .finally(() => {
        if (active) setBudgetLoading(false);
      });

    return () => { active = false; };
  }, [category, date, type, budgetRetry]);

  const initialDate = initialValue?.date ? String(initialValue.date).slice(0, 10) : '';
  const excludeEditingAmount = initialValue?._id
    && initialValue.type === 'expense'
    && initialValue.category === category
    && initialDate.slice(0, 7) === date.slice(0, 7)
    ? initialValue.amountPaise
    : 0;
  const activeBudget = budgetLoadedKey === budgetKey ? monthlyBudget : null;
  const currentSpendPaise = Math.max(0, (activeBudget?.spentPaise || 0) - excludeEditingAmount);
  const amountPaise = amountToPaise(amount);
  const projectedSpendPaise = currentSpendPaise + (amountPaise || 0);
  const hasMonthlyLimit = Boolean(activeBudget && activeBudget.amountPaise > 0);
  const limitAlreadyReached = hasMonthlyLimit && currentSpendPaise >= activeBudget.amountPaise;
  const transactionReachesLimit = hasMonthlyLimit
    && amountPaise
    && projectedSpendPaise >= activeBudget.amountPaise;
  const mustConfirmBudget = Boolean(limitAlreadyReached || transactionReachesLimit);
  const budgetCheckBlocked = type === 'expense'
    && Boolean(category)
    && (budgetLoading || Boolean(budgetError) || budgetLoadedKey !== budgetKey);

  function handleTypeChange(event) {
    const nextType = event.target.value;
    setType(nextType);
    if (!(categories[nextType] || []).includes(category)) {
      setCategory('');
    }
  }

  function getPayload() {
    const transactionAmountPaise = amountToPaise(amount);
    if (!transactionAmountPaise) return null;
    return { type, category, amountPaise: transactionAmountPaise, note: note.trim(), date };
  }

  async function submitTransaction(payload) {
    setShowBudgetConfirm(false);
    await onSubmit(payload);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = getPayload();
    if (!payload || budgetCheckBlocked) return;
    if (mustConfirmBudget) {
      setShowBudgetConfirm(true);
      return;
    }
    await submitTransaction(payload);
  }

  async function confirmBudgetLimit() {
    const payload = getPayload();
    if (!payload) return;
    await submitTransaction(payload);
  }

  return createPortal(
    <>
      <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}>
        <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-form-title">
          <div className="form-modal-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow-line" /> TRANSACTION DETAILS</span>
              <h2 id="transaction-form-title">{initialValue?._id ? 'Edit transaction' : 'Add transaction'}</h2>
            </div>
            <button type="button" className="icon-button" aria-label="Close form" onClick={onCancel}><Icon name="down" /></button>
          </div>
          <form className="workspace-form" onSubmit={handleSubmit}>
            <label>Transaction type
              <select value={type} onChange={handleTypeChange}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </label>
            <label>Category
              <select required value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="" disabled>Select a category</option>
                {options.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>
            </label>
            <label>Amount (₹)
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
              />
            </label>
            <label>Date
              <input type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <label className="workspace-form-wide">Note <span className="optional-label">Optional</span>
              <input
                type="text"
                maxLength="240"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What was this transaction for?"
              />
            </label>
            {type === 'expense' && category && budgetLoading && (
              <p className="budget-check-status workspace-form-wide" role="status">Checking {category}’s monthly budget…</p>
            )}
            {budgetError && type === 'expense' && category && (
              <div className="budget-check-error workspace-form-wide" role="alert">
                <span>{budgetError}</span>
                <button type="button" className="text-button" onClick={() => setBudgetRetry((retry) => retry + 1)}>Retry</button>
              </div>
            )}
            {hasMonthlyLimit && (limitAlreadyReached || transactionReachesLimit) && (
              <div className="budget-warning workspace-form-wide" role="status">
                <span className="budget-warning-icon"><Icon name="chart" size={17} /></span>
                <span>
                  <strong>{limitAlreadyReached ? 'Monthly limit already reached' : 'This transaction will reach the monthly limit'}</strong>
                  <small>
                    {category}: {formatCurrency(limitAlreadyReached ? currentSpendPaise : projectedSpendPaise)}
                    {' of '}{formatCurrency(activeBudget.amountPaise)} for this month.
                  </small>
                </span>
              </div>
            )}
            {error && <p className="form-error workspace-form-wide" role="alert">{error}</p>}
            <div className="workspace-form-actions workspace-form-wide">
              <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
              <button type="submit" className="primary-button" disabled={submitting || budgetCheckBlocked}>
                {submitting ? 'Saving…' : initialValue?._id ? 'Save changes' : 'Add transaction'}
              </button>
            </div>
          </form>
        </section>
      </div>
      {showBudgetConfirm && (
        <div className="budget-confirm-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowBudgetConfirm(false);
        }}>
          <section className="budget-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="budget-confirm-title">
            <span className="budget-confirm-icon"><Icon name="chart" size={21} /></span>
            <h2 id="budget-confirm-title">
              {limitAlreadyReached ? 'Monthly limit already reached' : 'This transaction reaches your monthly limit'}
            </h2>
            <p>
              {initialValue?._id ? 'Saving this change' : `Adding this ${category} expense`} will bring this month’s spending to{' '}
              <strong>{formatCurrency(projectedSpendPaise)}</strong>, against your{' '}
              <strong>{formatCurrency(activeBudget.amountPaise)}</strong> limit.
              Do you want to continue?
            </p>
            <div className="budget-confirm-actions">
              <button type="button" className="secondary-button" onClick={() => setShowBudgetConfirm(false)}>Go back</button>
              <button type="button" className="primary-button" disabled={submitting} onClick={confirmBudgetLimit}>
                {submitting ? 'Saving…' : initialValue?._id ? 'Confirm & save' : 'Confirm & add'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>,
    document.body,
  );
}