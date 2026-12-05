import { INGREDIENT_MAP } from '@/data/ingredients';
import { RECIPES } from '@/data/recipes';
import { SEED_PRODUCTS, SEED_STORES } from '@/data/stores';
import type { CatalogOverlay } from './state';
import type {
  Ingredient, PricePoint, Product, Promotion, Recipe, ResolvedPrice, Store, StoreId,
} from './types';

export interface Catalog {
  stores: Store[];
  products: Product[];
  productMap: Record<string, Product>;
  prices: PricePoint[];
  promotions: Promotion[];
  recipes: Recipe[];
  ingredients: Record<string, Ingredient>;
}

const STATUS_RANK = { verified: 3, receipt: 2, estimate: 1 } as const;

let cacheKey: CatalogOverlay | null = null;
let cacheDemo: DemoSet | null = null;
export type DemoSet = { prices: PricePoint[]; promos: Promotion[] } | null;
let cache: Catalog | null = null;

export function buildCatalog(o: CatalogOverlay, demo: DemoSet = null): Catalog {
  if (cache && cacheKey === o && cacheDemo === demo) return cache;
  const storeMap = new Map<string, Store>(SEED_STORES.map((s) => [s.id, s]));
  o.stores.forEach((s) => storeMap.set(s.id, s));
  const productMap: Record<string, Product> = {};
  SEED_PRODUCTS.forEach((p) => (productMap[p.id] = p));
  o.products.forEach((p) => (productMap[p.id] = { ...productMap[p.id], ...p }));
  o.removedProducts.forEach((id) => delete productMap[id]);
  const recipes = RECIPES.filter((r) => !o.recipeOverrides[r.id]?.hidden).map((r) =>
    o.recipeOverrides[r.id]?.image ? { ...r, image: o.recipeOverrides[r.id]!.image } : r,
  );
  cache = {
    stores: [...storeMap.values()].filter((s) => s.active),
    products: Object.values(productMap),
    productMap,
    prices: [...o.prices, ...(demo?.prices || [])],
    promotions: [...o.promotions, ...(demo?.promos || [])],
    recipes,
    ingredients: INGREDIENT_MAP,
  };
  cacheKey = o;
  cacheDemo = demo;
  return cache;
}

export function isPromoActive(p: Promotion, at = new Date()): boolean {
  const day = at.toISOString().slice(0, 10);
  return p.endsAt >= day && (!p.startsAt || p.startsAt <= day);
}

export function unitPrice(price: number, size: number): number {
  return size > 0 ? price / size : Infinity;
}

/** Price per kg / L / piece, for display. */
export function perUnitLabelValue(r: { price: number; packSize: number; unit: string }) {
  if (r.unit === 'pc') return { value: r.price / r.packSize, unit: 'pc' as const };
  return { value: (r.price / r.packSize) * 1000, unit: r.unit === 'g' ? ('kg' as const) : ('L' as const) };
}

function pointToResolved(c: Catalog, pt: PricePoint, product: Product): ResolvedPrice {
  const promo = c.promotions.find(
    (p) => p.productId === product.id && p.storeId === pt.storeId && isPromoActive(p),
  );
  return {
    storeId: pt.storeId,
    productId: product.id,
    price: promo ? promo.promoPrice : pt.price,
    regular: pt.price,
    packSize: product.size,
    unit: product.unit,
    status: pt.status,
    source: pt.source,
    checkedAt: pt.checkedAt,
    available: pt.available,
    promo,
  };
}

/** Best known price for a specific product in a store (null when no data for that store). */
export function productPrice(c: Catalog, productId: string, storeId: StoreId): ResolvedPrice | null {
  const product = c.productMap[productId];
  if (!product) return null;
  const pts = c.prices.filter((p) => p.productId === productId && p.storeId === storeId);
  if (!pts.length) {
    const promo = c.promotions.find((p) => p.productId === productId && p.storeId === storeId && isPromoActive(p));
    if (promo)
      return {
        storeId, productId, price: promo.promoPrice, regular: promo.originalPrice, packSize: product.size,
        unit: product.unit, status: 'verified', source: promo.source, checkedAt: promo.verifiedAt, available: true, promo,
      };
    return null;
  }
  pts.sort((a, b) => STATUS_RANK[b.status] - STATUS_RANK[a.status] || (b.checkedAt || '').localeCompare(a.checkedAt || ''));
  return pointToResolved(c, pts[0], product);
}

/** Indicative national estimate for an ingredient (never attributed to a store). */
export function referenceEstimate(c: Catalog, key: string, storeId: StoreId): ResolvedPrice | null {
  const ing = c.ingredients[key];
  if (!ing) return null;
  return {
    storeId, productId: `p-${key}`, price: ing.ref.price, regular: ing.ref.price, packSize: ing.ref.size, unit: ing.unit,
    status: 'estimate', source: 'ref', checkedAt: null, available: null, fallback: true,
  };
}

/**
 * Cheapest option (per unit) to buy an ingredient in a store.
 * Order: store-specific prices (verified > receipt > estimate, cheapest unit price), else national estimate.
 * Products explicitly marked unavailable are skipped (→ alternatives).
 */
export function ingredientPrice(c: Catalog, key: string, storeId: StoreId): ResolvedPrice | null {
  const candidates = c.products.filter((p) => p.ingredientKey === key);
  const options: ResolvedPrice[] = [];
  for (const p of candidates) {
    const r = productPrice(c, p.id, storeId);
    if (r && r.available !== false) options.push(r);
  }
  if (options.length) {
    options.sort((a, b) => unitPrice(a.price, a.packSize) - unitPrice(b.price, b.packSize));
    return options[0];
  }
  return referenceEstimate(c, key, storeId);
}

/** Whether a specific product is explicitly known to be unavailable in a store. */
export function isUnavailable(c: Catalog, productId: string, storeId: StoreId): boolean {
  return c.prices.some((p) => p.productId === productId && p.storeId === storeId && p.available === false);
}

/** Equivalent products (same ingredient) available in the store, cheapest first. */
export function alternatives(c: Catalog, productId: string, storeId: StoreId): { product: Product; price: ResolvedPrice }[] {
  const prod = c.productMap[productId];
  if (!prod?.ingredientKey) return [];
  return c.products
    .filter((p) => p.ingredientKey === prod.ingredientKey && p.id !== productId)
    .map((p) => ({ product: p, price: productPrice(c, p.id, storeId) }))
    .filter((x): x is { product: Product; price: ResolvedPrice } => !!x.price && x.price.available !== false)
    .sort((a, b) => unitPrice(a.price.price, a.price.packSize) - unitPrice(b.price.price, b.price.packSize));
}

/** Price status counts per store — used for data-freshness indicators. */
export function freshness(c: Catalog, storeId: StoreId, maxAgeDays = 14) {
  const pts = c.prices.filter((p) => p.storeId === storeId && p.source !== 'demo');
  const now = Date.now();
  const fresh = pts.filter((p) => p.checkedAt && now - new Date(p.checkedAt).getTime() < maxAgeDays * 864e5);
  return {
    total: pts.length,
    verified: pts.filter((p) => p.status === 'verified').length,
    receipt: pts.filter((p) => p.status === 'receipt').length,
    estimate: pts.filter((p) => p.status === 'estimate').length,
    fresh: fresh.length,
    stale: pts.length - fresh.length,
  };
}
