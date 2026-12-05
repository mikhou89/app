'use client';
import { AlertTriangle, PiggyBank, Plus, Receipt, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState, PageHeader, Progress, SectionTitle, Sheet, toast } from '@/components/ui';
import { compareBasket } from '@/lib/basket';
import { dateLabel, dt, today, uid } from '@/lib/format';
import { useActiveStore, useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { planCost } from '@/lib/planner';
import { setState, useApp } from '@/lib/state';
import type { Expense } from '@/lib/types';

function weekStart(d: Date) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}

export default function Budget() {
  const { t, lang } = useT();
  const c = useCatalog();
  const store = useActiveStore();
  const profile = useApp((s) => s.profile);
  const expenses = useApp((s) => s.expenses);
  const plan = useApp((s) => s.plan);
  const basket = useApp((s) => s.basket);
  const [adding, setAdding] = useState(false);

  const now = new Date();
  const ws = weekStart(now);
  const week = expenses.filter((e) => new Date(e.date) >= ws).reduce((a, e) => a + e.amount, 0);
  const month = expenses.filter((e) => e.date.slice(0, 7) === today().slice(0, 7)).reduce((a, e) => a + e.amount, 0);
  const planned = plan ? planCost(c, plan.slots, store).total : 0;
  const cmp = useMemo(() => compareBasket(c, basket, profile.travelCost), [c, basket, profile.travelCost]);
  const specific = cmp.perStore.filter((s) => s.storeSpecific > 0).map((s) => s.total);
  const savings = specific.length > 1 ? Math.max(...specific) - Math.min(...specific) : 0;

  const weeks = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const start = new Date(ws);
    start.setDate(start.getDate() - (7 - i) * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const total = expenses.filter((e) => { const d = new Date(e.date); return d >= start && d < end; }).reduce((a, e) => a + e.amount, 0);
    return { start, total };
  }), [expenses, ws]);
  const maxW = Math.max(profile.weeklyBudget, ...weeks.map((w) => w.total)) * 1.1;

  const alert = week > profile.weeklyBudget ? 'over' : week > profile.weeklyBudget * 0.8 ? 'near' : null;

  return (
    <div>
      <PageHeader title={t('budget_title')} back right={<button className="btn btn-primary px-4 py-2.5" onClick={() => setAdding(true)} aria-label={t('add_expense')}><Plus size={18} /></button>} />
      {alert && (
        <div className={`mb-3 flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold ${alert === 'over' ? 'bg-terra-light text-terra' : 'bg-gold-light text-[#8a5a00]'}`}>
          <AlertTriangle size={18} /> {alert === 'over' ? t('alert_over') : t('alert_near')}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <BudgetCard title={t('this_week')} spent={week} budget={profile.weeklyBudget} />
        <BudgetCard title={t('this_month')} spent={month} budget={profile.monthlyBudget} />
      </div>
      <div className="card mt-3 grid grid-cols-2 divide-x divide-sand p-4 rtl:divide-x-reverse">
        <div><p className="text-xs text-muted">{t('planned')} ({t('this_week')})</p><p className="text-lg font-extrabold tabular-nums">{dt(planned, lang)}</p></div>
        <div className="ps-4"><p className="text-xs text-muted">{t('actual')}</p><p className={`text-lg font-extrabold tabular-nums ${week > planned && planned > 0 ? 'text-terra' : 'text-forest-700'}`}>{dt(week, lang)}</p></div>
      </div>
      <div className="card mt-3 flex items-center gap-3 p-4">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-50 text-forest-600"><PiggyBank /></span>
        <div className="flex-1"><p className="font-bold">{t('savings_title')}: {savings > 0 ? dt(savings, lang) : '—'}</p><p className="text-[11px] text-muted">{t('savings_desc')}</p></div>
      </div>

      <SectionTitle>{t('last_weeks')}</SectionTitle>
      <div className="card p-4">
        <svg viewBox="0 0 320 150" className="w-full" role="img" aria-label={t('last_weeks')}>
          {weeks.map((w, i) => {
            const h = (w.total / maxW) * 110;
            const over = w.total > profile.weeklyBudget;
            return (
              <g key={i}>
                <rect x={12 + i * 38} y={120 - h} width={26} height={Math.max(h, 1.5)} rx={6} fill={over ? '#d4623a' : i === 7 ? '#1f5c3f' : '#7fb394'} />
                {w.total > 0 && <text x={25 + i * 38} y={114 - h} textAnchor="middle" fontSize="9" fill="#1b2620" fontWeight="700">{Math.round(w.total)}</text>}
                <text x={25 + i * 38} y={138} textAnchor="middle" fontSize="9" fill="#6b7a70">{w.start.getDate()}/{w.start.getMonth() + 1}</text>
              </g>
            );
          })}
          <line x1="6" x2="314" y1={120 - (profile.weeklyBudget / maxW) * 110} y2={120 - (profile.weeklyBudget / maxW) * 110} stroke="#e3a83c" strokeDasharray="4 4" strokeWidth="1.5" />
          <text x="314" y={116 - (profile.weeklyBudget / maxW) * 110} textAnchor="end" fontSize="9" fill="#a36b00" fontWeight="700">{t('weekly_budget')} {profile.weeklyBudget}</text>
        </svg>
      </div>

      <SectionTitle action={<Link href="/receipt/" className="flex items-center gap-1 text-sm font-bold text-forest-600"><Receipt size={15} /> {t('qa_receipt')}</Link>}>{t('history')}</SectionTitle>
      {expenses.length ? (
        <ul className="card divide-y divide-sand">
          {[...expenses].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-4 py-3">
              <span className="h-3 w-3 rounded-full" style={{ background: c.stores.find((s) => s.id === e.storeId)?.color || '#999' }} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{c.stores.find((s) => s.id === e.storeId)?.name || t('other')}{e.receiptId ? ' 🧾' : ''}</p>
                <p className="truncate text-xs text-muted">{dateLabel(e.date, lang)}{e.note ? ` · ${e.note}` : ''}</p>
              </div>
              <span className="font-extrabold tabular-nums">{dt(e.amount, lang)}</span>
              <button onClick={() => setState((s) => ({ expenses: s.expenses.filter((x) => x.id !== e.id) }))} aria-label={t('delete')} className="p-1 text-muted"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon={<Receipt />} title={t('no_expenses')} />}

      <ExpenseSheet open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function BudgetCard({ title, spent, budget }: { title: string; spent: number; budget: number }) {
  const { t, lang } = useT();
  const tone = spent > budget ? 'bad' : spent > budget * 0.8 ? 'warn' : 'ok';
  return (
    <div className="rounded-3xl bg-forest-800 p-4 text-white shadow-float">
      <p className="text-xs text-forest-200">{title}</p>
      <p className="mt-1 text-xl font-extrabold tabular-nums">{dt(spent, lang, 0)}</p>
      <p className="mb-2 text-[11px] text-forest-200">/ {dt(budget, lang, 0)}</p>
      <Progress value={spent} max={budget} tone={tone} />
      <p className="mt-2 text-[11px] text-forest-200">{t('remaining')}: {dt(budget - spent, lang, 0)}</p>
    </div>
  );
}

function ExpenseSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const c = useCatalog();
  const [f, setF] = useState<Omit<Expense, 'id' | 'amount'> & { amount: string }>({ date: today(), storeId: c.stores[0]?.id || 'other', amount: '', note: '' });
  const amount = parseFloat(f.amount.replace(',', '.'));
  return (
    <Sheet open={open} onClose={onClose} title={t('add_expense')}>
      <div className="space-y-3">
        <label className="block text-sm font-bold">{t('amount')} (DT)<input className="input mt-1" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} autoFocus /></label>
        <label className="block text-sm font-bold">{t('store')}
          <select className="input mt-1" value={f.storeId} onChange={(e) => setF({ ...f, storeId: e.target.value })}>
            {c.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="other">{t('other')}</option>
          </select>
        </label>
        <label className="block text-sm font-bold">{t('date')}<input type="date" className="input mt-1" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
        <label className="block text-sm font-bold">{t('note')}<input className="input mt-1" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <button className="btn btn-primary w-full" disabled={!(amount > 0)} onClick={() => {
          setState((s) => ({ expenses: [...s.expenses, { id: uid('exp'), date: f.date, storeId: f.storeId, amount, note: f.note || undefined }] }));
          toast(t('saved'));
          setF({ ...f, amount: '', note: '' });
          onClose();
        }}>{t('save')}</button>
      </div>
    </Sheet>
  );
}
