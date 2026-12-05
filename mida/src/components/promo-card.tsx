'use client';
import { CalendarClock, Plus } from 'lucide-react';
import { dateLabel, dt } from '@/lib/format';
import { addProductToBasket, useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import type { Promotion } from '@/lib/types';
import { StatusBadge } from './price';
import { ProductThumb } from './product';
import { toast } from './ui';

export function PromoCard({ p, inList }: { p: Promotion; inList?: boolean }) {
  const { t, lang } = useT();
  const c = useCatalog();
  const prod = c.productMap[p.productId];
  const store = c.stores.find((s) => s.id === p.storeId);
  if (!prod) return null;
  const pct = Math.round((1 - p.promoPrice / p.originalPrice) * 100);
  return (
    <div className="card relative flex gap-3 p-3 animate-fade-up">
      <ProductThumb product={prod} className="h-20 w-20" />
      <span className="absolute start-2 top-2 rounded-full bg-terra px-2 py-0.5 text-[11px] font-extrabold text-white">-{pct}%</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: store?.color }} />
          <span className="text-[11px] font-bold uppercase tracking-wide text-muted">{store?.name}</span>
          {inList && <span className="rounded-full bg-forest-50 px-1.5 text-[10px] font-bold text-forest-700">{t('in_your_list')}</span>}
        </div>
        <p className="line-clamp-2 text-sm font-bold leading-snug">{prod.name[lang]}{prod.brand ? ` · ${prod.brand}` : ''}</p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-extrabold text-terra tabular-nums">{dt(p.promoPrice, lang)}</span>
          <span className="text-xs text-muted line-through tabular-nums">{dt(p.originalPrice, lang)}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1"><CalendarClock size={12} /> {t('valid_until')} {dateLabel(p.endsAt, lang)}</span>
          <StatusBadge p={{ status: 'verified', source: p.source }} compact />
          {p.source !== 'demo' && <span>{t('last_check')}: {dateLabel(p.verifiedAt, lang)}</span>}
        </div>
      </div>
      <button onClick={() => { addProductToBasket(prod.id, prod.category, prod.ingredientKey); toast(t('added_to_basket')); }}
        className="self-center rounded-full bg-forest-700 p-2 text-white" aria-label={t('add_to_basket')}>
        <Plus size={18} />
      </button>
    </div>
  );
}
