const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export function getToken() {
  return localStorage.getItem('securevault_token');
}

export function setToken(token) {
  localStorage.setItem('securevault_token', token);
}

export function clearToken() {
  localStorage.removeItem('securevault_token');
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', headers.get('Content-Type') || 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const message = data?.message || 'Request failed';
    const error = new Error(message);
    error.data = data;
    throw error;
  }

  return data;
}

export { API_BASE };
