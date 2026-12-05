'use client';
import { CalendarHeart, Lock, LockOpen, RefreshCw, Repeat, ShoppingCart, Sparkles, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { RecipeImage } from '@/components/recipe-card';
import { StoreSelector } from '@/components/shell';
import { EmptyState, PageHeader, Sheet, Stepper, toast } from '@/components/ui';
import { aiPlan, cloudEnabled } from '@/lib/cloud';
import { dt } from '@/lib/format';
import { generateListFromPlan, useActiveStore, useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { candidateInfo, generatePlan, planCost, replacements } from '@/lib/planner';
import { nutritionPerServing, recipeCost } from '@/lib/recipes';
import { setState, useApp } from '@/lib/state';
import type { MealType, PlanSlot } from '@/lib/types';
import { uid } from '@/lib/format';

export default function Planner() {
  const { t, lang } = useT();
  const router = useRouter();
  const c = useCatalog();
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const store = useActiveStore();
  const [locked, setLocked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [useAI, setUseAI] = useState(false);
  const [replaceSlot, setReplaceSlot] = useState<PlanSlot | null>(null);
  const meals: MealType[] = profile.mealsPerDay.length ? profile.mealsPerDay : ['lunch', 'dinner'];
  const keyOf = (s: PlanSlot) => `${s.day}-${s.meal}`;

  const cost = useMemo(() => (plan ? planCost(c, plan.slots, store) : null), [c, plan, store]);
  const dayNutrition = useMemo(() => {
    if (!plan) return [] as number[];
    return Array.from({ length: 7 }, (_, d) =>
      plan.slots.filter((s) => s.day === d).reduce((a, s) => {
        const r = c.recipes.find((x) => x.id === s.recipeId);
        return a + (r ? nutritionPerServing(c, r).kcal : 0);
      }, 0),
    );
  }, [c, plan]);

  const generate = async () => {
    setBusy(true);
    const lockedSlots = plan?.slots.filter((s) => locked.includes(keyOf(s)));
    try {
      if (useAI && cloudEnabled) {
        const ctx = { catalog: c, profile, storeId: store };
        const cands = candidateInfo(ctx).map((i) => ({ id: i.r.id, name: i.r.name.fr, meals: i.r.meals, tags: i.r.tags, time: i.r.time, costPerServing: Math.round(i.costPerServing * 1000) / 1000, kcal: i.kcal, protein: i.protein }));
        const res = await aiPlan({ profile, storeId: store, lang, candidates: cands });
        if (res) {
          const slots = [...(lockedSlots || []), ...res.slots.filter((s) => !lockedSlots?.some((l) => keyOf(l) === keyOf(s)))];
          setState({ plan: { id: uid('plan'), createdAt: new Date().toISOString(), engine: 'claude', slots, note: res.note } });
          return;
        }
        toast(t('ai_unavailable'), 'err');
      } else if (useAI) toast(t('ai_unavailable'), 'err');
      const p = generatePlan({ catalog: c, profile, storeId: store, locked: lockedSlots });
      setState({ plan: { id: p.id, createdAt: p.createdAt, engine: 'local', slots: p.slots } });
    } finally {
      setBusy(false);
    }
  };

  const makeList = () => {
    generateListFromPlan(store);
    toast(t('list_ready'));
    router.push('/basket/');
  };

  const updateSlot = (slot: PlanSlot, patch: Partial<PlanSlot>) => {
    if (!plan) return;
    setState({ plan: { ...plan, slots: plan.slots.map((s) => (keyOf(s) === keyOf(slot) ? { ...s, ...patch } : s)) } });
  };

  return (
    <div>
      <PageHeader title={t('planner_title')} sub={t('planner_sub')} />
      <StoreSelector />

      <div className="card mt-4 flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3 text-sm">
          <Users size={18} className="text-forest-600" />
          <span><b>{profile.people}</b> {t('people')} · <b>{dt(profile.weeklyBudget, lang, 0)}</b></span>
        </div>
        <Link href="/profile/?edit=1" className="text-xs font-bold text-forest-600">{t('edit')}</Link>
      </div>

      <label className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-card">
        <span className="flex items-center gap-2 font-semibold"><Sparkles size={16} className="text-gold" /> {t('use_ai')}</span>
        <input type="checkbox" className="h-5 w-5 accent-[#1f5c3f]" checked={useAI} onChange={(e) => setUseAI(e.target.checked)} />
      </label>
      {useAI && !cloudEnabled && <p className="mt-2 text-xs text-muted">{t('ai_unavailable')}</p>}

      {!plan ? (
        <div className="mt-6">
          <EmptyState icon={<CalendarHeart />} title={t('no_plan')} sub={t('no_plan_sub')} action={<button className="btn btn-primary" onClick={generate} disabled={busy}>{busy ? t('loading') : t('generate_plan')}</button>} />
        </div>
      ) : (
        <>
          <section className="mt-4 rounded-3xl bg-forest-800 p-5 text-white shadow-float">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest-200">{t('plan_cost')}</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums">{dt(cost?.total || 0, lang)}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${cost && cost.total > profile.weeklyBudget ? 'bg-terra' : 'bg-forest-500'}`}>
                {cost && cost.total > profile.weeklyBudget ? t('over_budget') : t('within_budget')}
              </span>
            </div>
            <p className="mt-2 text-[11px] text-forest-200">{plan.engine === 'claude' ? t('engine_claude') : t('engine_local')}{cost?.estimated ? ` · ${t('status_estimate')}` : ''}</p>
            <p className="mt-1 text-[11px] text-forest-200">{t('plan_note')}</p>
            {plan.note && <p className="mt-2 rounded-xl bg-white/10 p-2 text-xs">{plan.note}</p>}
            <div className="mt-4 flex gap-2">
              <button className="btn flex-1 bg-white py-3 text-forest-800" onClick={makeList}><ShoppingCart size={18} /> {t('make_list')}</button>
              <button className="btn bg-white/15 px-4 text-white" onClick={generate} disabled={busy} aria-label={t('regenerate')}><RefreshCw size={18} className={busy ? 'animate-spin' : ''} /></button>
            </div>
          </section>

          {Array.from({ length: 7 }, (_, day) => (
            <section key={day} className="mt-6">
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="font-display text-lg font-bold text-forest-900">{t('day_' + day)}</h2>
                <span className="text-xs text-muted">{dayNutrition[day]} kcal / pers.</span>
              </div>
              <div className="space-y-2">
                {meals.map((meal) => {
                  const slot = plan.slots.find((s) => s.day === day && s.meal === meal);
                  if (!slot) return null;
                  const r = c.recipes.find((x) => x.id === slot.recipeId);
                  if (!r) return null;
                  const rc = recipeCost(c, r, store, slot.servings);
                  const isLocked = locked.includes(keyOf(slot));
                  return (
                    <div key={meal} className="card flex gap-3 p-2.5 pe-3">
                      <Link href={`/recipe/?id=${r.id}&servings=${slot.servings}`} className="shrink-0">
                        <RecipeImage r={r} className="h-20 w-20 rounded-2xl" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-forest-500">{t('meal_' + meal)}</p>
                        <Link href={`/recipe/?id=${r.id}&servings=${slot.servings}`} className="line-clamp-1 font-bold">{r.name[lang]}</Link>
                        <p className="text-xs text-muted tabular-nums">{r.time} {t('minutes')} · {dt(rc.total, lang)}</p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <Stepper value={slot.servings} min={1} max={20} onChange={(v) => updateSlot(slot, { servings: v })} label={t('portions')} />
                          <button onClick={() => setReplaceSlot(slot)} className="rounded-full bg-forest-50 p-2 text-forest-700" aria-label={t('replace')}><Repeat size={16} /></button>
                          <button onClick={() => setLocked((l) => (isLocked ? l.filter((x) => x !== keyOf(slot)) : [...l, keyOf(slot)]))} className={`rounded-full p-2 ${isLocked ? 'bg-gold-light text-[#a36b00]' : 'bg-sand text-muted'}`} aria-label={isLocked ? t('locked') : t('lock')} aria-pressed={isLocked}>
                            {isLocked ? <Lock size={16} /> : <LockOpen size={16} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}

      <Sheet open={!!replaceSlot} onClose={() => setReplaceSlot(null)} title={t('choose_replacement')}>
        {replaceSlot && (
          <div className="space-y-2">
            {replacements({ catalog: c, profile, storeId: store }, replaceSlot, 12).map((i) => (
              <button key={i.r.id} className="card flex w-full items-center gap-3 p-2.5 text-start" onClick={() => { updateSlot(replaceSlot, { recipeId: i.r.id }); setReplaceSlot(null); }}>
                <RecipeImage r={i.r} className="h-14 w-14 rounded-xl" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{i.r.name[lang]}</span>
                  <span className="text-xs text-muted">{i.r.time} {t('minutes')} · {i.kcal} kcal · {dt(i.costPerServing, lang)} {t('per_serving')}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Sheet>
    </div>
  );
}
