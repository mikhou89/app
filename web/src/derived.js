import { useMemo } from 'react';
import { buildShoppingList, planCost, getRecipe, recipeCost } from '@qoffa/shared';
import { useStore } from './store.js';

export function useList() {
  const plan = useStore((s) => s.plan);
  const prefs = useStore((s) => s.prefs);
  const priceBook = useStore((s) => s.priceBook);
  const mode = useStore((s) => s.mode);
  const edits = useStore((s) => s.edits);
  const manual = useStore((s) => s.manual);
  return useMemo(() => buildShoppingList({ plan, prefs, priceBook, mode, edits, manual }), [plan, prefs, priceBook, mode, edits, manual]);
}

export function usePlanCost() {
  const plan = useStore((s) => s.plan);
  const prefs = useStore((s) => s.prefs);
  const priceBook = useStore((s) => s.priceBook);
  return useMemo(() => (plan ? planCost(plan, prefs, priceBook) : null), [plan, prefs, priceBook]);
}

/** Stores used for costing a recipe: the selected store, or all allowed ones in compare mode. */
export function costStores(mode, prefs) {
  return mode === 'compare' ? prefs.stores : [mode];
}

export function useRecipeCost(recipeId) {
  const plan = useStore((s) => s.plan);
  const prefs = useStore((s) => s.prefs);
  const priceBook = useStore((s) => s.priceBook);
  const mode = useStore((s) => s.mode);
  return useMemo(() => {
    const r = getRecipe(recipeId, prefs);
    if (!r) return null;
    return { recipe: r, cost: recipeCost(r, plan?.factor ?? 0.5, priceBook, costStores(mode, prefs)) };
  }, [recipeId, plan?.factor, prefs, priceBook, mode]);
}
