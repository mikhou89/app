import path from 'node:path';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { syncAll } from './catalog.js';

const PORT = Number(process.env.PORT || 8787);
const SYNC_HOURS = Number(process.env.SYNC_INTERVAL_HOURS || 12);

const db = openDb();
const app = createApp(db, { webDist: process.env.WEB_DIST || path.resolve(import.meta.dirname, '../../web/dist') });
app.listen(PORT, () => console.log(`Qoffa server on :${PORT}`));

// Automatic price verification: re-sync catalogues on a schedule.
if (SYNC_HOURS > 0) {
  const run = () => syncAll(db, { log: (m) => console.log(m) })
    .then((r) => console.log('sync done', r.map((x) => `${x.retailer}:${x.ok ? x.products : 'unavailable'}`).join(' ')))
    .catch((e) => console.error('sync error', e));
  setTimeout(run, Number(process.env.SYNC_START_DELAY_MS ?? 15000));
  setInterval(run, SYNC_HOURS * 3600e3).unref();
}
