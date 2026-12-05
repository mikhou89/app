import { useMemo, useState } from 'react';
import { RefreshCw, Lock, Unlock, Repeat, Plus, Sparkles, Search, Trash2, Wand2 } from 'lucide-react';
import { MEAL_SLOTS, INGREDIENT_BY_ID, eligibleRecipes, getRecipe, recipeCost, formatQty, formatTnd } from '@qoffa/shared';
import { useStore } from '../store.js';
import { useT, useLang } from '../i18n.js';
import { api } from '../api.js';
import { Sheet, MealArt, Duration, Money, SourceBadge, StoreSwitcher, useIngName, RetailerTag } from '../components.jsx';
import { costStores } from '../derived.js';

const todayIndex = () => (new Date().getDay() + 6) % 7;

export default function Plan() {
  const t = useT(); const lang = useLang();
  const plan = useStore((s) => s.plan);
  const prefs = useStore((s) => s.prefs);
  const priceBook = useStore((s) => s.priceBook);
  const mode = useStore((s) => s.mode);
  const aiAvailable = useStore((s) => s.aiAvailable);
  const aiRationale = useStore((s) => s.aiRationale);
  const { generate, regenerateMeal, toggleLock, setMeal, setPlan, showToast } = useStore.getState();
  const [day, setDay] = useState(Math.min(todayIndex(), (plan?.days.length || 1) - 1));
  const [open, setOpen] = useState(null); // recipeId
  const [choose, setChoose] = useState(null); // {day, slot}
  const [busy, setBusy] = useState(false);
  const stores = costStores(mode, prefs);

  const dayCosts = useMemo(() => plan?.days.map((d) => MEAL_SLOTS.reduce((s, slot) => {
    const r = d.meals[slot] && getRecipe(d.meals[slot].recipeId, prefs);
    return s + (r ? recipeCost(r, plan.factor, priceBook, stores).total : 0);
  }, 0)) || [], [plan, prefs, priceBook, stores]);

  if (!plan) return <div className="screen empty"><div className="e">🍽️</div><button className="btn primary" onClick={() => generate()}>{t('generate')}</button></div>;
  const d = plan.days[day] || plan.days[0];

  const aiPlan = async () => {
    setBusy(true);
    try {
      const r = await api('/ai/plan', { method: 'POST', body: { prefs }, timeout: 120000 });
      setPlan(r.plan, r.rationale);
    } catch (e) {
      showToast(e.status === 501 || e.status === 0 ? t('ai_unavailable') : t('error'));
      generate();
    } finally { setBusy(false); }
  };

  return (
    <div className="screen">
      <div className="row between" style={{ marginBottom: 12 }}>
        <h1 style={{ margin: 0 }}>{t('your_week')}</h1>
        <div className="row" style={{ gap: 8 }}>
          {aiAvailable && <button className="icon-btn" onClick={aiPlan} disabled={busy} aria-label={t('ai_generate')} title={t('ai_generate')}>{busy ? <span className="spinner" /> : <Sparkles size={19} />}</button>}
          <button className="icon-btn" onClick={() => { generate(); showToast(t('generate')); }} aria-label={t('generate')} title={t('generate')}><RefreshCw size={19} /></button>
        </div>
      </div>
      <StoreSwitcher />
      {aiRationale && <div className="banner info" style={{ marginTop: 12 }}><Sparkles size={18} style={{ flex: 'none' }} /><span>{aiRationale[lang] || aiRationale.fr}</span></div>}

      <div className="day-tabs" style={{ marginTop: 14 }}>
        {plan.days.map((_, i) => (
          <button key={i} className={`day-tab ${i === day ? 'on' : ''}`} onClick={() => setDay(i)}>
            <span>{t(`dshort_${i}`)}</span><small className="num">{Math.round(dayCosts[i])}</small>
          </button>
        ))}
      </div>

      <div className="row between" style={{ marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>{t(`day_${day}`)}{day === todayIndex() && <span className="badge verified" style={{ marginInlineStart: 8, verticalAlign: 'middle' }}>{t('today')}</span>}</h2>
        <Money v={dayCosts[day]} className="muted" />
      </div>

      <div className="stack">
        {MEAL_SLOTS.filter((s) => prefs.slots.includes(s) || d.meals[s]).map((slot) => {
          const m = d.meals[slot];
          const r = m && getRecipe(m.recipeId, prefs);
          if (!r) return <button key={slot} className="meal-empty" onClick={() => setChoose({ day, slot })}><Plus size={18} /> {t(slot)} — {t('add_meal')}</button>;
          const c = recipeCost(r, plan.factor, priceBook, stores);
          return (
            <div key={slot} className="meal-card">
              <button onClick={() => setOpen(r.id)} style={{ display: 'contents' }} aria-label={r[lang] || r.fr}>
                <MealArt recipe={r} />
              </button>
              <div className="meal-body">
                <div className="row between"><span className="slot-label">{t(slot)}</span>{m.locked && <Lock size={14} color="var(--olive)" />}</div>
                <button className="meal-title" style={{ textAlign: 'start' }} onClick={() => setOpen(r.id)}>{r[lang] || r.fr}{r.ai && <span className="badge ai" style={{ marginInlineStart: 6 }}>IA</span>}</button>
                <div className="meta">
                  <Duration min={r.time} />
                  <span className="num" style={{ fontWeight: 700, color: 'var(--ink)' }}>{formatTnd(c.total, lang)}</span>
                  <SourceBadge source={c.allVerified ? 'verified' : 'estimate'} />
                </div>
                <div className="meal-actions">
                  <button className="btn ghost sm" onClick={() => regenerateMeal(day, slot)} disabled={m.locked}><RefreshCw size={15} /> {t('regenerate')}</button>
                  <button className="icon-btn sm" onClick={() => setChoose({ day, slot })} aria-label={t('replace')} title={t('replace')}><Repeat size={16} /></button>
                  <button className="icon-btn sm" onClick={() => toggleLock(day, slot)} aria-label={m.locked ? t('unlock') : t('lock')} title={m.locked ? t('unlock') : t('lock')}>{m.locked ? <Unlock size={16} /> : <Lock size={16} />}</button>
                  <button className="icon-btn sm" onClick={() => setMeal(day, slot, null)} aria-label={t('remove')} title={t('remove')}><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <RecipeSheet recipeId={open} onClose={() => setOpen(null)} />
      <ChooseRecipeSheet target={choose} onClose={() => setChoose(null)} />
    </div>
  );
}

export function RecipeSheet({ recipeId, onClose }) {
  const t = useT(); const lang = useLang();
  const prefs = useStore((s) => s.prefs);
  const plan = useStore((s) => s.plan);
  const priceBook = useStore((s) => s.priceBook);
  const mode = useStore((s) => s.mode);
  const ingName = useIngName();
  const r = recipeId && getRecipe(recipeId, prefs);
  if (!r) return null;
  const factor = plan?.factor ?? 0.5;
  const c = recipeCost(r, factor, priceBook, costStores(mode, prefs));
  const people = Math.round(factor * 4 * 10) / 10;
  return (
    <Sheet open onClose={onClose}>
      <MealArt recipe={r} className="recipe-hero" credit />
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 24 }}>{r[lang] || r.fr}</h1>
          <div className="meta"><Duration min={r.time} /><span>· {t(`diff_${r.difficulty}`)}</span><span>· {t('servings_for', { n: people })}</span></div>
        </div>
        {r.ai && <span className="badge ai">IA</span>}
      </div>
      <div className="kpis">
        <div className="kpi"><b className="num">{formatTnd(c.total, lang, { decimals: 2 })}</b><span>{t('cost')}</span></div>
        <div className="kpi"><b className="num">{formatTnd(c.total / Math.max(1, people), lang, { decimals: 2 })}</b><span>{t('cost_person')}</span></div>
        <div className="kpi"><b className="num">{r.nutrition?.kcal ?? '—'}</b><span>{t('kcal')}</span></div>
      </div>
      {!c.allVerified && <p className="faint" style={{ marginTop: 0 }}>{t('cost_breakdown', { v: formatTnd(c.verified, lang), e: formatTnd(c.estimated, lang) })} — {t('estimate_long')}</p>}

      <h2 style={{ marginTop: 18 }}>{t('ingredients')}</h2>
      <div className="card flat" style={{ padding: '4px 14px' }}>
        {c.lines.map((l) => (
          <div key={l.id} className="ing-row">
            <span className="grow">{ingName(l.id)}</span>
            <span className="faint num">{formatQty(l.qty, (getUnit(l.id)), lang)}</span>
            <span className="num" style={{ minWidth: 72, textAlign: 'end', fontWeight: 650 }}>{formatTnd(l.cost, lang, { decimals: 2 })}</span>
            {l.source === 'verified' ? <RetailerTag id={l.retailer} small /> : <SourceBadge source={l.source} />}
          </div>
        ))}
      </div>

      <h2 style={{ marginTop: 20 }}>{t('steps')}</h2>
      <ol className="steps">{(r.steps[lang] || r.steps.fr).map((s, i) => <li key={i}><span>{s}</span></li>)}</ol>

      {r.nutrition && (<>
        <h3 style={{ marginTop: 16, marginBottom: 8 }}>{t('nutrition')}</h3>
        <div className="kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="kpi"><b>{r.nutrition.kcal}</b><span>{t('kcal')}</span></div>
          <div className="kpi"><b>{r.nutrition.protein} g</b><span>{t('protein')}</span></div>
          <div className="kpi"><b>{r.nutrition.carbs} g</b><span>{t('carbs')}</span></div>
          <div className="kpi"><b>{r.nutrition.fat} g</b><span>{t('fat')}</span></div>
        </div>
      </>)}
    </Sheet>
  );
}

const getUnit = (id) => INGREDIENT_BY_ID[id]?.unit || 'pc';

function ChooseRecipeSheet({ target, onClose }) {
  const t = useT(); const lang = useLang();
  const prefs = useStore((s) => s.prefs);
  const plan = useStore((s) => s.plan);
  const priceBook = useStore((s) => s.priceBook);
  const mode = useStore((s) => s.mode);
  const aiAvailable = useStore((s) => s.aiAvailable);
  const { setMeal, addCustomRecipe, showToast } = useStore.getState();
  const [q, setQ] = useState('');
  const [aiReq, setAiReq] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => {
    if (!target) return [];
    const custom = (prefs.customRecipes || []).filter((r) => r.meal.includes(target.slot));
    const all = [...eligibleRecipes(prefs, target.slot), ...custom];
    const stores = costStores(mode, prefs);
    return all
      .filter((r) => !q || (r.fr + ' ' + r.ar).toLowerCase().includes(q.toLowerCase()))
      .map((r) => ({ r, cost: recipeCost(r, plan.factor, priceBook, stores).total }))
      .sort((a, b) => a.cost - b.cost);
  }, [target, prefs, q, plan, priceBook, mode]);
  if (!target) return null;

  const createAi = async () => {
    setBusy(true);
    try {
      const { recipe } = await api('/ai/recipe', { method: 'POST', body: { prefs, request: aiReq }, timeout: 120000 });
      addCustomRecipe(recipe);
      setMeal(target.day, target.slot, recipe.id);
      onClose();
    } catch (e) { showToast(e.status === 501 || e.status === 0 ? t('ai_unavailable') : t('error')); }
    finally { setBusy(false); }
  };

  return (
    <Sheet open onClose={onClose} title={`${t('choose_recipe')} · ${t(target.slot)}`}>
      <div className="search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_recipes')} /></div>
      {aiAvailable && (
        <div className="card flat" style={{ marginTop: 12 }}>
          <div className="row" style={{ marginBottom: 8 }}><Wand2 size={18} color="#5b3cc4" /><b>{t('ai_recipe')}</b></div>
          <div className="row"><input className="input" value={aiReq} onChange={(e) => setAiReq(e.target.value)} placeholder={t('ai_recipe_prompt')} /><button className="btn primary sm" onClick={createAi} disabled={busy}>{busy ? <span className="spinner" /> : t('create')}</button></div>
        </div>
      )}
      <div className="stack" style={{ marginTop: 12 }}>
        {list.map(({ r, cost }) => (
          <button key={r.id} className="meal-card" style={{ width: '100%', textAlign: 'start' }} onClick={() => { setMeal(target.day, target.slot, r.id); onClose(); }}>
            <MealArt recipe={r} />
            <div className="meal-body">
              <span className="meal-title">{r[lang] || r.fr}</span>
              <div className="meta"><Duration min={r.time} /><span className="num" style={{ fontWeight: 700 }}>{formatTnd(cost, lang)}</span>{r.ai && <span className="badge ai">IA</span>}</div>
            </div>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
