import React, { useEffect, useState } from 'react';
import { apiFetch, API_BASE } from '../api';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';

export default function Documents() {
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const loadDocuments = async () => {
    const data = await apiFetch('/api/documents');
    setDocuments(data.documents);
  };

  useEffect(() => { loadDocuments(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!file) {
      setError('Please choose a file first.');
      return;
    }
    setUploading(true);
    const form = new FormData();
    form.append('document', file);
    try {
      const data = await apiFetch('/api/documents', { method: 'POST', body: form });
      setMessage(data.message);
      setFile(null);
      e.target.reset();
      await loadDocuments();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const download = async (id) => {
    const token = localStorage.getItem('securevault_token');
    const response = await fetch(`${API_BASE}/api/documents/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const verify = async (id) => {
    try {
      const data = await apiFetch(`/api/documents/${id}/verify`);
      alert(JSON.stringify(data, null, 2));
    } catch (err) {
      alert(`Verification failed: ${err.message}`);
    }
  };

  const remove = async (id) => {
    try {
      await apiFetch(`/api/documents/${id}`, { method: 'DELETE' });
      await loadDocuments();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  return (
    <div className="page-grid two-col">
      <section className="card">
        <SectionHeader
          eyebrow="Secure upload"
          title="Upload document"
          description="Choose a document to encrypt, sign, and store safely in the vault."
        />

        <form onSubmit={handleUpload} className="upload-area">
          <div className="stack gap-sm">
            <label className="field-label">File</label>
            <input
              className="file-input"
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
            />
            <small>Allowed types and size limits are enforced by the backend.</small>
          </div>
          {message && <p className="success mb-0">{message}</p>}
          {error && <p className="error mb-0">{error}</p>}
          <button type="submit" disabled={uploading}>{uploading ? 'Uploading...' : 'Upload document'}</button>
        </form>
      </section>

      <section className="card">
        <SectionHeader
          eyebrow="Vault inventory"
          title="Documents"
          description="Review, download, verify, or delete your stored files."
        />

        {documents.length ? (
          <div className="file-card-list">
            {documents.map((doc) => (
              <article className="file-card" key={doc.id}>
                <div>
                  <h4>{doc.original_filename}</h4>
                  <p>{doc.mime_type} · {doc.file_size} bytes</p>
                  <div className="file-meta">
                    <span className="pill soft">Uploaded {new Date(doc.uploaded_at).toLocaleString()}</span>
                    <span className="pill info">Document ID {doc.id}</span>
                  </div>
                </div>
                <div className="file-actions">
                  <button onClick={() => download(doc.id)}>Download</button>
                  <button onClick={() => verify(doc.id)} className="secondary">Verify</button>
                  <button onClick={() => remove(doc.id)} className="danger">Delete</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No documents yet"
            description="Upload your first encrypted document to begin."
          />
        )}
      </section>
    </div>
  );
}
