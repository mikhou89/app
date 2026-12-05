// Background data flow: price book + retailer status from the server, and
// two-way sync of the user's plan/list (last-writer-wins on updatedAt).
import { api } from './api.js';
import { useStore, SYNCED } from './store.js';

export async function refreshPrices() {
  try {
    const [health, retailers, pb] = await Promise.all([api('/health'), api('/retailers'), api('/pricebook')]);
    if (!health?.ok || !Array.isArray(retailers) || typeof pb?.offers !== 'object') throw new Error('bad response');
    useStore.setState({ retailers, priceBook: pb.offers || {}, priceBookAt: pb.generatedAt, serverStatus: 'ok', aiAvailable: !!health.ai });
    return true;
  } catch (e) {
    useStore.setState({ serverStatus: e?.message === 'no_server' ? 'none' : 'offline' });
    return false;
  }
}

export async function pullState() {
  try {
    const r = await api('/state', { auth: true });
    const local = useStore.getState();
    if (r.state && r.state.updatedAt && (!local.updatedAt || r.state.updatedAt > local.updatedAt)) {
      const patch = {}; for (const k of SYNCED) if (k in r.state) patch[k] = r.state[k];
      useStore.setState(patch);
    }
  } catch { /* offline: keep local copy */ }
}

let timer = null;
export function startAutoSync() {
  let last = useStore.getState().updatedAt;
  useStore.subscribe((s) => {
    if (s.updatedAt === last) return;
    last = s.updatedAt;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const st = useStore.getState();
      const state = {}; for (const k of SYNCED) state[k] = st[k];
      try { await api('/state', { method: 'PUT', body: { state }, auth: true }); } catch { /* retried on next change */ }
    }, 1500);
  });
  window.addEventListener('online', () => { refreshPrices(); });
  setInterval(refreshPrices, 30 * 60e3);
}
