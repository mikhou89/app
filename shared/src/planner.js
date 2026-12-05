// Weekly meal-planning engine (deterministic, runs on device and on server).
// The server may additionally ask Claude to pick/reorder recipes (see
// server/src/ai.js); the result is always validated against these same rules.

import { INGREDIENT_BY_ID, RESTRICTION_GROUPS } from './ingredients.js';
import { RECIPES, RECIPE_BY_ID } from './recipes.js';
import { recipeCost } from './pricing.js';
import { round3 } from './units.js';

export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];
export const DAYS = 7;
export const PANTRY = new Set(['sel', 'poivre', 'cumin', 'carvi', 'tabel', 'paprika', 'curcuma', 'sucre']);
/** Ingredients that can silently be dropped when the user doesn't eat them. */
const OPTIONAL = new Set([...PANTRY, 'harissa', 'piment', 'persil', 'coriandre', 'menthe', 'capres', 'olives', 'citron']);

export const DEFAULT_PREFS = {
  adults: 2,
  children: 0,
  days: 7,
  slots: ['breakfast', 'lunch', 'dinner'],
  budget: 150,
  equipment: ['gas', 'oven'],
  cuisines: ['tunisian', 'mediterranean'],
  diet: 'omnivore', // omnivore | vegetarian | vegan | pescatarian
  restrictions: [], // ids from RESTRICTION_GROUPS
  dislikes: [], // ingredient ids
  likes: [], // ingredient ids
  stores: ['carrefour', 'mg', 'aziza'],
  storePenalty: 1.5,
  lang: 'fr',
};

/** Portion factor relative to the 4-serving base recipes (children ≈ 0.6). */
export function servingsFactor(prefs) {
  const eaters = Math.max(1, (prefs.adults || 0) + 0.6 * (prefs.children || 0));
  return eaters / 4;
}

function bannedIngredient(ing, prefs) {
  const tags = ing.tags || [];
  if (prefs.diet === 'vegetarian' && (tags.includes('meat') || tags.includes('fish'))) return true;
  if (prefs.diet === 'pescatarian' && tags.includes('meat')) return true;
  if (prefs.diet === 'vegan' && ['meat', 'fish', 'dairy', 'egg', 'animal'].some((t) => tags.includes(t))) return true;
  for (const gid of prefs.restrictions || []) {
    const g = RESTRICTION_GROUPS.find((x) => x.id === gid);
    if (!g) continue;
    if (g.tags && g.tags.some((t) => tags.includes(t))) return true;
    if (g.ingredients && g.ingredients.includes(ing.id)) return true;
  }
  return (prefs.dislikes || []).includes(ing.id);
}

/**
 * Adapt a recipe to the household: returns a copy without optional
 * ingredients the user excludes, or null if a core ingredient is excluded or
 * the kitchen lacks the equipment.
 */
export function adaptRecipe(recipe, prefs) {
  const eq = new Set(prefs.equipment || []);
  for (const e of recipe.equipment || []) {
    if (e === 'gas' && (eq.has('gas') || eq.has('electric'))) continue;
    if (!eq.has(e)) return null;
  }
  const ing = [];
  for (const [id, q] of recipe.ing) {
    const meta = INGREDIENT_BY_ID[id];
    if (meta && bannedIngredient(meta, prefs)) {
      if (OPTIONAL.has(id)) continue;
      return null;
    }
    ing.push([id, q]);
  }
  return { ...recipe, ing };
}

export function eligibleRecipes(prefs, slot) {
  return RECIPES.filter((r) => r.meal.includes(slot)).map((r) => adaptRecipe(r, prefs)).filter(Boolean);
}

/** Small deterministic PRNG so "regenerate" is reproducible per seed. */
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mainProtein(r) {
  for (const [id] of r.ing) {
    const t = INGREDIENT_BY_ID[id]?.tags || [];
    if (t.includes('fish')) return 'fish';
    if (t.includes('poultry')) return 'poultry';
    if (t.includes('red_meat')) return 'red_meat';
  }
  return r.ing.some(([id]) => id === 'oeuf') ? 'egg' : 'veg';
}

