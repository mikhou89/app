import { useMemo, useState } from 'react';
import { Search, ExternalLink, Info } from 'lucide-react';
import { INGREDIENTS, CATEGORIES, compareIngredient, formatTnd, formatQty, RETAILERS } from '@qoffa/shared';
import { useStore } from '../store.js';
import { useT, useLang, formatDate } from '../i18n.js';
import { StoreSwitcher, RetailerTag, SourceBadge, IngredientThumb, useIngName, RETAILER, ingredientEmoji } from '../components.jsx';
import { CompareSheet } from './Shopping.jsx';

export default function Compare({ go }) {
  const t = useT(); const lang = useLang();
  const priceBook = useStore((s) => s.priceBook);
  const retailers = useStore((s) => s.retailers);
  const serverStatus = useStore((s) => s.serverStatus);
  const mode = useStore((s) => s.mode);
  const ingName = useIngName();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [sel, setSel] = useState(null);

  const rows = useMemo(() => INGREDIENTS
    .filter((i) => i.cat !== 'entretien' || priceBook[i.id])
    .filter((i) => cat === 'all' || i.cat === cat)
    .filter((i) => !q || (i.fr + ' ' + i.ar).toLowerCase().includes(q.toLowerCase()))
    .map((i) => ({ i, cmp: compareIngredient(i.id, i.pack, priceBook) })), [q, cat, priceBook]);

  const liveCount = (retailers || []).filter((r) => r.status === 'live').length;
  const anyOffers = Object.keys(priceBook).length > 0;

  return (
    <div className="screen">
      <h1>{t('compare_title')}</h1>
      <StoreSwitcher />
      <button className="banner info" style={{ marginTop: 12, width: '100%', textAlign: 'start' }} onClick={() => go('settings')}>
        <Info size={18} style={{ flex: 'none' }} />
        <span>{serverStatus === 'none' ? t('no_server') : serverStatus === 'offline' ? t('st_offline') : `${t('data_status')} : ${liveCount}/3 ${t('st_live').toLowerCase()}`}{!anyOffers && ` — ${t('no_offer')}`}. {t('honesty_title')} →</span>
      </button>

      <div className="search" style={{ marginTop: 12 }}><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_product')} /></div>
      <div className="store-switch" style={{ marginTop: 10 }}>
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>{t('catalogue')}</button>
        {CATEGORIES.filter((c) => c.id !== 'autres').map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} style={{ flex: 'none' }} onClick={() => setCat(c.id)}>{c.icon} {t(`cat_${c.id}`)}</button>)}
      </div>

      {mode !== 'compare' ? (
        <div className="product-grid" style={{ marginTop: 14 }}>
          {rows.map(({ i, cmp }) => {
            const row = cmp.rows.find((r) => r.retailer === mode);
            const o = row?.best?.offer;
            return (
              <button key={i.id} className="product" style={{ textAlign: 'start' }} onClick={() => setSel({ key: i.id, ingredientId: i.id, qty: i.pack, unit: i.unit })}>
                <div className="pimg">{o?.image ? <img src={o.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span>{ingredientEmoji(i.id)}</span>}</div>
                <div className="small" style={{ fontWeight: 700 }}>{o ? o.name : ingName(i.id)}</div>
                {o ? (<>
                  <div className="row" style={{ gap: 6 }}><span className="price-big num">{formatTnd(o.price, lang)}</span>{o.promo?.oldPrice && <span className="strike num">{formatTnd(o.promo.oldPrice, lang)}</span>}</div>
                  <div className="faint num">{formatTnd(o.unitPrice, lang)}/{o.size.unit}</div>
                  <SourceBadge source="verified" offer={o} />
                </>) : (<>
                  <span className="faint">{t('no_offer')}</span>
                  <span className="faint num">{t('estimate')} ≈ {formatTnd(i.est, lang, { decimals: 2 })}/{i.unit}</span>
                </>)}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="stack" style={{ marginTop: 14 }}>
          {rows.map(({ i, cmp }) => (
            <button key={i.id} className="item" style={{ width: '100%', marginBottom: 0, alignItems: 'flex-start' }} onClick={() => setSel({ key: i.id, ingredientId: i.id, qty: i.pack, unit: i.unit })}>
              <IngredientThumb id={i.id} offer={cmp.rows.find((r) => r.cheapest)?.best?.offer} />
              <div className="grow" style={{ textAlign: 'start' }}>
                <div className="item-name">{ingName(i.id)} <span className="faint">· {formatQty(i.pack, i.unit, lang)}</span></div>
                <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
                  {cmp.rows.map((r) => (
                    <span key={r.retailer} className="small row" style={{ gap: 4, padding: '3px 8px', borderRadius: 10, background: r.cheapest ? 'var(--olive-soft)' : 'var(--sand)', fontWeight: r.cheapest ? 800 : 600 }}>
                      <span className="status-dot" style={{ background: RETAILER[r.retailer].color, width: 8, height: 8 }} />
                      {r.best ? <span className="num">{formatTnd(r.best.cost, lang, { decimals: 2 })}</span> : <span className="faint">—</span>}
                    </span>
                  ))}
                </div>
                {!cmp.cheapest && <div className="faint" style={{ marginTop: 4 }}>{t('estimate')} ≈ {formatTnd(i.est * i.pack, lang, { decimals: 2 })} · {t('estimate_long')}</div>}
              </div>
            </button>
          ))}
        </div>
      )}
      <CompareSheet item={sel} onClose={() => setSel(null)} />
    </div>
  );
}
