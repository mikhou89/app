import type { Catalog } from './catalog';
import { ingredientPrice } from './catalog';
import type { Ingredient, Nutrition, Profile, Recipe, StoreId } from './types';

export function ingredientGrams(ing: Ingredient, qty: number): number {
  return ing.unit === 'pc' ? qty * (ing.pieceGrams || 0) : qty;
}

/** Nutrition per serving, computed from the ingredient composition table. */
export function nutritionPerServing(c: Catalog, r: Recipe): Nutrition {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const ri of r.ingredients) {
    const ing = c.ingredients[ri.key];
    if (!ing) continue;
    const f = ing.unit === 'pc' ? ri.qty : ri.qty / 100;
    // frying oil: only ~30% is absorbed
    const absorb = ri.key === 'oil' && ri.qty >= 80 ? 0.3 : 1;
    t.kcal += ing.kcal * f * absorb;
    t.protein += ing.protein * f * absorb;
    t.carbs += ing.carbs * f * absorb;
    t.fat += ing.fat * f * absorb;
  }
  const s = r.servings || 1;
  return {
    kcal: Math.round(t.kcal / s),
    protein: Math.round(t.protein / s),
    carbs: Math.round(t.carbs / s),
    fat: Math.round(t.fat / s),
  };
}

export interface RecipeCostLine {
  key: string;
  qty: number;
  cost: number;
  estimate: boolean;
}

/** Cost of the quantities actually used (pro-rata of pack price) for `servings`. */
export function recipeCost(c: Catalog, r: Recipe, storeId: StoreId, servings = r.servings) {
  const k = servings / r.servings;
  const lines: RecipeCostLine[] = [];
  let total = 0;
  let estimated = false;
  for (const ri of r.ingredients) {
    const p = ingredientPrice(c, ri.key, storeId);
    const qty = ri.qty * k;
    if (!p) continue;
    const cost = (qty / p.packSize) * p.price;
    const est = p.status === 'estimate';
    estimated ||= est;
    lines.push({ key: ri.key, qty, cost, estimate: est });
    total += cost;
  }
  return { total, perServing: total / Math.max(1, servings), lines, estimated };
}

export function recipeAllowed(c: Catalog, r: Recipe, p: Profile): boolean {
  const flags = new Set(r.ingredients.flatMap((i) => c.ingredients[i.key]?.flags || []));
  if (p.diet.includes('vegetarian') && (flags.has('meat') || flags.has('fish'))) return false;
  if (p.diet.includes('no-fish') && flags.has('fish')) return false;
  if (p.diet.includes('gluten-free') && flags.has('gluten')) return false;
  if (p.diet.includes('lactose-free') && flags.has('dairy')) return false;
  if (p.diet.includes('no-egg') && flags.has('egg')) return false;
  if (r.ingredients.some((i) => p.avoid.includes(i.key))) return false;
  const cuisine = r.tags.includes('tunisian') ? 'tunisian' : 'international';
  if (p.cuisines.length && !p.cuisines.includes(cuisine)) return false;
  return true;
}

export function isVegetarian(c: Catalog, r: Recipe) {
  return !r.ingredients.some((i) => {
    const f = c.ingredients[i.key]?.flags || [];
    return f.includes('meat') || f.includes('fish');
  });
}
