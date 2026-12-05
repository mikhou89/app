'use client';
import { X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useT } from '@/lib/i18n';

export function Logo({ size = 40 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/icons/logo.svg" width={size} height={size} alt="MIDA" className="rounded-2xl" style={{ width: size, height: size }} />;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  const { t } = useT();
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
      <button aria-label={t('close')} className="absolute inset-0 bg-forest-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-cream px-5 pt-3 pb-[calc(1.5rem+var(--safe-bottom))] shadow-float animate-fade-up">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sand-dark" />
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-forest-900">{title}</h2>
          <button onClick={onClose} aria-label={t('close')} className="rounded-full bg-white p-2 shadow-card">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

let toastFn: ((msg: string, kind?: 'ok' | 'err') => void) | null = null;
export function toast(msg: string, kind: 'ok' | 'err' = 'ok') {
  toastFn?.(msg, kind);
}
export function Toaster() {
  const [items, setItems] = useState<{ id: number; msg: string; kind: 'ok' | 'err' }[]>([]);
  useEffect(() => {
    toastFn = (msg, kind = 'ok') => {
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, msg, kind }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 2800);
    };
    return () => {
      toastFn = null;
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(0.75rem+var(--safe-top))] z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {items.map((i) => (
        <div key={i.id} className={`animate-pop rounded-full px-5 py-3 text-sm font-semibold shadow-float ${i.kind === 'ok' ? 'bg-forest-800 text-white' : 'bg-[#b42318] text-white'}`}>
          {i.msg}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center animate-fade-up">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-forest-50 text-forest-600">{icon}</div>
      <h3 className="font-display text-lg font-bold text-forest-900">{title}</h3>
      {sub && <p className="mt-1 max-w-xs text-sm text-muted">{sub}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-7 flex items-end justify-between">
      <h2 className="font-display text-xl font-bold text-forest-900">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, sub, right, back }: { title: string; sub?: string; right?: ReactNode; back?: boolean }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3 pt-2">
      <div className="min-w-0">
        {back && <BackButton />}
        <h1 className="font-display text-[1.75rem] font-bold leading-tight text-forest-900">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

export function BackButton() {
  const { t } = useT();
  return (
    <button onClick={() => (history.length > 1 ? history.back() : (location.href = '/'))} className="mb-2 -ms-1 inline-flex items-center gap-1 text-sm font-semibold text-forest-700">
      <span className="flip-rtl inline-block">←</span> {t('back')}
    </button>
  );
}

export function Stepper({ value, onChange, min = 0, max = 99, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label?: string }) {
  return (
    <div className="inline-flex items-center rounded-full border border-sand-dark bg-white" aria-label={label}>
      <button className="h-9 w-9 text-lg font-bold text-forest-700 disabled:opacity-30" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} aria-label="-">−</button>
      <span className="min-w-7 text-center font-bold tabular-nums">{value}</span>
      <button className="h-9 w-9 text-lg font-bold text-forest-700 disabled:opacity-30" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} aria-label="+">+</button>
    </div>
  );
}

export function Progress({ value, max, tone }: { value: number; max: number; tone?: 'ok' | 'warn' | 'bad' }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  const color = tone === 'bad' ? 'bg-terra' : tone === 'warn' ? 'bg-gold' : 'bg-forest-400';
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/20">
      <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} />;
}
