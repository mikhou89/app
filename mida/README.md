# MIDA · ميدَة

AI grocery and meal-planning app for Tunisian households, covering Carrefour, Aziza and MG. You can add more chains from the admin dashboard.

The app is in French and Tunisian Derja, with full right-to-left layout for Derja. It ships as an **installable PWA** and an **Android APK**, both built from the same code.

- `dist/MIDA-1.0.0.apk` is a ready-to-install Android build (release build, signed with APK Signature Scheme v2 + v3). The steps are under "Install on your Android phone" below.
- `npm run build` produces `out/`, a static PWA you can host anywhere over HTTPS.

---

## 1. What is in the app

| Area | What it does |
|---|---|
| Onboarding | Language (FR / Derja), household size, weekly and monthly budget, meals per day, cooking time, cuisines, diet restrictions, ingredients to avoid, goal. You can change all of these later in Profil. |
| Store selector | CARREFOUR · AZIZA · MG · COMPARE ALL, on Home, Panier, Promos and Comparaison. Switching store re-prices the basket, recipe costs and alternatives. The basket itself is kept. |
| Meal planner | Builds a 7-day plan with a local, deterministic optimizer, or with Claude when the cloud backend is enabled. It scores recipes on goal, time, cost and variety, and swaps meals when the plan goes over budget. You can lock, replace or regenerate meals and change portions. |
| Recipes | 34 recipes, 18 Tunisian and 16 international. Each has a photo, names in both languages, ingredients with quantities, steps in French and Derja, servings, time, kcal and macros, and a cost computed from the product database. |
| Shopping list | Generated from the plan. It merges duplicate ingredients and rounds up to real pack sizes. Fresh produce and meat are priced by weight. Pantry staples sit in a "Placard" section and only count when marked "À acheter". You can add manual items, change quantities, tick items, delete them or substitute them. Items are grouped by category, and totals and remaining budget update instantly. |
| Comparison | Per product and per basket, including price per kg or L. Shows the cheapest single store and the cheapest split basket, after the travel cost of each extra store. Different pack sizes are never treated as the same product. |
| Promotions | Filter by store and category. Promotions on items in your list appear first. A promotion only exists if an admin entered or imported it with a source and a verification date. |
| Barcode scanner | Uses the phone camera: the native `BarcodeDetector`, or ZXing as a fallback. Product details come from Open Food Facts, and you can submit a store price. |
| Receipt OCR | Photo or gallery image → Tesseract runs on the device, no upload → you get an editable draft of the receipt. Fraud checks flag duplicates (hash), a missing, future or too-old date (over 60 days), an unknown store, a total that doesn't match, and price outliers. A valid receipt becomes an expense plus "ticket"-status prices. |
| Budget | Weekly and monthly budgets, expenses, an 8-week chart, history, planned vs actual, and alerts. |
| Admin | PIN-protected on the device, or restricted to the Supabase `admin` role in cloud mode. Covers stores, products, prices (with history), promotions, CSV/Excel import, receipt moderation, user submissions, and recipe overrides. |

### Pricing honesty (important)

MIDA **does not contain real supermarket prices**. None of the three chains publishes a public price API. MIDA does not scrape their websites, and it ships no invented prices. Every price shows its store, source, verification date and status:

- **Vérifié**: entered or imported by an admin, with a source and a `checked_at` date.
- **Ticket**: taken from a receipt the user validated.
- **Estimation (référence nationale)**: an indicative price for the generic ingredient. It is the same for every store and is never attributed to one. The app uses it only so that recipe and plan costs can be shown before any store data exists.
- **DÉMO · fictif**: shown only when you turn on "Mode démo" in Profil. It generates fictitious store prices and promotions so you can try the comparison features. Every such value carries a DÉMO badge.

To get real data in, import a price survey or a weekly catalogue as CSV/Excel in Admin → Import, enter prices by hand, or let users submit receipts. Section 6 gives the import formats.

---

## 2. Architecture

```
Next.js 16 (static export) + React 19 + TypeScript + Tailwind v4
 ├─ out/  ──►  PWA (manifest + service worker, offline fallback)
 └─ out/  ──►  Capacitor 9 Android app (tn.mida.app)

Local-first store (localStorage `mida:state:v1`) ──optional──► Supabase
   Auth (email/password) · Postgres + RLS · Storage (receipts bucket)
   Edge Function `ai-meal-plan` ──► Claude API (key stays server-side)
```

