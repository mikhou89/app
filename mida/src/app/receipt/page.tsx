'use client';
import { Camera, ImageUp, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { PageHeader, toast } from '@/components/ui';
import { submitReceiptCloud } from '@/lib/cloud';
import { dt, today, uid } from '@/lib/format';
import { useCatalog } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { matchProduct, parseReceiptText, receiptChecks, receiptHash } from '@/lib/receipt';
import { getState, setState } from '@/lib/state';
import type { PriceHistoryEntry, PricePoint, Receipt, ReceiptLine, StoreId } from '@/lib/types';

/** Downscale + grayscale + contrast boost before OCR (better accuracy, less memory on phones). */
async function preprocess(file: File): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * scale);
  cv.height = Math.round(bmp.height * scale);
  const ctx = cv.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  const img = ctx.getImageData(0, 0, cv.width, cv.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const v = Math.max(0, Math.min(255, (g - 128) * 1.5 + 140));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

type Draft = { storeId: StoreId | 'other'; date: string; total: number; lines: ReceiptLine[] };

export default function ReceiptPage() {
  const { t, lang } = useT();
  const c = useCatalog();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    setDraft(null);
    setPreview(URL.createObjectURL(file));
    setProgress(0);
    try {
      const canvas = await preprocess(file);
      const { createWorker } = await import('tesseract.js');
      const base = `${location.origin}/tesseract`;
      const worker = await createWorker('fra', 1, {
        workerPath: `${base}/worker.min.js`,
        corePath: base,
        langPath: base,
        gzip: false, // shipped uncompressed: Android packaging renames *.gz assets
        workerBlobURL: false,
        logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100)); },
      });
      const { data } = await worker.recognize(canvas);
      await worker.terminate();
      const parsed = parseReceiptText(data.text);
      setDraft({ ...parsed, date: parsed.date || today(), lines: parsed.lines.map((l) => ({ ...l, productId: matchProduct(c, l.name) })) });
    } catch (e) {
      console.error(e);
      setError(t('error_generic'));
    } finally {
      setProgress(null);
    }
  };

  const checks = useMemo(() => (draft ? receiptChecks(c, draft, getState().receipts.map((r) => r.hash)) : null), [c, draft]);

  const submit = async () => {
    if (!draft || !checks) return;
    const id = uid('rcpt');
    const r: Receipt = { id, hash: receiptHash(draft), ...draft, status: 'pending', flags: checks.flags, createdAt: new Date().toISOString() };
    const at = draft.date;
    const points: PricePoint[] = [];
    const hist: PriceHistoryEntry[] = [];
    if (!checks.blocking && draft.storeId !== 'other') {
      for (const l of draft.lines) {
        if (!l.productId || !(l.price > 0)) continue;
        const unit = Math.round((l.price / Math.max(1, l.qty)) * 1000) / 1000;
        points.push({ id: uid('price'), productId: l.productId, storeId: draft.storeId, price: unit, available: true, status: 'receipt', source: `Ticket ${id}`, checkedAt: at });
        hist.push({ productId: l.productId, storeId: draft.storeId, price: unit, status: 'receipt', source: `Ticket ${id}`, at });
      }
    }
    setState((s) => ({
      receipts: [...s.receipts, r],
      expenses: [...s.expenses, { id: uid('exp'), date: draft.date, storeId: draft.storeId, amount: draft.total, receiptId: id }],
      catalog: {
        ...s.catalog,
        // a receipt price never overrides a verified price; it replaces older receipt prices for the same product/store
        prices: [...s.catalog.prices.filter((p) => !(p.status === 'receipt' && points.some((q) => q.productId === p.productId && q.storeId === p.storeId))), ...points],
        history: [...s.catalog.history, ...hist],
      },
    }));
    await submitReceiptCloud(r).catch(() => false);
    toast(t('receipt_saved'));
    router.push('/budget/');
  };

  const upLine = (i: number, patch: Partial<ReceiptLine>) => setDraft((d) => d && { ...d, lines: d.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  return (
    <div>
      <PageHeader title={t('receipt_title')} sub={t('receipt_hint')} back />
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      <div className="grid grid-cols-2 gap-3">
        <button className="btn btn-primary py-4" onClick={() => { input.current!.setAttribute('capture', 'environment'); input.current!.click(); }}><Camera size={18} /> {t('take_photo')}</button>
        <button className="btn btn-secondary py-4" onClick={() => { input.current!.removeAttribute('capture'); input.current!.click(); }}><ImageUp size={18} /> Galerie</button>
      </div>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="mt-4 max-h-56 w-full rounded-3xl bg-white object-contain shadow-card" />
      )}
      {progress !== null && (
        <div className="card mt-4 p-4">
          <p className="text-sm font-semibold">{t('analysing')}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-forest-500 transition-all" style={{ width: `${progress}%` }} /></div>
          <p className="mt-1 text-xs text-muted">{t('ocr_progress')}: {progress}%</p>
        </div>
      )}
      {error && <p className="mt-4 rounded-2xl bg-[#fdecea] p-3 text-sm text-[#b42318]">{error}</p>}

      {draft && checks && (
        <div className="mt-5 animate-fade-up">
          <h2 className="font-display text-xl font-bold text-forest-900">{t('receipt_verify')}</h2>
          <div className="card mt-2 space-y-3 p-4">
            <label className="block text-sm font-bold">{t('store')}
              <select className="input mt-1" value={draft.storeId} onChange={(e) => setDraft({ ...draft, storeId: e.target.value })}>
                {c.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                <option value="other">{t('other')}</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-bold">{t('purchase_date')}<input type="date" className="input mt-1" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></label>
              <label className="block text-sm font-bold">{t('total')} (DT)<input className="input mt-1" inputMode="decimal" value={draft.total} onChange={(e) => setDraft({ ...draft, total: parseFloat(e.target.value.replace(',', '.')) || 0 })} /></label>
            </div>
          </div>

          <h3 className="mt-4 mb-2 text-sm font-extrabold uppercase tracking-wider text-forest-600">{t('products')} ({draft.lines.length})</h3>
          <ul className="space-y-2">
            {draft.lines.map((l, i) => (
              <li key={i} className="card space-y-2 p-3">
                <div className="flex gap-2">
                  <input className="input flex-1 py-2 text-sm" value={l.name} onChange={(e) => upLine(i, { name: e.target.value })} />
                  <input className="input w-14 py-2 text-sm" inputMode="decimal" value={l.qty} onChange={(e) => upLine(i, { qty: parseFloat(e.target.value) || 1 })} aria-label={t('qty')} />
                  <input className="input w-24 py-2 text-sm" inputMode="decimal" value={l.price} onChange={(e) => upLine(i, { price: parseFloat(e.target.value.replace(',', '.')) || 0 })} aria-label={t('amount')} />
                </div>
                <div className="flex gap-2">
                  <select className="input flex-1 py-2 text-xs" value={l.productId || ''} onChange={(e) => upLine(i, { productId: e.target.value || undefined })}>
                    <option value="">— {t('link_product')} —</option>
                    {c.products.map((p) => <option key={p.id} value={p.id}>{p.name[lang]}{p.brand ? ` · ${p.brand}` : ''}</option>)}
                  </select>
                  <button className="rounded-full bg-[#fdecea] p-2 text-[#b42318]" onClick={() => setDraft({ ...draft, lines: draft.lines.filter((_, j) => j !== i) })} aria-label={t('delete')}><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
          </ul>
          <button className="btn btn-ghost mt-2 text-sm" onClick={() => setDraft({ ...draft, lines: [...draft.lines, { text: '', name: '', qty: 1, price: 0 }] })}><Plus size={15} /> {t('add_line')}</button>
          <p className="mt-2 text-xs text-muted">Σ {dt(draft.lines.reduce((a, l) => a + l.price, 0), lang)} / {t('total')} {dt(draft.total, lang)}</p>

          {checks.flags.length > 0 && (
            <ul className={`mt-3 space-y-1 rounded-2xl p-3 text-xs font-semibold ${checks.blocking ? 'bg-[#fdecea] text-[#b42318]' : 'bg-gold-light text-[#6b4a00]'}`}>
              {checks.flags.map((f) => <li key={f} className="flex items-center gap-1.5"><ShieldAlert size={13} /> {t('flag_' + f)}</li>)}
            </ul>
          )}
          <button className="btn btn-primary mt-4 w-full" onClick={submit} disabled={checks.flags.includes('duplicate') || !(draft.total > 0)}>{t('submit_receipt')}</button>
        </div>
      )}
    </div>
  );
}
