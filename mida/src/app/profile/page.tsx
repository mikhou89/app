'use client';
import { ChevronRight, Cloud, Download, FlaskConical, Info, Languages, ShieldCheck, SlidersHorizontal, Store as StoreIcon, Trash2, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Logo, PageHeader, Sheet, Stepper, toast } from '@/components/ui';
import { cloudEnabled, currentUser, sb, stopSync } from '@/lib/cloud';
import { useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { initialState, replaceState, setState, useApp } from '@/lib/state';
import type { MealType, Profile } from '@/lib/types';

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function Page() {
  return <Suspense><ProfilePage /></Suspense>;
}

function ProfilePage() {
  const { t, lang } = useT();
  const c = useCatalog();
  const params = useSearchParams();
  const profile = useApp((s) => s.profile);
  const mode = useApp((s) => s.storeMode);
  const demo = useApp((s) => s.demo);
  const [prefs, setPrefs] = useState(params.get('edit') === '1');
  const [email, setEmail] = useState<string | null>(null);
  const [bip, setBip] = useState<BIPEvent | null>(null);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    currentUser().then((u) => setEmail(u?.email || null));
    const h = (e: Event) => { e.preventDefault(); setBip(e as BIPEvent); };
    window.addEventListener('beforeinstallprompt', h);
    setStandalone(window.matchMedia('(display-mode: standalone)').matches || !!(window as unknown as { Capacitor?: unknown }).Capacitor);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  const setProfile = (patch: Partial<Profile>) => setState((s) => ({ profile: { ...s.profile, ...patch } }));

  return (
    <div>
      <PageHeader title={t('profile_title')} />
      <div className="card flex items-center gap-4 p-4">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-forest-700 font-display text-2xl font-bold text-white">{(profile.name || 'M')[0].toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{profile.name || 'MIDA'}</p>
          <p className="text-xs text-muted">{profile.people} {t('people')} · {t('goal_' + profile.goal)}</p>
        </div>
      </div>

      <Group>
        <Item icon={<Languages />} label={t('language')}>
          <div className="flex gap-1 rounded-full bg-sand p-1">
            {(['fr', 'ar'] as const).map((l) => (
              <button key={l} onClick={() => setState({ lang: l })} className={`rounded-full px-3 py-1 text-xs font-bold ${lang === l ? 'bg-white shadow-card' : 'text-muted'}`}>{l === 'fr' ? 'FR' : 'تونسي'}</button>
            ))}
          </div>
        </Item>
        <Item icon={<StoreIcon />} label={t('my_store')}>
          <select className="rounded-full bg-sand px-3 py-1.5 text-sm font-bold" value={mode} onChange={(e) => setState({ storeMode: e.target.value })}>
            {c.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="all">{t('compare_all')}</option>
          </select>
        </Item>
        <button className="w-full" onClick={() => setPrefs(true)}><Item icon={<SlidersHorizontal />} label={t('preferences')} chevron /></button>
      </Group>

      <Group title={t('budget_settings')}>
        <Item icon={<Wallet />} label={t('weekly')}>
          <BudgetInput value={profile.weeklyBudget} onChange={(v) => setProfile({ weeklyBudget: v })} />
        </Item>
        <Item icon={<Wallet />} label={t('monthly')}>
          <BudgetInput value={profile.monthlyBudget} onChange={(v) => setProfile({ monthlyBudget: v })} />
        </Item>
        <Link href="/budget/"><Item icon={<Wallet />} label={t('budget_title')} chevron /></Link>
      </Group>

      <Group title={t('account')}>
        {cloudEnabled ? (
          email ? (
            <Item icon={<Cloud />} label={`${t('sync_on')} · ${email}`}>
              <button className="text-xs font-bold text-[#b42318]" onClick={async () => { stopSync(); await sb()?.auth.signOut(); setEmail(null); }}>{t('sign_out')}</button>
            </Item>
          ) : <Link href="/login/"><Item icon={<Cloud />} label={t('sign_in')} chevron /></Link>
        ) : <p className="px-4 py-3 text-xs text-muted">{t('sync_off')}</p>}
        {!standalone && (
          <button className="w-full" onClick={async () => { if (bip) { await bip.prompt(); setBip(null); } else toast(lang === 'ar' ? 'من Chrome: ⋮ ← زيد للشاشة الرئيسية' : 'Chrome : ⋮ → Ajouter à l’écran d’accueil'); }}>
            <Item icon={<Download />} label={t('install_app')} chevron />
          </button>
        )}
      </Group>

      <Group>
        <Item icon={<FlaskConical />} label={t('demo_mode')}>
          <input type="checkbox" className="h-5 w-5 accent-[#1f5c3f]" checked={demo} onChange={(e) => setState({ demo: e.target.checked })} />
        </Item>
        <p className="px-4 pb-3 text-[11px] text-muted">{t('demo_desc')}</p>
        <Link href="/admin/"><Item icon={<ShieldCheck />} label={t('admin')} chevron /></Link>
        <Link href="/about/"><Item icon={<Info />} label={t('about')} chevron /></Link>
        <button className="w-full" onClick={() => { if (confirm(t('reset_confirm'))) { replaceState(initialState()); location.href = '/onboarding/'; } }}>
          <Item icon={<Trash2 className="text-[#b42318]" />} label={t('reset')} />
        </button>
      </Group>

      <div className="mt-8 flex flex-col items-center gap-2 text-center text-xs text-muted">
        <Logo size={36} />
        <p>MIDA v1.0 · {t('tagline')}</p>
      </div>

      <Sheet open={prefs} onClose={() => setPrefs(false)} title={t('preferences')}>
        <PrefsEditor />
      </Sheet>
    </div>
  );
}

function BudgetInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [v, setV] = useState(String(value));
  return (
    <span className="flex items-center gap-1">
      <input className="w-20 rounded-full bg-sand px-3 py-1.5 text-end text-sm font-bold" inputMode="decimal" value={v}
        onChange={(e) => setV(e.target.value)} onBlur={() => { const n = parseFloat(v.replace(',', '.')); if (n > 0) onChange(n); else setV(String(value)); }} />
      <span className="text-xs font-bold">DT</span>
    </span>
  );
}

function PrefsEditor() {
  const { t, lang } = useT();
  const c = useCatalog();
  const p = useApp((s) => s.profile);
  const up = (patch: Partial<Profile>) => setState((s) => ({ profile: { ...s.profile, ...patch } }));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <div className="space-y-5 pb-4">
      <F label={t('ob_name')}><input className="input" value={p.name} onChange={(e) => up({ name: e.target.value })} /></F>
      <F label={t('ob_people')}><Stepper value={p.people} min={1} max={12} onChange={(v) => up({ people: v })} /></F>
      <F label={t('ob_meals')}>{(['breakfast', 'lunch', 'dinner'] as MealType[]).map((m) => <button key={m} className="chip me-2 mb-2" aria-pressed={p.mealsPerDay.includes(m)} onClick={() => up({ mealsPerDay: toggle(p.mealsPerDay, m) })}>{t('meal_' + m)}</button>)}</F>
      <F label={t('ob_time')}>{[20, 30, 45, 60, 90, 180].map((m) => <button key={m} className="chip me-2 mb-2" aria-pressed={p.maxTime === m} onClick={() => up({ maxTime: m })}>≤ {m}</button>)}</F>
      <F label={t('ob_cuisine')}>{(['tunisian', 'international'] as const).map((m) => <button key={m} className="chip me-2 mb-2" aria-pressed={p.cuisines.includes(m)} onClick={() => up({ cuisines: toggle(p.cuisines, m) })}>{t('cuisine_' + m)}</button>)}</F>
      <F label={t('ob_diet')}>{(['vegetarian', 'no-fish', 'gluten-free', 'lactose-free', 'no-egg'] as const).map((d) => <button key={d} className="chip me-2 mb-2" aria-pressed={p.diet.includes(d)} onClick={() => up({ diet: toggle(p.diet, d) })}>{t('diet_' + d)}</button>)}</F>
      <F label={t('ob_avoid')}>{Object.values(c.ingredients).filter((i) => i.category !== 'spices').map((i) => <button key={i.key} className="chip me-2 mb-2" aria-pressed={p.avoid.includes(i.key)} onClick={() => up({ avoid: toggle(p.avoid, i.key) })}>{i.name[lang]}</button>)}</F>
      <F label={t('ob_goal')}>{(['balanced', 'weightloss', 'bodybuilding', 'budget', 'family'] as const).map((g) => <button key={g} className="chip me-2 mb-2" aria-pressed={p.goal === g} onClick={() => up({ goal: g })}>{t('goal_' + g)}</button>)}</F>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="mb-2 text-sm font-bold">{label}</p><div className="flex flex-wrap">{children}</div></div>;
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      {title && <h2 className="mb-2 px-1 text-xs font-extrabold uppercase tracking-wider text-forest-600">{title}</h2>}
      <div className="card divide-y divide-sand overflow-hidden">{children}</div>
    </section>
  );
}

function Item({ icon, label, children, chevron }: { icon: React.ReactNode; label: string; children?: React.ReactNode; chevron?: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 text-start">
      <span className="text-forest-600 [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{label}</span>
      {children}
      {chevron && <ChevronRight size={18} className="flip-rtl text-muted" />}
    </div>
  );
}
