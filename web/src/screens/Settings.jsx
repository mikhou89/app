import { useState } from 'react';
import { RefreshCw, ShieldCheck, Download } from 'lucide-react';
import { RETAILERS } from '@qoffa/shared';
import { useStore } from '../store.js';
import { useT, useLang, formatDate } from '../i18n.js';
import { refreshPrices } from '../sync.js';
import { RetailerTag, Money } from '../components.jsx';

const STATUS_COLOR = { live: '#2f8f46', not_synced: '#b0a796', unavailable: '#c8553d', offline: '#b0a796' };

export default function Settings({ onEditPrefs, installPrompt }) {
  const t = useT(); const lang = useLang();
  const prefs = useStore((s) => s.prefs);
  const retailers = useStore((s) => s.retailers);
  const serverStatus = useStore((s) => s.serverStatus);
  const priceBookAt = useStore((s) => s.priceBookAt);
  const serverUrl = useStore((s) => s.serverUrl);
  const { setPrefs, reset, showToast } = useStore.getState();
  const [url, setUrl] = useState(serverUrl);
  const [busy, setBusy] = useState(false);

  const refresh = async () => { setBusy(true); const ok = await refreshPrices(); setBusy(false); showToast(ok ? t('synced') : t('st_offline')); };

  return (
    <div className="screen">
      <h1>{t('nav_settings')}</h1>

      <div className="card section">
        <h3 style={{ marginBottom: 10 }}>{t('language')}</h3>
        <div className="seg">
          <button className={lang === 'fr' ? 'on' : ''} onClick={() => setPrefs({ lang: 'fr' })}>Français</button>
          <button className={lang === 'ar' ? 'on' : ''} onClick={() => setPrefs({ lang: 'ar' })}>تونسي (دارجة)</button>
        </div>
      </div>

      {installPrompt && <button className="btn accent block section" onClick={installPrompt}><Download size={18} /> {t('install_app')}</button>}

      <div className="card section">
        <div className="row between" style={{ marginBottom: 10 }}>
          <h3>{t('data_status')}</h3>
          <button className="btn ghost sm" onClick={refresh} disabled={busy}>{busy ? <span className="spinner" /> : <RefreshCw size={15} />} {t('refresh_prices')}</button>
        </div>
        {serverStatus === 'offline' && <div className="banner offline" style={{ marginBottom: 10 }}>{t('st_offline')}</div>}
        {serverStatus === 'none' && <div className="banner info" style={{ marginBottom: 10 }}>{t('no_server')}</div>}
        {RETAILERS.map((r) => {
          const s = retailers?.find((x) => x.id === r.id);
          const status = serverStatus !== 'ok' || !s ? 'offline' : s.status;
          return (
            <div key={r.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
              <div className="row between">
                <RetailerTag id={r.id} />
                <span className="row small" style={{ gap: 6, fontWeight: 700 }}><span className="status-dot" style={{ background: STATUS_COLOR[status] }} />{t(`st_${status}`)}</span>
              </div>
              {s && <div className="faint" style={{ marginTop: 6 }}>
                {s.pricedProducts > 0 && <div>{t('products_n', { n: s.pricedProducts })} · {t('last_check', { d: formatDate(s.latestVerification, lang) })}</div>}
                {s.reasonCode && <div style={{ color: 'var(--terra)', fontWeight: 600 }}>{t(`rc_${s.reasonCode}`)}</div>}
                {s.notes && <div style={{ marginTop: 2 }}>{s.notes[lang] || s.notes.fr || s.notes}</div>}
                {s.status !== 'live' && s.lastRun?.message && <details style={{ marginTop: 4 }}><summary>{t('tech_details')}</summary><div dir="ltr" style={{ wordBreak: 'break-word', fontSize: 12 }}>{s.lastRun.message}</div></details>}
              </div>}
            </div>
          );
        })}
        {priceBookAt && <p className="faint" style={{ marginBottom: 0 }}>{t('last_check', { d: formatDate(priceBookAt, lang) })}</p>}
      </div>

      <div className="card tint-info section">
        <div className="row" style={{ alignItems: 'flex-start' }}><ShieldCheck color="var(--sky)" style={{ flex: 'none' }} />
          <div><h3>{t('honesty_title')}</h3><p className="small" style={{ margin: '6px 0 0' }}>{t('honesty_text')}</p></div>
        </div>
      </div>

      <div className="card section stack">
        <div className="field">
          <label>{t('budget')} (DT)</label>
          <input className="input num" inputMode="numeric" value={prefs.budget} onChange={(e) => setPrefs({ budget: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
        </div>
        <div className="field">
          <label>{t('store_penalty')} : <Money v={prefs.storePenalty} /></label>
          <input type="range" min={0} max={10} step={0.5} value={prefs.storePenalty} onChange={(e) => setPrefs({ storePenalty: Number(e.target.value) })} />
          <span className="faint">{t('store_penalty_hint')}</span>
        </div>
        <button className="btn outline block" onClick={onEditPrefs}>{t('edit_prefs')}</button>
      </div>

      <div className="card section stack">
        <div className="field">
          <label>{t('server')}</label>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://qoffa.example.tn" inputMode="url" autoCapitalize="off" />
          <span className="faint">{t('server_hint')}</span>
        </div>
        <button className="btn ghost block" onClick={() => { useStore.setState({ serverUrl: url.trim(), auth: null }); refreshPrices(); }}>{t('save')}</button>
      </div>

      <button className="btn danger block section" onClick={() => { if (confirm(t('reset_confirm'))) { reset(); location.reload(); } }}>{t('reset')}</button>
      <p className="faint" style={{ textAlign: 'center', marginTop: 16 }}>{t('appName')} · {t('version')} {__APP_VERSION__}<br />{t('disclaimer')}</p>
    </div>
  );
}
