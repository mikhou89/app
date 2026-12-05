import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Home, CalendarDays, ShoppingBasket, Scale, Settings, BadgeCheck, CircleHelp, Minus, Plus, Clock } from 'lucide-react';
import { RETAILERS, isStale, formatTnd, ingredientName, INGREDIENT_BY_ID, CATEGORIES } from '@qoffa/shared';
import { useStore } from './store.js';
import { useT, useLang, formatDate } from './i18n.js';
import { RECIPE_IMAGES } from './recipeImages.js';

export const RETAILER = Object.fromEntries(RETAILERS.map((r) => [r.id, r]));

export function Sheet({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="sheet-handle" />
        {title !== undefined && (
          <div className="sheet-head">
            <h2 style={{ margin: 0 }}>{title}</h2>
            <button className="icon-btn sm" onClick={onClose} aria-label="close"><X size={18} /></button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function RetailerTag({ id, small }) {
  const r = RETAILER[id];
  if (!r) return null;
  return <span className="retailer-tag" style={{ background: r.color, fontSize: small ? 11 : undefined }}>{r.name}</span>;
}

/** The single place that decides how a price is labelled. */
export function SourceBadge({ source, offer }) {
  const t = useT(); const lang = useLang();
  if (source === 'verified') {
    const stale = isStale(offer);
    return (
      <span className={`badge ${stale ? 'stale' : 'verified'}`} title={offer?.verifiedAt ? t('verified_at', { d: formatDate(offer.verifiedAt, lang) }) : ''}>
        <BadgeCheck size={12} /> {stale ? t('stale') : t('verified')}
      </span>
    );
  }
  if (source === 'estimate') return <span className="badge estimate" title={t('estimate_long')}><CircleHelp size={12} /> {t('estimate')}</span>;
  return <span className="badge unavailable">{t('unavailable')}</span>;
}

export function Money({ v, className = '' }) {
  const lang = useLang();
  return <span className={`num ${className}`}>{formatTnd(v, lang)}</span>;
}

export function StoreSwitcher({ includeCompare = true }) {
  const t = useT();
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);
  const stores = useStore((s) => s.prefs.stores);
  const opts = [...(includeCompare ? [{ id: 'compare', name: t('compare_all'), color: '#1f1c17' }] : []), ...RETAILERS.filter((r) => stores.includes(r.id))];
  return (
    <div className="store-switch" role="tablist">
      {opts.map((o) => (
        <button key={o.id} role="tab" aria-selected={mode === o.id} className={`store-chip ${mode === o.id ? 'active' : ''}`} style={{ '--chip': o.color }} onClick={() => setMode(o.id)}>
          <span className="dot" style={{ background: o.id === 'compare' ? 'conic-gradient(#1E5BC6 0 33%, #D71920 0 66%, #F07D00 0)' : o.color }} />
          {o.name}
        </button>
      ))}
    </div>
  );
}

export function Counter({ label, value, onChange, min = 0, max = 12 }) {
  return (
    <div className="counter">
      <span style={{ fontWeight: 700 }}>{label}</span>
      <div className="ctl">
        <button className="icon-btn" onClick={() => onChange(Math.max(min, value - 1))} aria-label="-"><Minus size={18} /></button>
        <span className="val num">{value}</span>
        <button className="icon-btn" onClick={() => onChange(Math.min(max, value + 1))} aria-label="+"><Plus size={18} /></button>
      </div>
    </div>
  );
}

export function BottomNav({ tab, setTab, listCount }) {
  const t = useT();
  const items = [
    ['home', Home, t('nav_home')], ['plan', CalendarDays, t('nav_plan')], ['list', ShoppingBasket, t('nav_list')],
    ['compare', Scale, t('nav_compare')], ['settings', Settings, t('nav_settings')],
  ];
  return (
    <nav className="bottom-nav"><div className="inner">
      {items.map(([id, Icon, label]) => (
        <button key={id} className={`nav-btn ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)} aria-current={tab === id}>
          <span className="pill"><Icon size={21} strokeWidth={tab === id ? 2.4 : 2} /></span>
          {label}
          {id === 'list' && listCount > 0 && <span className="count num">{listCount}</span>}
        </button>
      ))}
    </div></nav>
  );
}

export function Toast() {
  const toast = useStore((s) => s.toast);
  if (!toast) return null;
  return createPortal(<div className="toast" key={toast.id} role="status">{toast.msg}</div>, document.body);
}

export function MealArt({ recipe, className = 'meal-art', credit = false, children }) {
  const img = RECIPE_IMAGES[recipe?.id];
  const hue = recipe?.hue ?? 30;
  return (
    <div className={className} style={{ background: `radial-gradient(120% 120% at 30% 20%, hsl(${hue} 85% 88%), hsl(${hue} 70% 72%))` }}>
      {img ? <img src={img.src} alt="" loading="lazy" /> : <span aria-hidden>{recipe?.emoji || '🍽️'}</span>}
      {img && credit && <a className="credit" dir="ltr" href={img.source} target="_blank" rel="noopener noreferrer">📷 {img.credit}</a>}
      {children}
    </div>
  );
}

export function Duration({ min }) {
  const t = useT();
  const v = min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60}` : ''}` : `${min} ${t('min')}`;
  return <span><Clock size={14} /> {v}</span>;
}

export function ingredientEmoji(id) {
  return INGREDIENT_EMOJI[id] || CATEGORIES.find((c) => c.id === INGREDIENT_BY_ID[id]?.cat)?.icon || '🛒';
}

export function IngredientThumb({ id, offer }) {
  const icon = ingredientEmoji(id);
  return <div className="thumb">{offer?.image ? <img src={offer.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : icon}</div>;
}

export function useIngName() {
  const lang = useLang();
  return (id) => ingredientName(id, lang);
}

const INGREDIENT_EMOJI = {
  tomate: '🍅', oignon: '🧅', ail: '🧄', pomme_de_terre: '🥔', poivron: '🫑', piment: '🌶️', carotte: '🥕', courgette: '🥒', aubergine: '🍆',
  navet: '🥬', potiron: '🎃', petits_pois: '🫛', concombre: '🥒', laitue: '🥬', citron: '🍋', persil: '🌿', coriandre: '🌿', menthe: '🌱',
  banane: '🍌', pomme: '🍎', orange: '🍊', dattes: '🌴', poulet: '🍗', escalope: '🥩', agneau: '🍖', boeuf: '🥩', viande_hachee: '🥩', merguez: '🌭',
  dinde_fumee: '🥓', poisson: '🐟', sardine: '🐟', crevette: '🦐', thon: '🥫', oeuf: '🥚', lait: '🥛', lben: '🥛', yaourt: '🍶', beurre: '🧈',
  fromage_rape: '🧀', mozzarella: '🧀', fromage_portion: '🧀', ricotta: '🧀', huile_olive: '🫒', huile: '🌻', semoule: '🌾', pates: '🍝', riz: '🍚',
  farine: '🌾', pain: '🥖', pain_mie: '🍞', feuille_brick: '🫓', frik: '🌾', pois_chiches: '🫘', lentilles: '🫘', haricots_blancs: '🫘',
  concentre_tomate: '🥫', harissa: '🌶️', sel: '🧂', sucre: '🍬', cumin: '🫙', carvi: '🫙', tabel: '🫙', paprika: '🫙', curcuma: '🫙', poivre: '🫙',
  olives: '🫒', capres: '🫙', mloukhia_poudre: '🍃', bsissa: '🥣', halwa: '🍯', miel: '🍯', confiture: '🍓', cafe: '☕', the: '🍵', levure: '🍞',
  sauce_tomate: '🥫', amandes: '🌰', cacahuetes: '🥜', flocons_avoine: '🥣', eau: '💧', jus: '🧃', liquide_vaisselle: '🧽', javel: '🧴', lessive: '🧺',
  papier_toilette: '🧻',
};
