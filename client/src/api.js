import { useState, useEffect, useCallback } from 'react';

export const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(API + '/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) { localStorage.clear(); location.href = '/login'; }
    throw new Error([data.error, ...(data.details || [])].filter(Boolean).join(' – ') || 'Request failed');
  }
  return data;
}

// Fetch-on-mount hook: returns [data, reload, error]
export function useLoad(path) {
  const [data, setData] = useState(null), [error, setError] = useState('');
  const load = useCallback(() => api(path).then(setData).catch((e) => setError(e.message)), [path]);
  useEffect(() => { load(); }, [load]);
  return [data, load, error];
}
