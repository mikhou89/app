'use client';
import { Clock, Flame } from 'lucide-react';
import Link from 'next/link';
import { dt } from '@/lib/format';
import { useActiveStore, useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { nutritionPerServing, recipeCost } from '@/lib/recipes';
import type { Recipe } from '@/lib/types';

export function RecipeImage({ r, className = '' }: { r: Recipe; className?: string }) {
  return r.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={r.image} alt={r.name.fr} loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div className={`grid place-items-center bg-gradient-to-br from-forest-200 to-forest-400 text-4xl ${className}`}>🍲</div>
  );
}

export function RecipeCard({ r, wide }: { r: Recipe; wide?: boolean }) {
  const { t, lang } = useT();
  const c = useCatalog();
  const store = useActiveStore();
  const cost = recipeCost(c, r, store);
  const n = nutritionPerServing(c, r);
  return (
    <Link href={`/recipe/?id=${r.id}`} className={`card group block shrink-0 overflow-hidden animate-fade-up ${wide ? 'w-full' : 'w-60'}`}>
      <div className="relative">
        <RecipeImage r={r} className="h-36 w-full transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute start-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-bold text-forest-800 backdrop-blur">
          {r.tags.includes('tunisian') ? '🇹🇳 ' + t('tag_tunisian') : t('tag_international')}
        </span>
      </div>
      <div className="p-3.5">
        <h3 className="line-clamp-1 font-bold text-forest-900">{r.name[lang]}</h3>
        <div className="mt-1.5 flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1"><Clock size={13} /> {r.time} {t('minutes')}</span>
          <span className="inline-flex items-center gap-1"><Flame size={13} /> {n.kcal} kcal</span>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-sm font-extrabold text-forest-700 tabular-nums">{dt(cost.perServing, lang)}</span>
          <span className="text-[11px] text-muted">{t('per_serving')}{cost.estimated ? ' · ' + t('status_estimate').toLowerCase() : ''}</span>
        </div>
      </div>
    </Link>
  );
}
