// Catalogue sync, product↔ingredient matching and the price book served to apps.

import { INGREDIENTS, INGREDIENT_BY_ID } from '@qoffa/shared/ingredients.js';
import { matchScore, MATCH_THRESHOLD } from '@qoffa/shared/matching.js';
import { parseSize, unitPrice, parseTndPrice } from '@qoffa/shared/units.js';
import { upsertProduct, rowToOffer } from './db.js';
import { connectors, RETAILER_CONFIGS } from './connectors/retailers.js';

const PROBE_TTL_MS = 24 * 3600e3;
/** Offers older than this are no longer served as "verified". */
export const MAX_OFFER_AGE_DAYS = Number(process.env.MAX_OFFER_AGE_DAYS || 14);

export function getState(db, retailer) {
  const row = db.prepare('SELECT json FROM connector_state WHERE retailer = ?').get(retailer);
  return row ? JSON.parse(row.json) : null;
}
function setState(db, retailer, state) {
  db.prepare('INSERT INTO connector_state (retailer, json, updated_at) VALUES (?, ?, ?) ON CONFLICT(retailer) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at')
    .run(retailer, JSON.stringify(state), new Date().toISOString());
}

export function rematch(db, retailer) {
  const products = db.prepare('SELECT key, name FROM products WHERE retailer = ?').all(retailer);
  const del = db.prepare('DELETE FROM matches WHERE product_key = ? AND manual = 0');
  const ins = db.prepare('INSERT OR REPLACE INTO matches (ingredient_id, product_key, score, manual) VALUES (?, ?, ?, 0)');
  let n = 0;
  db.exec('BEGIN');
  try {
    for (const p of products) {
      del.run(p.key);
      for (const ing of INGREDIENTS) {
        const s = matchScore(ing.id, p.name);
        if (s >= MATCH_THRESHOLD) { ins.run(ing.id, p.key, s); n++; }
      }
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return n;
}

/**
 * Sync one retailer: (re)probe if needed, then search every ingredient query.
 * Never writes a product without a URL and a verification time; products whose
 * price can't be read are stored with price NULL and shown as "prix indisponible".
 */
export async function syncRetailer(db, retailer, { log = () => {}, sitemapLimit = Number(process.env.SYNC_SITEMAP_LIMIT || 0), forceProbe = false } = {}) {
  const conn = connectors[retailer];
  if (!conn) throw new Error(`Unknown retailer ${retailer}`);
  const run = db.prepare('INSERT INTO sync_runs (retailer, started_at, status) VALUES (?, ?, ?)').run(retailer, new Date().toISOString(), 'running');
  const runId = run.lastInsertRowid;
  const finish = (status, extra = {}) => db.prepare('UPDATE sync_runs SET finished_at = ?, status = ?, strategy = ?, products = ?, message = ? WHERE id = ?')
    .run(new Date().toISOString(), status, extra.strategy ?? null, extra.products ?? 0, extra.message ?? null, runId);

  let state = getState(db, retailer);
  if (forceProbe || !state?.ok || Date.now() - new Date(state.probedAt).getTime() > PROBE_TTL_MS) {
    log(`[${retailer}] probing…`);
    state = await conn.probe();
    setState(db, retailer, state);
  }
  if (!state.ok) {
    finish('failed', { message: state.reason });
    log(`[${retailer}] unavailable: ${state.reason}`);
    return { retailer, ok: false, message: state.reason };
  }

  let count = 0; const errors = [];
  const queries = [...new Set(INGREDIENTS.flatMap((i) => i.q))];
  for (const q of queries) {
    try {
      const products = await conn.search(state, q);
      for (const p of products) { upsertProduct(db, p); count++; }
      log(`[${retailer}] "${q}" → ${products.length}`);
    } catch (e) {
      errors.push(`${q}: ${e.message}`);
      log(`[${retailer}] "${q}" failed: ${e.message}`);
    }
  }
  if (sitemapLimit > 0) {
    try {
      for await (const p of conn.crawlSitemap(state, { limit: sitemapLimit })) { upsertProduct(db, p); count++; }
    } catch (e) { errors.push(`sitemap: ${e.message}`); }
  }
  const matched = rematch(db, retailer);
  const status = errors.length === 0 ? 'ok' : count > 0 ? 'partial' : 'failed';
  finish(status, { strategy: state.strategy, products: count, message: errors.length ? errors.slice(0, 10).join(' | ') : `${matched} ingredient matches` });
  return { retailer, ok: status !== 'failed', products: count, matched, errors };
}

export async function syncAll(db, opts) {
  const results = [];
  for (const c of RETAILER_CONFIGS) {
    try { results.push(await syncRetailer(db, c.id, opts)); } catch (e) { results.push({ retailer: c.id, ok: false, message: e.message }); }
  }
  return results;
}

/**
 * Import products from an official / partner feed or a manually transcribed
 * promotional leaflet. Each row MUST carry a source URL and the date the price
 * was observed; rows without them are rejected (never silently accepted).
 */
export function importProducts(db, retailer, rows, { source = 'import' } = {}) {
  if (!connectors[retailer]) throw new Error(`Unknown retailer ${retailer}`);
  const accepted = []; const rejected = [];
  for (const [i, r] of rows.entries()) {
    const price = parseTndPrice(r.price);
    const problems = [];
    if (!r.name) problems.push('name');
    if (!r.url || !/^https?:\/\//.test(r.url)) problems.push('url');
    if (!r.verifiedAt || Number.isNaN(Date.parse(r.verifiedAt))) problems.push('verifiedAt');
    if (r.price != null && r.price !== '' && price == null) problems.push('price');
    if (problems.length) { rejected.push({ row: i, problems }); continue; }
    const size = r.size ? parseSize(String(r.size)) : parseSize(r.name);
    const p = {
      key: `${retailer}:${r.id || r.sku || r.url}`, retailer, externalId: String(r.id || r.sku || r.url),
      name: String(r.name), brand: r.brand || null, image: r.image || null,
      price, oldPrice: parseTndPrice(r.oldPrice) || null, promoLabel: r.promoLabel || null,
      size, unitPrice: unitPrice(price, size), byWeight: !!r.byWeight,
      url: r.url, category: r.category || null, available: r.available !== false && price != null,
      source, verifiedAt: new Date(r.verifiedAt).toISOString(),
    };
    upsertProduct(db, p);
    accepted.push(p.key);
  }
  rematch(db, retailer);
  return { accepted: accepted.length, rejected };
}

/** { ingredientId: Offer[] } — best few matches per retailer, fresh and priced. */
export function priceBook(db, { stores } = {}) {
  const since = new Date(Date.now() - MAX_OFFER_AGE_DAYS * 864e5).toISOString();
  const rows = db.prepare(`
    SELECT m.ingredient_id, m.score, m.manual, p.* FROM matches m JOIN products p ON p.key = m.product_key
    WHERE p.price IS NOT NULL AND p.available = 1 AND p.verified_at >= ?
    ORDER BY m.manual DESC, m.score DESC, p.unit_price ASC
  `).all(since);
  const book = {};
  const perRetailer = {};
  const seenOffer = new Set();
  for (const r of rows) {
    if (stores && !stores.includes(r.retailer)) continue;
    const ing = INGREDIENT_BY_ID[r.ingredient_id];
    const offer = rowToOffer(r);
    if (!offer.size && ing.unit === 'pc') offer.size = { value: 1, unit: 'pc' }, offer.sizeAssumed = true, offer.unitPrice = offer.price;
    if (!offer.size || offer.size.unit !== ing.unit) continue;
    const dup = `${r.ingredient_id}|${r.retailer}|${r.name.toLowerCase()}|${r.price}`;
    if (seenOffer.has(dup)) continue;
    seenOffer.add(dup);
    const k = `${r.ingredient_id}:${r.retailer}`;
    perRetailer[k] = (perRetailer[k] || 0) + 1;
    if (perRetailer[k] > 4) continue;
    (book[r.ingredient_id] ||= []).push(offer);
  }
  return book;
}

export function retailerStatus(db) {
  return RETAILER_CONFIGS.map((c) => {
    const state = getState(db, c.id);
    const last = db.prepare('SELECT * FROM sync_runs WHERE retailer = ? ORDER BY id DESC LIMIT 1').get(c.id);
    const lastOk = db.prepare("SELECT finished_at FROM sync_runs WHERE retailer = ? AND status IN ('ok','partial') ORDER BY id DESC LIMIT 1").get(c.id);
    const counts = db.prepare('SELECT COUNT(*) n, SUM(price IS NOT NULL) priced, MAX(verified_at) latest FROM products WHERE retailer = ?').get(c.id);
    let status = 'not_synced';
    if (counts.priced > 0) status = 'live';
    else if (last?.status === 'failed') status = 'unavailable';
    const msg = last?.status === 'failed' ? last.message || '' : '';
    const reasonCode = !msg ? null : /unreachable|Network error/i.test(msg) ? 'unreachable' : /robots/i.test(msg) ? 'robots' : 'no_endpoint';
    return {
      id: c.id, name: c.name, status, notes: c.notes, reasonCode,
      products: counts.n, pricedProducts: counts.priced || 0, latestVerification: counts.latest,
      lastRun: last ? { status: last.status, startedAt: last.started_at, finishedAt: last.finished_at, strategy: last.strategy, message: last.message } : null,
      lastSuccess: lastOk?.finished_at || null,
      probe: state ? { ok: state.ok, origin: state.origin, strategy: state.strategy, probedAt: state.probedAt, reason: state.reason } : null,
    };
  });
}
