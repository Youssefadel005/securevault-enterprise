import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';
import SectionHeader from '../components/SectionHeader';
import MetricCard from '../components/MetricCard';
import EmptyState from '../components/EmptyState';

export default function Dashboard() {
  const { user, enable2fa, confirm2fa, refreshUser } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [qr, setQr] = useState('');
  const [otp, setOtp] = useState('');
  const [status, setStatus] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [loadingDocs, setLoadingDocs] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch('/api/documents');
        setDocuments(data.documents);
      } finally {
        setLoadingDocs(false);
      }
    }
    load();
  }, []);

  const handleSetup2fa = async () => {
    const data = await enable2fa();
    setSetupSecret(data.secret);
    setQr(data.qrCodeDataUrl);
  };

  const handleConfirm2fa = async () => {
    const data = await confirm2fa(otp);
    setStatus(data.message);
    await refreshUser();
  };

  const stats = useMemo(() => [
    { label: 'Role', value: user?.role || 'user', hint: 'Access governed by RBAC' },
    { label: '2FA', value: user?.two_factor_enabled ? 'Enabled' : 'Off', hint: 'Authenticator app support' },
    { label: 'Documents', value: documents.length, hint: 'Encrypted records in vault' },
    { label: 'Status', value: 'Secure', hint: 'JWT + HTTPS ready' },
  ], [user, documents.length]);

  return (
    <div className="stack">
      <section className="hero-panel">
        <div className="hero-layout">
          <div>
            <div className="badge-row">
              <span className="badge">SecureVault dashboard</span>
              <span className="badge">Encrypted storage</span>
              <span className="badge">Integrity checks</span>
            </div>
            <h1 className="hero-title" style={{ marginTop: '1rem' }}>
              Welcome back, {user?.fullName || 'User'}.
            </h1>
            <p className="hero-copy">
              Manage your secure documents, enable 2FA, and review system health from a polished enterprise dashboard.
            </p>
            <div className="hero-actions">
              {!user?.two_factor_enabled && <button onClick={handleSetup2fa}>Enable 2FA</button>}
              <span className="pill success">Logged in successfully</span>
              <span className="pill info">Role: {user?.role}</span>
            </div>
          </div>

          <div className="card" style={{ margin: 0 }}>
            <div className="section-title" style={{ marginBottom: '0.8rem' }}>
              <div>
                <h2 className="mb-0">Security overview</h2>
                <p>Fast summary of your current workspace state.</p>
              </div>
            </div>
            <div className="metric-grid">
              {stats.map((item) => <MetricCard key={item.label} {...item} />)}
            </div>
          </div>
        </div>
      </section>

      <div className="page-grid two-col">
        <section className="card">
          <SectionHeader
            eyebrow="Two-factor authentication"
            title="Protect your account"
            description="Scan the QR code with an authenticator app to finish enabling 2FA."
          />
          {!user?.two_factor_enabled && !qr && (
            <EmptyState
              title="2FA is not enabled yet"
              description="Click the button above to generate a QR code and secret."
              action={<button onClick={handleSetup2fa}>Generate 2FA setup</button>}
            />
          )}
          {qr && (
            <div className="stack">
              <div className="pill-row">
                <span className="pill warn">Step 1: scan QR</span>
                <span className="pill warn">Step 2: confirm code</span>
              </div>
              <img src={qr} alt="2FA QR" style={{ maxWidth: 220, borderRadius: 24, border: '1px solid rgba(145,179,255,0.12)' }} />
              <div className="stack gap-sm">
                <label className="field-label">Manual secret</label>
                <code className="pre-box" style={{ margin: 0 }}>{setupSecret}</code>
              </div>
              <div className="stack gap-sm">
                <label className="field-label">Authenticator code</label>
                <input placeholder="Enter 6-digit code" value={otp} onChange={(e) => setOtp(e.target.value)} />
              </div>
              <button onClick={handleConfirm2fa}>Confirm 2FA</button>
              {status && <p className="success mb-0">{status}</p>}
            </div>
          )}
        </section>

        <section className="card">
          <SectionHeader
            eyebrow="Documents"
            title="Your recent uploads"
            description="Encrypted documents and metadata loaded from the vault."
          />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {loadingDocs ? (
                  <tr><td colSpan="4">Loading documents...</td></tr>
                ) : documents.length ? (
                  documents.map((doc) => (
                    <tr key={doc.id}>
                      <td>{doc.original_filename}</td>
                      <td>{doc.mime_type}</td>
                      <td>{doc.file_size}</td>
                      <td>{new Date(doc.uploaded_at).toLocaleString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="4">No documents uploaded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
