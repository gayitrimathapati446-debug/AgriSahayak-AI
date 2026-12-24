function normalizeApiBase(raw = '') {
  let clean = String(raw || '').trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '');
  if (!clean) return '';
  if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/')) {
    clean = `https://${clean}`;
  }
  // Prevent accidental double /api/api prefix if someone configures VITE_API_BASE_URL=https://host/api
  clean = clean.replace(/\/api$/i, '');
  return clean;
}

const RAW_API_BASE = normalizeApiBase(import.meta.env.VITE_API_BASE_URL || '');

export function apiUrl(path = '') {
  if (!path) return RAW_API_BASE || '';
  if (/^https?:\/\//i.test(path)) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${cleanPath}` : cleanPath;
}

export function apiFetch(path, options = {}) {
  return fetch(apiUrl(path), options);
}

/**
 * Safely parses JSON from a Response without crashing on HTML 404/502/SPA-fallback responses.
 */
export async function safeReadJson(res) {
  if (!res) return null;
  const contentType = String(res.headers?.get('content-type') || '').toLowerCase();
  if (contentType && !contentType.includes('json')) {
    return null;
  }
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Parses API responses with clear deployment diagnostics when HTML/gateway errors occur.
 */
export async function readApiPayload(res, fallbackMessage = 'Request failed') {
  const contentType = String(res?.headers?.get('content-type') || '').toLowerCase();
  const data = await safeReadJson(res);
  if (!data && contentType.includes('text/html')) {
    const hint = RAW_API_BASE
      ? `Backend at ${RAW_API_BASE} returned HTML instead of JSON (HTTP ${res?.status}). Verify backend deployment.`
      : `API route returned HTML instead of JSON (HTTP ${res?.status}). Set VITE_API_BASE_URL to your live backend URL before building.`;
    return { ok: false, status: res?.status || 0, data: null, error: hint };
  }
  if (!res?.ok || (data && data.success === false)) {
    return {
      ok: false,
      status: res?.status || 0,
      data,
      error: data?.message || data?.error || `${fallbackMessage} (HTTP ${res?.status || 'network'})`
    };
  }
  if (!data) {
    return { ok: false, status: res?.status || 0, data: null, error: `${fallbackMessage} (invalid response format)` };
  }
  return { ok: true, status: res.status, data, error: null };
}
