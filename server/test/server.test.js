// End-to-end tests of the integration pipeline against a LOCAL mock retailer
// serving SYNTHETIC data (see fixtures/README.md). No real prices involved.
for (const k of ['HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy']) delete process.env[k];
process.env.CRAWL_MIN_DELAY_MS = '0';
process.env.ADMIN_TOKEN = 'test-admin-token-123';

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

const { fromJsonLd, fromHtmlTiles, fromMagentoGraphql, fromWooStoreApi } = await import('../src/connectors/extract.js');
const { parseRobots, robotsAllows, _resetHttpState } = await import('../src/connectors/http.js');

const MAGENTO_HTML = `<ol class="products list items product-items">
 <li class="item product product-item"><div class="product-item-info" data-product-id="101">
  <a href="/default/tomate-ronde.html" class="product photo product-item-photo"><img class="product-image-photo" src="/media/t.jpg" alt="Tomate Ronde Vrac"></a>
  <strong class="product name product-item-name"><a class="product-item-link" href="/default/tomate-ronde.html">TEST Tomate Ronde Vrac</a></strong>
  <span data-price-type="finalPrice" data-price-amount="1.99" class="price-wrapper"><span class="price">1,990 DT</span></span>
 </div></li>
 <li class="item product product-item"><div class="product-item-info" data-product-id="102">
  <strong class="product name product-item-name"><a class="product-item-link" href="/default/lait.html">TEST Lait demi écrémé 1L</a></strong>
  <span data-price-type="finalPrice" data-price-amount="1.35"><span class="price">1,350 DT</span></span>
  <span data-price-type="oldPrice" data-price-amount="1.5"><span class="price">1,500 DT</span></span>
 </div></li></ol>`;
const PRESTA_HTML = `<article class="product-miniature" data-id-product="7"><a class="thumbnail" href="https://x.test/p/7"><img src="/i.jpg"></a>
 <h3 class="product-title"><a href="https://x.test/p/7">TEST Pâtes spaghetti 500g</a></h3><span class="price" itemprop="price" content="1.25">1,250 TND</span></article>`;
