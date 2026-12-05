'use client';
import { CalendarHeart, House, Percent, ShoppingBasket, UserRound, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { cloudEnabled, pullCatalog, startSync, sb } from '@/lib/cloud';
import { useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { hydrate, setState, useApp, useHydrated } from '@/lib/state';
import { Logo, Toaster } from './ui';

const TABS = [
  { href: '/', key: 'nav_home', Icon: House },
  { href: '/planner/', key: 'nav_planner', Icon: CalendarHeart },
  { href: '/basket/', key: 'nav_basket', Icon: ShoppingBasket },
  { href: '/promotions/', key: 'nav_promos', Icon: Percent },
  { href: '/profile/', key: 'nav_profile', Icon: UserRound },
] as const;

const NO_CHROME = ['/onboarding', '/admin', '/scan', '/receipt'];

export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const lang = useApp((s) => s.lang);
  const onboarded = useApp((s) => s.onboarded);
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [splash, setSplash] = useState(true);

  useEffect(() => {
    hydrate();
    const tm = setTimeout(() => setSplash(false), 650);
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    // Service worker (PWA). Inside the Android app the files are already local.
    const isNative = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
    if ('serviceWorker' in navigator && !isNative && location.hostname !== 'localhost') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    if (isNative) {
      import('@capacitor/splash-screen').then(({ SplashScreen }) => SplashScreen.hide()).catch(() => {});
      import('@capacitor/status-bar').then(({ StatusBar, Style }) => {
        StatusBar.setStyle({ style: Style.Light }).catch(() => {});
        StatusBar.setBackgroundColor({ color: '#faf7f0' }).catch(() => {});
      }).catch(() => {});
    }
    if (cloudEnabled) {
      pullCatalog().catch(() => {});
      startSync().catch(() => {});
      sb()?.auth.onAuthStateChange((ev) => {
        if (ev === 'SIGNED_IN') startSync().catch(() => {});
      });
    }
    return () => {
      clearTimeout(tm);
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (hydrated && !onboarded && !pathname.startsWith('/onboarding') && !pathname.startsWith('/admin') && !pathname.startsWith('/about')) {
      router.replace('/onboarding/');
    }
  }, [hydrated, onboarded, pathname, router]);

  const chrome = !NO_CHROME.some((p) => pathname.startsWith(p));

  if (!hydrated || splash) return <Splash />;

  return (
    <>
      <Toaster />
      {!online && (
        <div className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-forest-900 px-4 pt-[calc(0.4rem+var(--safe-top))] pb-1.5 text-xs font-semibold text-white">
          <WifiOff size={14} /> <OfflineText />
        </div>
      )}
      <main className={`mx-auto w-full max-w-lg px-4 ${chrome ? 'pb-[calc(6.5rem+var(--safe-bottom))]' : 'pb-10'} pt-[calc(0.75rem+var(--safe-top))]`}>
        {children}
      </main>
      {chrome && <BottomNav pathname={pathname} />}
    </>
  );
}

function OfflineText() {
  const { t } = useT();
  return <span>{t('offline')}</span>;
}

function Splash() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-forest-800">
      <div className="flex flex-col items-center gap-4 animate-pop">
        <Logo size={96} />
        <div className="font-display text-4xl font-bold tracking-[0.2em] text-cream">MIDA</div>
        <div className="text-lg text-forest-200" style={{ fontFamily: 'var(--font-arabic)' }}>ميدَة</div>
      </div>
    </div>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  const { t } = useT();
  const count = useApp((s) => s.basket.filter((i) => !i.checked && !i.pantry).length);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-white/92 backdrop-blur-lg pb-[var(--safe-bottom)]" aria-label="Navigation">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map(({ href, key, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href.slice(0, -1));
          return (
            <li key={href}>
              <Link href={href} className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${active ? 'text-forest-700' : 'text-muted'}`} aria-current={active ? 'page' : undefined}>
                <span className={`grid h-8 w-14 place-items-center rounded-full transition-all ${active ? 'bg-forest-100' : ''}`}>
                  <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                </span>
                <span className="max-w-full truncate px-1">{t(key)}</span>
                {key === 'nav_basket' && count > 0 && (
                  <span className="absolute top-1 start-[calc(50%+6px)] grid h-5 min-w-5 place-items-center rounded-full bg-terra px-1 text-[10px] font-bold text-white">{count}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function StoreSelector() {
  const { t } = useT();
  const mode = useApp((s) => s.storeMode);
  const c = useCatalog();
  const opts = [...c.stores.map((s) => ({ id: s.id, label: s.short, color: s.color })), { id: 'all', label: t('compare_all'), color: '#184a33' }];
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="radiogroup" aria-label="Supermarché">
      {opts.map((o) => {
        const active = mode === o.id;
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={active}
            onClick={() => setState({ storeMode: o.id })}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold tracking-wider transition-all ${active ? 'text-white shadow-float' : 'bg-white text-ink shadow-card'}`}
            style={active ? { background: o.color } : undefined}
          >
            {o.id !== 'all' && <span className="h-2.5 w-2.5 rounded-full" style={{ background: active ? 'white' : o.color }} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
