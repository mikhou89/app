import type { Catalog } from './catalog';
import { alternatives, ingredientPrice, productPrice, unitPrice } from './catalog';
import { uid } from './format';
import type { BasketItem, MealPlan, ResolvedPrice, StoreId } from './types';

export const PANTRY_KEYS = ['salt', 'black_pepper', 'cumin', 'caraway', 'tabel', 'paprika', 'oil', 'olive_oil', 'sugar', 'vinegar', 'yeast'];

/** Aggregate ingredient needs from a meal plan (duplicates merged, scaled to servings). */
export function aggregateNeeds(c: Catalog, plan: MealPlan): Record<string, number> {
  const need: Record<string, number> = {};
  for (const s of plan.slots) {
    const r = c.recipes.find((x) => x.id === s.recipeId);
    if (!r) continue;
    const k = s.servings / r.servings;
    for (const ri of r.ingredients) need[ri.key] = (need[ri.key] || 0) + ri.qty * k;
  }
  return need;
}

/** Build the shopping list from a plan, keeping manual items and existing check / substitution choices. */
export function buildShoppingList(c: Catalog, plan: MealPlan, storeId: StoreId, previous: BasketItem[] = []): BasketItem[] {
  const need = aggregateNeeds(c, plan);
  const manual = previous.filter((i) => !i.fromPlan);
  const items: BasketItem[] = [];
  for (const [key, needed] of Object.entries(need)) {
    const ing = c.ingredients[key];
    if (!ing) continue;
    const prev = previous.find((i) => i.fromPlan && i.ingredientKey === key);
    const productId = prev?.productId;
    const pr = productId ? productPrice(c, productId, storeId) : ingredientPrice(c, key, storeId);
    const packSize = pr?.packSize || ing.ref.size;
    items.push({
      id: prev?.id || uid('bi'),
      ingredientKey: key,
      productId,
      qty: Math.max(1, Math.ceil(needed / packSize - 1e-9)),
      needed,
      checked: prev?.checked || false,
      pantry: prev ? prev.pantry : PANTRY_KEYS.includes(key),
      fromPlan: true,
      category: ing.category,
    });
  }
  return [...items, ...manual];
}

export interface ItemPricing {
  price: ResolvedPrice | null; // per pack
  total: number;
  unavailable: boolean; // the chosen product is not available here
  substitute?: ResolvedPrice; // proposed equivalent
  cheaper?: { productId: string; price: ResolvedPrice; saving: number };
  qty?: number;
  bulk?: boolean;
}

export function priceItem(c: Catalog, item: BasketItem, storeId: StoreId): ItemPricing {
  if (item.manualPrice != null && !item.productId && !item.ingredientKey) {
    return {
      price: { storeId, price: item.manualPrice, regular: item.manualPrice, packSize: 1, unit: 'pc', status: 'estimate', source: 'manual', checkedAt: null, available: null },
      total: item.manualPrice * item.qty,
      unavailable: false,
    };
  }
  let price: ResolvedPrice | null = null;
  let unavailable = false;
  let substitute: ResolvedPrice | undefined;
  if (item.productId) {
    price = productPrice(c, item.productId, storeId);
    if (!price || price.available === false) {
      unavailable = price?.available === false;
      const alt = alternatives(c, item.productId, storeId)[0];
      substitute = alt?.price || (item.ingredientKey ? ingredientPrice(c, item.ingredientKey, storeId) || undefined : undefined);
      price = substitute || null;
    }
  } else if (item.ingredientKey) {
    price = ingredientPrice(c, item.ingredientKey, storeId);
  }
  // plan items: pack count follows the pack size of the store's product unless the user edited it
  const bulk = !!(price?.productId && c.productMap[price.productId]?.bulk);
  const qty = item.fromPlan && !item.qtyEdited && item.needed && price
    ? bulk
      ? Math.ceil(item.needed / 100 - 1e-9) * 100 / price.packSize // loose: buy the weight needed (to 100 g)
      : Math.max(1, Math.ceil(item.needed / price.packSize - 1e-9))
    : item.qty;
  const total = price ? price.price * qty : 0;
  let cheaper: ItemPricing['cheaper'];
  if (price?.productId) {
    const alt = alternatives(c, price.productId, storeId)[0];
    if (alt && unitPrice(alt.price.price, alt.price.packSize) < unitPrice(price.price, price.packSize) * 0.97) {
      const needed = item.needed || qty * price.packSize;
      const altTotal = Math.ceil(needed / alt.price.packSize - 1e-9) * alt.price.price;
      if (altTotal < total) cheaper = { productId: alt.product.id, price: alt.price, saving: total - altTotal };
    }
  }
  return { price, total, unavailable, substitute, cheaper, qty, bulk };
}

export function basketTotal(c: Catalog, basket: BasketItem[], storeId: StoreId) {
  let total = 0;
  let estimated = 0;
  let unavailable = 0;
  for (const it of basket) {
    if (it.pantry) continue;
    const p = priceItem(c, it, storeId);
    total += p.total;
    if (!p.price || p.price.status === 'estimate') estimated += p.total;
    if (p.unavailable) unavailable++;
  }
  return { total, estimated, verifiedShare: total ? 1 - estimated / total : 0, unavailable };
}

export interface Comparison {
  perStore: { storeId: StoreId; total: number; estimatedShare: number; storeSpecific: number }[];
  cheapest: StoreId | null;
  split: { total: number; stores: StoreId[]; assignment: Record<string, StoreId>; travel: number } | null;
}

/**
 * Compare a basket across stores. A store total only uses that store's prices,
 * falling back to the (identical) national estimate where unknown.
 * The split basket only moves items for which a store-specific price exists.
 */
export function compareBasket(c: Catalog, all: BasketItem[], travelCost: number): Comparison {
  const basket = all.filter((i) => !i.pantry);
  const perStore = c.stores.map((s) => {
    let total = 0;
    let est = 0;
    let storeSpecific = 0;
    for (const it of basket) {
      const p = priceItem(c, it, s.id);
      total += p.total;
      if (!p.price || p.price.status === 'estimate') est += p.total;
      if (p.price && !p.price.fallback) storeSpecific++;
    }
    return { storeId: s.id, total, estimatedShare: total ? est / total : 1, storeSpecific };
  });
  const withData = perStore.filter((p) => p.storeSpecific > 0);
  const cheapest = withData.length ? [...withData].sort((a, b) => a.total - b.total)[0].storeId : null;

  let split: Comparison['split'] = null;
  if (withData.length > 1 && cheapest) {
    const assignment: Record<string, StoreId> = {};
    let total = 0;
    for (const it of basket) {
      let best = { store: cheapest, total: priceItem(c, it, cheapest).total };
      for (const s of c.stores) {
        const p = priceItem(c, it, s.id);
        if (p.price && !p.price.fallback && p.total < best.total - 0.001) best = { store: s.id, total: p.total };
      }
      assignment[it.id] = best.store;
      total += best.total;
    }
    const stores = [...new Set(Object.values(assignment))];
    const travel = Math.max(0, stores.length - 1) * travelCost;
    split = { total: total + travel, stores, assignment, travel };
  }
  return { perStore, cheapest, split };
}
