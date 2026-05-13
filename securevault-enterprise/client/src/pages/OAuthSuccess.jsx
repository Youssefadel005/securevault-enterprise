import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { setToken } from '../api';

export default function OAuthSuccess() {
  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash;
    const tokenMatch = hash.match(/token=([^&]+)/);
    const token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;
    if (token) {
      setToken(token);
      navigate('/', { replace: true });
    }
  }, [navigate]);

  return (
    <div className="center-card" style={{ textAlign: 'center' }}>
      <div className="loader" style={{ margin: '0 auto 1rem' }} />
      <h2>Completing OAuth login</h2>
      <p className="muted mb-0">Securing your session and redirecting to the dashboard.</p>
    </div>
  );
}
