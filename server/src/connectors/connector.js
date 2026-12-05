// Generic catalogue connector. A retailer is described by configuration
// (origins, candidate strategies, search paths, optional extra selectors).
// `probe()` discovers which strategy actually works against the live site and
// reports precisely why when nothing does (DNS, HTTP status, robots, no data).

import { politeFetch, getRobots, HttpError } from './http.js';
import { fromJsonLd, fromHtmlTiles, fromMagentoGraphql, fromWooStoreApi, fromSitemap, MAGENTO_SEARCH_QUERY } from './extract.js';
import { parseSize, unitPrice, round3 } from '@qoffa/shared/units.js';

const BY_WEIGHT_RE = /\b(vrac|au kg|le kg|prix au kilo|\/\s?kg)\b/i;

export class CatalogueConnector {
  constructor(cfg) {
    this.cfg = cfg;
    this.id = cfg.id;
    const envOrigin = process.env[`${cfg.id.toUpperCase()}_ORIGIN`];
    const envPath = process.env[`${cfg.id.toUpperCase()}_SEARCH_PATH`];
    this.origins = envOrigin ? [envOrigin.replace(/\/$/, '')] : cfg.origins;
    this.searchPaths = envPath ? [envPath] : cfg.searchPaths;
  }

  /** Try origins × strategies with a test query. Returns a state object to persist. */
  async probe(testQuery = 'lait') {
    const attempts = [];
    for (const origin of this.origins) {
      try {
        const robots = await getRobots(origin);
        attempts.push({ origin, step: 'robots', ok: true, detail: robots.missing ? 'no robots.txt' : `robots.txt ok (${robots.rules.length} rules, delay ${robots.delay ?? 'none'})` });
      } catch (e) {
        attempts.push({ origin, step: 'reach', ok: false, detail: e.message });
        continue;
      }
      for (const strategy of this.cfg.strategies) {
        try {
          const products = await this.runStrategy({ origin, strategy, searchPath: null }, testQuery, attempts);
          if (products?.length) {
            const priced = products.filter((p) => p.price != null).length;
            attempts.push({ origin, step: strategy.name || strategy, ok: true, detail: `${products.length} products (${priced} with price)` });
            if (priced) return { ok: true, origin, strategy: products._strategy, searchPath: products._searchPath || null, probedAt: new Date().toISOString(), attempts };
          }
        } catch (e) {
          attempts.push({ origin, step: strategy, ok: false, detail: e.message });
        }
      }
    }
    return { ok: false, probedAt: new Date().toISOString(), attempts, reason: summarise(attempts) };
  }

  async runStrategy(state, q, attempts = []) {
    const { origin, strategy } = state;
    if (strategy === 'magento-graphql') {
      const res = await politeFetch(`${origin}/graphql`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Store: this.cfg.magentoStore || 'default' },
        body: JSON.stringify({ query: MAGENTO_SEARCH_QUERY, variables: { q, size: 24 } }),
      }, { as: 'json' });
      if (!res.json?.data?.products) throw new HttpError(`GraphQL not available (HTTP ${res.status})`, { status: res.status });
      return tag(fromMagentoGraphql(res.json, origin), strategy);
    }
    if (strategy === 'woo-store-api') {
      const res = await politeFetch(`${origin}/wp-json/wc/store/v1/products?search=${encodeURIComponent(q)}&per_page=24`, { headers: { Accept: 'application/json' } }, { as: 'json' });
      if (!Array.isArray(res.json)) throw new HttpError(`WooCommerce Store API not available (HTTP ${res.status})`, { status: res.status });
      return tag(fromWooStoreApi(res.json), strategy);
    }
    if (strategy === 'html-search') {
      const paths = state.searchPath ? [state.searchPath] : this.searchPaths;
      for (const p of paths) {
        const url = origin + p.replace('{q}', encodeURIComponent(q));
        try {
          const res = await politeFetch(url);
          if (!res.ok) { attempts.push({ origin, step: `html ${p}`, ok: false, detail: `HTTP ${res.status}` }); continue; }
          let products = fromJsonLd(res.text, res.url);
          if (!products.length) products = fromHtmlTiles(res.text, res.url, this.cfg.extraSelectors || []);
          if (products.length) return tag(products, strategy, p);
          attempts.push({ origin, step: `html ${p}`, ok: false, detail: 'page loaded but no product markup recognised (site may render with JavaScript)' });
        } catch (e) {
          attempts.push({ origin, step: `html ${p}`, ok: false, detail: e.message });
          if (e.code === 'ENOTFOUND') break;
        }
      }
      return [];
    }
    throw new Error(`Unknown strategy ${strategy}`);
  }

  /** Search and normalise to storable products. */
  async search(state, q) {
    const raw = await this.runStrategy(state, q);
    const verifiedAt = new Date().toISOString();
    return raw.map((r) => this.normalise(r, state.strategy, verifiedAt));
  }

  /** Walk sitemap product URLs and read JSON-LD from each product page. */
  async *crawlSitemap(state, { limit = 500, urlFilter = this.cfg.productUrlPattern } = {}) {
    const robots = await getRobots(state.origin);
    const queue = robots.sitemaps.length ? [...robots.sitemaps] : [`${state.origin}/sitemap.xml`];
    const seen = new Set();
    let yielded = 0;
    while (queue.length && yielded < limit) {
      const sm = queue.shift();
      if (seen.has(sm)) continue; seen.add(sm);
      let res;
      try { res = await politeFetch(sm); } catch { continue; }
      if (!res.ok) continue;
      const { sitemaps, urls } = fromSitemap(res.text);
      queue.push(...sitemaps);
      for (const u of urls) {
        if (yielded >= limit) break;
        if (urlFilter && !new RegExp(urlFilter).test(u)) continue;
        try {
          const page = await politeFetch(u);
          const found = fromJsonLd(page.text, page.url);
          for (const p of found) { yielded++; yield this.normalise(p, 'sitemap-jsonld', new Date().toISOString()); }
        } catch { /* skip page */ }
      }
    }
  }

  normalise(r, source, verifiedAt) {
    let size = parseSize(r.sizeLabel || r.name);
    let byWeight = false;
    if (BY_WEIGHT_RE.test(r.name) || (!size && this.cfg.looseCategories?.test?.(r.category || ''))) {
      byWeight = true;
      size = { value: 1, unit: 'kg' };
    }
    return {
      key: `${this.id}:${r.externalId}`.slice(0, 300), retailer: this.id, externalId: r.externalId,
      name: r.name, brand: r.brand, image: r.image,
      price: r.price != null ? round3(r.price) : null, oldPrice: r.oldPrice ?? null,
      promoLabel: r.oldPrice && r.price && r.oldPrice > r.price ? `-${Math.round((1 - r.price / r.oldPrice) * 100)}%` : null,
      size, unitPrice: unitPrice(r.price, size), byWeight,
      url: r.url, category: r.category, available: r.available !== false && r.price != null,
      source, verifiedAt,
    };
  }
}

function tag(arr, strategy, searchPath) {
  arr._strategy = strategy; arr._searchPath = searchPath; return arr;
}

function summarise(attempts) {
  if (attempts.length && attempts.every((a) => a.step === 'reach' && !a.ok)) return `Site unreachable from this server: ${attempts.map((a) => `${a.origin} → ${a.detail}`).join('; ')}`;
  const fails = attempts.filter((a) => !a.ok).map((a) => `${a.origin} [${a.step}] ${a.detail}`);
  return fails.length ? `No working catalogue endpoint found. ${fails.slice(0, 6).join(' | ')}` : 'No product data found.';
}
