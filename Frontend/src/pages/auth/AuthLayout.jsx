import Brand from '../../components/Brand.jsx';
import Icon from '../../components/Icons.jsx';

export default function AuthLayout({ children }) {
  return (
    <main className="auth-page page-enter">
      <div className="auth-left">
        <div className="auth-top"><Brand /><span className="auth-top-note">Your money, in a better place.</span></div>
        {children}
        <div className="auth-bottom"><span>© 2024 Pennywise</span><span>Made with care, for your peace of mind <b>♥</b></span></div>
      </div>
      <aside className="auth-right">
        <div className="auth-orbit orbit-one" /><div className="auth-orbit orbit-two" />
        <div className="auth-quote-wrap">
          <div className="quote-mark">“</div>
          <blockquote>Your money should work for your life. Not the other way around.</blockquote>
          <div className="quote-byline"><div className="quote-avatar">J</div><div><strong>Jamie’s little reminder</strong><span>A note from your future self</span></div></div>
        </div>
        <div className="auth-insight-card">
          <div className="insight-top"><span className="insight-symbol"><Icon name="chart" size={17} /></span><span>THIS MONTH</span><span className="insight-positive">↑ 12.8%</span></div>
          <strong>₹2,599<span>.50</span></strong>
          <small>left after expenses</small>
          <div className="insight-chart"><svg viewBox="0 0 340 66" preserveAspectRatio="none"><path className="insight-area" d="M0 54 C28 44 31 50 54 38 S88 46 112 31 S152 41 178 23 S210 33 238 19 S273 24 295 12 S322 18 340 3 V66 H0Z" /><path className="insight-line" d="M0 54 C28 44 31 50 54 38 S88 46 112 31 S152 41 178 23 S210 33 238 19 S273 24 295 12 S322 18 340 3" /></svg></div>
        </div>
        <div className="auth-right-caption"><span>LESS STRESS, MORE YES.</span><Icon name="spark" size={15} /></div>
      </aside>
    </main>
  );
}
