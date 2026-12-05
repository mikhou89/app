import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTndPrice, parseSize, unitPrice, matchScore, MATCH_THRESHOLD,
  generatePlan, planCost, buildShoppingList, optimiseBasket, packCost, adaptRecipe,
  RECIPES, INGREDIENT_BY_ID, DEFAULT_PREFS, regenerateMeal, MEAL_SLOTS,
} from '../src/index.js';

test('parseTndPrice handles Tunisian formats', () => {
  assert.equal(parseTndPrice('2,450 DT'), 2.45);
  assert.equal(parseTndPrice('2.450 TND'), 2.45);
  assert.equal(parseTndPrice('1 250,000 DT'), 1250);
  assert.equal(parseTndPrice('2DT450'), 2.45);
  assert.equal(parseTndPrice('950 mil'), 0.95);
  assert.equal(parseTndPrice('12,9 د.ت'), 12.9);
  assert.equal(parseTndPrice(''), null);
  assert.equal(parseTndPrice('Prix indisponible'), null);
});

test('parseSize normalises units and multipacks', () => {
  assert.deepEqual(parseSize('Lait Délice 1L'), { value: 1, unit: 'l' });
  assert.deepEqual(parseSize('Pâtes Warda 500g'), { value: 0.5, unit: 'kg' });
  assert.deepEqual(parseSize('Eau Safia 6x1,5L'), { value: 9, unit: 'l', count: 6 });
  assert.deepEqual(parseSize('Thon 3 x 160 g'), { value: 0.48, unit: 'kg', count: 3 });
  assert.deepEqual(parseSize('Harissa 380gr'), { value: 0.38, unit: 'kg' });
  assert.deepEqual(parseSize('Oeufs x30'), { value: 30, unit: 'pc' });
  assert.equal(parseSize('Banane'), null);
  assert.equal(unitPrice(2.45, { value: 0.5, unit: 'kg' }), 4.9);
});

test('matching rejects processed look-alikes', () => {
  assert.ok(matchScore('tomate', 'Tomate ronde vrac 1kg') >= MATCH_THRESHOLD);
  assert.ok(matchScore('tomate', 'Double concentré de tomate 400g') < MATCH_THRESHOLD);
  assert.ok(matchScore('concentre_tomate', 'Double concentré de tomate SICAM 400g') >= MATCH_THRESHOLD);
  assert.ok(matchScore('lait', 'Lait demi écrémé 1L') >= MATCH_THRESHOLD);
  assert.ok(matchScore('lait', 'Lait corps hydratant 250ml') < MATCH_THRESHOLD);
  assert.ok(matchScore('huile', 'Huile d\'olive extra vierge 1L') < MATCH_THRESHOLD);
});

test('every recipe references known ingredients', () => {
  for (const r of RECIPES) for (const [id, q] of r.ing) {
    assert.ok(INGREDIENT_BY_ID[id], `${r.id} -> ${id}`);
    assert.ok(q > 0);
  }
  for (const r of RECIPES) assert.equal(r.steps.fr.length, r.steps.ar.length, r.id);
});

test('pack-aware costing', () => {
  const o = { available: true, price: 3, size: { value: 0.5, unit: 'kg' } };
  assert.deepEqual(packCost(0.6, o), { packs: 2, cost: 6, bought: 1, leftover: 0.4 });
});

const offer = (retailer, ing, price, value, unit, extra = {}) => ({ key: `${retailer}:${ing}:${value}`, retailer, name: ing, price, size: { value, unit }, unitPrice: price / value, available: true, verifiedAt: new Date().toISOString(), ...extra });

