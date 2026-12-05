'use client';
import { BadgeCheck, CircleHelp, Receipt as ReceiptIcon, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { perUnitLabelValue } from '@/lib/catalog';
import { dateLabel, dt } from '@/lib/format';
import { useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import type { ResolvedPrice } from '@/lib/types';
import { Sheet } from './ui';

export function StatusBadge({ p, compact }: { p: Pick<ResolvedPrice, 'status' | 'source' | 'fallback'>; compact?: boolean }) {
  const { t } = useT();
  if (p.source === 'demo')
    return <span className="rounded-full bg-[#f3e8ff] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#6b21a8]">{t('demo_badge')}</span>;
  if (p.status === 'verified')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-2 py-0.5 text-[11px] font-bold text-forest-700">
        <BadgeCheck size={12} /> {!compact && t('status_verified')}
      </span>
    );
  if (p.status === 'receipt')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gold-light px-2 py-0.5 text-[11px] font-bold text-[#8a5a00]">
        <ReceiptIcon size={12} /> {!compact && t('status_receipt')}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold text-muted">
      <CircleHelp size={12} /> {!compact && (p.fallback ? t('status_ref') : t('status_estimate'))}
    </span>
  );
}

export function PriceInfo({ p, children }: { p: ResolvedPrice; children?: React.ReactNode }) {
  const { t, lang } = useT();
  const c = useCatalog();
  const [open, setOpen] = useState(false);
  const store = c.stores.find((s) => s.id === p.storeId);
  const unit = perUnitLabelValue(p);
  return (
    <>
      <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }} className="text-start" aria-label={t('price_info_title')}>
        {children ?? <StatusBadge p={p} />}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('price_info_title')}>
        <div className="card space-y-2 p-4 text-sm">
          <Row k={t('store')} v={p.fallback ? '—' : store?.name || p.storeId} />
          <Row k={t('total')} v={dt(p.price, lang)} />
          {p.promo && <Row k={t('discount')} v={`${dt(p.regular, lang)} → ${dt(p.price, lang)}`} />}
          <Row k={t('per_unit')} v={`${dt(unit.value, lang)} / ${unit.unit}`} />
          <Row k={t('source')} v={p.source === 'ref' ? t('ref_source') : p.source === 'demo' ? t('demo_badge') : p.source} />
          <Row k={t('last_check')} v={dateLabel(p.checkedAt, lang)} />
          <Row k="Statut" v={<StatusBadge p={p} />} />
          <Row k={t('available')} v={p.available === null ? t('availability_unknown') : p.available ? t('yes') : t('unavailable')} />
        </div>
        <p className="mt-4 flex gap-2 rounded-2xl bg-gold-light p-3 text-xs leading-relaxed text-[#6b4a00]">
          <TriangleAlert size={16} className="shrink-0" /> {t('price_info_body')}
        </p>
      </Sheet>
    </>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-sand pb-2 last:border-0 last:pb-0">
      <span className="text-muted">{k}</span>
      <span className="text-end font-semibold">{v}</span>
    </div>
  );
}

export function UnitPrice({ p }: { p: ResolvedPrice }) {
  const { t, lang } = useT();
  const u = perUnitLabelValue(p);
  const suffix = u.unit === 'kg' ? t('per_kg') : u.unit === 'L' ? t('per_l') : t('per_pc');
  return <span className="text-[11px] text-muted tabular-nums">{dt(u.value, lang)}{suffix}</span>;
}
