'use client';
import { Percent } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_LABEL, CATEGORY_ORDER } from '@/components/product';
import { PromoCard } from '@/components/promo-card';
import { StoreSelector } from '@/components/shell';
import { EmptyState, PageHeader } from '@/components/ui';
import { isPromoActive } from '@/lib/catalog';
import { useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import type { Category } from '@/lib/types';

export default function Promotions() {
  const { t, lang } = useT();
  const c = useCatalog();
  const mode = useApp((s) => s.storeMode);
  const basket = useApp((s) => s.basket);
  const [cat, setCat] = useState<Category | null>(null);
  const inList = (pid: string) => {
    const p = c.productMap[pid];
    return basket.some((b) => b.productId === pid || (p?.ingredientKey && b.ingredientKey === p.ingredientKey));
  };
  const list = useMemo(() => c.promotions
    .filter((p) => isPromoActive(p) && (mode === 'all' || p.storeId === mode) && (!cat || c.productMap[p.productId]?.category === cat))
    .sort((a, b) => Number(inList(b.productId)) - Number(inList(a.productId)) || (1 - b.promoPrice / b.originalPrice) - (1 - a.promoPrice / a.originalPrice)),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [c, mode, cat, basket]);
  return (
    <div>
      <PageHeader title={t('promos_title')} />
      <StoreSelector />
      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button className="chip shrink-0" aria-pressed={!cat} onClick={() => setCat(null)}>{t('all')}</button>
        {CATEGORY_ORDER.filter((x) => x !== 'other').map((x) => <button key={x} className="chip shrink-0" aria-pressed={cat === x} onClick={() => setCat(x)}>{CATEGORY_LABEL[x][lang]}</button>)}
      </div>
      <div className="mt-4 space-y-3">
        {list.length ? list.map((p) => <PromoCard key={p.id} p={p} inList={inList(p.productId)} />)
          : <EmptyState icon={<Percent />} title={t('promos_empty')} sub={t('promos_empty_sub')} />}
      </div>
    </div>
  );
}
