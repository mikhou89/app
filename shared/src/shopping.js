// Shopping list = f(plan, user edits, price book, store mode).
// The list is *derived* from the plan every time, so it updates automatically
// when meals change; user edits (checked / qty / removed / store / product)
// are kept per ingredient id and re-applied.

import { INGREDIENT_BY_ID, CATEGORIES } from './ingredients.js';
import { MEAL_SLOTS, PANTRY, getRecipe, DEFAULT_PREFS, planCost, cheaperAlternatives } from './planner.js';
import { bestOffer, optimiseBasket, RETAILER_IDS } from './pricing.js';
import { round3 } from './units.js';

/** Sum ingredient quantities across the plan. */
export function aggregatePlan(plan, prefs) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const need = {};
  if (!plan) return need;
  plan.days.forEach((day) => {
    for (const slot of MEAL_SLOTS) {
      const m = day.meals[slot];
      if (!m) continue;
      const r = getRecipe(m.recipeId, p);
      if (!r) continue;
      for (const [id, q] of r.ing) {
        need[id] ??= { qty: 0, recipes: new Set() };
        need[id].qty += q * plan.factor;
        need[id].recipes.add(r.id);
      }
    }
  });
  return need;
}

/**
 * @param mode 'carrefour' | 'mg' | 'aziza' | 'compare' (= optimised across allowed stores)
 * @param edits { [key]: { checked, qty, removed, store, offerKey } }
 * @param manual [{ key, ingredientId?, name?, qty, unit, cat }]
 */
export function buildShoppingList({ plan, prefs, priceBook = {}, mode = 'compare', edits = {}, manual = [] }) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const allowed = p.stores?.length ? p.stores : RETAILER_IDS;
  const need = aggregatePlan(plan, p);
  const raw = Object.entries(need).map(([id, v]) => ({ key: id, ingredientId: id, qty: round3(v.qty), recipes: [...v.recipes], manual: false }));
  for (const m of manual) {
    const existing = m.ingredientId && raw.find((r) => r.ingredientId === m.ingredientId && !r.manual);
    if (existing) { existing.qty = round3(existing.qty + m.qty); existing.extra = (existing.extra || 0) + m.qty; continue; }
    raw.push({ key: m.key, ingredientId: m.ingredientId || null, name: m.name, qty: m.qty, unit: m.unit, cat: m.cat, recipes: [], manual: true });
  }

  // Optimised store choice per item (only used in compare mode)
  const optimisable = raw.filter((r) => r.ingredientId && !edits[r.key]?.removed).map((r) => ({ id: r.ingredientId, qty: edits[r.key]?.qty ?? r.qty }));
  const opt = mode === 'compare' ? optimiseBasket(optimisable, priceBook, allowed, { storePenalty: p.storePenalty }) : null;

  const items = raw.map((r) => {
    const e = edits[r.key] || {};
    const ing = r.ingredientId ? INGREDIENT_BY_ID[r.ingredientId] : null;
    const qty = e.qty ?? r.qty;
    const unit = ing?.unit || r.unit || 'pc';
    const cat = ing?.cat || r.cat || 'autres';
    let pick = null;
    if (ing) {
      if (e.offerKey) {
        const o = (priceBook[r.ingredientId] || []).find((x) => x.key === e.offerKey);
        if (o) pick = bestOffer(r.ingredientId, qty, { [r.ingredientId]: [o] }, null);
      }
      if (!pick) {
        const stores = e.store ? [e.store] : mode === 'compare' ? null : [mode];
        pick = stores ? bestOffer(r.ingredientId, qty, priceBook, stores) : opt?.best?.picks?.[r.ingredientId] || null;
      }
    }
    let line;
    if (pick) {
      line = { source: 'verified', retailer: pick.offer.retailer, offer: pick.offer, packs: pick.packs, subtotal: pick.cost, leftover: pick.leftover };
    } else if (ing?.est != null) {
      const packQty = Math.max(ing.pack, Math.ceil(qty / ing.pack - 1e-9) * ing.pack);
      line = { source: 'estimate', retailer: null, plannedStore: e.store || (mode === 'compare' ? null : mode), subtotal: round3(packQty * ing.est), estPacks: Math.ceil(qty / ing.pack - 1e-9) || 1 };
    } else {
      line = { source: 'unavailable', retailer: null, plannedStore: e.store || null, subtotal: 0 };
    }
    return {
      ...r, qty, unit, cat, ing,
      checked: !!e.checked, removed: !!e.removed, pantry: ing ? PANTRY.has(ing.id) && !r.manual : false,
      // Spices & staples default to "already at home"; the user can untick.
      haveIt: ing && PANTRY.has(ing.id) && !r.manual ? (e.haveIt ?? true) : !!e.haveIt,
      ...line,
    };
  });

  const visible = items.filter((i) => !i.removed);
  const counted = visible.filter((i) => !i.haveIt);
  const sum = (arr) => round3(arr.reduce((s, i) => s + (i.subtotal || 0), 0));
  const totals = {
    total: sum(counted),
    verified: sum(counted.filter((i) => i.source === 'verified')),
    estimated: sum(counted.filter((i) => i.source === 'estimate')),
    unavailableCount: counted.filter((i) => i.source === 'unavailable').length,
    checked: sum(counted.filter((i) => i.checked)),
    byRetailer: Object.fromEntries(RETAILER_IDS.map((rid) => [rid, sum(counted.filter((i) => i.source === 'verified' && i.retailer === rid))])),
  };
  const groups = CATEGORIES.map((c) => ({ ...c, items: visible.filter((i) => i.cat === c.id) })).filter((g) => g.items.length);
  return { items, groups, totals, optimisation: opt };
}

/**
 * Swap expensive meals for cheaper ones until the *basket* (what you actually
 * pay at the till, whole packs included) fits the budget.
 * Returns { plan, basket, swaps, fits }.
 */
export function fitPlanToBudget(plan, prefs, priceBook = {}, { mode = 'compare', edits = {}, manual = [], maxSwaps = 30 } = {}) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  let cur = plan;
  const swaps = [];
  let basket = buildShoppingList({ plan: cur, prefs: p, priceBook, mode, edits, manual }).totals.total;
  for (let i = 0; i < maxSwaps && basket > p.budget; i++) {
    const meals = planCost(cur, p, priceBook).perMeal.filter((m) => !cur.days[m.day].meals[m.slot].locked).sort((a, b) => b.cost - a.cost);
    let improved = false;
    for (const m of meals.slice(0, 8)) {
      for (const alt of cheaperAlternatives(cur, m.day, m.slot, p, priceBook, 3)) {
        const days = cur.days.map((d, k) => (k === m.day ? { meals: { ...d.meals, [m.slot]: { recipeId: alt.recipe.id } } } : d));
        const next = { ...cur, days };
        const nb = buildShoppingList({ plan: next, prefs: p, priceBook, mode, edits, manual }).totals.total;
        if (nb < basket - 0.05) { swaps.push({ day: m.day, slot: m.slot, from: m.recipeId, to: alt.recipe.id, saving: round3(basket - nb) }); cur = next; basket = nb; improved = true; break; }
      }
      if (improved) break;
    }
    if (!improved) break;
  }
  return { plan: cur, basket, swaps, fits: basket <= p.budget };
}
