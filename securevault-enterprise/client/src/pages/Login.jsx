import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SectionHeader from '../components/SectionHeader';

export default function Login() {
  const { login, oauthLogin, verify2fa } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tempToken, setTempToken] = useState('');
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password);
      if (data.requires2fa) {
        setTempToken(data.tempToken);
        return;
      }
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handle2fa = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await verify2fa(tempToken, twoFactorToken);
      if (data.token) navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <section className="hero-panel auth-aside">
        <div>
          <div className="badge-row">
            <span className="badge">Enterprise Security</span>
            <span className="badge">JWT + Google/GitHub OAuth + 2FA</span>
            <span className="badge">Encrypted Vault</span>
          </div>
          <h1 className="hero-title" style={{ marginTop: '1rem' }}>
            Sign in to the secure document vault.
          </h1>
          <p className="hero-copy">
            A polished enterprise-style portal for secure uploads, integrity verification, role-based access,
            and OAuth login with Google or GitHub.
          </p>
        </div>

        <div className="auth-art">
          <div className="hero-meta">
            <div className="meta-card"><strong>RBAC</strong><span>Admin, manager, and user flows</span></div>
            <div className="meta-card"><strong>AES-256</strong><span>Documents encrypted at rest</span></div>
            <div className="meta-card"><strong>SHA-256</strong><span>Integrity and signature checking</span></div>
          </div>
        </div>
      </section>

      <section className="center-card auth-form">
        <SectionHeader
          eyebrow="Welcome back"
          title={tempToken ? 'Two-factor verification' : 'Login to your workspace'}
          description={tempToken ? 'Enter your authenticator code to finish signing in.' : 'Use your account credentials or continue with Google or GitHub.'}
        />

        {!tempToken ? (
          <form onSubmit={handleLogin} className="stack">
            <div className="stack gap-sm">
              <label className="field-label">Email</label>
              <input placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="stack gap-sm">
              <label className="field-label">Password</label>
              <input type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <p className="error mb-0">{error}</p>}
            <button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Login'}</button>
          </form>
        ) : (
          <form onSubmit={handle2fa} className="stack">
            <div className="stack gap-sm">
              <label className="field-label">Authenticator code</label>
              <input placeholder="123456" value={twoFactorToken} onChange={(e) => setTwoFactorToken(e.target.value)} />
            </div>
            {error && <p className="error mb-0">{error}</p>}
            <button type="submit" disabled={loading}>{loading ? 'Verifying...' : 'Verify 2FA'}</button>
          </form>
        )}

        {!tempToken && (
          <div className="stack mt">
            <button type="button" onClick={() => { console.log('GitHub clicked'); oauthLogin('github'); }} className="secondary">Continue with GitHub</button>
            <button type="button" onClick={() => { console.log('Google clicked'); oauthLogin('google'); }} className="secondary">Continue with Google</button>
            <div className="pill-row">
              <span className="pill info">Secure authentication</span>
              <span className="pill soft">Password hashed</span>
              <span className="pill soft">2FA supported</span>
            </div>
            <Link to="/register" className="muted">Create a new account</Link>
          </div>
        )}
      </section>
    </div>
  );
}
