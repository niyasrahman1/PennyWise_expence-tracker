import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import Icon from '../../components/Icons.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const { login, register, connectionError } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const title = isForgot ? 'Reset your password' : isRegister ? 'A fresh start, financially.' : 'Good to see you again.';
  const subtitle = isForgot
    ? 'Enter the email linked to your account and we’ll send you a reset link.'
    : isRegister ? 'A little more clarity starts right here.' : 'Your money has been making moves. Let’s catch up.';

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    if (isForgot) {
      setInfoMessage('Password reset delivery is not configured yet.');
      return;
    }

    setIsSubmitting(true);
    try {
      const credentials = isRegister ? form : { email: form.email, password: form.password };
      if (isRegister) await register(credentials);
      else await login(credentials);
      navigate('/', { replace: true });
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message
          || (error.request
            ? 'Unable to connect to the backend. Check the API URL and server status.'
            : error.message || 'Unable to sign in right now. Please try again.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-content">
      <div className="auth-kicker"><span className="status-dot" /> YOUR CALMER MONEY LIFE</div>
      <h1>{title}</h1>
      <p className="auth-subtitle">{subtitle}</p>
      {connectionError && <p className="auth-message auth-error" role="alert">{connectionError}</p>}
      <form className="auth-form" onSubmit={handleSubmit}>
        {isRegister && <label>Full name<div className="input-wrap"><Icon name="user" size={18} /><input name="name" type="text" placeholder="Jamie Davis" autoComplete="name" value={form.name} onChange={updateField} required minLength={2} maxLength={80} /></div></label>}
        <label>Email address<div className="input-wrap"><Icon name="mail" size={18} /><input name="email" type="email" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} /></div></label>
        {!isForgot && <label>Password<div className="input-wrap"><Icon name="lock" size={18} /><input name="password" type={showPassword ? 'text' : 'password'} placeholder="At least 8 characters" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={updateField} required minLength={isRegister ? 8 : 1} maxLength={72} /><button className="password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}><Icon name="eye" size={18} /></button></div></label>}
        {!isRegister && !isForgot && <div className="form-extra"><label className="remember-check"><input type="checkbox" /> <span>Keep me signed in</span></label><Link to="/forgot-password">Forgot password?</Link></div>}
        {isRegister && <label className="remember-check terms-check"><input type="checkbox" /> <span>I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a></span></label>}
        {errorMessage && <p className="auth-message auth-error" role="alert">{errorMessage}</p>}
        {infoMessage && <p className="auth-message auth-info" role="status">{infoMessage}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Please wait…' : isForgot ? 'Send reset link' : isRegister ? 'Create your account' : 'Sign in'} <span>→</span></button>
      </form>
      {isForgot
        ? <p className="auth-switch"><Link to="/login">← Back to sign in</Link></p>
        : <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New around here?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'} <span>→</span></Link></p>}
      <div className="auth-security"><Icon name="lock" size={15} /><span>Your information is encrypted and secure</span></div>
    </div>
  );
}
