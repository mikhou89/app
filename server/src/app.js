import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashToken, rowToOffer } from './db.js';
import { priceBook, retailerStatus, syncAll, syncRetailer, importProducts } from './catalog.js';
import { aiEnabled, aiPlan, aiRecipe } from './ai.js';
import { RETAILER_IDS } from '@qoffa/shared/pricing.js';
import { INGREDIENT_BY_ID } from '@qoffa/shared/ingredients.js';

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || 'capacitor://localhost,http://localhost,https://localhost,http://localhost:5173').split(',').map((s) => s.trim());

function rateLimit({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const k = req.ip; const now = Date.now();
    const h = (hits.get(k) || []).filter((t) => now - t < windowMs);
    h.push(now); hits.set(k, h);
    if (h.length > max) return res.status(429).json({ error: 'too_many_requests' });
    next();
  };
}

const parseStores = (s) => (s ? String(s).split(',').filter((x) => RETAILER_IDS.includes(x)) : undefined);

export function createApp(db, { webDist } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' });
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.includes(origin)) {
      res.set({ 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS' });
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  const api = express.Router();
  api.use(rateLimit({ windowMs: 60e3, max: 240 }));

  const requireAdmin = (req, res, next) => {
    const t = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!ADMIN_TOKEN || t.length !== ADMIN_TOKEN.length || !crypto.timingSafeEqual(Buffer.from(t), Buffer.from(ADMIN_TOKEN))) return res.status(401).json({ error: 'admin_only' });
    next();
  };
  const requireUser = (req, res, next) => {
    const t = (req.headers.authorization || '').replace(/^Bearer /, '');
    const u = t && db.prepare('SELECT id FROM users WHERE token_hash = ?').get(hashToken(t));
    if (!u) return res.status(401).json({ error: 'unauthorised' });
    req.userId = u.id; next();
  };

  api.get('/health', (req, res) => res.json({ ok: true, ai: aiEnabled(), time: new Date().toISOString() }));
  api.get('/retailers', (req, res) => res.json(retailerStatus(db)));
  api.get('/pricebook', (req, res) => res.json({ generatedAt: new Date().toISOString(), offers: priceBook(db, { stores: parseStores(req.query.stores) }) }));

  api.get('/products', (req, res) => {
    const { retailer, q = '', ingredient } = req.query;
    const page = Math.max(0, Number(req.query.page) || 0);
    const where = ['1=1']; const args = [];
    if (retailer && RETAILER_IDS.includes(retailer)) { where.push('p.retailer = ?'); args.push(retailer); }
    if (q) { where.push('p.name LIKE ?'); args.push(`%${String(q).slice(0, 60)}%`); }
    let from = 'products p';
    if (ingredient && INGREDIENT_BY_ID[ingredient]) { from = 'products p JOIN matches m ON m.product_key = p.key'; where.push('m.ingredient_id = ?'); args.push(ingredient); }
    const rows = db.prepare(`SELECT p.* FROM ${from} WHERE ${where.join(' AND ')} ORDER BY p.price IS NULL, p.unit_price LIMIT 40 OFFSET ?`).all(...args, page * 40);
    res.json({ items: rows.map(rowToOffer), page });
  });

  api.get('/products/:key/history', (req, res) => {
    res.json(db.prepare('SELECT price, verified_at FROM price_history WHERE key = ? ORDER BY verified_at').all(req.params.key));
  });

  // Anonymous device accounts: the app gets a random token on first launch.
  api.post('/users', rateLimit({ windowMs: 3600e3, max: 20 }), (req, res) => {
    const id = crypto.randomUUID();
    const token = crypto.randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO users (id, token_hash, created_at) VALUES (?, ?, ?)').run(id, hashToken(token), new Date().toISOString());
    res.status(201).json({ id, token });
  });
  api.get('/state', requireUser, (req, res) => {
    const r = db.prepare('SELECT json, updated_at FROM user_state WHERE user_id = ?').get(req.userId);
    res.json(r ? { state: JSON.parse(r.json), updatedAt: r.updated_at } : { state: null });
  });
  api.put('/state', requireUser, (req, res) => {
    const s = req.body?.state;
    if (!s || typeof s !== 'object') return res.status(400).json({ error: 'state required' });
    const json = JSON.stringify(s);
    if (json.length > 1_000_000) return res.status(413).json({ error: 'too_large' });
    const now = new Date().toISOString();
    db.prepare('INSERT INTO user_state (user_id, json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at').run(req.userId, json, now);
    res.json({ updatedAt: now });
  });
  api.delete('/state', requireUser, (req, res) => {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.userId);
    res.json({ deleted: true });
  });

  const aiLimit = rateLimit({ windowMs: 3600e3, max: 30 });
  api.post('/ai/plan', aiLimit, async (req, res, next) => {
    if (!aiEnabled()) return res.status(501).json({ error: 'ai_disabled' });
    try { res.json(await aiPlan(req.body?.prefs || {}, priceBook(db))); } catch (e) { next(e); }
  });
  api.post('/ai/recipe', aiLimit, async (req, res, next) => {
    if (!aiEnabled()) return res.status(501).json({ error: 'ai_disabled' });
    try { res.json({ recipe: await aiRecipe(req.body?.prefs || {}, req.body?.request) }); } catch (e) { next(e); }
  });

  // Admin: trigger sync, probe, import partner feeds / transcribed leaflets.
  api.post('/admin/sync', requireAdmin, async (req, res, next) => {
    try {
      const { retailer, forceProbe } = req.body || {};
      res.json(retailer ? await syncRetailer(db, retailer, { forceProbe }) : await syncAll(db, { forceProbe }));
    } catch (e) { next(e); }
  });
  api.post('/admin/import/:retailer', requireAdmin, (req, res, next) => {
    try { res.json(importProducts(db, req.params.retailer, req.body?.products || [], { source: req.body?.source || 'import' })); } catch (e) { next(e); }
  });

  app.use('/api', api);

  if (webDist && fs.existsSync(webDist)) {
    app.use(express.static(webDist, { maxAge: '1h', setHeaders: (res, p) => { if (p.endsWith('sw.js') || p.endsWith('index.html')) res.set('Cache-Control', 'no-cache'); } }));
    app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(webDist, 'index.html')));
  }

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'server_error' : err.message });
  });
  return app;
}
