'use client';
import { Camera, CameraOff, Keyboard, Plus, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PriceInfo, UnitPrice } from '@/components/price';
import { ProductThumb } from '@/components/product';
import { PageHeader, toast } from '@/components/ui';
import { submitPriceCloud } from '@/lib/cloud';
import { productPrice } from '@/lib/catalog';
import { dt, qtyLabel, uid } from '@/lib/format';
import { addProductToBasket, useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { setState } from '@/lib/state';
import type { Category, Product, Unit } from '@/lib/types';

interface OffInfo { name: string; brand?: string; quantity?: string; image?: string }

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

function parseQuantity(q?: string): { size: number; unit: Unit } | null {
  if (!q) return null;
  const m = q.replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(kg|g|l|cl|ml)\b/i);
  if (!m) return null;
  const v = parseFloat(m[1]);
  const u = m[2].toLowerCase();
  if (u === 'kg') return { size: v * 1000, unit: 'g' };
  if (u === 'g') return { size: v, unit: 'g' };
  if (u === 'l') return { size: v * 1000, unit: 'ml' };
  if (u === 'cl') return { size: v * 10, unit: 'ml' };
  return { size: v, unit: 'ml' };
}

export default function Scan() {
  const { t, lang } = useT();
  const c = useCatalog();
  const video = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [manual, setManual] = useState('');
  const [off, setOff] = useState<OffInfo | null | 'loading' | 'none'>(null);

  const local = code ? c.products.find((p) => p.barcode === code) : undefined;

  const onCode = useCallback((v: string) => {
    if (!/^\d{6,14}$/.test(v)) return;
    navigator.vibrate?.(60);
    stopRef.current();
    setCode(v);
  }, []);

  const start = async () => {
    setErr(null);
    try {
      const BD = (window as unknown as { BarcodeDetector?: new (o: object) => Detector }).BarcodeDetector;
      if (BD) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        const det = new BD({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
        let alive = true;
        stopRef.current = () => { alive = false; stream.getTracks().forEach((tr) => tr.stop()); setRunning(false); };
        setRunning(true);
        const loop = async () => {
          if (!alive) return;
          try { const r = await det.detect(v); if (r[0]) return onCode(r[0].rawValue); } catch {}
          setTimeout(loop, 180);
        };
        loop();
      } else {
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current!, (res) => { if (res) onCode(res.getText()); });
        stopRef.current = () => { controls.stop(); setRunning(false); };
        setRunning(true);
      }
    } catch (e) {
      const name = (e as Error).name;
      setErr(name === 'NotAllowedError' ? t('camera_denied') : t('camera_error'));
      setRunning(false);
    }
  };

  useEffect(() => () => stopRef.current(), []);

  useEffect(() => {
    if (!code || local) { setOff(null); return; }
    setOff('loading');
    const ctrl = new AbortController();
    fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_fr,brands,quantity,image_front_small_url`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j) => {
        if (j.status === 1 && j.product) setOff({ name: j.product.product_name_fr || j.product.product_name || code, brand: j.product.brands?.split(',')[0], quantity: j.product.quantity, image: j.product.image_front_small_url });
        else setOff('none');
      })
      .catch(() => setOff('none'));
    return () => ctrl.abort();
  }, [code, local]);

  const offInfo = off && typeof off === 'object' ? off : null;

  const ensureProduct = (extra?: Partial<Product>): Product => {
    if (local) return local;
    const q = parseQuantity(offInfo?.quantity);
    const p: Product = {
      id: `b-${code}`, barcode: code, name: { fr: offInfo?.name || code, ar: offInfo?.name || code }, brand: offInfo?.brand,
      category: (extra?.category as Category) || 'other', image: offInfo?.image, size: q?.size || 1, unit: q?.unit || 'pc', custom: true, ...extra,
    };
    setState((s) => ({ catalog: { ...s.catalog, products: [...s.catalog.products.filter((x) => x.id !== p.id), p] } }));
    return p;
  };

  return (
    <div>
      <PageHeader title={t('scan_title')} back />
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-forest-900">
        <video ref={video} className="h-full w-full object-cover" playsInline muted />
        {!running && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
            <div>
              <Camera className="mx-auto mb-3 opacity-80" size={40} />
              {err && <p className="mb-3 text-sm text-[#ffb4a0]">{err}</p>}
              <button className="btn bg-white px-5 py-3 text-forest-800" onClick={start}>{t('start_camera')}</button>
            </div>
          </div>
        )}
        {running && (
          <>
            <div className="pointer-events-none absolute inset-x-10 top-1/2 h-28 -translate-y-1/2 rounded-2xl border-[3px] border-white/90 shadow-[0_0_0_999px_rgba(13,42,29,0.45)]" />
            <div className="pointer-events-none absolute inset-x-12 top-1/2 h-0.5 animate-pulse bg-terra" />
            <p className="absolute inset-x-0 bottom-3 text-center text-sm font-semibold text-white">{t('scan_hint')}</p>
            <button className="absolute end-3 top-3 rounded-full bg-black/40 p-2 text-white" onClick={() => stopRef.current()} aria-label={t('stop_camera')}><CameraOff size={18} /></button>
          </>
        )}
      </div>

      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); onCode(manual.trim()); }}>
        <label className="relative flex-1">
          <Keyboard className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
          <input className="input ps-10" inputMode="numeric" placeholder={t('manual_code')} value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} />
        </label>
        <button className="btn btn-secondary" disabled={manual.length < 6}>{t('lookup')}</button>
      </form>

      {code && (
        <div className="card mt-4 p-4 animate-fade-up">
          <p className="text-xs font-bold uppercase tracking-wider text-forest-600">{local || offInfo ? t('product_found') : off === 'loading' ? t('loading') : t('product_unknown')} · {code}</p>
          {(local || offInfo) && (
            <div className="mt-2 flex items-center gap-3">
              <ProductThumb product={local || ({ id: 'x', name: { fr: '', ar: '' }, category: 'other', size: 1, unit: 'pc', image: offInfo?.image } as Product)} className="h-16 w-16" />
              <div>
                <p className="font-bold">{local ? local.name[lang] : offInfo?.name}</p>
                <p className="text-xs text-muted">{local ? `${local.brand || ''} ${qtyLabel(local.size, local.unit, lang)}` : `${offInfo?.brand || ''} ${offInfo?.quantity || ''}`}</p>
                {!local && <p className="text-[10px] text-muted">{t('off_source')}</p>}
              </div>
            </div>
          )}
          {local ? (
            <ul className="mt-3 divide-y divide-sand">
              {c.stores.map((s) => {
                const pp = productPrice(c, local.id, s.id);
                return (
                  <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="font-bold" style={{ color: s.color }}>{s.name}</span>
                    {pp ? <span className="flex items-center gap-2"><UnitPrice p={pp} /><b className="tabular-nums">{dt(pp.price, lang)}</b><PriceInfo p={pp} /></span> : <span className="text-xs text-muted">—</span>}
                  </li>
                );
              })}
            </ul>
          ) : off !== 'loading' && <p className="mt-2 text-sm text-muted">{t('not_in_db')}</p>}
          {off !== 'loading' && (
            <button className="btn btn-primary mt-3 w-full" onClick={() => { const p = ensureProduct(); addProductToBasket(p.id, p.category, p.ingredientKey); toast(t('added_to_basket')); }}>
              <Plus size={18} /> {t('add_to_basket')}
            </button>
          )}
          {off !== 'loading' && <SubmitPrice code={code} name={local?.name.fr || offInfo?.name || ''} brand={local?.brand || offInfo?.brand} quantity={offInfo?.quantity} />}
        </div>
      )}
    </div>
  );
}

function SubmitPrice({ code, name, brand, quantity }: { code: string; name: string; brand?: string; quantity?: string }) {
  const { t, lang } = useT();
  const c = useCatalog();
  const q = parseQuantity(quantity);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name, storeId: c.stores[0]?.id || 'carrefour', price: '', size: q ? String(q.size) : '', unit: (q?.unit || 'g') as Unit, ingredientKey: '' });
  const price = parseFloat(f.price.replace(',', '.'));
  if (!open) return <button className="btn btn-ghost mt-1 w-full text-sm" onClick={() => setOpen(true)}><Send size={15} /> {t('submit_price')}</button>;
  return (
    <div className="mt-3 space-y-2 rounded-2xl bg-sand p-3">
      <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t('item_name')} />
      <div className="flex gap-2">
        <select className="input" value={f.storeId} onChange={(e) => setF({ ...f, storeId: e.target.value })}>{c.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <input className="input w-28" inputMode="decimal" placeholder="DT" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
      </div>
      <div className="flex gap-2">
        <input className="input" inputMode="decimal" placeholder="Format" value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} />
        <select className="input w-24" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value as Unit })}><option value="g">g</option><option value="ml">ml</option><option value="pc">pc</option></select>
      </div>
      <select className="input" value={f.ingredientKey} onChange={(e) => setF({ ...f, ingredientKey: e.target.value })}>
        <option value="">— {t('link_product')} —</option>
        {Object.values(c.ingredients).map((i) => <option key={i.key} value={i.key}>{i.name[lang]}</option>)}
      </select>
      <button className="btn btn-primary w-full" disabled={!(price > 0) || !f.name} onClick={async () => {
        const s = { id: uid('sub'), barcode: code, name: f.name, brand, storeId: f.storeId, price, size: parseFloat(f.size) || undefined, unit: f.unit, ingredientKey: f.ingredientKey || undefined, status: 'pending' as const, createdAt: new Date().toISOString() };
        setState((st) => ({ submissions: [...st.submissions, s] }));
        await submitPriceCloud(s).catch(() => false);
        toast(t('submit_sent'));
        setOpen(false);
      }}>{t('submit_price')}</button>
    </div>
  );
}
