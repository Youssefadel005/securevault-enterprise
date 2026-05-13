import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, clearToken, getToken, setToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = getToken();

  useEffect(() => {
    async function loadMe() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await apiFetch('/api/auth/me');
        setUser(data.user);
      } catch {
        clearToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    loadMe();
  }, []);

  const refreshUser = async () => {
    try {
      const data = await apiFetch('/api/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      return null;
    }
  };

  const value = useMemo(() => ({
    user,
    loading,
    refreshUser,
    async login(email, password) {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.token) {
        setToken(data.token);
        setUser(data.user);
      }
      return data;
    },
    async oauthLogin(provider = 'github') {
      window.location.href = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/auth/${provider}`;
    },
    async register(payload) {
      return apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    async verify2fa(tempToken, tokenValue) {
      const data = await apiFetch('/api/auth/2fa/verify', {
        method: 'POST',
        body: JSON.stringify({ tempToken, token: tokenValue }),
      });
      setToken(data.token);
      setUser(data.user);
      return data;
    },
    async enable2fa() {
      return apiFetch('/api/auth/2fa/setup', { method: 'POST' });
    },
    async confirm2fa(tokenValue) {
      const data = await apiFetch('/api/auth/2fa/confirm', {
        method: 'POST',
        body: JSON.stringify({ token: tokenValue }),
      });
      await refreshUser();
      return data;
    },
    async logout() {
      try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
      } catch {
        // ignore
      }
      clearToken();
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
