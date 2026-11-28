import { Link } from 'react-router-dom';
import Icon from './Icons.jsx';

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Pennywise home">
      <span className="brand-mark"><Icon name="wallet" size={19} /></span>
      <span>pennywise<span className="brand-period">.</span></span>
    </Link>
  );
}
