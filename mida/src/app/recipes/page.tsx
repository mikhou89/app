'use client';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RecipeCard } from '@/components/recipe-card';
import { PageHeader } from '@/components/ui';
import { useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { normalize } from '@/lib/format';
import type { RecipeTag } from '@/lib/types';

const TAGS: RecipeTag[] = ['tunisian', 'international', 'healthy', 'weightloss', 'bodybuilding', 'budget', 'quick', 'family', 'soup'];

export default function Recipes() {
  const { t, lang } = useT();
  const c = useCatalog();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<RecipeTag | null>(null);
  const list = useMemo(() => {
    const n = normalize(q);
    return c.recipes.filter((r) => (!tag || r.tags.includes(tag)) && (!n || normalize(r.name.fr + ' ' + r.name.ar).includes(n)));
  }, [c, q, tag]);
  return (
    <div>
      <PageHeader title={t('all_recipes')} back />
      <label className="relative block">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
        <input className="input ps-10" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button className="chip shrink-0" aria-pressed={!tag} onClick={() => setTag(null)}>{t('all')}</button>
        {TAGS.map((x) => <button key={x} className="chip shrink-0" aria-pressed={tag === x} onClick={() => setTag(x)}>{t('tag_' + x)}</button>)}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        {list.map((r) => <RecipeCard key={r.id} r={r} wide />)}
      </div>
      {!list.length && <p className="mt-10 text-center text-muted">{lang === 'ar' ? 'ما لقينا شي' : 'Aucun résultat'}</p>}
    </div>
  );
}
