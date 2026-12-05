import { useState } from 'react';
import { ChevronLeft, Sparkles } from 'lucide-react';
import { INGREDIENTS, RESTRICTION_GROUPS, RETAILERS, MEAL_SLOTS, formatTnd } from '@qoffa/shared';
import { useStore } from '../store.js';
import { useT, useLang } from '../i18n.js';
import { Counter } from '../components.jsx';

const STEPS = ['household', 'budget', 'equipment', 'cuisine', 'diet', 'ingredients', 'stores'];
const EQUIPMENT = [['gas', '🔥'], ['electric', '♨️'], ['oven', '🍞'], ['microwave', '📡'], ['airfryer', '🍟'], ['blender', '🥤']];
const CUISINES = [['tunisian', '🇹🇳'], ['mediterranean', '🫒'], ['international', '🌍']];
const DIETS = ['omnivore', 'vegetarian', 'pescatarian', 'vegan'];
const SLOT_ICON = { breakfast: '☕', lunch: '🍲', dinner: '🌙', snack: '🍎' };
const LIKEABLE = ['poulet', 'agneau', 'boeuf', 'poisson', 'sardine', 'crevette', 'thon', 'oeuf', 'pois_chiches', 'lentilles', 'pates', 'riz', 'semoule', 'pomme_de_terre', 'courgette', 'aubergine', 'poivron', 'carotte', 'petits_pois', 'fromage_rape', 'olives', 'harissa', 'merguez', 'viande_hachee'];

