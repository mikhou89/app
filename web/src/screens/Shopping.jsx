import { useMemo, useState } from 'react';
import { Check, Plus, Minus, Trash2, Scale, Share2, ExternalLink, Search, Info } from 'lucide-react';
import { INGREDIENTS, CATEGORIES, compareIngredient, formatQty, formatTnd, RETAILERS } from '@qoffa/shared';
import { useStore } from '../store.js';
import { useT, useLang, formatDate } from '../i18n.js';
import { useList } from '../derived.js';
import { Sheet, StoreSwitcher, SourceBadge, RetailerTag, Money, IngredientThumb, useIngName, RETAILER } from '../components.jsx';

export default function Shopping() {
  const t = useT(); const lang = useLang();
  const list = useList();
  const prefs = useStore((s) => s.prefs);
  const mode = useStore((s) => s.mode);
  const { editItem, removeManual, showToast } = useStore.getState();
  const ingName = useIngName();
  const [cmp, setCmp] = useState(null); // item
  const [adding, setAdding] = useState(false);

  const remaining = prefs.budget - list.totals.total;
  const counted = list.items.filter((i) => !i.removed && !i.haveIt);
  const done = counted.filter((i) => i.checked).length;

  const share = async () => {
    const lines = list.groups.flatMap((g) => [`\n${t(`cat_${g.id}`)}`, ...g.items.filter((i) => !i.haveIt).map((i) => `${i.checked ? '✓' : '•'} ${i.ingredientId ? ingName(i.ingredientId) : i.name} — ${formatQty(i.qty, i.unit, lang)}${i.source === 'verified' ? ` (${RETAILER[i.retailer]?.name} ${formatTnd(i.subtotal, lang)})` : ''}`)]);
    const text = `${t('list_title')} — Qoffa\n${lines.join('\n')}\n\n${t('basket')}: ${formatTnd(list.totals.total, lang)}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); showToast(t('copied')); } } catch { /* cancelled */ }
  };

  return (
    <div className="screen">
      <div className="row between" style={{ marginBottom: 12 }}>
        <div><h1 style={{ margin: 0 }}>{t('list_title')}</h1><span className="faint">{t('items', { n: counted.length })} · {done}/{counted.length} {t('checked').toLowerCase()}</span></div>
        <div className="row" style={{ gap: 8 }}>
          <button className="icon-btn" onClick={share} aria-label={t('share_list')}><Share2 size={18} /></button>
          <button className="icon-btn" onClick={() => setAdding(true)} aria-label={t('add_item')} style={{ background: 'var(--olive)', color: '#fff' }}><Plus size={20} /></button>
        </div>
      </div>
      <StoreSwitcher />

      {mode === 'compare' && list.optimisation?.best && list.optimisation.best.covered > 0 && (
        <div className="card flat" style={{ marginTop: 12 }}>
          <div className="row between"><b>{t('split_basket')}</b><span className="row" style={{ gap: 4 }}>{list.optimisation.best.usedStores.map((s) => <RetailerTag key={s} id={s} small />)}</span></div>
          <p className="faint" style={{ margin: '6px 0 8px' }}>{t('split_explain')}</p>
          <div className="row wrap" style={{ gap: 12 }}>
            {RETAILERS.filter((r) => list.totals.byRetailer[r.id] > 0).map((r) => <span key={r.id} className="small"><b style={{ color: r.color }}>{r.name}</b> <Money v={list.totals.byRetailer[r.id]} /></span>)}
          </div>
        </div>
      )}
      {list.totals.estimated > 0 && (
        <div className="banner info" style={{ marginTop: 12 }}><Info size={18} style={{ flex: 'none' }} /><span>{t('unpriced_items', { n: counted.filter((i) => i.source !== 'verified').length })} — {t('estimate_long')}.</span></div>
      )}

      {!list.items.length && <div className="empty"><div className="e">🧺</div><p>{t('list_empty')}</p></div>}

      {list.groups.map((g) => {
        const active = g.items.filter((i) => !i.haveIt);
        const pantry = g.items.filter((i) => i.haveIt);
        return (
          <div className="list-group" key={g.id}>
            <h3><span>{g.icon}</span>{t(`cat_${g.id}`)}<span className="faint">({active.length})</span></h3>
            {active.map((i) => (
              <div key={i.key} className={`item ${i.checked ? 'done' : ''}`}>
                <button className={`check ${i.checked ? 'on' : ''}`} onClick={() => editItem(i.key, { checked: !i.checked })} aria-label={t('checked')} aria-pressed={i.checked}>{i.checked && <Check size={16} strokeWidth={3} />}</button>
                <IngredientThumb id={i.ingredientId} offer={i.offer} />
                <button className="grow" style={{ textAlign: 'start', minWidth: 0 }} onClick={() => i.ingredientId && setCmp(i)}>
                  <div className="item-name ellipsis">{i.ingredientId ? ingName(i.ingredientId) : i.name}</div>
                  <div className="faint ellipsis">
                    {formatQty(i.qty, i.unit, lang)}
                    {i.offer && ` · ${i.offer.byWeight ? formatTnd(i.offer.unitPrice, lang) + '/kg' : `${i.packs} × ${i.offer.name}`}`}
                  </div>
                  <div className="row" style={{ gap: 5, marginTop: 3 }}>
                    {i.source === 'verified' && <RetailerTag id={i.retailer} small />}
                    <SourceBadge source={i.source} offer={i.offer} />
                    {i.offer?.promo?.oldPrice && <span className="badge promo">{t('promo')}</span>}
                  </div>
                </button>
                <div className="item-price">
                  <b className="num">{i.source === 'unavailable' ? '—' : formatTnd(i.subtotal, lang, { decimals: 2 })}</b>
                  <div className="row" style={{ gap: 4, marginTop: 4, justifyContent: 'flex-end' }}>
                    {i.ingredientId && <button className="icon-btn sm" onClick={() => setCmp(i)} aria-label={t('compare')}><Scale size={15} /></button>}
                    <button className="icon-btn sm" onClick={() => (i.manual ? removeManual(i.key) : editItem(i.key, { removed: true }))} aria-label={t('remove')}><Trash2 size={15} /></button>
                  </div>
                </div>
              </div>
            ))}
            {pantry.length > 0 && (
              <div className="card flat" style={{ padding: '10px 12px' }}>
                <div className="faint" style={{ marginBottom: 6 }}>{t('pantry_note')}</div>
                <div className="chips">{pantry.map((i) => <button key={i.key} className="chip on" style={{ padding: '6px 10px', fontSize: 13 }} onClick={() => editItem(i.key, { haveIt: false })}>✓ {ingName(i.ingredientId)}</button>)}</div>
              </div>
            )}
          </div>
        );
      })}

      {list.items.some((i) => i.removed) && (
        <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => list.items.filter((i) => i.removed).forEach((i) => editItem(i.key, { removed: false }))}>↺ {list.items.filter((i) => i.removed).length} × {t('remove').toLowerCase()}</button>
      )}

      {list.items.length > 0 && (
        <div className="total-bar">
          <div><div style={{ opacity: .7, fontSize: 13 }}>{t('basket')}</div><b className="num">{formatTnd(list.totals.total, lang, { decimals: 2 })}</b></div>
          <div style={{ textAlign: 'end' }}>
            <div style={{ opacity: .7, fontSize: 13 }}>{remaining >= 0 ? t('remaining') : t('over_budget')}</div>
            <b className="num" style={{ color: remaining >= 0 ? '#9be3a7' : '#ff9b85', fontSize: 18 }}>{formatTnd(Math.abs(remaining), lang, { decimals: 2 })}</b>
          </div>
        </div>
      )}

      <CompareSheet item={cmp} onClose={() => setCmp(null)} />
      <AddItemSheet open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

export function CompareSheet({ item, onClose }) {
  const t = useT(); const lang = useLang();
  const priceBook = useStore((s) => s.priceBook);
  const edits = useStore((s) => s.edits);
  const { editItem } = useStore.getState();
  const ingName = useIngName();
    if (!item) return null;
  const qty = Math.max(0.05, item.qty);
  const cmp = compareIngredient(item.ingredientId, qty, priceBook);
  const offers = (priceBook[item.ingredientId] || []);
  const e = edits[item.key] || {};
  const step = item.unit === 'pc' ? 1 : item.unit === 'kg' ? 0.25 : 0.25;
  return (
    <Sheet open onClose={onClose} title={ingName(item.ingredientId)}>
      <div className="counter" style={{ marginBottom: 14 }}>
        <span style={{ fontWeight: 700 }}>{t('quantity')}</span>
        <div className="ctl">
          <button className="icon-btn" onClick={() => editItem(item.key, { qty: Math.max(step, Math.round((qty - step) * 100) / 100) })}><Minus size={18} /></button>
          <span className="val num" style={{ fontSize: 18, minWidth: 70 }}>{formatQty(qty, item.unit, lang)}</span>
          <button className="icon-btn" onClick={() => editItem(item.key, { qty: Math.round((qty + step) * 100) / 100 })}><Plus size={18} /></button>
        </div>
      </div>

      <h3 style={{ marginBottom: 4 }}>{t('compare_prices')}</h3>
      {cmp.rows.map(({ retailer, best, diff, cheapest }) => (
        <button key={retailer} className={`cmp-row ${cheapest ? 'best' : ''}`} style={{ width: '100%', textAlign: 'start', outline: e.store === retailer ? `2px solid ${RETAILER[retailer].color}` : undefined }} onClick={() => editItem(item.key, { store: e.store === retailer ? undefined : retailer, offerKey: undefined })}>
          <RetailerTag id={retailer} />
          <div className="grow">
            {best ? (<>
              <div className="small ellipsis" style={{ fontWeight: 650 }}>{best.offer.name}</div>
              <div className="faint">{best.byWeight ? `${formatTnd(best.offer.unitPrice, lang)}/kg` : `${best.packs} × ${formatQty(best.offer.size.value, best.offer.size.unit, lang)} · ${formatTnd(best.offer.unitPrice, lang)}/${best.offer.size.unit}`}</div>
              <div className="faint">{t('verified_at', { d: formatDate(best.offer.verifiedAt, lang) })}</div>
            </>) : <span className="faint">{t('no_offer')}</span>}
          </div>
          {best && <div style={{ textAlign: 'end' }}>
            <div className="price-big num">{formatTnd(best.cost, lang, { decimals: 2 })}</div>
            {cheapest ? <span className="badge verified">{t('cheapest')}</span> : diff > 0 && <span className="faint num">+{formatTnd(diff, lang, { decimals: 2 })}</span>}
            {best.offer.promo?.oldPrice && <div><span className="badge promo">{t('promo')}</span></div>}
          </div>}
        </button>
      ))}
      <button className={`chip ${!e.store ? 'on' : ''}`} style={{ marginTop: 10 }} onClick={() => editItem(item.key, { store: undefined, offerKey: undefined })}>{t('any_store')}</button>

      {offers.length > 0 && (<>
        <h3 style={{ margin: '18px 0 8px' }}>{t('choose_ingredient')}</h3>
        <div className="product-grid">
          {offers.map((o) => (
            <div key={o.key} className="product" style={{ outline: e.offerKey === o.key ? '2px solid var(--olive)' : undefined }}>
              <button onClick={() => editItem(item.key, { offerKey: e.offerKey === o.key ? undefined : o.key, store: undefined })} style={{ display: 'contents' }}>
                <div className="pimg">{o.image ? <img src={o.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : '🛒'}</div>
                <RetailerTag id={o.retailer} small />
                <div className="small" style={{ fontWeight: 650, lineHeight: 1.25, textAlign: 'start' }}>{o.name}</div>
                <div className="row" style={{ gap: 6 }}><span className="price-big num">{formatTnd(o.price, lang)}</span>{o.promo?.oldPrice && <span className="strike num">{formatTnd(o.promo.oldPrice, lang)}</span>}</div>
                <div className="faint num">{o.unitPrice != null ? `${formatTnd(o.unitPrice, lang)}/${o.size?.unit}` : ''}</div>
              </button>
              <a href={o.url} target="_blank" rel="noopener noreferrer" className="small row" style={{ gap: 4 }}><ExternalLink size={13} />{t('open_product')}</a>
              <span className="faint">{t('verified_at', { d: formatDate(o.verifiedAt, lang) })}</span>
            </div>
          ))}
        </div>
      </>)}
      {!offers.length && <div className="banner info" style={{ marginTop: 14 }}><Info size={18} style={{ flex: 'none' }} /><span>{t('no_offer')} — {t('estimate_long')}.</span></div>}
    </Sheet>
  );
}

function AddItemSheet({ open, onClose }) {
  const t = useT(); const lang = useLang();
  const { addManual } = useStore.getState();
  const [q, setQ] = useState('');
  const [qty, setQty] = useState(1);
  const ingName = useIngName();
  const matches = useMemo(() => INGREDIENTS.filter((i) => !q || (i.fr + ' ' + i.ar).toLowerCase().includes(q.toLowerCase())).slice(0, 40), [q]);
  const add = (item) => { addManual(item); setQ(''); setQty(1); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title={t('add_item')}>
      <div className="search"><Search size={18} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('manual_name')} /></div>
      <div className="counter" style={{ marginTop: 10 }}>
        <span style={{ fontWeight: 700 }}>{t('quantity')}</span>
        <div className="ctl">
          <button className="icon-btn" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={18} /></button>
          <span className="val num">{qty}</span>
          <button className="icon-btn" onClick={() => setQty(qty + 1)}><Plus size={18} /></button>
        </div>
      </div>
      {q && <button className="btn outline block" style={{ marginTop: 10 }} onClick={() => add({ name: q, qty, unit: 'pc', cat: 'autres' })}><Plus size={16} /> « {q} »</button>}
      <div className="stack" style={{ marginTop: 12 }}>
        {matches.map((i) => (
          <button key={i.id} className="item" style={{ width: '100%', marginBottom: 0 }} onClick={() => add({ ingredientId: i.id, qty: i.unit === 'pc' ? qty : qty * i.pack, unit: i.unit })}>
            <IngredientThumb id={i.id} />
            <div className="grow" style={{ textAlign: 'start' }}><div className="item-name">{ingName(i.id)}</div><div className="faint">{t(`cat_${i.cat}`)} · {formatQty(i.unit === 'pc' ? qty : qty * i.pack, i.unit, lang)}</div></div>
            <Plus size={18} />
          </button>
        ))}
      </div>
    </Sheet>
  );
}
