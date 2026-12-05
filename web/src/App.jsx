import { useEffect, useState } from 'react';
import { useStore } from './store.js';
import { useLang } from './i18n.js';
import { refreshPrices, pullState, startAutoSync } from './sync.js';
import { useList } from './derived.js';
import { BottomNav, Toast } from './components.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Home from './screens/Home.jsx';
import Plan from './screens/Plan.jsx';
import Shopping from './screens/Shopping.jsx';
import Compare from './screens/Compare.jsx';
import Settings from './screens/Settings.jsx';

export default function App() {
  const onboarded = useStore((s) => s.onboarded);
  const lang = useLang();
  const [tab, setTab] = useState('home');
  const [editing, setEditing] = useState(false);
  const [installEvt, setInstallEvt] = useState(null);
  const list = useList();

  useEffect(() => {
    document.documentElement.lang = lang === 'ar' ? 'ar-TN' : 'fr-TN';
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    refreshPrices().then((ok) => { if (ok) pullState(); });
    startAutoSync();
    const onPrompt = (e) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const go = (t) => { setTab(t); window.scrollTo({ top: 0 }); };

  if (!onboarded || editing) {
    return (
      <Onboarding onDone={async () => {
        await refreshPrices();
        useStore.getState().generate();
        useStore.setState({ onboarded: true });
        useStore.getState().touch();
        setEditing(false);
        go('home');
      }} />
    );
  }

  const count = list.items.filter((i) => !i.removed && !i.haveIt && !i.checked).length;
  return (
    <div className="app">
      <div className="topbar">
        <div className="brand"><span className="brand-mark">🧺</span>Qoffa</div>
      </div>
      {tab === 'home' && <Home go={go} />}
      {tab === 'plan' && <Plan />}
      {tab === 'list' && <Shopping />}
      {tab === 'compare' && <Compare go={go} />}
      {tab === 'settings' && <Settings onEditPrefs={() => setEditing(true)} installPrompt={installEvt ? async () => { installEvt.prompt(); setInstallEvt(null); } : null} />}
      <BottomNav tab={tab} setTab={go} listCount={count} />
      <Toast />
    </div>
  );
}