const JSONLD_HTML = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"TEST Huile de tournesol 1L","sku":"H1","image":"/h.jpg","url":"/huile","offers":{"@type":"Offer","price":"5.400","priceCurrency":"TND","availability":"https://schema.org/InStock"}}</script>
<script type="application/ld+json">{"@type":"Product","name":"Foreign","offers":{"price":"3","priceCurrency":"EUR"}}</script>`;

test('extractors: Magento, PrestaShop, JSON-LD, GraphQL, Woo', () => {
  const m = fromHtmlTiles(MAGENTO_HTML, 'https://shop.test/x');
  assert.equal(m.length, 2);
  assert.equal(m[0].price, 1.99);
  assert.equal(m[0].url, 'https://shop.test/default/tomate-ronde.html');
  assert.equal(m[1].oldPrice, 1.5);
  const p = fromHtmlTiles(PRESTA_HTML, 'https://x.test');
  assert.equal(p[0].price, 1.25);
  const j = fromJsonLd(JSONLD_HTML, 'https://shop.test/');
  assert.equal(j.length, 1, 'non-TND currency must be ignored');
  assert.equal(j[0].price, 5.4);
  const g = fromMagentoGraphql({ data: { products: { items: [{ name: 'TEST Riz 1kg', sku: 'R1', url_key: 'riz', url_suffix: '.html', stock_status: 'IN_STOCK', small_image: { url: 'https://s/r.jpg' }, price_range: { minimum_price: { final_price: { value: 3.2, currency: 'TND' }, regular_price: { value: 3.2, currency: 'TND' } } } }] } } }, 'https://shop.test');
  assert.equal(g[0].url, 'https://shop.test/riz.html');
  const w = fromWooStoreApi([{ id: 5, name: 'TEST Sucre 1kg', permalink: 'https://w.test/sucre', prices: { price: '1450', regular_price: '1450', currency_code: 'TND', currency_minor_unit: 3 }, images: [], is_in_stock: true }]);
  assert.equal(w[0].price, 1.45);
});

test('robots.txt parsing', () => {
  const r = parseRobots('User-agent: *\nDisallow: /checkout\nDisallow: /*?q=\nAllow: /catalogsearch\nCrawl-delay: 2\nSitemap: https://s/sitemap.xml');
  assert.equal(r.delay, 2);
  assert.ok(!robotsAllows(r, '/checkout/cart'));
  assert.ok(robotsAllows(r, '/catalogsearch/result/?q=lait'));
  assert.ok(!robotsAllows(r, '/search?q=lait'));
  assert.deepEqual(r.sitemaps, ['https://s/sitemap.xml']);
});

function mockRetailer({ robots = 'User-agent: *\nDisallow: /checkout\n' } = {}) {
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/robots.txt') return res.end(robots);
    if (u.pathname === '/graphql') { res.statusCode = 404; return res.end('no'); }
    if (u.pathname === '/catalogsearch/result/') {
      const q = (u.searchParams.get('q') || '').toLowerCase();
      res.setHeader('content-type', 'text/html');
      if (q.includes('tomate') || q.includes('lait')) return res.end(MAGENTO_HTML);
      return res.end('<html><body>Aucun résultat</body></html>');
    }
    res.statusCode = 404; res.end();
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}

test('full pipeline: probe → sync → match → price book → API', async () => {
  const srv = await mockRetailer();
  const origin = `http://127.0.0.1:${srv.address().port}`;
  process.env.CARREFOUR_ORIGIN = origin;
  process.env.MG_ORIGIN = 'http://127.0.0.1:1'; // closed port → unavailable
  process.env.AZIZA_ORIGIN = 'http://127.0.0.1:1';
  _resetHttpState();
  const { openDb } = await import('../src/db.js');
  const { syncAll, priceBook, retailerStatus, importProducts } = await import('../src/catalog.js');
  const { createApp } = await import('../src/app.js');
  const db = openDb(':memory:');
  const res = await syncAll(db, {});
  const carr = res.find((r) => r.retailer === 'carrefour');
  assert.ok(carr.ok, JSON.stringify(carr));
  assert.ok(!res.find((r) => r.retailer === 'mg').ok);

  const book = priceBook(db);
  const tom = book.tomate?.[0];
  assert.ok(tom, 'tomato matched');
  assert.equal(tom.retailer, 'carrefour');
  assert.equal(tom.price, 1.99);
  assert.equal(tom.byWeight, true);
  assert.ok(tom.url.startsWith(origin));
  assert.ok(tom.verifiedAt);
  assert.equal(book.lait[0].promo.oldPrice, 1.5);
  assert.equal(book.tomate.every((o) => o.retailer === 'carrefour'), true);

  const st = retailerStatus(db);
  assert.equal(st.find((s) => s.id === 'carrefour').status, 'live');
  assert.equal(st.find((s) => s.id === 'mg').status, 'unavailable');
  assert.match(st.find((s) => s.id === 'mg').lastRun.message, /unreachable|Network/i);

  // Import validation: missing url / date rejected
  const imp = importProducts(db, 'aziza', [
    { name: 'TEST Harissa 380g', price: '2,100', url: 'https://example.test/leaflet.pdf', verifiedAt: new Date().toISOString() },
    { name: 'No source', price: '1,000' },
  ], { source: 'leaflet' });
  assert.equal(imp.accepted, 1);
  assert.deepEqual(imp.rejected[0].problems, ['url', 'verifiedAt']);
  assert.equal(priceBook(db).harissa[0].retailer, 'aziza');

  // HTTP API
  const app = createApp(db);
  const api = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${api.address().port}/api`;
  const j = async (p, o) => (await fetch(base + p, o)).json();
  assert.equal((await j('/health')).ok, true);
  assert.ok((await j('/pricebook?stores=carrefour')).offers.tomate);
  assert.equal((await j('/pricebook?stores=mg')).offers.tomate, undefined);
  const user = await j('/users', { method: 'POST' });
  assert.ok(user.token);
  assert.equal((await fetch(base + '/state')).status, 401);
  const put = await fetch(base + '/state', { method: 'PUT', headers: { Authorization: `Bearer ${user.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ state: { prefs: { adults: 3 } } }) });
  assert.equal(put.status, 200);
  assert.equal((await j('/state', { headers: { Authorization: `Bearer ${user.token}` } })).state.prefs.adults, 3);
  assert.equal((await fetch(base + '/admin/sync', { method: 'POST' })).status, 401);
  assert.equal((await fetch(base + '/ai/plan', { method: 'POST' })).status, process.env.ANTHROPIC_API_KEY ? 200 : 501);
  const prods = await j('/products?retailer=carrefour&q=Lait');
  assert.equal(prods.items.length, 1);
  api.close(); srv.close();
});

test('robots.txt disallow is respected', async () => {
  const srv = await mockRetailer({ robots: 'User-agent: *\nDisallow: /catalogsearch\nDisallow: /graphql\n' });
  _resetHttpState();
  const { CatalogueConnector } = await import('../src/connectors/connector.js');
  const c = new CatalogueConnector({ id: 'x', origins: [`http://127.0.0.1:${srv.address().port}`], strategies: ['magento-graphql', 'html-search'], searchPaths: ['/catalogsearch/result/?q={q}'] });
  const r = await c.probe();
  assert.equal(r.ok, false);
  assert.ok(r.attempts.some((a) => /robots/i.test(a.detail)));
  srv.close();
});
