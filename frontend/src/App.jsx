import React, { useEffect, useState } from 'react';
import api from './api';
import Management from './Management';
import './auth.css';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    api.get('/auth/me')
      .then((response) => setUser(response.data.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = mode === 'register'
        ? (await api.post('/auth/register', { name, email, password }))
        : (await api.post('/auth/login', { email, password }));
      setUser(payload.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try { await api.post('/auth/logout'); }
    finally { setUser(null); setPassword(''); setMode('login'); }
  }

  if (checking) {
    return <div className="auth-loading"><div className="auth-spinner" /><p>Checking your session…</p></div>;
  }

  if (user) return <Management user={user} onUserUpdate={setUser} onLogout={logout} />;

  return (
    <div className="auth-screen">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <div className="auth-card">
        <section className="auth-brand-panel">
          <div className="auth-brand"><span className="auth-brand-mark">R</span><div><b>RESTORA</b><small>RESTAURANT MANAGEMENT</small></div></div>
          <div className="auth-brand-copy"><span className="auth-overline">ONE PLACE. BETTER OPERATIONS.</span><h1>Manage your restaurant with clarity.</h1><p>Keep restaurant information, menus and food availability organised in one simple workspace.</p></div>
          <div className="auth-brand-foot"><span>✦</span> Restaurant operations, made simpler.</div>
        </section>
        <section className="auth-form-panel">
          <div className="auth-form-wrap">
            <div className="auth-mobile-brand"><span className="auth-brand-mark">R</span><b>RESTORA</b></div>
            <span className="auth-overline">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
            <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
            <p className="auth-subtitle">{mode === 'login' ? 'Enter your details to access the management dashboard.' : 'Register to start managing your restaurant workspace.'}</p>
            {error && <div className="auth-error" role="alert">{error}</div>}
            {info && <div className="auth-info" role="status">{info}</div>}
            <form onSubmit={submit} className="auth-form">
              {mode === 'register' && <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" autoComplete="name" required maxLength={80} /></label>}
              <label>Email address<div className="auth-input-wrap"><span>✉</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></div></label>
              <label>Password<div className="auth-input-wrap"><span>⌑</span><input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required /><button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
              {mode === 'login' && (
                <div className="auth-options">
                  <label className="auth-remember">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                    Remember me
                  </label>
                  <button type="button" className="auth-forgot" onClick={() => { setError(''); setInfo('Please contact your administrator or use your registered email to reset your password.'); }}>
                    Forgot password?
                  </button>
                </div>
              )}
              <button className="auth-submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in →' : 'Create account →'}</button>
            </form>
            <p className="auth-switch">{mode === 'login' ? "Don't have an account?" : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></p>
            <p className="auth-security">🔒 Your session is protected with secure authentication.</p>
          </div>
        </section>
      </div>
      <p className="auth-copyright">© {new Date().getFullYear()} RESTORA MANAGEMENT SUITE</p>
    </div>
  );
}
