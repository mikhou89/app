# Qoffa (قفّة) — Tunisian smart grocery & meal planner

Qoffa plans a week of meals for a household's budget and preferences. It builds the shopping list automatically and compares prices across **Carrefour Tunisie, MG and Aziza**.

**Flow:** household → weekly budget (TND) → cooking equipment → cuisines and diet → restrictions → liked/disliked ingredients → supermarkets → weekly plan → recipes → shopping list priced per store.

Languages: **French** (default) and **Tunisian Derja** written in Arabic script, with full right-to-left layout.
Installable as an Android **PWA** and as an Android **APK** (Capacitor).

> Independent application. Not affiliated with Carrefour, MG or Aziza.

---

## What's in the box

| Part | Path | Tech |
|---|---|---|
| Planning, pricing & shopping engine (shared by app and server) | `shared/` | Plain ES modules, unit-tested |
| API, database, catalogue integrations, scheduler, AI | `server/` | Node 22, Express 5, SQLite (`node:sqlite`), cheerio, Anthropic SDK |
| Mobile app (PWA + Android) | `web/` | React 19, Vite 8, Zustand, Workbox, Capacitor 9 |
| Container deployment | `Dockerfile`, `docker-compose.yml`, `.env.example` | |
| Integration status report | `docs/INTEGRATIONS.md` | |
| Recipe photo credits | `docs/IMAGE_CREDITS.md`, `web/public/recipes/` | |

### Features
- **7-step onboarding** with a progress bar: household (adults, children, days, meal slots), budget (slider, presets or typed amount), equipment, cuisines and diet, allergies and restrictions, liked/disliked ingredients, supermarkets.
- **Weekly planner** with 37 hand-written recipes, mostly Tunisian (couscous, ojja, lablabi, makrouna, rouz jerbi, kafteji, mloukhia, brik, chorba frik…) plus Mediterranean and international dishes. Each recipe has steps in French and Derja, time, difficulty, equipment, approximate nutrition and, for 36 of them, a CC-licensed photo from Wikimedia Commons (credited in the app and in `docs/IMAGE_CREDITS.md`). The other four use illustrated art.
  - Respects diet (omnivore, vegetarian, pescatarian, vegan), restrictions, equipment and dislikes. Optional ingredients such as harissa or herbs are dropped; a recipe with an excluded core ingredient is rejected.
  - Variety rules: no repeats on consecutive days, protein rotation.
  - Per-meal actions: *regenerate*, *replace* (searchable picker sorted by cost), *keep/lock* (survives regeneration), *remove*, *add*.
  - **AI mode (optional):** Claude composes the week from the eligible recipes and can invent new recipes on request. It runs server-side only. Every answer is checked against the same rules, and costs are always recomputed locally; Claude never supplies prices.
- **Prices with honest labels**
  - **Verified:** read from the retailer, with the product link and the date and time it was checked. Shown as stale after 48 h and hidden after 14 days.
  - **Estimate:** an indicative reference price, always shown with an *Estimation* badge and never next to a store name.
  - **Unavailable:** shown as such.
- **Comparison:** per ingredient across the three chains, with pack size, unit price, cheapest store, price difference, promo and verification time. The comparison is **pack-aware**: a 5 L bottle that is cheaper per litre loses if you need 0.5 L. Products sold by weight are priced per 100 g.
- **Optimised split basket:** evaluates every combination of stores (7 with three chains) and prefers the one that covers the most items. It adds a configurable "extra store" cost so you aren't sent to three shops to save 200 millimes.
- **Shopping list** generated from the plan and updated automatically when the plan changes. Items are grouped by category; each one can be checked off, have its quantity changed, be removed or restored, be moved to another store, or be pinned to a specific product. You can add items manually, share or copy the list, and see the remaining budget. Spices and basics default to "already at home".
- **Budget dashboard:** basket total versus budget, remaining amount, cost per person and per meal, the verified/estimated split, and savings versus one-stop shopping. When over budget, it suggests cheaper meal swaps, and **"Ajuster au budget"** swaps meals until the actual till total fits.
- **Supermarket switcher** on every main screen: Carrefour, MG, Aziza or *Comparer tout*.
- **Offline:** the plan, list and preferences persist on the device; the service worker caches the app and the last price data. Data syncs to the server through an anonymous device account.

---

## Install on your Android phone

