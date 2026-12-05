import { useMemo, useState } from 'react';
import { ArrowRight, TrendingDown, AlertTriangle, WifiOff, Sparkles } from 'lucide-react';
import { MEAL_SLOTS, getRecipe, planCost, cheaperAlternatives, formatTnd, recipeCost } from '@qoffa/shared';
import { useStore } from '../store.js';
import { useT, useLang } from '../i18n.js';
import { useList, costStores } from '../derived.js';
import { MealArt, Duration, StoreSwitcher, Money, RETAILER } from '../components.jsx';
import { RecipeSheet } from './Plan.jsx';

const todayIndex = () => (new Date().getDay() + 6) % 7;

export default function Home({ go }) {
  const t = useT(); const lang = useLang();
  const prefs = useStore((s) => s.prefs);
  const plan = useStore((s) => s.plan);
  const priceBook = useStore((s) => s.priceBook);
  const mode = useStore((s) => s.mode);
  const serverStatus = useStore((s) => s.serverStatus);
  const { fitBudget, showToast, setMeal } = useStore.getState();
  const list = useList();
  const [open, setOpen] = useState(null);
  const stores = costStores(mode, prefs);
  const pc = useMemo(() => (plan ? planCost(plan, { ...prefs, stores }, priceBook) : null), [plan, prefs, priceBook, stores]);

  const basket = list.totals.total;
  const pct = Math.min(100, (basket / Math.max(1, prefs.budget)) * 100);
  const over = basket > prefs.budget;
  const eaters = prefs.adults + prefs.children;
  const savings = mode === 'compare' ? list.optimisation?.savings : null;
  const day = plan ? Math.min(todayIndex(), plan.days.length - 1) : 0;

  const swaps = useMemo(() => {
    if (!over || !pc) return [];
    return pc.perMeal.filter((m) => !plan.days[m.day].meals[m.slot].locked).sort((a, b) => b.cost - a.cost).slice(0, 6)
      .map((m) => ({ m, alt: cheaperAlternatives(plan, m.day, m.slot, { ...prefs, stores }, priceBook, 1)[0] }))
      .filter((x) => x.alt).slice(0, 3);
  }, [over, pc, plan, prefs, priceBook, stores]);

  const doFit = () => {
    const r = fitBudget();
    if (r.swaps.length) showToast(t('fit_done', { n: r.swaps.length, v: formatTnd(r.swaps.reduce((s, x) => s + x.saving, 0), lang, { decimals: 2 }) }));
    if (!r.fits) showToast(t('fit_impossible'));
  };

  return (
    <div className="screen">
      {serverStatus === 'offline' && <div className="banner offline" style={{ marginBottom: 12 }}><WifiOff size={18} style={{ flex: 'none' }} />{t('offline')}</div>}
      {serverStatus === 'none' && <button className="banner info" style={{ marginBottom: 12, width: '100%', textAlign: 'start' }} onClick={() => go('settings')}><WifiOff size={18} style={{ flex: 'none' }} />{t('no_server')}</button>}
      <p className="muted" style={{ margin: '0 0 2px', fontWeight: 600 }}>{t('hello')}</p>
      <h1>{t('your_week')}</h1>
      <StoreSwitcher />

      <div className="hero" style={{ marginTop: 14 }}>
        <div className="row between" style={{ alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
          <div>
            <div className="label">{t('basket')}</div>
            <div className="big num">{formatTnd(basket, lang, { decimals: 0 }).replace(/,0+ /, ' ')}</div>
          </div>
          <div style={{ textAlign: 'end' }}>
            <div className="label">{t('budget')}</div>
            <div style={{ fontSize: 20, fontWeight: 800 }} className="num">{formatTnd(prefs.budget, lang, { decimals: 0 }).replace(/,0+ /, ' ')}</div>
          </div>
        </div>
        <div className={`meter ${over ? 'over' : ''}`}><div style={{ width: `${pct}%` }} /></div>
        <div className="row between small" style={{ position: 'relative', zIndex: 1 }}>
          <span>{over ? t('over_budget') : t('remaining')}: <b className="num">{formatTnd(Math.abs(prefs.budget - basket), lang, { decimals: 2 })}</b></span>
          <span style={{ opacity: .8 }}>{t('cost_breakdown', { v: formatTnd(list.totals.verified, lang, { decimals: 0 }), e: formatTnd(list.totals.estimated, lang, { decimals: 0 }) })}</span>
        </div>
      </div>

      <div className="stats" style={{ marginTop: 12 }}>
        <div className="stat"><div className="v num">{formatTnd(basket / Math.max(1, eaters), lang, { decimals: 2 })}</div><div className="k">{t('per_person')}</div></div>
        <div className="stat"><div className="v num">{formatTnd(basket / Math.max(1, pc?.meals || 1), lang, { decimals: 2 })}</div><div className="k">{t('per_meal')}</div></div>
        <div className="stat accent" style={{ gridColumn: 'span 2' }}>
          <div className="row between">
            <div><div className="k"><TrendingDown size={14} style={{ verticalAlign: -2 }} /> {t('savings')}</div>
              {savings != null && savings > 0 ? <div className="v num" style={{ color: 'var(--olive)' }}>{formatTnd(savings, lang, { decimals: 2 })}</div> : null}
              <div className="faint">{savings != null && savings > 0 ? t('savings_hint', { s: RETAILER[list.optimisation.bestSingle.stores[0]]?.name }) : t('savings_na')}</div>
            </div>
          </div>
        </div>
      </div>

      {over && (
        <div className="card tint-warn section">
          <div className="row" style={{ alignItems: 'flex-start' }}><AlertTriangle color="var(--terra)" style={{ flex: 'none' }} />
            <div><h3>{t('over_budget_title', { v: formatTnd(basket - prefs.budget, lang, { decimals: 2 }) })}</h3><p className="small" style={{ margin: '4px 0 10px' }}>{t('over_budget_text')}</p></div>
          </div>
          {swaps.length > 0 && <div className="stack" style={{ marginBottom: 12 }}>
            {swaps.map(({ m, alt }) => {
              const from = getRecipe(m.recipeId, prefs);
              return (
                <button key={`${m.day}${m.slot}`} className="row" style={{ background: 'var(--paper)', borderRadius: 14, padding: 10, width: '100%', textAlign: 'start' }} onClick={() => setMeal(m.day, m.slot, alt.recipe.id)}>
                  <span className="grow small"><b>{t(`dshort_${m.day}`)}</b> · {from[lang] || from.fr} <ArrowRight size={13} className="flip" style={{ verticalAlign: -2 }} /> <b>{alt.recipe[lang] || alt.recipe.fr}</b></span>
                  <span className="badge verified num">−{formatTnd(alt.saving, lang, { decimals: 2 })}</span>
                </button>
              );
            })}
          </div>}
          <button className="btn primary block" onClick={doFit}><Sparkles size={17} /> {t('fit_budget')}</button>
        </div>
      )}

      {plan && (
        <div className="section">
          <div className="section-title"><h2 style={{ margin: 0 }}>{t('today')} · {t(`day_${day}`)}</h2><button className="small" style={{ color: 'var(--olive)', fontWeight: 700 }} onClick={() => go('plan')}>{t('see_week')} →</button></div>
          <div className="stack">
            {MEAL_SLOTS.map((slot) => {
              const m = plan.days[day]?.meals[slot];
              const r = m && getRecipe(m.recipeId, prefs);
              if (!r) return null;
              const c = recipeCost(r, plan.factor, priceBook, stores);
              return (
                <button key={slot} className="meal-card" style={{ width: '100%', textAlign: 'start' }} onClick={() => setOpen(r.id)}>
                  <MealArt recipe={r} />
                  <div className="meal-body">
                    <span className="slot-label">{t(slot)}</span>
                    <span className="meal-title">{r[lang] || r.fr}</span>
                    <div className="meta"><Duration min={r.time} /><Money v={c.total} /></div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button className="btn outline block section" onClick={() => go('list')}>{t('see_list')} · {t('items', { n: list.items.filter((i) => !i.removed && !i.haveIt).length })}</button>
      <p className="faint" style={{ textAlign: 'center', marginTop: 18 }}>{t('disclaimer')}</p>
      <RecipeSheet recipeId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
