import React, { useState } from 'react';
import { apiFetch } from '../api';
import SectionHeader from '../components/SectionHeader';

export default function Verify() {
  const [id, setId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const verify = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = await apiFetch(`/api/documents/${id}/verify`);
    setResult(data);
    setLoading(false);
  };

  return (
    <div className="center-card wide">
      <SectionHeader
        eyebrow="Integrity verification"
        title="Verify document integrity"
        description="Check whether a document hash or signature matches the stored record."
      />

      <form onSubmit={verify} className="stack">
        <div className="stack gap-sm">
          <label className="field-label">Document ID</label>
          <input placeholder="Enter document ID" value={id} onChange={(e) => setId(e.target.value)} />
        </div>
        <button type="submit" disabled={loading}>{loading ? 'Verifying...' : 'Verify document'}</button>
      </form>

      {result && (
        <div className="mt">
          <div className="pill-row mb-0">
            <span className={`pill ${result.verified ? 'success' : 'warn'}`}>
              {result.verified ? 'Integrity intact' : 'Integrity mismatch'}
            </span>
            <span className="pill soft">SHA-256</span>
            <span className="pill soft">Digital signature</span>
          </div>
          <pre className="pre-box">{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
