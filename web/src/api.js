// API client. Base URL: settings override → build-time VITE_API_URL → same origin.
import { useStore } from './store.js';

const isNative = () => Boolean(window.Capacitor?.isNativePlatform?.());

/** null = no server configured (native app before setup) → app runs offline on estimates. */
export function apiBase() {
  const s = useStore.getState().serverUrl?.trim();
  const base = s || import.meta.env.VITE_API_URL || '';
  if (!base && isNative()) return null;
  return base.replace(/\/$/, '') + '/api';
}

export class ApiError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

export async function api(path, { method = 'GET', body, auth = false, timeout = 15000 } = {}) {
  if (apiBase() == null) throw new ApiError('no_server', 0);
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = await ensureUser();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(apiBase() + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
    if (!(res.headers.get('content-type') || '').includes('application/json')) throw new ApiError('not_a_qoffa_server', 0);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(json.error || `HTTP ${res.status}`, res.status);
    return json;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('offline', 0);
  } finally { clearTimeout(t); }
}

async function ensureUser() {
  const st = useStore.getState();
  if (st.auth?.token && st.auth.base === apiBase()) return st.auth.token;
  try {
    const u = await api('/users', { method: 'POST' });
    useStore.setState({ auth: { ...u, base: apiBase() } });
    return u.token;
  } catch { return null; }
}
