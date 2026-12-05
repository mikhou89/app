'use client';
import { useSyncExternalStore } from 'react';
import type {
  BasketItem, Expense, Lang, MealPlan, PriceHistoryEntry, PricePoint, Product, Profile, Promotion,
  Receipt, Store, StoreMode, Submission,
} from './types';

export interface CatalogOverlay {
  stores: Store[]; // added / edited stores
  products: Product[]; // added / edited products (override seed by id)
  removedProducts: string[];
  prices: PricePoint[];
  history: PriceHistoryEntry[];
  promotions: Promotion[];
  recipeOverrides: Record<string, { hidden?: boolean; image?: string }>;
}

export interface AppState {
  v: 1;
  lang: Lang;
  onboarded: boolean;
  profile: Profile;
  storeMode: StoreMode;
  plan: MealPlan | null;
  basket: BasketItem[];
  expenses: Expense[];
  receipts: Receipt[];
  submissions: Submission[];
  recentRecipes: string[];
  recentProducts: string[];
  favorites: string[];
  catalog: CatalogOverlay;
  demo: boolean;
  adminPinHash?: string;
  lastSync?: string;
}

export const DEFAULT_PROFILE: Profile = {
  name: '',
  people: 4,
  weeklyBudget: 120,
  monthlyBudget: 500,
  mealsPerDay: ['lunch', 'dinner'],
  maxTime: 90,
  cuisines: ['tunisian', 'international'],
  diet: [],
  avoid: [],
  goal: 'balanced',
  travelCost: 2,
};

export const initialState = (): AppState => ({
  v: 1,
  lang: 'fr',
  onboarded: false,
  profile: DEFAULT_PROFILE,
  storeMode: 'carrefour',
  plan: null,
  basket: [],
  expenses: [],
  receipts: [],
  submissions: [],
  recentRecipes: [],
  recentProducts: [],
  favorites: [],
  catalog: { stores: [], products: [], removedProducts: [], prices: [], history: [], promotions: [], recipeOverrides: {} },
  demo: false,
});

const KEY = 'mida:state:v1';
let state: AppState = initialState();
let hydrated = false;
const listeners = new Set<() => void>();

function load(): AppState {
  if (typeof window === 'undefined') return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw);
    const base = initialState();
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      catalog: { ...base.catalog, ...(parsed.catalog || {}) },
    };
  } catch {
    return initialState();
  }
}

export function hydrate() {
  if (hydrated || typeof window === 'undefined') return;
  state = load();
  hydrated = true;
  listeners.forEach((l) => l());
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
const saveHooks = new Set<(s: AppState) => void>();
export function onSave(fn: (s: AppState) => void) {
  saveHooks.add(fn);
  return () => saveHooks.delete(fn);
}

function persist() {
  if (typeof window === 'undefined') return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.error('MIDA: unable to persist state', e);
    }
    saveHooks.forEach((h) => h(state));
  }, 150);
}

export function getState(): AppState {
  return state;
}

export function setState(updater: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const patch = typeof updater === 'function' ? updater(state) : updater;
  state = { ...state, ...patch };
  persist();
  listeners.forEach((l) => l());
}

/** Replace the whole state (used by cloud sync and reset). */
export function replaceState(next: AppState) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

export function flushNow() {
  if (typeof window === 'undefined') return;
  clearTimeout(saveTimer);
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useApp<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => hydrated, () => false);
}
