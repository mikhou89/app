'use client';
import { ArrowLeftRight, BarChart3, Check, Plus, Search, ShoppingBasket, Trash2, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PriceInfo, StatusBadge, UnitPrice } from '@/components/price';
import { CATEGORY_LABEL, CATEGORY_ORDER, ProductThumb } from '@/components/product';
import { StoreSelector } from '@/components/shell';
import { EmptyState, PageHeader, Progress, Sheet, Stepper, toast } from '@/components/ui';
import { priceItem } from '@/lib/basket';
import { productPrice } from '@/lib/catalog';
import { dt, normalize, qtyLabel } from '@/lib/format';
import { addManualItem, addProductToBasket, removeItem, updateItem, useActiveStore, useBasketSummary, useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { setState, useApp } from '@/lib/state';
import type { BasketItem } from '@/lib/types';

export default function Basket() {
  const { t, lang } = useT();
  const c = useCatalog();
  const basket = useApp((s) => s.basket);
  const budget = useApp((s) => s.profile.weeklyBudget);
  const store = useActiveStore();
  const sum = useBasketSummary();
  const [adding, setAdding] = useState(false);
  const [subFor, setSubFor] = useState<BasketItem | null>(null);

  const groups = useMemo(() => CATEGORY_ORDER.map((cat) => ({ cat, items: basket.filter((i) => i.category === cat && !i.pantry) })).filter((g) => g.items.length), [basket]);
  const checked = basket.filter((i) => i.checked).length;
  const pantry = basket.filter((i) => i.pantry);
  const left = budget - sum.total;

  return (
    <div>
      <PageHeader title={t('basket_title')} sub={`${basket.length} ${t('items')} · ${checked} ${t('checked_items')}`}
        right={<button className="btn btn-primary px-4 py-2.5" onClick={() => setAdding(true)} aria-label={t('add_item')}><Plus size={18} /></button>} />
      <StoreSelector />

      <section className="sticky top-[calc(0.25rem+var(--safe-top))] z-30 mt-3 rounded-3xl bg-forest-800 p-4 text-white shadow-float">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-forest-200">{t('basket_total')} · {c.stores.find((s) => s.id === store)?.name}</p>
            <p className="font-display text-3xl font-bold tabular-nums">{dt(sum.total, lang)}</p>
          </div>
          <div className="text-end text-xs">
            <p className="text-forest-200">{t('budget_left')}</p>
            <p className={`text-base font-bold tabular-nums ${left < 0 ? 'text-[#ffb4a0]' : ''}`}>{dt(left, lang)}</p>
          </div>
        </div>
        <div className="mt-3"><Progress value={sum.total} max={budget} tone={left < 0 ? 'bad' : sum.total > budget * 0.8 ? 'warn' : 'ok'} /></div>
        {sum.estimated > 0 && <p className="mt-2 text-[11px] text-forest-200">{t('estimated_part')}: {dt(sum.estimated, lang)} ({t('status_estimate').toLowerCase()})</p>}
      </section>

      {!basket.length ? (
        <div className="mt-6">
          <EmptyState icon={<ShoppingBasket />} title={t('basket_empty')} sub={t('basket_empty_sub')}
            action={<div className="flex flex-wrap justify-center gap-2"><Link href="/planner/" className="btn btn-primary">{t('generate_plan')}</Link><button className="btn btn-secondary" onClick={() => setAdding(true)}>{t('add_item')}</button></div>} />
        </div>
      ) : (
        <>
          <div className="mt-4 flex gap-2">
            <Link href="/compare/" className="btn btn-secondary flex-1 py-3 text-sm"><BarChart3 size={16} /> {t('compare_basket')}</Link>
            {checked > 0 && <button className="btn btn-danger py-3 text-sm" onClick={() => setState((s) => ({ basket: s.basket.filter((i) => !i.checked) }))}><Trash2 size={16} /> {checked}</button>}
          </div>
          {groups.map((g) => (
            <section key={g.cat} className="mt-5">
              <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-forest-600">{CATEGORY_LABEL[g.cat][lang]}</h2>
              <ul className="space-y-2">
                {g.items.map((it) => <Row key={it.id} it={it} onSub={() => setSubFor(it)} />)}
              </ul>
            </section>
          ))}
          {pantry.length > 0 && (
            <section className="mt-6 rounded-3xl bg-sand p-3">
              <h2 className="px-1 text-sm font-extrabold text-forest-800">🫙 {t('pantry_title')}</h2>
              <p className="mb-2 px-1 text-[11px] text-muted">{t('pantry_sub')}</p>
              <ul className="space-y-1.5">
                {pantry.map((it) => {
                  const ing = it.ingredientKey ? c.ingredients[it.ingredientKey] : undefined;
                  return (
                    <li key={it.id} className="flex items-center gap-3 rounded-2xl bg-white/70 p-2">
                      <ProductThumb ingredientKey={it.ingredientKey} category={it.category} className="h-9 w-9 text-lg" />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{ing?.name[lang]}{it.needed && ing ? <span className="text-xs font-normal text-muted"> · {qtyLabel(it.needed, ing.unit, lang)}</span> : null}</span>
                      <button className="rounded-full bg-forest-700 px-3 py-1.5 text-xs font-bold text-white" onClick={() => updateItem(it.id, { pantry: false })}>{t('to_buy')}</button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <button className="btn btn-ghost mt-6 w-full text-sm text-[#b42318]" onClick={() => confirm(t('clear_basket') + ' ?') && setState({ basket: [] })}>{t('clear_basket')}</button>
        </>
      )}

      <AddSheet open={adding} onClose={() => setAdding(false)} />
      <SubstituteSheet item={subFor} onClose={() => setSubFor(null)} />
    </div>
  );

  function Row({ it, onSub }: { it: BasketItem; onSub: () => void }) {
    const pr = priceItem(c, it, store);
    const prod = it.productId ? c.productMap[it.productId] : undefined;
    const ing = it.ingredientKey ? c.ingredients[it.ingredientKey] : undefined;
    const name = prod?.name[lang] || it.label?.[lang] || ing?.name[lang] || '?';
    const qty = pr.qty ?? it.qty;
    const isSpice = it.category === 'spices' || it.ingredientKey === 'salt' || it.ingredientKey === 'oil' || it.ingredientKey === 'olive_oil';
    return (
      <li className={`card p-3 transition-opacity ${it.checked ? 'opacity-55' : ''}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => updateItem(it.id, { checked: !it.checked })} aria-pressed={it.checked} aria-label="✓"
            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${it.checked ? 'border-forest-600 bg-forest-600 text-white' : 'border-sand-dark'}`}>
            {it.checked && <Check size={16} strokeWidth={3} />}
          </button>
          <ProductThumb product={prod} ingredientKey={it.ingredientKey} category={it.category} className="h-11 w-11 text-xl" />
          <div className="min-w-0 flex-1">
            <p className={`truncate font-bold ${it.checked ? 'line-through' : ''}`}>{name}</p>
            <p className="text-[11px] text-muted">
              {it.needed && ing ? `${t('needed')}: ${qtyLabel(it.needed, ing.unit, lang)}` : ''}
              {pr.price ? `${it.needed ? ' · ' : ''}${qtyLabel(pr.price.packSize, pr.price.unit, lang)}` : ''}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {pr.price && <PriceInfo p={pr.price} />}
              {pr.price && <UnitPrice p={pr.price} />}
            </div>
          </div>
          <div className="text-end">
            <p className="font-extrabold tabular-nums">{dt(pr.total, lang)}</p>
            {pr.price && <p className="text-[10px] text-muted tabular-nums">{pr.bulk && !it.qtyEdited ? `${qtyLabel(qty * pr.price.packSize, pr.price.unit, lang)} × ${dt(pr.price.price / pr.price.packSize * 1000, lang)}/kg` : `${qty} × ${dt(pr.price.price, lang)}`}</p>}
          </div>
        </div>
        {(pr.unavailable || pr.cheaper) && (
          <div className="mt-2 rounded-xl bg-gold-light px-3 py-2 text-xs text-[#6b4a00]">
            {pr.unavailable && <p className="flex items-center gap-1 font-semibold"><TriangleAlert size={13} /> {t('unavailable')} — {t('substitution')}</p>}
            {pr.cheaper && (
              <button className="mt-0.5 font-bold underline" onClick={() => updateItem(it.id, { productId: pr.cheaper!.productId, qtyEdited: false })}>
                {t('cheaper_alt')}: {c.productMap[pr.cheaper.productId]?.name[lang]} (−{dt(pr.cheaper.saving, lang)})
              </button>
            )}
          </div>
        )}
        {isSpice && it.fromPlan && <p className="mt-1 text-[11px] text-muted">💡 {t('pantry_hint')}</p>}
        <div className="mt-2 flex items-center justify-between">
          <Stepper value={Math.max(1, Math.round(qty))} min={1} max={99} onChange={(v) => updateItem(it.id, { qty: v, qtyEdited: true })} label={t('qty')} />
          <div className="flex gap-1">
            {it.fromPlan && it.ingredientKey && c.ingredients[it.ingredientKey] && ['spices', 'grocery', 'sweet'].includes(it.category) && <button className="rounded-full bg-sand px-3 py-2 text-xs font-bold text-muted" onClick={() => updateItem(it.id, { pantry: true })}>{t('have_it')}</button>}
            {(it.ingredientKey || it.productId) && <button className="rounded-full bg-forest-50 px-3 py-2 text-xs font-bold text-forest-700" onClick={onSub}><ArrowLeftRight size={14} className="inline" /> {t('substitute')}</button>}
            <button className="rounded-full bg-[#fdecea] p-2 text-[#b42318]" onClick={() => removeItem(it.id)} aria-label={t('delete')}><Trash2 size={15} /></button>
          </div>
        </div>
      </li>
    );
  }

  function SubstituteSheet({ item, onClose }: { item: BasketItem | null; onClose: () => void }) {
    const key = item?.ingredientKey || (item?.productId ? c.productMap[item.productId]?.ingredientKey : undefined);
    const cat = item?.category;
    const options = item ? c.products.filter((p) => (key ? p.ingredientKey === key : p.category === cat)) : [];
    return (
      <Sheet open={!!item} onClose={onClose} title={t('choose_product')}>
        <p className="mb-3 text-xs text-muted">{t('same_size_note')}</p>
        <div className="space-y-2">
          {options.map((p) => {
            const pp = productPrice(c, p.id, store);
            return (
              <button key={p.id} className={`card flex w-full items-center gap-3 p-3 text-start ${item?.productId === p.id ? 'ring-2 ring-forest-600' : ''}`}
                onClick={() => { updateItem(item!.id, { productId: p.id, ingredientKey: p.ingredientKey, qtyEdited: false }); onClose(); }}>
                <ProductThumb product={p} className="h-11 w-11" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{p.name[lang]}{p.brand ? ` · ${p.brand}` : ''}</span>
                  <span className="text-xs text-muted">{qtyLabel(p.size, p.unit, lang)}</span>
                </span>
                <span className="text-end">
                  {pp ? <><span className="block font-bold tabular-nums">{dt(pp.price, lang)}</span><StatusBadge p={pp} compact /></> : <span className="text-xs text-muted">—</span>}
                </span>
              </button>
            );
          })}
        </div>
      </Sheet>
    );
  }
}

function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useT();
  const c = useCatalog();
  const store = useActiveStore();
  const [q, setQ] = useState('');
  const [label, setLabel] = useState('');
  const [price, setPrice] = useState('');
  const n = normalize(q);
  const results = n ? c.products.filter((p) => normalize(`${p.name.fr} ${p.name.ar} ${p.brand || ''} ${p.barcode || ''}`).includes(n)).slice(0, 20) : c.products.slice(0, 12);
  return (
    <Sheet open={open} onClose={onClose} title={t('add_item')}>
      <label className="relative block">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
        <input className="input ps-10" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </label>
      <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto">
        {results.map((p) => {
          const pp = productPrice(c, p.id, store);
          return (
            <button key={p.id} className="flex w-full items-center gap-3 rounded-2xl bg-white p-2 text-start shadow-card"
              onClick={() => { addProductToBasket(p.id, p.category, p.ingredientKey); toast(t('added_to_basket')); }}>
              <ProductThumb product={p} className="h-10 w-10 text-xl" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name[lang]} <span className="text-muted">· {qtyLabel(p.size, p.unit, lang)}</span></span>
              <span className="text-xs font-bold tabular-nums">{pp ? dt(pp.price, lang) : ''}</span>
              <Plus size={16} className="text-forest-600" />
            </button>
          );
        })}
      </div>
      <div className="mt-5 rounded-2xl bg-sand p-3">
        <p className="mb-2 text-sm font-bold">{t('item_name')}</p>
        <div className="flex gap-2">
          <input className="input flex-1" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={lang === 'ar' ? 'مثلا: صابون' : 'ex. Liquide vaisselle'} />
          <input className="input w-28" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="DT" aria-label={t('price_optional')} />
        </div>
        <button className="btn btn-primary mt-2 w-full" disabled={!label.trim()} onClick={() => {
          const v = parseFloat(price.replace(',', '.'));
          addManualItem({ fr: label.trim(), ar: label.trim() }, Number.isFinite(v) ? v : undefined);
          setLabel(''); setPrice(''); toast(t('added_to_basket'));
        }}>{t('add')}</button>
      </div>
    </Sheet>
  );
}