export default function Onboarding({ onDone }) {
  const t = useT(); const lang = useLang();
  const prefs = useStore((s) => s.prefs);
  const setPrefs = useStore((s) => s.setPrefs);
  const [step, setStep] = useState(-1);
  const [busy, setBusy] = useState(false);

  const toggle = (key, v) => setPrefs({ [key]: prefs[key].includes(v) ? prefs[key].filter((x) => x !== v) : [...prefs[key], v] });
  const eaters = prefs.adults + prefs.children;

  if (step === -1) {
    return (
      <div className="ob">
        <div className="ob-welcome">
          <div className="ob-art">
            <span className="plate">🥘</span>
            <span className="float" style={{ top: '14%', left: '12%', animationDelay: '.1s' }}>🍅</span>
            <span className="float" style={{ top: '18%', right: '14%', animationDelay: '.2s' }}>🫒</span>
            <span className="float" style={{ bottom: '16%', left: '18%', animationDelay: '.3s' }}>🌶️</span>
            <span className="float" style={{ bottom: '12%', right: '16%', animationDelay: '.4s' }}>🧺</span>
          </div>
          <div>
            <div className="brand" style={{ marginBottom: 10 }}><span className="brand-mark">🧺</span>{t('appName')}</div>
            <h1>{t('ob_welcome_title')}</h1>
            <p className="muted" style={{ fontSize: 17, margin: 0 }}>{t('ob_welcome_text')}</p>
          </div>
          <div className="seg" style={{ maxWidth: 240 }}>
            <button className={lang === 'fr' ? 'on' : ''} onClick={() => setPrefs({ lang: 'fr' })}>Français</button>
            <button className={lang === 'ar' ? 'on' : ''} onClick={() => setPrefs({ lang: 'ar' })}>تونسي</button>
          </div>
          <button className="btn primary block" onClick={() => setStep(0)}>{t('ob_start')}</button>
          <p className="faint" style={{ textAlign: 'center', margin: 0 }}>{t('disclaimer')}</p>
        </div>
      </div>
    );
  }

  const id = STEPS[step];
  const canNext = (id !== 'cuisine' || prefs.cuisines.length) && (id !== 'stores' || prefs.stores.length) && (id !== 'household' || (eaters > 0 && prefs.slots.length)) && (id !== 'equipment' || prefs.equipment.length);
  const next = async () => {
    if (step < STEPS.length - 1) { setStep(step + 1); window.scrollTo(0, 0); return; }
    setBusy(true);
    await onDone();
    setBusy(false);
  };

  return (
    <div className="ob">
      <div className="row between" style={{ marginBottom: 10 }}>
        <button className="icon-btn" onClick={() => setStep(step - 1)} aria-label={t('ob_back')}><ChevronLeft className="flip" size={20} /></button>
        <span className="faint">{t('ob_step', { n: step + 1, total: STEPS.length })}</span>
        <span style={{ width: 40 }} />
      </div>
      <div className="ob-progress">{STEPS.map((s, i) => <div key={s} className={i <= step ? 'done' : ''} />)}</div>

      <div className="ob-body" key={id}>
        {id === 'household' && (<>
          <h1>{t('ob_household')}</h1><p className="muted">{t('ob_household_sub')}</p>
          <div className="stack">
            <Counter label={`🧑 ${t('adults')}`} value={prefs.adults} onChange={(v) => setPrefs({ adults: v })} />
            <Counter label={`🧒 ${t('children')}`} value={prefs.children} onChange={(v) => setPrefs({ children: v })} />
            <Counter label={`📅 ${t('days')}`} value={prefs.days} min={1} max={7} onChange={(v) => setPrefs({ days: v })} />
          </div>
          <h3 style={{ margin: '22px 0 10px' }}>{t('meals_per_day')}</h3>
          <div className="option-grid">
            {MEAL_SLOTS.map((s) => (
              <button key={s} className={`option ${prefs.slots.includes(s) ? 'on' : ''}`} onClick={() => toggle('slots', s)} aria-pressed={prefs.slots.includes(s)}>
                <span className="ico">{SLOT_ICON[s]}</span><span className="t">{t(s)}</span>
              </button>
            ))}
          </div>
          <p className="faint" style={{ textAlign: 'center' }}>{t('meals_week', { n: prefs.slots.length * prefs.days })}</p>
        </>)}

        {id === 'budget' && (<>
          <h1>{t('ob_budget')}</h1><p className="muted">{t('ob_budget_sub')}</p>
          <div className="budget-display">
            <input inputMode="numeric" aria-label={t('budget')} value={prefs.budget} onChange={(e) => { const v = Number(e.target.value.replace(/\D/g, '')); setPrefs({ budget: Math.min(5000, v) }); }} />
            <span className="cur">{lang === 'ar' ? 'د.ت' : 'DT'}</span>
          </div>
          <input type="range" min={30} max={800} step={5} value={Math.min(800, prefs.budget)} onChange={(e) => setPrefs({ budget: Number(e.target.value) })} aria-label={t('budget')} />
          <div className="presets">
            {[80, 120, 150, 200, 300].map((v) => <button key={v} className={`chip ${prefs.budget === v ? 'on' : ''}`} onClick={() => setPrefs({ budget: v })}>{v}</button>)}
          </div>
          <p className="muted" style={{ textAlign: 'center', marginTop: 18 }}>{t('per_person_week', { v: formatTnd(prefs.budget / Math.max(1, eaters), lang, { decimals: 1 }) })}</p>
        </>)}

        {id === 'equipment' && (<>
          <h1>{t('ob_equipment')}</h1><p className="muted">{t('ob_equipment_sub')}</p>
          <div className="option-grid">
            {EQUIPMENT.map(([e, ico]) => (
              <button key={e} className={`option ${prefs.equipment.includes(e) ? 'on' : ''}`} onClick={() => toggle('equipment', e)} aria-pressed={prefs.equipment.includes(e)}>
                <span className="ico">{ico}</span><span className="t">{t(`eq_${e}`)}</span>
              </button>
            ))}
          </div>
        </>)}

        {id === 'cuisine' && (<>
          <h1>{t('ob_cuisine')}</h1><p className="muted">{t('ob_cuisine_sub')}</p>
          <div className="stack">
            {CUISINES.map(([c, ico]) => (
              <button key={c} className={`option ${prefs.cuisines.includes(c) ? 'on' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 70, width: '100%' }} onClick={() => toggle('cuisines', c)} aria-pressed={prefs.cuisines.includes(c)}>
                <span className="ico">{ico}</span><span className="t" style={{ fontSize: 18 }}>{t(`cu_${c}`)}</span>
              </button>
            ))}
          </div>
          <h3 style={{ margin: '22px 0 10px' }}>{t('ob_diet')}</h3>
          <div className="chips">
            {DIETS.map((d) => <button key={d} className={`chip ${prefs.diet === d ? 'on' : ''}`} onClick={() => setPrefs({ diet: d })}>{t(`diet_${d}`)}</button>)}
          </div>
        </>)}

        {id === 'diet' && (<>
          <h1>{t('ob_diet')}</h1><p className="muted">{t('ob_diet_sub')}</p>
          <div className="chips">
            {RESTRICTION_GROUPS.map((g) => (
              <button key={g.id} className={`chip ${prefs.restrictions.includes(g.id) ? 'no' : ''}`} onClick={() => toggle('restrictions', g.id)} aria-pressed={prefs.restrictions.includes(g.id)}>{t(`rs_${g.id}`)}</button>
            ))}
          </div>
        </>)}

        {id === 'ingredients' && (<>
          <h1>{t('ob_ingredients')}</h1><p className="muted">{t('ob_ingredients_sub')}</p>
          <div className="chips">
            {LIKEABLE.map((iid) => {
              const ing = INGREDIENTS.find((i) => i.id === iid);
              const liked = prefs.likes.includes(iid); const disliked = prefs.dislikes.includes(iid);
              const cycle = () => {
                if (!liked && !disliked) setPrefs({ likes: [...prefs.likes, iid] });
                else if (liked) setPrefs({ likes: prefs.likes.filter((x) => x !== iid), dislikes: [...prefs.dislikes, iid] });
                else setPrefs({ dislikes: prefs.dislikes.filter((x) => x !== iid) });
              };
              return <button key={iid} className={`chip ${liked ? 'on' : disliked ? 'no' : ''}`} onClick={cycle}>{liked ? '♥ ' : ''}{lang === 'ar' ? ing.ar : ing.fr}</button>;
            })}
          </div>
        </>)}

        {id === 'stores' && (<>
          <h1>{t('ob_stores')}</h1><p className="muted">{t('ob_stores_sub')}</p>
          <div className="stack">
            {RETAILERS.map((r) => (
              <button key={r.id} className={`option ${prefs.stores.includes(r.id) ? 'on' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 70, width: '100%', borderColor: prefs.stores.includes(r.id) ? r.color : undefined }} onClick={() => toggle('stores', r.id)} aria-pressed={prefs.stores.includes(r.id)}>
                <span className="retailer-tag" style={{ background: r.color, fontSize: 15, padding: '6px 12px' }}>{r.name}</span>
              </button>
            ))}
            <button className={`chip ${prefs.stores.length === 3 ? 'on' : ''}`} onClick={() => setPrefs({ stores: RETAILERS.map((r) => r.id) })}>{t('all_three')}</button>
          </div>
          <p className="faint" style={{ marginTop: 18 }}>{t('disclaimer')}</p>
        </>)}
      </div>

      <div className="ob-foot">
        <button className="btn primary block" disabled={!canNext || busy} onClick={next}>
          {busy ? <span className="spinner" /> : step === STEPS.length - 1 ? <><Sparkles size={18} /> {t('ob_finish')}</> : t('ob_next')}
        </button>
      </div>
    </div>
  );
}