- **Local-first.** Without environment variables the app works fully on the device, offline included. Supabase switches on when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set at build time. When it is on, the app adds accounts, cloud sync of the user's data (`user_state`), a shared catalogue, and receipt and submission moderation.
- **No secret in the frontend.** The bundle contains only the Supabase anon key, which is public by design; RLS protects the data. The Anthropic key exists only as a Supabase function secret.
- **Claude only chooses; it never prices.** The Edge Function sends candidate recipes whose costs were already computed from the product database. A JSON schema whose `recipeId` is an enum of those IDs guarantees that the model cannot invent a recipe or a price. If the call fails, the app falls back to the local planner.
- **Adding a supermarket.** Add a row in Admin → Magasins, or in the `stores` table, then import prices for it. Nothing in the code is tied to the three current chains.

Key folders:

```
src/app/        pages: home, onboarding, planner, recipes, recipe, basket, compare, promotions,
                profile, budget, scan, receipt, admin, login, about, offline
src/lib/        catalog (pricing), planner, basket, recipes (nutrition/cost), receipt (parser +
                fraud checks), importer (CSV/Excel), i18n (fr + Derja), cloud (Supabase), state
src/data/       ingredients (64), recipes (34), stores, photo credits
supabase/       migrations/ (schema, RLS, triggers) · functions/ai-meal-plan (Claude)
android/        Capacitor Android project
scripts/        icon generation, OCR asset copy, service-worker build, photo pipeline
tests/          engine tests (node:test)
```

---

## 3. Local development

You need Node 22 or later. The Capacitor CLI (Android steps only) needs **Node 24 or later**.

```bash
cd mida
npm install
npm run dev          # http://localhost:3000
npm test             # engine tests
npm run lint         # TypeScript check
npm run build        # static export to out/ + service worker
npm start            # serve out/ on :3000
```

The service worker only registers on HTTPS origins, not on localhost, so the dev server never caches stale code.

---

## 4. Deploying the PWA

`out/` is a plain static site. Any HTTPS host works.

- **Vercel**: import the repository and set **Root Directory = `mida`**. The framework is detected as Next.js and the static export is used. Add the two `NEXT_PUBLIC_SUPABASE_*` variables if you use the cloud backend.
- **Netlify / Cloudflare Pages / nginx**: build command `npm run build`, publish directory `out`.

To install it, open the site on the phone and choose **"Ajouter à l'écran d'accueil"**, or the install button in Profil.

---

## 5. Supabase backend (optional)

1. Create a project at supabase.com. Copy the **Project URL** and **anon key** into `mida/.env.local`, following `.env.example`.
2. Apply the schema:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push            # runs supabase/migrations/20261205000000_init.sql
   ```
   You can also paste the SQL file into the SQL editor. It creates:
   - Tables: `profiles` (with role), `stores`, `products`, `prices`, `price_history` (filled by a trigger), `promotions`, `user_state`, `receipts` and `submissions`.
   - RLS: catalogue public read and admin write, user data owner-only, receipts insert-pending-only with a limit of 20 per day.
   - A private `receipts` storage bucket, and seed rows for the 3 stores. Prices are left empty.
3. Make yourself admin: sign up in the app first, then run
   ```sql
   update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
   ```
4. Enable Claude planning:
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   npx supabase functions deploy ai-meal-plan
   ```
   The function uses the model `claude-opus-5-5` with structured JSON output and server-side refusal fallback. It requires a signed-in user.
5. Rebuild the app (`npm run build`, then the Android steps) so the public env vars are baked in.

---

## 6. Import formats (Admin → Import, CSV `,` or `;`, or .xlsx)

Each tab can download a template.

```
products:   id,barcode,name_fr,name_ar,brand,category,size,unit,ingredient_key,image,bulk
prices:     product_id,barcode,store,price,available,status,source,checked_at
promotions: product_id,barcode,store,original_price,promo_price,starts_at,ends_at,source,verified_at
```

- `category`: one of fresh, meat, dairy, grocery, bakery, spices, sweet, other.
- `unit`: g, ml or pc.
- `status`: verified, receipt or estimate.
- `source` is required.
- `checked_at` (YYYY-MM-DD) is required for `verified` prices.
- A promotion needs `promo_price < original_price`, plus `ends_at` and `verified_at`.

Rows are validated and previewed with line-numbered errors. Nothing is written until you confirm.

---

## 7. Android