function preferenceScore(r, prefs) {
  let s = 0;
  if ((prefs.cuisines || []).includes(r.cuisine)) s += 3;
  if ((prefs.cuisines || []).includes('tunisian') && r.cuisine === 'tunisian') s += 1;
  for (const [id] of r.ing) if ((prefs.likes || []).includes(id)) s += 1.5;
  if (r.time > 90) s -= 1; // long recipes are fine occasionally
  return s;
}

/**
 * Build a weekly plan.
 * @returns {{ id, seed, createdAt, factor, days: Array<{ meals: Record<slot, {recipeId, locked?:boolean}> }> }}
 */
export function generatePlan(prefs, priceBook = {}, { seed = Date.now() % 1e9, previous = null } = {}) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const rand = rng(seed);
  const factor = servingsFactor(p);
  const days = Array.from({ length: p.days }, (_, d) => ({ meals: {} }));
  const usage = {};
  const costCache = {};
  const costOf = (r) => (costCache[r.id] ??= recipeCost(r, factor, priceBook, p.stores).total);

  for (const slot of MEAL_SLOTS) {
    if (!p.slots.includes(slot)) continue;
    const pool = eligibleRecipes(p, slot);
    if (!pool.length) continue;
    for (let d = 0; d < p.days; d++) {
      const prev = previous?.days?.[d]?.meals?.[slot];
      if (prev?.locked && RECIPE_BY_ID[prev.recipeId]) { days[d].meals[slot] = { ...prev }; usage[prev.recipeId] = (usage[prev.recipeId] || 0) + 1; continue; }
      const yesterday = days[d - 1]?.meals?.[slot]?.recipeId;
      const sameDayOther = Object.values(days[d].meals).map((m) => m.recipeId);
      const scored = pool.map((r) => {
        let s = preferenceScore(r, p) + rand() * 2.5;
        const n = usage[r.id] || 0;
        const maxRepeat = slot === 'breakfast' || slot === 'snack' ? 3 : 1;
        if (n >= maxRepeat) s -= 8 * n; else s -= 2 * n;
        if (r.id === yesterday) s -= 10;
        if (sameDayOther.includes(r.id)) s -= 10;
        const prot = mainProtein(r);
        if (yesterday && RECIPE_BY_ID[yesterday] && mainProtein(RECIPE_BY_ID[yesterday]) === prot && prot !== 'veg') s -= 1.5;
        if (sameDayOther.some((id) => mainProtein(RECIPE_BY_ID[id]) === prot && prot !== 'veg' && prot !== 'egg')) s -= 2;
        // Budget pressure: cost per day share
        const dailyBudget = p.budget / Math.max(1, p.days);
        const share = costOf(r) / dailyBudget;
        s -= share * (slot === 'snack' ? 4 : 2.5);
        return { r, s };
      }).sort((a, b) => b.s - a.s);
      const pick = scored[0].r;
      usage[pick.id] = (usage[pick.id] || 0) + 1;
      days[d].meals[slot] = { recipeId: pick.id };
    }
  }

  const plan = { id: `plan_${seed}`, seed, createdAt: new Date().toISOString(), factor, days };
  return fitBudget(plan, p, priceBook);
}

export function planCost(plan, prefs, priceBook = {}) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  let total = 0, verified = 0, estimated = 0, meals = 0;
  const perMeal = [];
  plan.days.forEach((day, d) => {
    for (const slot of MEAL_SLOTS) {
      const m = day.meals[slot];
      if (!m) continue;
      const r = getRecipe(m.recipeId, p);
      if (!r) continue;
      const c = recipeCost(r, plan.factor, priceBook, p.stores);
      total += c.total; verified += c.verified; estimated += c.estimated; meals++;
      perMeal.push({ day: d, slot, recipeId: r.id, cost: c.total, allVerified: c.allVerified });
    }
  });
  return { total: round3(total), verified: round3(verified), estimated: round3(estimated), meals, perMeal };
}

