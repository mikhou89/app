// Platform-agnostic product extractors. Each returns raw product records:
// { externalId, name, brand, image, price, oldPrice, url, available, sizeLabel, category }
// Prices are only ever read from the page/API; missing → null (never guessed).

import * as cheerio from 'cheerio';
import { parseTndPrice } from '@qoffa/shared/units.js';

const abs = (href, base) => { try { return href ? new URL(href, base).toString() : null; } catch { return null; } };
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

/** schema.org Product / ItemList / Offer in JSON-LD. */
export function fromJsonLd(html, baseUrl) {
  const $ = cheerio.load(html);
  const out = [];
  const visit = (node, ctxUrl) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach((n) => visit(n, ctxUrl));
    if (node['@graph']) visit(node['@graph'], ctxUrl);
    const type = [].concat(node['@type'] || []).map(String);
    if (type.includes('ItemList') && node.itemListElement) {
      for (const el of [].concat(node.itemListElement)) visit(el.item || el, el.url || ctxUrl);
    }
    if (type.includes('Product')) {
      const offers = [].concat(node.offers || []).flatMap((o) => (o['@type'] === 'AggregateOffer' ? [{ price: o.lowPrice, priceCurrency: o.priceCurrency, availability: o.availability }] : [o]));
      const o = offers[0] || {};
      if (o.priceCurrency && !/^(TND|DT)$/i.test(o.priceCurrency)) return; // never mix currencies
      const img = [].concat(node.image || [])[0];
      out.push({
        externalId: String(node.sku || node.productID || node.gtin13 || node['@id'] || node.url || node.name),
        name: clean(node.name),
        brand: clean(typeof node.brand === 'object' ? node.brand?.name : node.brand) || null,
        image: abs(typeof img === 'object' ? img?.url : img, baseUrl),
        price: parseTndPrice(o.price ?? o.priceSpecification?.price),
        oldPrice: null,
        url: abs(node.url || o.url || ctxUrl, baseUrl),
        available: o.availability ? !/OutOfStock|Discontinued|SoldOut/i.test(o.availability) : true,
        sizeLabel: clean([node.name, node.weight?.value && `${node.weight.value} ${node.weight.unitText || node.weight.unitCode || ''}`].filter(Boolean).join(' ')),
        category: clean(node.category) || null,
        gtin: node.gtin13 || node.gtin || null,
      });
    }
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try { visit(JSON.parse($(el).contents().text()), baseUrl); } catch { /* malformed block */ }
  });
  return out.filter((p) => p.name && p.url);
}

/**
 * HTML product tiles for common e-commerce platforms. Selector sets cover
 * Magento 2, PrestaShop 1.7/8 and WooCommerce. Extra selectors can be given
 * per retailer in its connector config.
 */
export const TILE_SELECTORS = [
  { platform: 'magento2', tile: 'li.product-item, .product-item-info', name: '.product-item-link, .product-item-name a', link: 'a.product-item-link, a.product-item-photo', img: 'img.product-image-photo', price: '[data-price-type="finalPrice"]', oldPrice: '[data-price-type="oldPrice"]', id: '[data-product-id]' },
  { platform: 'prestashop', tile: '.product-miniature, article.product-miniature', name: '.product-title, .product-name', link: '.product-title a, a.thumbnail', img: 'img', price: '[itemprop="price"], .price', oldPrice: '.regular-price', id: '[data-id-product]' },
  { platform: 'woocommerce', tile: 'li.product, .wc-block-grid__product', name: '.woocommerce-loop-product__title, .wc-block-grid__product-title', link: 'a.woocommerce-LoopProduct-link, a', img: 'img', price: '.price ins .amount, .price > .amount, .price .woocommerce-Price-amount', oldPrice: '.price del .amount', id: '[data-product_id]' },
];

