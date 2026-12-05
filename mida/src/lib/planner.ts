import type { Catalog } from './catalog';
import { nutritionPerServing, recipeAllowed, recipeCost } from './recipes';
import type { MealPlan, MealType, PlanSlot, Profile, Recipe, StoreId } from './types';
import { uid } from './format';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PlanContext {
  catalog: Catalog;
  profile: Profile;
  storeId: StoreId;
  seed?: number;
  locked?: PlanSlot[];
}

interface Info {
  r: Recipe;
  costPerServing: number;
  kcal: number;
  protein: number;
}

export function candidateInfo(ctx: PlanContext): Info[] {
  const { catalog: c, profile: p, storeId } = ctx;
  return c.recipes
    .filter((r) => recipeAllowed(c, r, p))
    .map((r) => {
      const n = nutritionPerServing(c, r);
      return { r, costPerServing: recipeCost(c, r, storeId).perServing, kcal: n.kcal, protein: n.protein };
    });
}

function score(i: Info, p: Profile, meal: MealType, targetPerServing: number, used: Map<string, number>, rand: () => number) {
  let s = 0;
  const t = i.r.tags;
  if (p.goal === 'weightloss') s += (t.includes('weightloss') ? 3 : 0) + (i.kcal < 450 ? 2 : i.kcal > 700 ? -3 : 0);
  if (p.goal === 'bodybuilding') s += (t.includes('bodybuilding') ? 3 : 0) + (i.protein >= 30 ? 2 : i.protein < 15 ? -2 : 0);
  if (p.goal === 'budget') s += (t.includes('budget') ? 3 : 0) - (i.costPerServing / Math.max(0.5, targetPerServing)) * 2;
  if (p.goal === 'family') s += t.includes('family') ? 3 : 0;
  if (p.goal === 'balanced') s += t.includes('healthy') ? 2 : 0;
  if (i.r.time > p.maxTime) s -= 4;
  const ratio = i.costPerServing / Math.max(0.3, targetPerServing);
  if (ratio > 1) s -= (ratio - 1) * 4;
  s -= (used.get(i.r.id) || 0) * 6;
  if (meal === 'breakfast' && i.r.meals.length === 1) s += 1; // prefer true breakfast recipes
  return s + rand() * 3;
}

export function planCost(c: Catalog, slots: PlanSlot[], storeId: StoreId) {
  let total = 0;
  let estimated = false;
  for (const s of slots) {
    const r = c.recipes.find((x) => x.id === s.recipeId);
    if (!r) continue;
    const cost = recipeCost(c, r, storeId, s.servings);
    total += cost.total;
    estimated ||= cost.estimated;
  }
  return { total, estimated };
}

/** Deterministic "AI" planner: constraint + scoring optimizer running fully on-device. */
export function generatePlan(ctx: PlanContext): MealPlan & { overBudget: boolean; total: number } {
  const { catalog: c, profile: p, storeId } = ctx;
  const rand = rng(ctx.seed ?? Date.now());
  const info = candidateInfo(ctx);
  const meals = p.mealsPerDay.length ? p.mealsPerDay : (['lunch', 'dinner'] as MealType[]);
  const slotsCount = 7 * meals.length;
  const target = p.weeklyBudget / Math.max(1, slotsCount * p.people);
  const used = new Map<string, number>();
  const slots: PlanSlot[] = [];
  const lockedKey = (d: number, m: MealType) => ctx.locked?.find((s) => s.day === d && s.meal === m);

  for (let day = 0; day < 7; day++) {
    for (const meal of meals) {
      const locked = lockedKey(day, meal);
      if (locked) {
        slots.push(locked);
        used.set(locked.recipeId, (used.get(locked.recipeId) || 0) + 1);
        continue;
      }
      let pool = info.filter((i) => i.r.meals.includes(meal) && i.r.time <= p.maxTime);
      if (!pool.length) pool = info.filter((i) => i.r.meals.includes(meal));
      if (!pool.length) continue;
      const prev = slots.find((s) => s.day === day - 1 && s.meal === meal)?.recipeId;
      const sameDay = new Set(slots.filter((s) => s.day === day).map((s) => s.recipeId));
      const ranked = pool
        .filter((i) => i.r.id !== prev && !sameDay.has(i.r.id))
        .map((i) => ({ i, s: score(i, p, meal, target, used, rand) }))
        .sort((a, b) => b.s - a.s);
      const pick = (ranked[0] || { i: pool[0] }).i;
      used.set(pick.r.id, (used.get(pick.r.id) || 0) + 1);
      slots.push({ day, meal, recipeId: pick.r.id, servings: p.people });
    }
  }

  // Budget repair: swap the most expensive unlocked slots for cheaper alternatives.
  let { total } = planCost(c, slots, storeId);
  for (let iter = 0; iter < 40 && total > p.weeklyBudget; iter++) {
    const costs = slots
      .map((s, idx) => ({ idx, s, cps: info.find((i) => i.r.id === s.recipeId)?.costPerServing ?? 0 }))
      .filter((x) => !lockedKey(x.s.day, x.s.meal))
      .sort((a, b) => b.cps - a.cps);
    let swapped = false;
    for (const top of costs) {
      const alt = info
        .filter((i) => i.r.meals.includes(top.s.meal) && i.costPerServing < top.cps * 0.9 && (used.get(i.r.id) || 0) < 3)
        .sort((a, b) => a.costPerServing - b.costPerServing)[0];
      if (alt) {
        used.set(top.s.recipeId, (used.get(top.s.recipeId) || 1) - 1);
        used.set(alt.r.id, (used.get(alt.r.id) || 0) + 1);
        slots[top.idx] = { ...top.s, recipeId: alt.r.id };
        swapped = true;
        break;
      }
    }
    if (!swapped) break;
    total = planCost(c, slots, storeId).total;
  }

  return {
    id: uid('plan'),
    createdAt: new Date().toISOString(),
    engine: 'local',
    slots,
    total,
    overBudget: total > p.weeklyBudget,
  };
}

/** Suggest replacements for a slot (same meal type, allowed, ranked). */
export function replacements(ctx: PlanContext, slot: PlanSlot, limit = 8) {
  const info = candidateInfo(ctx);
  return info
    .filter((i) => i.r.meals.includes(slot.meal) && i.r.id !== slot.recipeId)
    .sort((a, b) => a.costPerServing - b.costPerServing)
    .slice(0, limit);
}
