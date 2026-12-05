// Generates out/sw.js with a precache manifest of the static export (app shell, pages, icons, images).
// OCR assets (~12 MB) are cached on first use instead of precached.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const OUT = 'out';
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else files.push('/' + path.relative(OUT, p).split(path.sep).join('/'));
  }
})(OUT);
const pre = files.filter((f) => !f.startsWith('/tesseract/') && !f.endsWith('.map') && !f.endsWith('.txt') && f !== '/sw.js')
  .map((f) => (f.endsWith('/index.html') ? f.slice(0, -'index.html'.length) : f));
const version = crypto.createHash('sha1').update(pre.join('|') + files.map((f) => fs.statSync(path.join(OUT, f)).mtimeMs).join()).digest('hex').slice(0, 10);
const sw = `/* MIDA service worker — generated ${new Date().toISOString()} */
const VERSION = 'mida-${version}';
const PRECACHE = ${JSON.stringify(pre)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'mida-runtime').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Supabase / Open Food Facts: network only
  if (req.mode === 'navigate') {
    // network-first for pages, fall back to cached page, then offline page
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); return r; })
      .catch(async () => (await caches.match(req, { ignoreSearch: true })) || (await caches.match(url.pathname.endsWith('/') ? url.pathname : url.pathname + '/')) || caches.match('/offline/')));
    return;
  }
  // cache-first for static assets (hashed by Next.js), runtime-cache the rest (e.g. OCR data)
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const cp = r.clone(); caches.open(url.pathname.startsWith('/tesseract/') ? 'mida-runtime' : VERSION).then((c) => c.put(req, cp)); }
    return r;
  })));
});
`;
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);
console.log(`sw.js: ${pre.length} precached files, version ${version}`);