### Option A: APK (works immediately)
1. Copy `release/qoffa-1.0.0-debug.apk` to the phone.
2. Open it and allow "install unknown apps" for your file manager or browser.
3. The app works straight away, with every price labelled as an estimate. Once you deploy the server (below), open **Réglages → Serveur de prix** and enter its address, for example `https://qoffa.example.tn`. Verified prices then appear.

> The APK is a *debug-signed* build. For Play Store distribution, see "Release signing" below.

### Option B: PWA
Deploy the server (it also serves the app), open its address in Chrome on Android, then choose **⋮ → Install app** (or **Réglages → Installer l'application** inside Qoffa).

---

## Run locally

Requires **Node ≥ 22.13**. Node 24 is needed only for the Capacitor CLI.

```bash
npm install
npm test                 # 14 tests: shared engine plus the server's integration pipeline
npm run build            # builds the PWA into web/dist
npm start                # API + PWA on http://localhost:8787 (schedules a catalogue sync)
# dev mode with hot reload:  npm run dev   (web on :5173, proxied to the API on :8787)
```

Catalogue tools (run on the server):

```bash
npm run probe                      # diagnose each retailer: reachable? robots.txt? which platform works?
npm run sync                       # fetch prices now (all retailers)
npm run sync -w server -- carrefour
node server/src/cli.js status      # what's live, product counts, last errors
node server/src/cli.js import aziza docs/import-template.json   # import a partner feed / transcribed leaflet
```

---

## Deploy (production)

```bash
cp .env.example .env               # set ADMIN_TOKEN; optionally ANTHROPIC_API_KEY
docker compose up -d --build       # serves https via your reverse proxy (Caddy / Nginx / Traefik)
docker compose exec qoffa node server/src/cli.js probe
```

- The SQLite database lives in the `qoffa-data` volume (`/data/qoffa.db`).
- **Host the server where it can reach the retailer sites.** A VPS in Tunisia or Europe works. See `docs/INTEGRATIONS.md`.
- Put it behind HTTPS. The Android app needs `https://` to avoid mixed-content blocking.
- Secrets (`ANTHROPIC_API_KEY`, `ADMIN_TOKEN`) stay in `.env` on the server. They are never in the app bundle.
- Admin endpoints: `POST /api/admin/sync` and `POST /api/admin/import/:retailer`, both with `Authorization: Bearer $ADMIN_TOKEN`.

### API summary
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | status, whether AI is enabled |
| GET | `/api/retailers` | per-retailer integration status, product counts, last verification, failure reason |
| GET | `/api/pricebook?stores=carrefour,mg` | verified offers matched to ingredients (≤ 14 days old) |
| GET | `/api/products?retailer=&q=&ingredient=&page=` | catalogue browsing |
| GET | `/api/products/:key/history` | price history |
| POST | `/api/users` | create an anonymous device account (returns a token) |
| GET/PUT/DELETE | `/api/state` | the user's prefs, plan and list (Bearer token) |
| POST | `/api/ai/plan`, `/api/ai/recipe` | Claude features (501 when no key is configured) |

---

## Android build

```bash
cd web
VITE_API_URL=https://qoffa.example.tn npm run android:sync   # optional: bake the server URL into the APK
cd android && ./gradlew assembleDebug                         # needs ANDROID_HOME (SDK platform 37) + JDK 21
# → web/android/app/build/outputs/apk/debug/app-debug.apk
```

**Release signing:**
1. Create a key with `keytool -genkey -v -keystore qoffa.jks -alias qoffa -keyalg RSA -keysize 2048 -validity 10000`.
2. Add a `signingConfigs.release` block to `web/android/app/build.gradle`.
3. Run `./gradlew bundleRelease` for the Play Store, or `assembleRelease` for an APK.

Never commit the keystore.

---

## Adding a supermarket
1. Add an entry to `server/src/connectors/retailers.js` with its origins, the strategies to try, and its search paths.
2. Add its name and brand colours to `RETAILERS` in `shared/src/pricing.js`.

The connector probes the site itself. Magento 2 GraphQL, WooCommerce Store API, HTML search pages (schema.org JSON-LD, Magento, PrestaShop or WooCommerce markup) and sitemap crawling are built in. Nothing else needs to change.

## Data honesty rules (enforced in code)
- A product is stored only with a URL and a verification timestamp. A price that can't be read is stored as `NULL` and shown as "prix indisponible".
- Imports without a source URL or an observation date are rejected.
- Prices in currencies other than TND are ignored.
- Estimates live only in `shared/src/ingredients.js` (`est`, dated `ESTIMATES_REFERENCE_DATE`). The UI never shows them next to a store name.
