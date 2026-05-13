import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';

export default function Manager() {
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    apiFetch('/api/documents/manager/pending').then((data) => setDocuments(data.documents));
  }, []);

  return (
    <div className="card">
      <SectionHeader
        eyebrow="Manager workspace"
        title="Review queue"
        description="Documents awaiting review or verification are listed here."
      />

      {documents.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Document</th>
                <th>Owner</th>
                <th>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id}>
                  <td>{doc.id}</td>
                  <td>{doc.original_filename}</td>
                  <td>{doc.owner_name}</td>
                  <td>{new Date(doc.uploaded_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No documents awaiting review" description="The queue is clear for now." />
      )}
    </div>
  );
}
