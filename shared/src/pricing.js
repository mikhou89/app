// Price comparison & basket optimisation.
//
// An Offer is a VERIFIED supermarket product as returned by the server:
// { key, retailer, name, image, price, size:{value,unit}, unitPrice, url,
//   promo:{oldPrice,label}|null, verifiedAt, available, matchScore }
// Nothing in this module invents prices: when no offer exists the caller gets
// { source:'estimate' } built from the ingredient's indicative estimate, or
// { source:'unavailable' } when even that is missing.

import { INGREDIENT_BY_ID } from './ingredients.js';
import { round3 } from './units.js';

export const RETAILERS = [
  { id: 'carrefour', name: 'Carrefour', color: '#1E5BC6', accent: '#E1251B' },
  { id: 'mg', name: 'MG', color: '#D71920', accent: '#FFC20E' },
  { id: 'aziza', name: 'Aziza', color: '#F07D00', accent: '#2E9E44' },
];
export const RETAILER_IDS = RETAILERS.map((r) => r.id);

/** Offers older than this are flagged "à re-vérifier" in the UI. */
export const STALE_AFTER_HOURS = 48;

export function isStale(offer, now = Date.now()) {
  if (!offer?.verifiedAt) return true;
  return now - new Date(offer.verifiedAt).getTime() > STALE_AFTER_HOURS * 3600e3;
}

/** Cost of buying `qty` (ingredient unit) using a given offer: whole packs only. */
export function packCost(qty, offer) {
  if (!offer || !offer.available || offer.price == null || !offer.size?.value) return null;
  if (offer.byWeight && offer.unitPrice != null) {
    // Sold loose (vrac / au kg): you pay what you weigh, rounded to 100 g.
    const bought = Math.max(0.1, Math.ceil(qty * 10 - 1e-9) / 10);
    return { packs: 1, cost: round3(bought * offer.unitPrice), bought: round3(bought), leftover: round3(bought - qty), byWeight: true };
  }
  const packs = Math.max(1, Math.ceil(qty / offer.size.value - 1e-9));
  const bought = packs * offer.size.value;
  return { packs, cost: round3(packs * offer.price), bought: round3(bought), leftover: round3(bought - qty) };
}

function usableOffers(ingredientId, priceBook, stores) {
  const ing = INGREDIENT_BY_ID[ingredientId];
  const offers = priceBook?.[ingredientId] || [];
  return offers.filter((o) => o.available && o.price != null && o.size?.unit === (ing?.unit ?? o.size?.unit) && (!stores || stores.includes(o.retailer)));
}

/**
 * Best offer for an ingredient & quantity among `stores` (pack-aware: a 5 L
 * bottle may be cheaper per litre but cost more if you only need 0.5 L).
 */
export function bestOffer(ingredientId, qty, priceBook, stores) {
  let best = null;
  for (const o of usableOffers(ingredientId, priceBook, stores)) {
    const pc = packCost(qty, o);
    if (!pc) continue;
    if (!best || pc.cost < best.cost - 1e-9 || (Math.abs(pc.cost - best.cost) < 1e-9 && o.unitPrice < best.offer.unitPrice)) {
      best = { offer: o, ...pc };
    }
  }
  return best;
}

/** Per-retailer comparison rows for one ingredient (for the compare sheet). */
export function compareIngredient(ingredientId, qty, priceBook) {
  const rows = RETAILERS.map((r) => {
    const b = bestOffer(ingredientId, qty, priceBook, [r.id]);
    return { retailer: r.id, best: b };
  });
  const priced = rows.filter((r) => r.best);
  const cheapest = priced.reduce((m, r) => (!m || r.best.cost < m.best.cost ? r : m), null);
  return {
    rows: rows.map((r) => ({ ...r, diff: r.best && cheapest ? round3(r.best.cost - cheapest.best.cost) : null, cheapest: r === cheapest })),
    cheapest: cheapest?.retailer ?? null,
  };
}

/**
 * Consumption cost of an ingredient in a recipe: qty × unit price (the rest of
 * the pack stays in the cupboard). Verified price if any store has it, else
 * the indicative estimate.
 */
export function consumptionCost(ingredientId, qty, priceBook, stores) {
  const offers = usableOffers(ingredientId, priceBook, stores);
  if (offers.length) {
    const o = offers.reduce((m, x) => (x.unitPrice < m.unitPrice ? x : m));
    return { cost: round3(qty * o.unitPrice), source: 'verified', retailer: o.retailer };
  }
  const ing = INGREDIENT_BY_ID[ingredientId];
  if (ing?.est != null) return { cost: round3(qty * ing.est), source: 'estimate' };
  return { cost: 0, source: 'unavailable' };
}

export function recipeCost(recipe, factor, priceBook, stores) {
  let total = 0, verified = 0, estimated = 0, unavailable = 0;
  const lines = recipe.ing.map(([id, q]) => {
    const qty = q * factor;
    const c = consumptionCost(id, qty, priceBook, stores);
    total += c.cost;
    if (c.source === 'verified') verified += c.cost; else if (c.source === 'estimate') estimated += c.cost; else unavailable++;
    return { id, qty, ...c };
  });
  return { total: round3(total), verified: round3(verified), estimated: round3(estimated), unavailable, lines, allVerified: estimated === 0 && unavailable === 0 };
}

/**
 * Basket optimiser. items: [{ id, qty }] (ingredient ids).
 * Evaluates every non-empty subset of `stores` (2^3-1 = 7 with three chains)
 * and, inside a subset, buys each item where its pack-aware cost is lowest.
 * Ranking: more items covered by verified prices first, then lowest total
 * including a per-extra-store penalty (travel/time), so we don't send people
 * to three shops to save 200 millimes.
 */
export function optimiseBasket(items, priceBook, stores = RETAILER_IDS, { storePenalty = 0 } = {}) {
  const subsets = [];
  for (let mask = 1; mask < 1 << stores.length; mask++) subsets.push(stores.filter((_, i) => mask & (1 << i)));
  const evaluate = (subset) => {
    let total = 0; let covered = 0; const picks = {}; const used = new Set();
    for (const it of items) {
      const b = bestOffer(it.id, it.qty, priceBook, subset);
      if (b) { total += b.cost; covered++; picks[it.id] = b; used.add(b.offer.retailer); }
    }
    return { stores: subset, usedStores: [...used], total: round3(total), covered, picks, score: total + storePenalty * Math.max(0, used.size - 1) };
  };
  const results = subsets.map(evaluate).sort((a, b) => b.covered - a.covered || a.score - b.score);
  const best = results[0];
  const singles = results.filter((r) => r.stores.length === 1).sort((a, b) => b.covered - a.covered || a.total - b.total);
  // Savings vs one-stop shopping: take the single store covering the most
  // items (cheapest on ties) and compare, on exactly those items, its cost
  // with the cost of the optimised split.
  const bestSingle = singles[0] || null;
  let savings = null;
  if (best && bestSingle && bestSingle.covered > 0) {
    const ids = Object.keys(bestSingle.picks);
    const optimisedSame = ids.reduce((sum, id) => sum + (best.picks[id]?.cost ?? bestSingle.picks[id].cost), 0);
    savings = round3(Math.max(0, bestSingle.total - optimisedSame));
  }
  return { best, singles, all: results, savings, bestSingle };
}
