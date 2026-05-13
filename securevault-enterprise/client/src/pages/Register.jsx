import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SectionHeader from '../components/SectionHeader';

export default function Register() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const data = await register({ fullName, email, password });
      setMessage(data.message);
      setTimeout(() => navigate('/login'), 900);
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
            <span className="badge">Create account</span>
            <span className="badge">Strong password policy</span>
            <span className="badge">Enterprise onboarding</span>
          </div>
          <h1 className="hero-title" style={{ marginTop: '1rem' }}>
            Create a secure workspace account.
          </h1>
          <p className="hero-copy">
            Registration uses password policy validation and secure hashing on the backend to match the final project requirements.
          </p>
        </div>

        <div className="auth-art">
          <div className="auth-steps">
            <div className="step"><div className="step-icon" /><div><strong>1. Register</strong><p className="muted mb-0">Submit strong credentials.</p></div></div>
            <div className="step"><div className="step-icon" /><div><strong>2. Verify</strong><p className="muted mb-0">Login with password + optional 2FA.</p></div></div>
            <div className="step"><div className="step-icon" /><div><strong>3. Secure documents</strong><p className="muted mb-0">Upload, encrypt, and verify files.</p></div></div>
          </div>
        </div>
      </section>

      <section className="center-card auth-form">
        <SectionHeader
          eyebrow="New account"
          title="Register"
          description="Use your company-style identity to access the vault."
        />

        <form onSubmit={handleSubmit} className="stack">
          <div className="stack gap-sm">
            <label className="field-label">Full name</label>
            <input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="stack gap-sm">
            <label className="field-label">Email</label>
            <input placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="stack gap-sm">
            <label className="field-label">Password</label>
            <input type="password" placeholder="Create a strong password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <small>Password must be 12+ chars and include upper, lower, digit, and symbol.</small>
          </div>
          {message && <p className="success mb-0">{message}</p>}
          {error && <p className="error mb-0">{error}</p>}
          <button type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
        </form>

        <div className="mt">
          <Link to="/login" className="muted">Back to login</Link>
        </div>
      </section>
    </div>
  );
}