export function fromHtmlTiles(html, baseUrl, extraSelectors = []) {
  const $ = cheerio.load(html);
  for (const sel of [...extraSelectors, ...TILE_SELECTORS]) {
    const tiles = $(sel.tile);
    if (!tiles.length) continue;
    const out = [];
    tiles.each((_, el) => {
      const t = $(el);
      const name = clean(t.find(sel.name).first().text()) || clean(t.find(sel.img).first().attr('alt'));
      const href = t.find(sel.link).first().attr('href');
      const priceEl = t.find(sel.price).first();
      const priceRaw = priceEl.attr('data-price-amount') ?? priceEl.attr('content') ?? priceEl.text();
      const oldEl = t.find(sel.oldPrice).first();
      const oldRaw = oldEl.attr('data-price-amount') ?? oldEl.attr('content') ?? oldEl.text();
      const img = t.find(sel.img).first();
      const idAttr = t.find(sel.id).addBack(sel.id).first();
      const id = idAttr.attr('data-product-id') || idAttr.attr('data-id-product') || idAttr.attr('data-product_id') || href;
      if (!name || !href) return;
      const outOfStock = /rupture|out of stock|indisponible|épuisé/i.test(t.text());
      out.push({
        externalId: String(id), name, brand: null,
        image: abs(img.attr('data-src') || img.attr('data-original') || img.attr('src'), baseUrl),
        price: parseTndPrice(priceRaw), oldPrice: parseTndPrice(oldRaw) || null,
        url: abs(href, baseUrl), available: !outOfStock, sizeLabel: name, category: null,
        platform: sel.platform,
      });
    });
    if (out.length) {
      // Nested tile selectors (e.g. li.product-item > .product-item-info) can match twice.
      const seen = new Set();
      return out.filter((p) => { const k = p.url + '|' + p.name; if (seen.has(k)) return false; seen.add(k); return true; });
    }
  }
  return [];
}

/** Magento 2 GraphQL search response → raw products. */
export function fromMagentoGraphql(json, baseUrl) {
  const items = json?.data?.products?.items || [];
  return items.map((it) => {
    const fp = it.price_range?.minimum_price;
    const currency = fp?.final_price?.currency;
    if (currency && currency !== 'TND') return null;
    const price = fp?.final_price?.value ?? null;
    const reg = fp?.regular_price?.value ?? null;
    return {
      externalId: String(it.sku || it.uid || it.id), name: clean(it.name), brand: null,
      image: it.small_image?.url || it.thumbnail?.url || null,
      price: price != null ? Number(price) : null, oldPrice: reg && price && reg > price ? Number(reg) : null,
      url: abs(it.canonical_url || (it.url_key ? `${it.url_key}${it.url_suffix ?? '.html'}` : null), baseUrl + '/'),
      available: it.stock_status ? it.stock_status === 'IN_STOCK' : true,
      sizeLabel: clean(it.name), category: it.categories?.[0]?.name || null,
    };
  }).filter((p) => p && p.name && p.url);
}

export const MAGENTO_SEARCH_QUERY = `query Search($q: String!, $size: Int!) {
  products(search: $q, pageSize: $size) {
    items { name sku url_key url_suffix canonical_url stock_status
      small_image { url }
      categories { name }
      price_range { minimum_price { final_price { value currency } regular_price { value currency } } } }
  }
}`;

/** WooCommerce Store API (/wp-json/wc/store/v1/products) → raw products. */
export function fromWooStoreApi(json) {
  if (!Array.isArray(json)) return [];
  return json.map((p) => {
    const pr = p.prices || {};
    if (pr.currency_code && pr.currency_code !== 'TND') return null;
    const div = 10 ** (pr.currency_minor_unit ?? 0);
    const price = pr.price != null && pr.price !== '' ? Number(pr.price) / div : null;
    const reg = pr.regular_price ? Number(pr.regular_price) / div : null;
    return {
      externalId: String(p.id), name: clean(cheerio.load(p.name || '').text()), brand: null,
      image: p.images?.[0]?.src || null, price, oldPrice: reg && price && reg > price ? reg : null,
      url: p.permalink, available: p.is_in_stock !== false, sizeLabel: clean(p.name), category: p.categories?.[0]?.name || null,
    };
  }).filter((p) => p && p.name && p.url);
}

/** URLs from an XML sitemap (index or urlset). */
export function fromSitemap(xml) {
  const $ = cheerio.load(xml, { xmlMode: true });
  return {
    sitemaps: $('sitemap > loc').map((_, e) => $(e).text().trim()).get(),
    urls: $('url > loc').map((_, e) => $(e).text().trim()).get(),
  };
}