### Install on your Android phone

1. Copy `dist/MIDA-1.0.0.apk` to the phone, by USB, Drive or email.
2. Open it. When Android asks, allow **"Installer des applis inconnues"** for the app you opened it with (Files, Chrome…).
3. Install, then open **MIDA**. Grant camera access when you first use the scanner or the receipt camera.

The APK is a release build signed with a sideload key (not the Play Store). If Android says "App non installé": re-download the file (an interrupted download is the usual cause), uninstall any older MIDA, and check Android 8.0+. It needs Android 8.0 (API 26) or later.

### Rebuild the APK

You need JDK 21, the Android SDK (platform 37, build-tools 37) and Node 24.

```bash
cd mida
export ANDROID_HOME=$HOME/Android/Sdk      # your SDK path
npm run apk                                # build web → cap sync → gradle assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
```

### Release build (Play Store or a stable signature)

```bash
keytool -genkey -v -keystore mida-release.jks -alias mida -keyalg RSA -keysize 2048 -validity 10000
cd android && ./gradlew bundleRelease      # or assembleRelease
```

Configure `signingConfigs.release` in `android/app/build.gradle`, reading the passwords from `~/.gradle/gradle.properties`. Never commit the keystore; `*.jks` and `*.keystore` are git-ignored. Raise `versionCode` and `versionName` in `android/app/build.gradle` for each release.

To regenerate the icon and splash after changing `resources/`, run `npx @capacitor/assets generate --android`.

---

## 8. Test status

### Tested here

- 9 engine tests (`npm test`):
  - recipe integrity
  - no invented store prices
  - verified, promo, unavailable and substitute handling
  - diet rules and planner determinism
  - list merging and pack rounding
  - split basket
  - nutrition plausibility
  - receipt parser and duplicate detection
  - CSV validation
- 16 browser end-to-end flows (Playwright, Chromium, mobile viewport, against the production build):
  - onboarding
  - home
  - 21-slot plan
  - replace meal
  - regenerate list
  - basket edit changes total
  - manual item
  - demo mode + comparison
  - store switch changes total
  - promotions
  - recipe detail
  - budget expense
  - Derja RTL
  - persistence after reload
  - barcode manual entry with live Open Food Facts lookup
  - admin PIN gate
- Receipt OCR on a generated receipt image:
  - store, date and all 5 lines detected, then submitted into the budget
  - checked both with the web asset path and with the Android-style uncompressed asset layout
- Supabase migration applied to PostgreSQL 16 (with stubs for `auth` and `storage`). Checked:
  - new-user profile trigger and price-history trigger
  - "verified needs date" constraint
  - non-admins cannot write prices
  - users can only insert *pending* receipts
- Edge Function type-checked with `deno check` against `@anthropic-ai/sdk` 1.17 and supabase-js 2.
- APK built and inspected with `aapt2` and `apksigner`:
  - package `tn.mida.app`, label MIDA, min SDK 26, target SDK 37, v2 signature
  - INTERNET and CAMERA permissions present
  - web and OCR assets present

### Not tested here

- The APK has **not been run on a device or emulator**; this environment has no KVM.
- Live camera scanning of a physical barcode, and the camera on a real phone.
- Supabase auth, sync, catalogue pull and moderation against a live project. Only the SQL was tested, locally.
- The Claude Edge Function against the live API. It was compiled but not called; it needs your API key and a Supabase project.
- Open Food Facts product images, whose image host was blocked from this sandbox.
- PWA install prompt on a real phone. The manifest and service worker were built and served, and offline mode was not exercised on a device.

### Known limitations

- No real Carrefour, Aziza or MG prices or promotions are included. See "Pricing honesty"; data must come from imports, admin entry or receipts.
- Reference estimates are indicative national values, not shelf prices.
- OCR accuracy depends on photo quality. Users must always review the draft before submitting.
- The admin dashboard is in French only.
- The local admin PIN protects one device only. Use Supabase roles for real multi-user administration.
- The bundled APK is signed with a sideload key that is not kept in the repository; future builds with a different key require uninstalling first.

---

## 9. Credits

The recipe photos are openly licensed (CC BY, CC BY-SA or CC0) via Openverse. Their authors and licences are in `src/data/photos.ts` and on the in-app "À propos" page.

Fonts: Fraunces, Plus Jakarta Sans and Cairo (SIL OFL). Product data from Open Food Facts (ODbL).
