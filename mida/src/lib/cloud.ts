'use client';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { getState, onSave, replaceState, setState, type AppState } from './state';
import type { MealPlan, PlanSlot, PricePoint, Product, Profile, Promotion, Receipt, Store, StoreId, Submission } from './types';

/**
 * Optional cloud backend. MIDA is local-first: with no env vars it works fully offline on the device.
 * With NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY set at build time it adds:
 *  - Supabase Auth (email + password), user data synced to `user_state` (RLS: owner only)
 *  - catalogue pulled from `stores`, `products`, `prices`, `promotions` (public read, admin write)
 *  - receipts & submissions sent for moderation
 *  - Claude meal planning through the `ai-meal-plan` Edge Function (API key stays server-side)
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
export const cloudEnabled = !!(URL && KEY && !URL.includes('YOUR-PROJECT'));

let client: SupabaseClient | null = null;
export function sb(): SupabaseClient | null {
  if (!cloudEnabled) return null;
  if (!client) client = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

export async function currentUser(): Promise<User | null> {
  const c = sb();
  if (!c) return null;
  const { data } = await c.auth.getUser();
  return data.user;
}

export async function isAdmin(): Promise<boolean> {
  const c = sb();
  const u = await currentUser();
  if (!c || !u) return false;
  const { data } = await c.from('profiles').select('role').eq('id', u.id).maybeSingle();
  return data?.role === 'admin';
}

type SyncedState = Pick<AppState, 'lang' | 'profile' | 'storeMode' | 'plan' | 'basket' | 'expenses' | 'favorites' | 'receipts' | 'submissions'>;
const pick = (s: AppState): SyncedState => ({
  lang: s.lang, profile: s.profile, storeMode: s.storeMode, plan: s.plan, basket: s.basket,
  expenses: s.expenses, favorites: s.favorites, receipts: s.receipts, submissions: s.submissions,
});

let pushTimer: ReturnType<typeof setTimeout> | undefined;
let unsub: (() => void) | undefined;

/** Pull remote user state (remote wins if newer), then push local changes (debounced). */
export async function startSync() {
  const c = sb();
  const u = await currentUser();
  if (!c || !u) return;
  const { data } = await c.from('user_state').select('data, updated_at').eq('user_id', u.id).maybeSingle();
  const local = getState();
  if (data?.data && (!local.lastSync || data.updated_at > local.lastSync)) {
    replaceState({ ...local, ...(data.data as SyncedState), onboarded: true, lastSync: data.updated_at });
  }
  unsub?.();
  unsub = onSave((s) => {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(async () => {
      const at = new Date().toISOString();
      const { error } = await c.from('user_state').upsert({ user_id: u.id, data: pick(s), updated_at: at });
      if (!error) setState({ lastSync: at });
    }, 1500);
  });
}

export function stopSync() {
  unsub?.();
  unsub = undefined;
}

/** Pull the shared catalogue (public read). Merged as an overlay over the bundled seed. */
export async function pullCatalog() {
  const c = sb();
  if (!c) return;
  const [st, pr, pp, pm] = await Promise.all([
    c.from('stores').select('*'),
    c.from('products').select('*').limit(5000),
    c.from('prices').select('*').limit(20000),
    c.from('promotions').select('*').gte('ends_at', new Date().toISOString().slice(0, 10)),
  ]);
  if (st.error || pr.error || pp.error || pm.error) return;
  const stores: Store[] = (st.data || []).map((r) => ({ id: r.id, name: r.name, short: r.short, color: r.color, active: r.active, website: r.website }));
  const products: Product[] = (pr.data || []).map((r) => ({
    id: r.id, barcode: r.barcode || undefined, name: { fr: r.name_fr, ar: r.name_ar || r.name_fr }, brand: r.brand || undefined,
    category: r.category, image: r.image_url || undefined, size: Number(r.size), unit: r.unit, ingredientKey: r.ingredient_key || undefined, bulk: r.bulk || undefined,
  }));
  const prices: PricePoint[] = (pp.data || []).map((r) => ({
    id: r.id, productId: r.product_id, storeId: r.store_id, price: Number(r.price), available: r.available,
    status: r.status, source: r.source, checkedAt: r.checked_at,
  }));
  const promotions: Promotion[] = (pm.data || []).map((r) => ({
    id: r.id, productId: r.product_id, storeId: r.store_id, originalPrice: Number(r.original_price), promoPrice: Number(r.promo_price),
    startsAt: r.starts_at || undefined, endsAt: r.ends_at, source: r.source, verifiedAt: r.verified_at,
  }));
  setState((s) => ({
    catalog: {
      ...s.catalog,
      stores: mergeById(s.catalog.stores, stores),
      products: mergeById(s.catalog.products, products),
      prices: mergeById(s.catalog.prices.filter((p) => p.status !== 'verified' || !prices.some((q) => q.productId === p.productId && q.storeId === p.storeId)), prices),
      promotions: mergeById(s.catalog.promotions, promotions),
    },
  }));
}

