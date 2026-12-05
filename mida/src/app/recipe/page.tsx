'use client';
import { Clock, Heart, ShoppingCart, Users } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ProductThumb } from '@/components/product';
import { RecipeImage } from '@/components/recipe-card';
import { StoreSelector } from '@/components/shell';
import { BackButton, Stepper, toast } from '@/components/ui';
import { dt, qtyLabel } from '@/lib/format';
import { addIngredientToBasket, toggleFavorite, useActiveStore, useCatalog, viewRecipe } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { nutritionPerServing, recipeCost } from '@/lib/recipes';
import { useApp } from '@/lib/state';

export default function Page() {
  return <Suspense><RecipeDetail /></Suspense>;
}

function RecipeDetail() {
  const { t, lang } = useT();
  const params = useSearchParams();
  const id = params.get('id') || '';
  const c = useCatalog();
  const store = useActiveStore();
  const fav = useApp((s) => s.favorites.includes(id));
  const people = useApp((s) => s.profile.people);
  const r = c.recipes.find((x) => x.id === id);
  const [servings, setServings] = useState(Number(params.get('servings')) || people);
  useEffect(() => { if (r) viewRecipe(r.id); }, [r]);
  if (!r) return <div className="pt-10 text-center"><BackButton /><p className="text-muted">404</p></div>;
  const n = nutritionPerServing(c, r);
  const cost = recipeCost(c, r, store, servings);
  const k = servings / r.servings;

  return (
    <div className="-mx-4 -mt-3">
      <div className="relative">
        <RecipeImage r={r} className="h-72 w-full" />
        <div className="absolute inset-x-0 top-0 flex justify-between p-4 pt-[calc(1rem+var(--safe-top))]">
          <span className="rounded-full bg-white/90 px-3 py-1 backdrop-blur"><BackButton /></span>
          <button onClick={() => toggleFavorite(r.id)} className="grid h-10 w-10 place-items-center rounded-full bg-white/90 backdrop-blur" aria-pressed={fav} aria-label="Favori">
            <Heart size={18} className={fav ? 'fill-terra text-terra' : ''} />
          </button>
        </div>
        {r.credit && (
          <a href={r.credit.source} target="_blank" rel="noreferrer" className="absolute bottom-6 end-3 max-w-[70%] truncate rounded-full bg-black/45 px-2 py-0.5 text-[9px] text-white">
            {t('photo_credit')}: {r.credit.creator} · {r.credit.license}
          </a>
        )}
      </div>
      <div className="relative -mt-4 rounded-t-3xl bg-cream px-4 pt-5">
        <div className="flex flex-wrap gap-1.5">
          {r.tags.map((x) => <span key={x} className="rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-bold text-forest-700">{t('tag_' + x)}</span>)}
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-forest-900">{r.name[lang]}</h1>
        <p className="text-sm text-muted">{r.name[lang === 'fr' ? 'ar' : 'fr']}</p>
        <p className="mt-2 text-[15px] text-ink/80">{r.description[lang]}</p>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="card p-3"><Clock className="mx-auto text-forest-600" size={18} /><p className="mt-1 text-sm font-bold">{r.time} {t('minutes')}</p></div>
          <div className="card p-3"><Users className="mx-auto text-forest-600" size={18} /><div className="mt-1 flex justify-center"><Stepper value={servings} onChange={setServings} min={1} max={20} label={t('portions')} /></div></div>
          <div className="card p-3"><p className="text-[11px] font-semibold text-muted">{t('est_cost')}</p><p className="text-sm font-extrabold text-forest-700 tabular-nums">{dt(cost.total, lang)}</p><p className="text-[10px] text-muted">{dt(cost.perServing, lang)} {t('per_serving')}</p></div>
        </div>

        <div className="mt-4"><StoreSelector /></div>
        {cost.estimated && <p className="mt-2 text-xs text-muted">ⓘ {t('status_estimate')} — {t('ref_source')}</p>}

        <h2 className="mt-6 font-display text-xl font-bold text-forest-900">{t('nutrition')}</h2>
        <div className="mt-2 grid grid-cols-4 gap-2 text-center">
          {[['calories', n.kcal, 'kcal'], ['protein', n.protein, 'g'], ['carbs', n.carbs, 'g'], ['fat', n.fat, 'g']].map(([k, v, u]) => (
            <div key={k as string} className="rounded-2xl bg-white p-2.5 shadow-card"><p className="text-lg font-extrabold text-forest-800 tabular-nums">{v}<span className="text-[10px] font-semibold text-muted"> {u}</span></p><p className="text-[11px] text-muted">{t(k as string)}</p></div>
          ))}
        </div>

        <h2 className="mt-6 font-display text-xl font-bold text-forest-900">{t('ingredients')}</h2>
        <ul className="card mt-2 divide-y divide-sand">
          {r.ingredients.map((ri) => {
            const ing = c.ingredients[ri.key];
            const line = cost.lines.find((l) => l.key === ri.key);
            return (
              <li key={ri.key} className="flex items-center gap-3 px-3 py-2.5">
                <ProductThumb ingredientKey={ri.key} category={ing?.category} className="h-10 w-10 text-xl" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{ing?.name[lang] || ri.key}</span>
                  <span className="text-xs text-muted">{qtyLabel(ri.qty * k, ing?.unit || 'g', lang)}</span>
                </span>
                <span className="text-end text-sm font-bold tabular-nums">{line ? dt(line.cost, lang) : '—'}{line?.estimate && <span className="block text-[10px] font-normal text-muted">{t('status_estimate')}</span>}</span>
              </li>
            );
          })}
        </ul>
        <button className="btn btn-primary mt-3 w-full" onClick={() => {
          r.ingredients.forEach((ri) => addIngredientToBasket(ri.key, ri.qty * k, c.ingredients[ri.key]?.category || 'other'));
          toast(t('added_to_basket'));
        }}><ShoppingCart size={18} /> {t('add_ingredients')}</button>

        <h2 className="mt-7 font-display text-xl font-bold text-forest-900">{t('preparation')}</h2>
        <ol className="mt-2 space-y-3 pb-6">
          {r.steps[lang].map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest-700 text-sm font-bold text-white">{i + 1}</span>
              <p className="pt-0.5 text-[15px] leading-relaxed">{s}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
