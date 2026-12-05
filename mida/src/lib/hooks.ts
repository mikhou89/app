'use client';
import { useMemo } from 'react';
import { basketTotal, buildShoppingList } from './basket';
import { buildCatalog, type Catalog } from './catalog';
import { demoData } from './demo';
import { uid } from './format';
import { getState, setState, useApp } from './state';
import type { BasketItem, Category, L10n, MealPlan, StoreId } from './types';

export function useCatalog(): Catalog {
  const overlay = useApp((s) => s.catalog);
  const demo = useApp((s) => s.demo);
  return useMemo(() => buildCatalog(overlay, demo ? demoData() : null), [overlay, demo]);
}

export function currentCatalog(): Catalog {
  const s = getState();
  return buildCatalog(s.catalog, s.demo ? demoData() : null);
}

/** Effective store for single-store computations ("all" → user's home store). */
export function useActiveStore(): StoreId {
  const mode = useApp((s) => s.storeMode);
  const c = useCatalog();
  if (mode !== 'all') return mode;
  return c.stores[0]?.id || 'carrefour';
}

export function useBasketSummary() {
  const basket = useApp((s) => s.basket);
  const c = useCatalog();
  const store = useActiveStore();
  return useMemo(() => basketTotal(c, basket, store), [c, basket, store]);
}

// ───────────── actions ─────────────

export function savePlan(plan: MealPlan) {
  setState({ plan });
}

export function generateListFromPlan(storeId: StoreId) {
  const s = getState();
  if (!s.plan) return;
  setState({ basket: buildShoppingList(currentCatalog(), s.plan, storeId, s.basket) });
}

export function addIngredientToBasket(key: string, needed: number, category: Category) {
  setState((s) => {
    const ex = s.basket.find((i) => i.ingredientKey === key && !i.productId);
    if (ex) return { basket: s.basket.map((i) => (i === ex ? { ...i, needed: (i.needed || 0) + needed } : i)) };
    const item: BasketItem = { id: uid('bi'), ingredientKey: key, qty: 1, needed, checked: false, fromPlan: true, category };
    return { basket: [...s.basket, item] };
  });
}

export function addProductToBasket(productId: string, category: Category, ingredientKey?: string) {
  setState((s) => {
    const ex = s.basket.find((i) => i.productId === productId);
    if (ex) return { basket: s.basket.map((i) => (i === ex ? { ...i, qty: i.qty + 1, qtyEdited: true } : i)) };
    return {
      basket: [...s.basket, { id: uid('bi'), productId, ingredientKey, qty: 1, checked: false, fromPlan: false, category }],
      recentProducts: [productId, ...s.recentProducts.filter((x) => x !== productId)].slice(0, 12),
    };
  });
}

export function addManualItem(label: L10n, price?: number) {
  setState((s) => ({
    basket: [...s.basket, { id: uid('bi'), label, qty: 1, checked: false, fromPlan: false, category: 'other', manualPrice: price }],
  }));
}

export function updateItem(id: string, patch: Partial<BasketItem>) {
  setState((s) => ({ basket: s.basket.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
}

export function removeItem(id: string) {
  setState((s) => ({ basket: s.basket.filter((i) => i.id !== id) }));
}

export function viewRecipe(id: string) {
  setState((s) => ({ recentRecipes: [id, ...s.recentRecipes.filter((x) => x !== id)].slice(0, 10) }));
}

export function toggleFavorite(id: string) {
  setState((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] }));
}
