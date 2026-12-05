'use client';
import { ArrowRight, BarChart3, BookOpen, Receipt, ScanBarcode, Sparkles, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { PromoCard } from '@/components/promo-card';
import { RecipeCard } from '@/components/recipe-card';
import { StoreSelector } from '@/components/shell';
import { Progress, SectionTitle } from '@/components/ui';
import { compareBasket } from '@/lib/basket';
import { isPromoActive } from '@/lib/catalog';
import { dt } from '@/lib/format';
import { useActiveStore, useBasketSummary, useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { recipeAllowed, recipeCost } from '@/lib/recipes';
import { useApp } from '@/lib/state';

export default function Home() {
  const { t, lang } = useT();
  const c = useCatalog();
  const profile = useApp((s) => s.profile);
  const basket = useApp((s) => s.basket);
  const recent = useApp((s) => s.recentRecipes);
  const plan = useApp((s) => s.plan);
  const storeMode = useApp((s) => s.storeMode);
  const demo = useApp((s) => s.demo);
  const store = useActiveStore();
  const summary = useBasketSummary();
  const hour = new Date().getHours();

  const recommended = useMemo(() => {
    const allowed = c.recipes.filter((r) => recipeAllowed(c, r, profile));
    const goalTag = { weightloss: 'weightloss', bodybuilding: 'bodybuilding', budget: 'budget', family: 'family', balanced: 'healthy' }[profile.goal];
    return [...allowed]
      .sort((a, b) => Number(b.tags.includes(goalTag as never)) - Number(a.tags.includes(goalTag as never)) || recipeCost(c, a, store).perServing - recipeCost(c, b, store).perServing)
      .slice(0, 8);
  }, [c, profile, store]);
  const tunisian = c.recipes.filter((r) => ['couscous-agneau', 'lablabi', 'ojja-merguez', 'mloukhiya', 'kafteji', 'brik-oeuf', 'rouz-jerbi', 'slata-mechouia'].includes(r.id));
  const promos = c.promotions.filter((p) => isPromoActive(p) && (storeMode === 'all' || p.storeId === storeMode)).slice(0, 8);
  const cmp = useMemo(() => compareBasket(c, basket, profile.travelCost), [c, basket, profile.travelCost]);
  const specific = cmp.perStore.filter((s) => s.storeSpecific > 0).map((s) => s.total);
  const savings = specific.length > 1 ? Math.max(...specific) - Math.min(...specific) : 0;
  const remaining = profile.weeklyBudget - summary.total;
  const tone = summary.total > profile.weeklyBudget ? 'bad' : summary.total > profile.weeklyBudget * 0.8 ? 'warn' : 'ok';
  const storeName = c.stores.find((s) => s.id === store)?.name;

  return (
    <div>
      <header className="flex items-center justify-between pt-1">
        <div>
          <p className="text-sm font-semibold text-muted">{hour < 18 ? t('hello') : t('hello_evening')}{profile.name ? `, ${profile.name}` : ''} 👋</p>
          <h1 className="font-display text-[1.65rem] font-bold leading-tight text-forest-900">{t('home_sub')}</h1>
        </div>
      </header>

      <div className="mt-4"><StoreSelector /></div>
      {demo && <p className="mt-2 rounded-xl bg-[#f3e8ff] px-3 py-2 text-xs font-semibold text-[#6b21a8]">{t('demo_badge')} — {t('demo_desc')}</p>}

      {/* Budget hero */}
      <section className="relative mt-4 overflow-hidden rounded-3xl bg-forest-800 p-5 text-white shadow-float animate-fade-up">
        <div className="absolute -end-10 -top-10 h-40 w-40 rounded-full bg-forest-600/50" />
        <div className="absolute -bottom-16 end-10 h-32 w-32 rounded-full bg-gold/20" />
        <div className="relative">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-forest-200">{t('weekly_budget')}</p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums">{dt(profile.weeklyBudget, lang, 0)}</p>
            </div>
            <Link href="/budget/" className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">{t('qa_budget')} →</Link>
          </div>
          <div className="mt-4"><Progress value={summary.total} max={profile.weeklyBudget} tone={tone} /></div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <div><p className="text-forest-200">{t('basket_total')}</p><p className="mt-0.5 text-sm font-bold tabular-nums">{dt(summary.total, lang)}</p></div>
            <div><p className="text-forest-200">{t('remaining')}</p><p className={`mt-0.5 text-sm font-bold tabular-nums ${remaining < 0 ? 'text-[#ffb4a0]' : ''}`}>{dt(remaining, lang)}</p></div>
            <div><p className="text-forest-200">{t('estimated_savings')}</p><p className="mt-0.5 text-sm font-bold tabular-nums">{savings > 0 ? dt(savings, lang) : '—'}</p></div>
          </div>
          {storeMode !== 'all' && <p className="mt-3 text-[11px] text-forest-200">{storeName} · {summary.verifiedShare > 0 ? `${Math.round(summary.verifiedShare * 100)}% ${t('store_specific')}` : t('status_ref')}</p>}
        </div>
      </section>

      {/* Plan CTA */}
      <Link href="/planner/" className="card mt-4 flex items-center gap-4 p-4 animate-fade-up">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold-light text-[#a36b00]"><Sparkles /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-forest-900">{plan ? t('planner_title') : t('plan_week')}</span>
          <span className="block truncate text-xs text-muted">{t('plan_cta_sub')}</span>
        </span>
        <ArrowRight className="flip-rtl text-forest-600" size={20} />
      </Link>

      {/* Quick actions */}
      <div className="mt-4 grid grid-cols-5 gap-2">
        {[
          { href: '/scan/', Icon: ScanBarcode, k: 'qa_scan' },
          { href: '/receipt/', Icon: Receipt, k: 'qa_receipt' },
          { href: '/compare/', Icon: BarChart3, k: 'qa_compare' },
          { href: '/budget/', Icon: Wallet, k: 'qa_budget' },
          { href: '/recipes/', Icon: BookOpen, k: 'qa_recipes' },
        ].map(({ href, Icon, k }) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white py-3 text-[11px] font-semibold text-forest-800 shadow-card active:scale-95">
            <Icon size={20} className="text-forest-600" />
            {t(k)}
          </Link>
        ))}
      </div>

      <SectionTitle action={<Link href="/recipes/" className="text-sm font-bold text-forest-600">{t('seeAll')}</Link>}>{t('recommended')}</SectionTitle>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
        {recommended.map((r) => <RecipeCard key={r.id} r={r} />)}
      </div>

      <SectionTitle>{t('popular_tn')} 🇹🇳</SectionTitle>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
        {tunisian.map((r) => <RecipeCard key={r.id} r={r} />)}
      </div>

      <SectionTitle action={<Link href="/promotions/" className="text-sm font-bold text-forest-600">{t('seeAll')}</Link>}>{t('current_promos')}</SectionTitle>
      {promos.length ? (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {promos.map((p) => <div key={p.id} className="w-64 shrink-0"><PromoCard p={p} /></div>)}
        </div>
      ) : (
        <p className="card p-4 text-sm text-muted">{t('promos_empty')}</p>
      )}

      {recent.length > 0 && (
        <>
          <SectionTitle>{t('recently_viewed')}</SectionTitle>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {recent.map((id) => c.recipes.find((r) => r.id === id)).filter(Boolean).map((r) => <RecipeCard key={r!.id} r={r!} />)}
          </div>
        </>
      )}
    </div>
  );
}
