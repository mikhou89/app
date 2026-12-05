// Usage: node src/cli.js probe [retailer]   – diagnose catalogue access
//        node src/cli.js sync  [retailer]   – fetch prices now
//        node src/cli.js import <retailer> <file.json> – import a partner feed / leaflet
import fs from 'node:fs';
import { openDb } from './db.js';
import { syncAll, syncRetailer, importProducts, retailerStatus } from './catalog.js';
import { connectors } from './connectors/retailers.js';

const [cmd, arg, file] = process.argv.slice(2);
const db = openDb();
const log = (m) => console.log(m);

if (cmd === 'probe') {
  for (const id of arg ? [arg] : Object.keys(connectors)) {
    const r = await connectors[id].probe();
    console.log(`\n=== ${id}: ${r.ok ? `OK via ${r.strategy} @ ${r.origin}` : 'UNAVAILABLE'}`);
    for (const a of r.attempts) console.log(`  ${a.ok ? '✓' : '✗'} ${a.origin} [${a.step}] ${a.detail}`);
    if (!r.ok) console.log(`  → ${r.reason}`);
  }
} else if (cmd === 'sync') {
  const res = arg ? [await syncRetailer(db, arg, { log, forceProbe: true })] : await syncAll(db, { log, forceProbe: true });
  console.log(JSON.stringify(res, null, 2));
} else if (cmd === 'import') {
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  console.log(importProducts(db, arg, Array.isArray(rows) ? rows : rows.products));
} else if (cmd === 'status') {
  console.log(JSON.stringify(retailerStatus(db), null, 2));
} else {
  console.log('Commands: probe [retailer] | sync [retailer] | import <retailer> <file.json> | status');
}
