import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog, ingredientPrice, productPrice } from '../src/lib/catalog';
import { buildShoppingList, aggregateNeeds, compareBasket, priceItem } from '../src/lib/basket';
import { generatePlan } from '../src/lib/planner';
import { nutritionPerServing, recipeAllowed } from '../src/lib/recipes';
import { parseReceiptText, receiptChecks, receiptHash } from '../src/lib/receipt';
import { parseCSV, validateImport } from '../src/lib/importer';
import { demoData } from '../src/lib/demo';
import { DEFAULT_PROFILE, initialState } from '../src/lib/state';
import { RECIPES } from '../src/data/recipes';
import { INGREDIENT_MAP } from '../src/data/ingredients';

const overlay = () => initialState().catalog;

test('every recipe ingredient exists, has photo, steps in both languages', () => {
  for (const r of RECIPES) {
    for (const i of r.ingredients) assert.ok(INGREDIENT_MAP[i.key], `${r.id}: ${i.key}`);
    assert.ok(r.image, `${r.id} image`);
    assert.equal(r.steps.fr.length, r.steps.ar.length, `${r.id} steps`);
    assert.ok(r.name.ar && r.name.fr);
  }
  const required = ['couscous-agneau', 'ojja-merguez', 'lablabi', 'kafteji', 'chakchouka', 'makrouna', 'rouz-jerbi', 'slata-mechouia', 'tajine-tunisien', 'mloukhiya', 'chorba-frik'];
  for (const id of required) assert.ok(RECIPES.find((r) => r.id === id), id);
});

test('without store data, prices are labelled national estimates, identical across stores', () => {
  const c = buildCatalog(overlay());
  const a = ingredientPrice(c, 'tomato', 'carrefour')!;
  const b = ingredientPrice(c, 'tomato', 'aziza')!;
  assert.equal(a.status, 'estimate');
  assert.equal(a.fallback, true);
  assert.equal(a.price, b.price);
  assert.equal(productPrice(c, 'p-tomato', 'mg'), null); // never invents a store price
});

test('verified store price wins, promotions applied, unavailable → alternative', () => {
  const o = overlay();
  o.products.push({ id: 'pasta-big', name: { fr: 'Pâtes 1kg', ar: '' }, category: 'grocery', size: 1000, unit: 'g', ingredientKey: 'pasta' });
  o.prices.push(
    { id: '1', productId: 'p-pasta', storeId: 'aziza', price: 1.2, available: true, status: 'verified', source: 'test', checkedAt: '2026-12-01' },
    { id: '2', productId: 'pasta-big', storeId: 'aziza', price: 2.0, available: true, status: 'verified', source: 'test', checkedAt: '2026-12-01' },
    { id: '3', productId: 'p-pasta', storeId: 'mg', price: 1.0, available: false, status: 'verified', source: 'test', checkedAt: '2026-12-01' },
  );
  o.promotions.push({ id: 'pr', productId: 'p-pasta', storeId: 'carrefour', originalPrice: 1.3, promoPrice: 0.9, endsAt: '2999-01-01', source: 'cat', verifiedAt: '2026-12-01' });
  const c = buildCatalog(o);
  const az = ingredientPrice(c, 'pasta', 'aziza')!;
  assert.equal(az.productId, 'pasta-big'); // cheaper per kg (2.0/kg vs 2.4/kg)
  assert.equal(ingredientPrice(c, 'pasta', 'carrefour')!.price, 0.9);
  const item = { id: 'x', productId: 'p-pasta', ingredientKey: 'pasta', qty: 1, checked: false, fromPlan: false, category: 'grocery' as const };
  const pm = priceItem(c, item, 'mg');
  assert.equal(pm.unavailable, true);
  assert.ok(pm.substitute);
});

test('planner respects diet and avoid lists and stays deterministic with seed', () => {
  const c = buildCatalog(overlay());
  const profile = { ...DEFAULT_PROFILE, diet: ['vegetarian' as const], avoid: ['egg'] };
  const p1 = generatePlan({ catalog: c, profile, storeId: 'carrefour', seed: 42 });
  const p2 = generatePlan({ catalog: c, profile, storeId: 'carrefour', seed: 42 });
  assert.deepEqual(p1.slots, p2.slots);
  assert.equal(p1.slots.length, 14);
  for (const s of p1.slots) {
    const r = c.recipes.find((x) => x.id === s.recipeId)!;
    assert.ok(recipeAllowed(c, r, profile), r.id);
  }
});

test('shopping list merges duplicate ingredients and rounds up packs', () => {
  const c = buildCatalog(overlay());
  const plan = generatePlan({ catalog: c, profile: DEFAULT_PROFILE, storeId: 'aziza', seed: 1 });
  const need = aggregateNeeds(c, plan);
  const list = buildShoppingList(c, plan, 'aziza');
  assert.equal(list.length, Object.keys(need).length);
  for (const it of list) {
    const ing = c.ingredients[it.ingredientKey!];
    assert.ok(it.qty * ing.ref.size >= it.needed! - 1e-6);
  }
});

test('basket comparison only uses store-specific prices for the split basket', () => {
  const c0 = buildCatalog(overlay());
  const plan = generatePlan({ catalog: c0, profile: DEFAULT_PROFILE, storeId: 'aziza', seed: 3 });
  const list = buildShoppingList(c0, plan, 'aziza');
  assert.equal(compareBasket(c0, list, 2).cheapest, null);
  const c = buildCatalog(overlay(), demoData());
  const cmp = compareBasket(c, list, 2);
  assert.ok(cmp.cheapest);
  assert.ok(cmp.split && cmp.split.total <= Math.min(...cmp.perStore.map((s) => s.total)) + cmp.split.travel + 1e-6);
});

test('nutrition is computed and plausible', () => {
  const c = buildCatalog(overlay());
  for (const r of c.recipes) {
    const n = nutritionPerServing(c, r);
    assert.ok(n.kcal > 80 && n.kcal < 1400, `${r.id} ${n.kcal}`);
  }
});

test('receipt parser extracts store, date, lines and total; duplicate detected', () => {
  const txt = `CARREFOUR LA MARSA\n12/11/2026 18:42\nPATES SPAGHETTI 500G   1,150\n2 X LAIT DEMI ECREME   2,700\nTOMATE KG   1,890\nTOTAL   5,740\nESPECES 10,000`;
  const r = parseReceiptText(txt);
  assert.equal(r.storeId, 'carrefour');
  assert.equal(r.date, '2026-11-12');
  assert.equal(r.total, 5.74);
  assert.equal(r.lines.length, 3);
  assert.equal(r.lines[1].qty, 2);
  const c = buildCatalog(overlay());
  const ck = receiptChecks(c, r, [receiptHash(r)]);
  assert.ok(ck.flags.includes('duplicate'));
  assert.ok(ck.blocking);
});

test('CSV import validates rows and requires sources', () => {
  const c = buildCatalog(overlay());
  const rows = parseCSV('product_id;store;price;status;source;checked_at\np-rice;aziza;4,200;verified;Relevé;2026-12-01\np-rice;aziza;4,2;verified;;2026-12-01\nnope;aziza;1;verified;x;2026-12-01\n');
  const res = validateImport(c, 'prices', rows);
  assert.equal(res.prices.length, 1);
  assert.equal(res.prices[0].price, 4.2);
  assert.equal(res.errors.length, 2);
});
