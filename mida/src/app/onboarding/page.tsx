'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Logo, Stepper } from '@/components/ui';
import { buildShoppingList } from '@/lib/basket';
import { currentCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { generatePlan } from '@/lib/planner';
import { getState, setState, useApp } from '@/lib/state';
import type { MealType, Profile } from '@/lib/types';

const AVOIDABLE = ['lamb', 'beef', 'merguez', 'fish', 'sardine', 'tuna', 'egg', 'mushroom', 'eggplant', 'harissa', 'cheese', 'cream', 'mloukhiya', 'chickpea', 'peas', 'beans'];

export default function Onboarding() {
  const { t, lang } = useT();
  const router = useRouter();
  const profile = useApp((s) => s.profile);
  const storeMode = useApp((s) => s.storeMode);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(profile);
  const steps = 7;
  const up = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const c = currentCatalog();

  const finish = () => {
    const store = storeMode === 'all' ? 'carrefour' : storeMode;
    const plan = generatePlan({ catalog: c, profile: p, storeId: store });
    setState({ profile: { ...p, monthlyBudget: Math.round(p.weeklyBudget * 4.33) }, onboarded: true, plan, basket: buildShoppingList(c, plan, store, getState().basket) });
    router.replace('/');
  };

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col">
      <div className="flex items-center justify-between pt-2">
        <Logo size={44} />
        {step > 0 && <span className="text-xs font-semibold text-muted">{t('step')} {step} {t('of')} {steps - 1}</span>}
      </div>
      {step > 0 && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sand">
          <div className="h-full rounded-full bg-forest-500 transition-all" style={{ width: `${(step / (steps - 1)) * 100}%` }} />
        </div>
      )}

      <div key={step} className="flex-1 pt-8 animate-fade-up">
        {step === 0 && (
          <div>
            <div className="relative -mx-4 mb-6 h-56 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/recipes/hero.webp" alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-cream via-cream/30 to-transparent" />
            </div>
            <h1 className="font-display text-4xl font-bold text-forest-900">MIDA <span style={{ fontFamily: 'var(--font-arabic)' }}>· ميدَة</span></h1>
            <p className="mt-2 text-lg text-forest-700">Vos courses intelligentes. Vos repas simplifiés.</p>
            <p className="mt-1 text-lg text-forest-700" dir="rtl" style={{ fontFamily: 'var(--font-arabic)' }}>شري بذكاء، طيّب على كيفك، ووفّر فلوسك.</p>
            <h2 className="mt-8 mb-3 font-bold">Choisissez votre langue · اختار اللغة</h2>
            <div className="grid grid-cols-2 gap-3">
              {(['fr', 'ar'] as const).map((l) => (
                <button key={l} onClick={() => setState({ lang: l })} aria-pressed={lang === l}
                  className={`card p-4 text-start transition-all ${lang === l ? 'ring-2 ring-forest-600' : ''}`}>
                  <div className="text-2xl">{l === 'fr' ? '🇫🇷' : '🇹🇳'}</div>
                  <div className="mt-2 font-bold" style={l === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}>{l === 'fr' ? 'Français' : 'تونسي (دارجة)'}</div>
                </button>
              ))}
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-8">
            <Q title={t('ob_name')}>
              <input className="input" value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder={t('ob_name_ph')} autoComplete="given-name" />
            </Q>
            <Q title={t('ob_people')}>
              <div className="card flex items-center justify-between p-4">
                <span className="text-3xl">👨‍👩‍👧‍👦</span>
                <Stepper value={p.people} onChange={(v) => up({ people: v })} min={1} max={12} />
              </div>
            </Q>
          </div>
        )}
        {step === 2 && (
          <Q title={t('ob_budget')}>
            <div className="card p-5 text-center">
              <div className="font-display text-5xl font-bold text-forest-800 tabular-nums">{p.weeklyBudget}<span className="ms-1 text-xl">DT</span></div>
              <input type="range" min={30} max={500} step={5} value={p.weeklyBudget} onChange={(e) => up({ weeklyBudget: +e.target.value })} className="mt-5 w-full accent-[#1f5c3f]" aria-label={t('ob_budget')} />
              <div className="mt-1 flex justify-between text-xs text-muted"><span>30 DT</span><span>500 DT</span></div>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {[60, 100, 150, 200].map((v) => <button key={v} className="chip" aria-pressed={p.weeklyBudget === v} onClick={() => up({ weeklyBudget: v })}>{v} DT</button>)}
              </div>
            </div>
          </Q>
        )}
        {step === 3 && (
          <div className="space-y-8">
            <Q title={t('ob_meals')}>
              <div className="flex flex-wrap gap-2">
                {(['breakfast', 'lunch', 'dinner'] as MealType[]).map((m) => (
                  <button key={m} className="chip" aria-pressed={p.mealsPerDay.includes(m)} onClick={() => up({ mealsPerDay: toggle(p.mealsPerDay, m) })}>{t('meal_' + m)}</button>
                ))}
              </div>
            </Q>
            <Q title={t('ob_time')}>
              <div className="flex flex-wrap gap-2">
                {[20, 30, 45, 60, 90, 180].map((m) => (
                  <button key={m} className="chip" aria-pressed={p.maxTime === m} onClick={() => up({ maxTime: m })}>≤ {m} {t('minutes')}</button>
                ))}
              </div>
            </Q>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-8">
            <Q title={t('ob_cuisine')}>
              <div className="flex flex-wrap gap-2">
                {(['tunisian', 'international'] as const).map((m) => (
                  <button key={m} className="chip" aria-pressed={p.cuisines.includes(m)} onClick={() => up({ cuisines: toggle(p.cuisines, m) })}>{t('cuisine_' + m)}</button>
                ))}
              </div>
            </Q>
            <Q title={t('ob_diet')}>
              <div className="flex flex-wrap gap-2">
                {(['vegetarian', 'no-fish', 'gluten-free', 'lactose-free', 'no-egg'] as const).map((d) => (
                  <button key={d} className="chip" aria-pressed={p.diet.includes(d)} onClick={() => up({ diet: toggle(p.diet, d) })}>{t('diet_' + d)}</button>
                ))}
              </div>
            </Q>
            <Q title={t('ob_avoid')}>
              <div className="flex flex-wrap gap-2">
                {AVOIDABLE.map((k) => (
                  <button key={k} className="chip" aria-pressed={p.avoid.includes(k)} onClick={() => up({ avoid: toggle(p.avoid, k) })}>{c.ingredients[k].name[lang]}</button>
                ))}
              </div>
            </Q>
          </div>
        )}
        {step === 5 && (
          <Q title={t('ob_goal')}>
            <div className="grid grid-cols-2 gap-3">
              {([['balanced', '🥗'], ['weightloss', '⚖️'], ['bodybuilding', '💪'], ['budget', '💰'], ['family', '👨‍👩‍👧']] as const).map(([g, e]) => (
                <button key={g} onClick={() => up({ goal: g })} aria-pressed={p.goal === g} className={`card p-4 text-start ${p.goal === g ? 'ring-2 ring-forest-600' : ''}`}>
                  <div className="text-2xl">{e}</div>
                  <div className="mt-2 font-bold">{t('goal_' + g)}</div>
                </button>
              ))}
            </div>
          </Q>
        )}
        {step === 6 && (
          <Q title={t('ob_store')}>
            <div className="space-y-3">
              {c.stores.map((s) => (
                <button key={s.id} onClick={() => setState({ storeMode: s.id })} aria-pressed={storeMode === s.id}
                  className={`card flex w-full items-center gap-4 p-4 text-start ${storeMode === s.id ? 'ring-2 ring-forest-600' : ''}`}>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl text-sm font-black text-white" style={{ background: s.color }}>{s.short.slice(0, 2)}</span>
                  <span className="text-lg font-bold">{s.name}</span>
                </button>
              ))}
            </div>
          </Q>
        )}
      </div>

      <div className="sticky bottom-0 flex gap-3 bg-cream pt-4 pb-[calc(1rem+var(--safe-bottom))]">
        {step > 0 && <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>{t('back')}</button>}
        {step < steps - 1 ? (
          <button className="btn btn-primary flex-1" onClick={() => setStep(step + 1)} disabled={step === 3 && p.mealsPerDay.length === 0}>{t('continue')}</button>
        ) : (
          <button className="btn btn-primary flex-1" onClick={finish}>{t('ob_finish')} ✨</button>
        )}
      </div>
    </div>
  );
}

function Q({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 font-display text-2xl font-bold text-forest-900">{title}</h2>
      {children}
    </section>
  );
}