test('optimiser respects package sizes and coverage', () => {
  const book = {
    huile: [offer('carrefour', 'huile', 5.2, 1, 'l'), offer('mg', 'huile', 22, 5, 'l')], // MG cheaper per L but 5 L
    tomate: [offer('aziza', 'tomate', 2.1, 1, 'kg'), offer('mg', 'tomate', 2.4, 1, 'kg')],
  };
  const r = optimiseBasket([{ id: 'huile', qty: 0.5 }, { id: 'tomate', qty: 1 }], book, ['carrefour', 'mg', 'aziza']);
  assert.equal(r.best.picks.huile.offer.retailer, 'carrefour');
  assert.equal(r.best.picks.tomate.offer.retailer, 'aziza');
  assert.equal(r.best.covered, 2);
  // A store penalty makes a single-store basket win when savings are tiny
  const r2 = optimiseBasket([{ id: 'tomate', qty: 1 }, { id: 'huile', qty: 0.5 }], { tomate: book.tomate, huile: [offer('mg', 'huile', 5.3, 1, 'l'), offer('aziza', 'huile', 5.25, 1, 'l')] }, ['mg', 'aziza'], { storePenalty: 2 });
  assert.equal(r2.best.usedStores.length, 1);
});

test('planner honours diet, equipment, budget and slots', () => {
  const prefs = { ...DEFAULT_PREFS, diet: 'vegetarian', equipment: ['gas'], budget: 90, adults: 2 };
  const plan = generatePlan(prefs, {}, { seed: 42 });
  assert.equal(plan.days.length, 7);
  for (const d of plan.days) {
    for (const s of ['breakfast', 'lunch', 'dinner']) assert.ok(d.meals[s], `missing ${s}`);
    for (const s of MEAL_SLOTS) {
      if (!d.meals[s]) continue;
      const r = RECIPES.find((x) => x.id === d.meals[s].recipeId);
      assert.ok(!(r.equipment || []).includes('oven'), 'oven recipe chosen without oven');
      const a = adaptRecipe(r, prefs);
      for (const [id] of a.ing) assert.ok(!INGREDIENT_BY_ID[id].tags.includes('meat') && !INGREDIENT_BY_ID[id].tags.includes('fish'), `${r.id} has ${id}`);
    }
  }
  const cost = planCost(plan, prefs, {});
  assert.ok(cost.total > 0);
  assert.equal(cost.verified, 0, 'no verified prices without offers');
});

test('budget repair lowers cost', () => {
  const rich = generatePlan({ ...DEFAULT_PREFS, budget: 10000, adults: 4 }, {}, { seed: 7 });
  const tight = generatePlan({ ...DEFAULT_PREFS, budget: 120, adults: 4 }, {}, { seed: 7 });
  assert.ok(planCost(tight, { ...DEFAULT_PREFS, adults: 4 }).total <= planCost(rich, { ...DEFAULT_PREFS, adults: 4 }).total);
});

test('regenerate keeps other meals and changes the target', () => {
  const plan = generatePlan(DEFAULT_PREFS, {}, { seed: 1 });
  const next = regenerateMeal(plan, 2, 'dinner', DEFAULT_PREFS, {}, 99);
  assert.notEqual(next.days[2].meals.dinner.recipeId, plan.days[2].meals.dinner.recipeId);
  assert.equal(next.days[3].meals.dinner.recipeId, plan.days[3].meals.dinner.recipeId);
});

test('shopping list separates verified from estimated', () => {
  const plan = generatePlan(DEFAULT_PREFS, {}, { seed: 3 });
  const book = { tomate: [offer('mg', 'tomate', 2.2, 1, 'kg')] };
  const list = buildShoppingList({ plan, prefs: DEFAULT_PREFS, priceBook: book, mode: 'compare', manual: [{ key: 'm1', ingredientId: 'javel', qty: 1 }] });
  const tom = list.items.find((i) => i.ingredientId === 'tomate');
  if (tom) assert.equal(tom.source, 'verified');
  const others = list.items.filter((i) => i.ingredientId !== 'tomate');
  assert.ok(others.every((i) => i.source !== 'verified'));
  assert.ok(list.items.find((i) => i.ingredientId === 'javel'));
  assert.ok(Math.abs(list.totals.total - (list.totals.verified + list.totals.estimated)) < 0.01);
  // single-store mode never uses another retailer's price
  const carr = buildShoppingList({ plan, prefs: DEFAULT_PREFS, priceBook: book, mode: 'carrefour' });
  assert.ok(carr.items.every((i) => i.source !== 'verified'));
});
