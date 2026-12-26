import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../api/axios.js';
import Icon from '../components/Icons.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import { amountToPaise, formatCurrency, formatDate } from '../formatters.js';

const SAVING_CATEGORIES = ['Emergency Fund', 'Bank', 'Gold', 'FD / RD', 'Cash', 'Investment', 'Goal', 'General'];

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function getErrorMessage(error) {
  return error.response?.data?.message || 'Something went wrong. Please try again.';
}

export default function SavingsPage() {
  const [savings, setSavings] = useState([]);
  const [totalSavedPaise, setTotalSavedPaise] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('General');
  const [date, setDate] = useState(todayString());
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSavings = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const response = await api.get('/savings');
      setSavings(response.data.savings || []);
      setTotalSavedPaise(response.data.totalSavedPaise || 0);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSavings();
  }, [loadSavings]);

  function openNewForm() {
    setEditing(null);
    setTitle('');
    setAmount('');
    setCategory('General');
    setDate(todayString());
    setNote('');
    setFormError('');
    setShowForm(true);
  }

  function openEditForm(item) {
    setEditing(item);
    setTitle(item.title || '');
    setAmount(item.amountPaise ? (item.amountPaise / 100).toFixed(2) : '');
    setCategory(item.category || 'General');
    setDate(item.date ? new Date(item.date).toISOString().slice(0, 10) : todayString());
    setNote(item.note || '');
    setFormError('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const amountPaise = amountToPaise(amount);
    if (!amountPaise) {
      setFormError('Enter a valid amount greater than 0.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const payload = {
        title: title.trim(),
        amountPaise,
        category,
        date,
        note: note.trim(),
      };
      if (editing?._id) {
        await api.put(`/savings/${editing._id}`, payload);
      } else {
        await api.post('/savings', payload);
      }
      closeForm();
      await loadSavings();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function removeSaving(item) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    setPageError('');
    try {
      await api.delete(`/savings/${item._id}`);
      await loadSavings();
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  }

  return (
    <WorkspaceLayout
      title="Savings"
      description="Store your past and new savings in one safe place."
      action={(
        <button type="button" className="primary-button" onClick={openNewForm}>
          <Icon name="plus" size={17} /> Add saving
        </button>
      )}
    >
      <div className="savings-summary-card">
        <div>
          <small>Total Saved</small>
          <strong>{formatCurrency(totalSavedPaise)}</strong>
        </div>
        <div className="savings-summary-badge" aria-hidden="true">
          <Icon name="piggy" size={24} />
        </div>
      </div>

      <section className="panel workspace-panel">
        {pageError && <p className="inline-alert" role="alert">{pageError}</p>}
        {loading ? (
          <div className="workspace-state" aria-live="polite">Loading savings…</div>
        ) : savings.length === 0 ? (
          <div className="workspace-state empty-state">
            <span className="empty-state-icon"><Icon name="piggy" size={22} /></span>
            <strong>No savings recorded yet</strong>
            <p>Add your past savings or start setting aside money today.</p>
            <button type="button" className="secondary-button" onClick={openNewForm}>Add saving</button>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Saving</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th className="amount-cell">Amount</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {savings.map((item) => (
                  <tr key={item._id}>
                    <td className="table-primary-cell">
                      <span className="transaction-icon mint"><Icon name="piggy" size={16} /></span>
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.note || item.category}</small>
                      </span>
                    </td>
                    <td>{item.category}</td>
                    <td>{formatDate(item.date)}</td>
                    <td className="amount-cell table-amount positive">+{formatCurrency(item.amountPaise)}</td>
                    <td className="row-actions">
                      <button type="button" className="secondary-button compact-button" onClick={() => openEditForm(item)}>Edit</button>
                      <button type="button" className="text-button danger-text" onClick={() => removeSaving(item)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && createPortal(
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="saving-form-title">
            <div className="form-modal-heading">
              <div>
                <span className="eyebrow"><span className="eyebrow-line" /> SAVINGS ENTRY</span>
                <h2 id="saving-form-title">{editing?._id ? 'Edit saving' : 'Add saving'}</h2>
              </div>
              <button type="button" className="icon-button" aria-label="Close form" onClick={closeForm}>
                <Icon name="down" />
              </button>
            </div>
            <form className="workspace-form" onSubmit={handleSubmit}>
              <label className="workspace-form-wide">Title
                <input
                  type="text"
                  required
                  maxLength="100"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g., Old bank savings, Emergency fund"
                />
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
              <label>Category
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  {SAVING_CATEGORIES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="workspace-form-wide">Date
                <input type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
              </label>
              <label className="workspace-form-wide">Note <span className="optional-label">Optional</span>
                <input
                  type="text"
                  maxLength="240"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Where is this saved?"
                />
              </label>
              {formError && <p className="form-error workspace-form-wide" role="alert">{formError}</p>}
              <div className="workspace-form-actions workspace-form-wide">
                <button type="button" className="secondary-button" onClick={closeForm}>Cancel</button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? 'Saving…' : editing?._id ? 'Save changes' : 'Add saving'}
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body,
      )}
    </WorkspaceLayout>
  );
}
