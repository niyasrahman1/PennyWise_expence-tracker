import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icons.jsx';

export default function WorkspaceSearch() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  function searchTransactions(event) {
    event.preventDefault();
    navigate(`/transactions?search=${encodeURIComponent(search.trim())}`);
  }

  return (
    <form className="dashboard-search" onSubmit={searchTransactions}>
      <button type="submit" className="dashboard-search-submit" aria-label="Open transaction search">
        <Icon name="search" size={16} />
      </button>
      <input
        aria-label="Search transactions"
        placeholder="Search transactions..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <kbd>↵</kbd>
    </form>
  );
}