function mergeById<T extends { id: string }>(a: T[], b: T[]): T[] {
  const m = new Map(a.map((x) => [x.id, x]));
  b.forEach((x) => m.set(x.id, x));
  return [...m.values()];
}

export async function submitReceiptCloud(r: Receipt) {
  const c = sb();
  const u = await currentUser();
  if (!c || !u) return false;
  const { error } = await c.from('receipts').insert({
    id: r.id, user_id: u.id, hash: r.hash, store_id: r.storeId, purchase_date: r.date || null, total: r.total, lines: r.lines, flags: r.flags,
  });
  return !error;
}

export async function submitPriceCloud(s: Submission) {
  const c = sb();
  const u = await currentUser();
  if (!c || !u) return false;
  const { error } = await c.from('submissions').insert({
    id: s.id, user_id: u.id, barcode: s.barcode, name: s.name, brand: s.brand, store_id: s.storeId, price: s.price,
    size: s.size, unit: s.unit, ingredient_key: s.ingredientKey,
  });
  return !error;
}

/** Admin writes (RLS only allows users whose profiles.role = 'admin'). */
export async function adminUpsert(table: 'stores' | 'products' | 'prices' | 'promotions', rows: Record<string, unknown>[]) {
  const c = sb();
  if (!c) return { ok: false, error: 'cloud disabled' };
  const { error } = await c.from(table).upsert(rows);
  return { ok: !error, error: error?.message };
}

export function productRow(p: Product) {
  return { id: p.id, barcode: p.barcode || null, name_fr: p.name.fr, name_ar: p.name.ar, brand: p.brand || null, category: p.category, image_url: p.image || null, size: p.size, unit: p.unit, ingredient_key: p.ingredientKey || null, bulk: !!p.bulk };
}
export function priceRow(p: PricePoint) {
  return { id: p.id, product_id: p.productId, store_id: p.storeId, price: p.price, available: p.available, status: p.status, source: p.source, checked_at: p.checkedAt };
}
export function promoRow(p: Promotion) {
  return { id: p.id, product_id: p.productId, store_id: p.storeId, original_price: p.originalPrice, promo_price: p.promoPrice, starts_at: p.startsAt || null, ends_at: p.endsAt, source: p.source, verified_at: p.verifiedAt };
}

/**
 * Claude-assisted planning via Supabase Edge Function. The function only chooses among
 * the candidate recipe IDs we send (all costs computed locally from the product database).
 */
export async function aiPlan(input: {
  profile: Profile;
  storeId: StoreId;
  lang: string;
  candidates: { id: string; name: string; meals: string[]; tags: string[]; time: number; costPerServing: number; kcal: number; protein: number }[];
}): Promise<Pick<MealPlan, 'slots' | 'note'> | null> {
  const c = sb();
  if (!c) return null;
  const { data, error } = await c.functions.invoke('ai-meal-plan', { body: input });
  if (error || !data?.slots) return null;
  const ids = new Set(input.candidates.map((x) => x.id));
  const slots: PlanSlot[] = (data.slots as PlanSlot[])
    .filter((s) => ids.has(s.recipeId) && s.day >= 0 && s.day < 7 && ['breakfast', 'lunch', 'dinner'].includes(s.meal))
    .map((s) => ({ day: s.day, meal: s.meal, recipeId: s.recipeId, servings: input.profile.people }));
  return slots.length ? { slots, note: typeof data.note === 'string' ? data.note.slice(0, 500) : undefined } : null;
}
