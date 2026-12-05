'use client';
import { Crown, Info, Route, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PriceInfo, UnitPrice } from '@/components/price';
import { ProductThumb } from '@/components/product';
import { PageHeader, SectionTitle } from '@/components/ui';
import { compareBasket } from '@/lib/basket';
import { productPrice, ingredientPrice, isUnavailable } from '@/lib/catalog';
import { dt, normalize, qtyLabel } from '@/lib/format';
import { useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { setState, useApp } from '@/lib/state';

export default function Compare() {
  const { t, lang } = useT();
  const c = useCatalog();
  const basket = useApp((s) => s.basket);
  const profile = useApp((s) => s.profile);
  const current = useApp((s) => s.storeMode);
  const cmp = useMemo(() => compareBasket(c, basket, profile.travelCost), [c, basket, profile.travelCost]);
  const [q, setQ] = useState('');
  const [pid, setPid] = useState<string | null>(null);
  const max = Math.max(1, ...cmp.perStore.map((s) => s.total));
  const cheapestTotal = cmp.cheapest ? cmp.perStore.find((s) => s.storeId === cmp.cheapest)!.total : 0;
  const ref = current !== 'all' ? cmp.perStore.find((s) => s.storeId === current) : [...cmp.perStore].sort((a, b) => b.total - a.total)[0];
  const n = normalize(q);
  const results = n ? c.products.filter((p) => normalize(`${p.name.fr} ${p.name.ar} ${p.brand || ''} ${p.barcode || ''}`).includes(n)).slice(0, 8) : [];
  const prod = pid ? c.productMap[pid] : null;

  return (
    <div>
      <PageHeader title={t('compare_title')} back />
      {basket.length > 0 ? (
        <>
          <div className="card p-4">
            <ul className="space-y-3">
              {cmp.perStore.map((s) => {
                const st = c.stores.find((x) => x.id === s.storeId)!;
                const best = s.storeId === cmp.cheapest;
                return (
                  <li key={s.storeId}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-bold"><span className="h-3 w-3 rounded-full" style={{ background: st.color }} />{st.name}{best && <Crown size={15} className="text-gold" />}</span>
                      <span className="font-extrabold tabular-nums">{dt(s.total, lang)}</span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full" style={{ width: `${(s.total / max) * 100}%`, background: st.color }} /></div>
                    <p className="mt-0.5 text-[11px] text-muted">{s.storeSpecific}/{basket.length} {t('store_specific')} · {Math.round(s.estimatedShare * 100)}% {t('status_estimate').toLowerCase()}</p>
                  </li>
                );
              })}
            </ul>
          </div>
          {!cmp.cheapest ? (
            <p className="mt-3 flex gap-2 rounded-2xl bg-gold-light p-3 text-xs text-[#6b4a00]"><Info size={16} className="shrink-0" /> {t('no_store_data')}</p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3">
              <div className="card flex items-center gap-3 p-4">
                <Crown className="text-gold" />
                <div className="flex-1">
                  <p className="text-xs text-muted">{t('cheapest_store')}</p>
                  <p className="font-bold">{c.stores.find((s) => s.id === cmp.cheapest)?.name} · {dt(cheapestTotal, lang)}</p>
                  {ref && ref.total > cheapestTotal && <p className="text-xs font-semibold text-forest-600">{t('savings_vs')} {c.stores.find((s) => s.id === ref.storeId)?.name}: {dt(ref.total - cheapestTotal, lang)}</p>}
                </div>
                <button className="btn btn-secondary px-3 py-2 text-xs" onClick={() => setState({ storeMode: cmp.cheapest! })}>✓</button>
              </div>
              {cmp.split && (
                <div className="card p-4">
                  <div className="flex items-center gap-3">
                    <Route className="text-forest-600" />
                    <div className="flex-1">
                      <p className="text-xs text-muted">{t('split_basket')}</p>
                      <p className="font-bold">{cmp.split.stores.map((s) => c.stores.find((x) => x.id === s)?.name).join(' + ')} · {dt(cmp.split.total, lang)}</p>
                      <p className="text-[11px] text-muted">{t('travel_cost')}: {dt(cmp.split.travel, lang)}{cmp.split.total < cheapestTotal ? ` · −${dt(cheapestTotal - cmp.split.total, lang)}` : ''}</p>
                    </div>
                  </div>
                  <label className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <span>{t('travel_cost')}</span>
                    <input type="number" min={0} step={0.5} className="input w-24 py-1.5" value={profile.travelCost} onChange={(e) => setState((s) => ({ profile: { ...s.profile, travelCost: Math.max(0, +e.target.value || 0) } }))} />
                  </label>
                  <ul className="mt-3 max-h-56 space-y-1 overflow-y-auto text-xs">
                    {basket.filter((it) => !it.pantry).map((it) => {
                      const st = c.stores.find((x) => x.id === cmp.split!.assignment[it.id]);
                      const nm = (it.productId && c.productMap[it.productId]?.name[lang]) || it.label?.[lang] || (it.ingredientKey && c.ingredients[it.ingredientKey]?.name[lang]);
                      return <li key={it.id} className="flex justify-between gap-2"><span className="truncate">{nm}</span><span className="font-bold" style={{ color: st?.color }}>{st?.name}</span></li>;
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </>
      ) : <p className="card p-4 text-sm text-muted">{t('basket_empty_sub')}</p>}

      <SectionTitle>{t('compare_product')}</SectionTitle>
      <label className="relative block">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
        <input className="input ps-10" value={q} onChange={(e) => { setQ(e.target.value); setPid(null); }} placeholder={t('search')} />
      </label>
      {!prod && results.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {results.map((p) => (
            <button key={p.id} onClick={() => setPid(p.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-2 text-start shadow-card">
              <ProductThumb product={p} className="h-10 w-10 text-xl" /><span className="text-sm font-semibold">{p.name[lang]} · {qtyLabel(p.size, p.unit, lang)}</span>
            </button>
          ))}
        </div>
      )}
      {prod && (
        <div className="card mt-3 p-4">
          <div className="flex items-center gap-3"><ProductThumb product={prod} /><div><p className="font-bold">{prod.name[lang]}</p><p className="text-xs text-muted">{qtyLabel(prod.size, prod.unit, lang)}{prod.brand ? ` · ${prod.brand}` : ''}</p></div></div>
          <ul className="mt-3 divide-y divide-sand">
            {c.stores.map((s) => {
              const pp = productPrice(c, prod.id, s.id) || (prod.ingredientKey ? ingredientPrice(c, prod.ingredientKey, s.id) : null);
              const un = isUnavailable(c, prod.id, s.id);
              return (
                <li key={s.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span className="flex items-center gap-2 text-sm font-bold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}</span>
                  {un ? <span className="text-xs font-bold text-terra">{t('unavailable')}</span> : pp ? (
                    <span className="text-end">
                      <span className="block font-extrabold tabular-nums">{dt(pp.price, lang)}</span>
                      <span className="flex items-center justify-end gap-1"><UnitPrice p={pp} /><PriceInfo p={pp} /></span>
                    </span>
                  ) : <span className="text-xs text-muted">—</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[11px] text-muted">{t('same_size_note')}</p>
        </div>
      )}
    </div>
  );
}