/** Swap the most expensive unlocked meals for cheaper eligible ones until within budget. */
export function fitBudget(plan, prefs, priceBook) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  for (let iter = 0; iter < 40; iter++) {
    const pc = planCost(plan, p, priceBook);
    if (pc.total <= p.budget) break;
    const candidates = pc.perMeal.filter((m) => !plan.days[m.day].meals[m.slot].locked).sort((a, b) => b.cost - a.cost);
    let swapped = false;
    for (const m of candidates) {
      const alt = cheaperAlternatives(plan, m.day, m.slot, p, priceBook, 1)[0];
      if (alt && alt.cost < m.cost - 0.05) {
        plan.days[m.day].meals[m.slot] = { recipeId: alt.recipe.id };
        swapped = true;
        break;
      }
    }
    if (!swapped) break;
  }
  return plan;
}

function usageCount(plan, recipeId) {
  let n = 0;
  for (const d of plan.days) for (const s of MEAL_SLOTS) if (d.meals[s]?.recipeId === recipeId) n++;
  return n;
}

/** Cheaper recipes for a slot, best first (used for budget repair & suggestions). */
export function cheaperAlternatives(plan, day, slot, prefs, priceBook, limit = 3) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const current = plan.days[day].meals[slot];
  const curR = current && getRecipe(current.recipeId, p);
  const curCost = curR ? recipeCost(curR, plan.factor, priceBook, p.stores).total : Infinity;
  const maxRepeat = slot === 'breakfast' || slot === 'snack' ? 3 : 2;
  return eligibleRecipes(p, slot)
    .filter((r) => r.id !== current?.recipeId && usageCount(plan, r.id) < maxRepeat)
    .map((r) => ({ recipe: r, cost: recipeCost(r, plan.factor, priceBook, p.stores).total }))
    .filter((x) => x.cost < curCost)
    .sort((a, b) => a.cost - b.cost - (preferenceScore(b.recipe, p) - preferenceScore(a.recipe, p)) * 0.3)
    .slice(0, limit)
    .map((x) => ({ ...x, saving: round3(curCost - x.cost) }));
}

/** Replace one meal (regenerate button). Returns a new plan object. */
export function regenerateMeal(plan, day, slot, prefs, priceBook, seed = Date.now()) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const rand = rng(seed);
  const current = plan.days[day].meals[slot]?.recipeId;
  const pool = eligibleRecipes(p, slot).filter((r) => r.id !== current);
  if (!pool.length) return plan;
  const scored = pool.map((r) => ({ r, s: preferenceScore(r, p) + rand() * 4 - usageCount(plan, r.id) * 3 })).sort((a, b) => b.s - a.s);
  return setMeal(plan, day, slot, scored[0].r.id);
}

export function setMeal(plan, day, slot, recipeId) {
  const days = plan.days.map((d, i) => (i === day ? { meals: { ...d.meals, [slot]: recipeId ? { recipeId } : undefined } } : d));
  if (!recipeId) delete days[day].meals[slot];
  return { ...plan, days };
}

export function toggleLock(plan, day, slot) {
  const m = plan.days[day].meals[slot];
  if (!m) return plan;
  const days = plan.days.map((d, i) => (i === day ? { meals: { ...d.meals, [slot]: { ...m, locked: !m.locked } } } : d));
  return { ...plan, days };
}

/** Resolve a recipe id, including AI-generated custom recipes stored in prefs. */
export function getRecipe(id, prefs) {
  const base = RECIPE_BY_ID[id] || prefs?.customRecipes?.find?.((r) => r.id === id);
  if (!base) return null;
  return adaptRecipe(base, { ...DEFAULT_PREFS, ...prefs }) || base;
}
