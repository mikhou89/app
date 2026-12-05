// App state (persisted to localStorage → works offline) + server sync.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_PREFS, generatePlan, regenerateMeal as regen, setMeal as setMealFn, toggleLock as toggleLockFn,
  fitPlanToBudget,
} from '@qoffa/shared';

const initial = {
  onboarded: false,
  prefs: { ...DEFAULT_PREFS, customRecipes: [] },
  plan: null,
  edits: {},
  manual: [],
  mode: 'compare', // carrefour | mg | aziza | compare
  priceBook: {}, // { ingredientId: Offer[] } — verified offers only
  priceBookAt: null,
  retailers: null,
  serverStatus: 'unknown', // ok | offline | unknown
  aiAvailable: false,
  aiRationale: null,
  serverUrl: '',
  auth: null,
  updatedAt: null,
  toast: null,
};

export const useStore = create(
  persist(
    (set, get) => ({
      ...initial,
      touch: () => set({ updatedAt: new Date().toISOString() }),
      setPrefs: (patch) => { set((s) => ({ prefs: { ...s.prefs, ...patch } })); get().touch(); },
      setMode: (mode) => set({ mode }),
      showToast: (msg) => { set({ toast: { msg, id: Date.now() } }); setTimeout(() => set((s) => (s.toast?.msg === msg ? { toast: null } : {})), 3200); },

      generate: (seed = Math.floor(Math.random() * 1e9)) => {
        const { prefs, priceBook, plan: previous, mode, edits, manual } = get();
        const plan = generatePlan(prefs, priceBook, { seed, previous });
        const fitted = fitPlanToBudget(plan, prefs, priceBook, { mode, edits, manual });
        set({ plan: fitted.plan, aiRationale: null });
        get().touch();
        return fitted;
      },
      setPlan: (plan, aiRationale = null) => { set({ plan, aiRationale }); get().touch(); },
      fitBudget: () => {
        const { plan, prefs, priceBook, mode, edits, manual } = get();
        const r = fitPlanToBudget(plan, prefs, priceBook, { mode, edits, manual });
        set({ plan: r.plan }); get().touch();
        return r;
      },
      regenerateMeal: (day, slot) => { const s = get(); set({ plan: regen(s.plan, day, slot, s.prefs, s.priceBook, Date.now()) }); get().touch(); },
      setMeal: (day, slot, recipeId) => { const s = get(); set({ plan: setMealFn(s.plan, day, slot, recipeId) }); get().touch(); },
      toggleLock: (day, slot) => { const s = get(); set({ plan: toggleLockFn(s.plan, day, slot) }); get().touch(); },
      addCustomRecipe: (recipe) => { set((s) => ({ prefs: { ...s.prefs, customRecipes: [...(s.prefs.customRecipes || []), recipe] } })); get().touch(); },

      editItem: (key, patch) => { set((s) => ({ edits: { ...s.edits, [key]: { ...s.edits[key], ...patch } } })); get().touch(); },
      addManual: (item) => { set((s) => ({ manual: [...s.manual, { key: `m_${Date.now()}`, ...item }] })); get().touch(); },
      removeManual: (key) => { set((s) => ({ manual: s.manual.filter((m) => m.key !== key) })); get().touch(); },
      clearChecked: () => {
        const edits = { ...get().edits };
        for (const k of Object.keys(edits)) if (edits[k]?.checked) edits[k] = { ...edits[k], checked: false };
        set({ edits }); get().touch();
      },
      reset: () => { localStorage.clear(); set({ ...initial }); },
    }),
    {
      name: 'qoffa-v1',
      partialize: (s) => {
        const { toast, ...rest } = s;
        return rest;
      },
    },
  ),
);

/** Fields mirrored to the server for the user's account. */
export const SYNCED = ['onboarded', 'prefs', 'plan', 'edits', 'manual', 'mode', 'updatedAt'];
