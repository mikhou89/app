# Supermarket integrations — status report (2026-12-05)

## Summary

| Retailer | Connector built | Verified against the live site | Status in this delivery |
|---|---|---|---|
| Carrefour Tunisie | ✅ | ❌ (site not reachable from the build environment) | **Ready to run.** It probes and syncs automatically once deployed on a server that can reach carrefour.tn. |
| MG (Magasin Général) | ✅ | ❌ (same reason) | **Ready to run, but a public priced catalogue is unconfirmed.** Import path is available. |
| Aziza | ✅ | ❌ (same reason) | **Ready to run, but a public priced catalogue is unconfirmed.** Import path is available. |

**Plainly: no real Carrefour, MG or Aziza price is included in this delivery.** I would not invent one, and I could not fetch one. Until a sync succeeds, the app shows every cost as an *Estimation* with that label. It never presents an estimate as a supermarket price.

## Why the live sites could not be reached

This application was built in a sandboxed cloud environment with an outbound allow-list. Requests to `carrefour.tn`, `mg.tn`, `mymg.tn` and `aziza.tn` were refused by the environment's network proxy (`403 … no rule or network setting allows this host`). A request to add these hosts to the allow-list was declined. The fetch tool available during development hit the same DNS block.

So the exact markup and endpoints of each site could not be inspected or tested. The connectors are built to **discover** them instead. `npm run probe` tries each candidate origin and strategy against the live site and reports exactly what happened:

```
=== carrefour: UNAVAILABLE
  ✗ https://www.carrefour.tn [reach] Network error for https://www.carrefour.tn/robots.txt: …
```

Run it on your server first.

## What was established from public sources (Dec 2026)

- **Carrefour Tunisie** runs an online shop at carrefour.tn with prices (Tuniscope, Feb 2025: "Faites vos courses en un clic grâce à Carrefour.tn"). This is the most promising integration.
- **MG** has a website (mg.tn) and the **"My MG" app (mymg.tn)**. The app offers promotion catalogues, a price scanner and loyalty points. I found no source confirming a public web shop with prices.
- **Aziza** is a hard-discount chain with more than 350 stores (Tunisie Numérique). I could not confirm an official website with a priced catalogue. Aziza products also appear on Glovo, a third-party delivery platform. That is **not integrated**: its terms restrict automated access, and its prices can differ from in-store prices.

## How each connector works

Code: `server/src/connectors/`. Each retailer is configuration only (`retailers.js`). `probe()` tries, in order:

1. **Magento 2 GraphQL** (`POST /graphql`, `products(search:)`). Prices are read as `final_price` and `regular_price` in TND.
2. **WooCommerce Store API** (`/wp-json/wc/store/v1/products?search=`). Minor units are handled.
3. **HTML search pages** for several common URL patterns, parsed by:
   - schema.org JSON-LD `Product` / `ItemList`; non-TND prices are rejected;
   - Magento 2, PrestaShop or WooCommerce product-tile markup.
4. **Sitemap crawl** (optional, `SYNC_SITEMAP_LIMIT`), reading JSON-LD from each product page.

The first strategy that returns priced products is saved and reused for 24 hours. During a sync, every ingredient search query (`shared/src/ingredients.js` → `q`) is run, and each product gets:
- its name, image and price;
- its old price and promo percentage, when present;
- its size, parsed from the label (`500g`, `1,5L`, `6x1,5L`, `3 x 160 g`, `x30`);
- its unit price, and whether it is sold by weight (`vrac` / `au kg`);
- its URL, verification timestamp and source strategy.

Products are matched to ingredients by a scorer that rejects look-alikes (for example "concentré de tomate" is not "tomates", and "lait corps" is not "lait"). Price history is kept.

**Politeness and legality:**
- Clear User-Agent.
- `robots.txt` honoured, including Crawl-delay.
- At least 1.5 s between requests to the same host.
- Bounded retries.
- A scheduled sync only every 12 h by default.

Before going live, check each retailer's terms of use. Where possible, prefer an agreement: ask for a product feed or API access. The import endpoint accepts such a feed directly.

## When a retailer has no usable online catalogue (likely MG and Aziza)

Use the **import** path, for an official feed or a promotional leaflet transcribed by hand:

```bash
node server/src/cli.js import mg my-feed.json          # format: docs/import-template.json
# or: POST /api/admin/import/mg  (Bearer ADMIN_TOKEN)  { "source": "leaflet", "products": [...] }
```

Each row needs `name`, `url` (the product page or the leaflet) and `verifiedAt` (when the price was observed). Rows without them are **rejected**, so unsourced prices cannot enter the database.

## Testing that was done
- **Parsers:** unit-tested on synthetic Magento, PrestaShop, WooCommerce, JSON-LD and GraphQL samples (`server/test/fixtures/README.md`).
- **Pipeline end to end** (probe → sync → match → price book → API → app), run against local mock shops that serve **synthetic** data. One mock per platform: Magento HTML, WooCommerce API and PrestaShop HTML.
- **robots.txt:** disallow rules are respected, and so is the reporting of unreachable sites.
- **UI:** checked with and without verified data, offline, and in native (APK) mode without a server.
