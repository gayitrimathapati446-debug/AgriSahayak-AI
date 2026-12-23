const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path = '') {
  if (!path) return RAW_API_BASE || '';
  if (/^https?:\/\//i.test(path)) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${cleanPath}` : cleanPath;
}

export function apiFetch(path, options = {}) {
  return fetch(apiUrl(path), options);
}
