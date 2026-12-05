'use client';
import { Check, Download, FileSpreadsheet, Lock, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '@/components/price';
import { ProductThumb } from '@/components/product';
import { BackButton, Logo, Sheet, toast } from '@/components/ui';
import { adminUpsert, cloudEnabled, isAdmin, priceRow, productRow, promoRow } from '@/lib/cloud';
import { freshness, productPrice } from '@/lib/catalog';
import { dateLabel, dt, normalize, qtyLabel, today, uid } from '@/lib/format';
import { useCatalog } from '@/lib/hooks';
import { parseCSV, rowsFromMatrix, TEMPLATES, toCSV, validateImport, type ImportKind, type ImportResult } from '@/lib/importer';
import { setState, useApp, type CatalogOverlay } from '@/lib/state';
import type { Category, PricePoint, PriceStatus, Product, Promotion, Store, Unit } from '@/lib/types';

/* The admin dashboard is an operator tool (French UI). Local mode: PIN-protected, edits stay on this device.
   Cloud mode: requires a Supabase user with profiles.role = 'admin'; RLS enforces it server-side. */

async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mida:${s}`));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function patchCatalog(fn: (c: CatalogOverlay) => Partial<CatalogOverlay>) {
  setState((s) => ({ catalog: { ...s.catalog, ...fn(s.catalog) } }));
}

async function cloudWrite(table: 'stores' | 'products' | 'prices' | 'promotions', rows: Record<string, unknown>[]) {
  if (!cloudEnabled) return;
  const r = await adminUpsert(table, rows);
  if (!r.ok) toast(`Cloud: ${r.error}`, 'err');
}

const TABS = ['Données', 'Produits', 'Prix', 'Promos', 'Import', 'Tickets', 'Soumissions', 'Recettes', 'Magasins'] as const;

export default function Admin() {
  const pinHash = useApp((s) => s.adminPinHash);
  const [ok, setOk] = useState(false);
  const [pin, setPin] = useState('');
  const [cloudAdmin, setCloudAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Données');

  useEffect(() => { if (cloudEnabled) isAdmin().then(setCloudAdmin); }, []);

  if (cloudEnabled && cloudAdmin === false)
    return <Gate><p className="text-sm text-muted">Accès réservé aux administrateurs. Connectez-vous avec un compte dont le rôle est « admin » (table profiles).</p></Gate>;

  if (!cloudEnabled && !ok)
    return (
      <Gate>
        <p className="mb-3 text-sm text-muted">{pinHash ? 'Saisissez le code administrateur.' : 'Créez un code administrateur (6 chiffres min.) pour protéger ce tableau de bord sur cet appareil.'}</p>
        <input className="input text-center text-2xl tracking-[0.5em]" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
        <button className="btn btn-primary mt-3 w-full" disabled={pin.length < 6} onClick={async () => {
          const h = await sha(pin);
          if (!pinHash) { setState({ adminPinHash: h }); setOk(true); }
          else if (h === pinHash) setOk(true);
          else toast('Code incorrect', 'err');
          setPin('');
        }}><Lock size={16} /> Entrer</button>
      </Gate>
    );

  return (
    <div>
      <BackButton />
      <header className="mb-3 flex items-center gap-3">
        <Logo size={40} />
        <div><h1 className="font-display text-2xl font-bold text-forest-900">Administration</h1><p className="text-xs text-muted">{cloudEnabled ? 'Mode cloud (Supabase + RLS)' : 'Mode local — modifications enregistrées sur cet appareil'}</p></div>
      </header>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {TABS.map((x) => <button key={x} className="chip shrink-0" aria-pressed={tab === x} onClick={() => setTab(x)}>{x}</button>)}
      </div>
      <div className="mt-3">
        {tab === 'Données' && <Freshness />}
        {tab === 'Produits' && <Products />}
        {tab === 'Prix' && <Prices />}
        {tab === 'Promos' && <Promos />}
        {tab === 'Import' && <Import />}
        {tab === 'Tickets' && <Receipts />}
        {tab === 'Soumissions' && <Submissions />}
        {tab === 'Recettes' && <Recipes />}
        {tab === 'Magasins' && <Stores />}
      </div>
    </div>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-sm pt-16 text-center">
      <ShieldCheck className="mx-auto mb-3 text-forest-600" size={44} />
      <h1 className="mb-2 font-display text-2xl font-bold">Administration MIDA</h1>
      {children}
      <div className="mt-6"><BackButton /></div>
    </div>
  );
}

function Freshness() {
  const c = useCatalog();
  const receipts = useApp((s) => s.receipts);
  const subs = useApp((s) => s.submissions);
  return (
    <div className="space-y-3">
      {c.stores.map((s) => {
        const f = freshness(c, s.id);
        return (
          <div key={s.id} className="card p-4">
            <p className="flex items-center gap-2 font-bold"><span className="h-3 w-3 rounded-full" style={{ background: s.color }} />{s.name}</p>
            <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs">
              <Stat k="Prix" v={f.total} /><Stat k="Vérifiés" v={f.verified} /><Stat k="Tickets" v={f.receipt} /><Stat k="> 14 j" v={f.stale} warn={f.stale > 0} />
            </div>
            <p className="mt-2 text-[11px] text-muted">Couverture : {f.total}/{c.products.length} produits avec un prix magasin.</p>
          </div>
        );
      })}
      <div className="card grid grid-cols-3 gap-2 p-4 text-center text-xs">
        <Stat k="Produits" v={c.products.length} /><Stat k="Tickets en attente" v={receipts.filter((r) => r.status === 'pending').length} /><Stat k="Soumissions" v={subs.filter((r) => r.status === 'pending').length} />
      </div>
    </div>
  );
}

function Stat({ k, v, warn }: { k: string; v: number; warn?: boolean }) {
  return <div className={`rounded-xl p-2 ${warn ? 'bg-gold-light' : 'bg-sand'}`}><p className="text-lg font-extrabold">{v}</p><p className="text-muted">{k}</p></div>;
}

function Products() {
  const c = useCatalog();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Product | null>(null);
  const n = normalize(q);
  const list = c.products.filter((p) => !n || normalize(`${p.name.fr} ${p.brand || ''} ${p.barcode || ''} ${p.ingredientKey || ''}`).includes(n));
  return (
    <div>
      <div className="flex gap-2">
        <input className="input" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-primary px-4" onClick={() => setEdit({ id: uid('prod'), name: { fr: '', ar: '' }, category: 'grocery', size: 1, unit: 'g' })}><Plus size={18} /></button>
      </div>
      <ul className="mt-3 space-y-1.5">
        {list.map((p) => (
          <li key={p.id}>
            <button className="flex w-full items-center gap-3 rounded-2xl bg-white p-2 text-start shadow-card" onClick={() => setEdit(p)}>
              <ProductThumb product={p} className="h-10 w-10 text-xl" />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{p.name.fr}{p.brand ? ` · ${p.brand}` : ''}</span><span className="text-[11px] text-muted">{qtyLabel(p.size, p.unit, 'fr')} · {p.ingredientKey || 'non associé'} {p.barcode ? `· ${p.barcode}` : ''}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Produit">{edit && <ProductForm p={edit} onDone={() => setEdit(null)} />}</Sheet>
    </div>
  );
}

function ProductForm({ p, onDone }: { p: Product; onDone: () => void }) {
  const c = useCatalog();
  const [f, setF] = useState(p);
  const valid = f.name.fr && f.size > 0 && (!f.barcode || /^\d{8,14}$/.test(f.barcode));
  return (
    <div className="space-y-2 pb-2">
      <L t="Nom (FR)"><input className="input" value={f.name.fr} onChange={(e) => setF({ ...f, name: { ...f.name, fr: e.target.value } })} /></L>
      <L t="Nom (Derja)"><input className="input" dir="rtl" value={f.name.ar} onChange={(e) => setF({ ...f, name: { ...f.name, ar: e.target.value } })} /></L>
      <div className="grid grid-cols-2 gap-2">
        <L t="Marque"><input className="input" value={f.brand || ''} onChange={(e) => setF({ ...f, brand: e.target.value || undefined })} /></L>
        <L t="Code-barres"><input className="input" inputMode="numeric" value={f.barcode || ''} onChange={(e) => setF({ ...f, barcode: e.target.value.replace(/\D/g, '') || undefined })} /></L>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <L t="Format"><input className="input" inputMode="decimal" value={f.size} onChange={(e) => setF({ ...f, size: parseFloat(e.target.value) || 0 })} /></L>
        <L t="Unité"><select className="input" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value as Unit })}><option>g</option><option>ml</option><option>pc</option></select></L>
        <L t="Catégorie"><select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Category })}>{['fresh', 'meat', 'dairy', 'grocery', 'bakery', 'spices', 'sweet', 'other'].map((x) => <option key={x}>{x}</option>)}</select></L>
      </div>
      <L t="Correspondance ingrédient (matching recettes)">
        <select className="input" value={f.ingredientKey || ''} onChange={(e) => setF({ ...f, ingredientKey: e.target.value || undefined })}>
          <option value="">— aucun —</option>
          {Object.values(c.ingredients).map((i) => <option key={i.key} value={i.key}>{i.name.fr} ({i.key})</option>)}
        </select>
      </L>
      <L t="Image (URL https)"><input className="input" value={f.image || ''} onChange={(e) => setF({ ...f, image: e.target.value || undefined })} /></L>
      <div className="flex gap-2 pt-2">
        <button className="btn btn-primary flex-1" disabled={!valid} onClick={async () => {
          patchCatalog((o) => ({ products: [...o.products.filter((x) => x.id !== f.id), f], removedProducts: o.removedProducts.filter((x) => x !== f.id) }));
          await cloudWrite('products', [productRow(f)]);
          toast('Produit enregistré'); onDone();
        }}>Enregistrer</button>
        <button className="btn btn-danger" onClick={() => { if (confirm('Supprimer ce produit ?')) { patchCatalog((o) => ({ products: o.products.filter((x) => x.id !== f.id), removedProducts: [...o.removedProducts, f.id] })); onDone(); } }}><Trash2 size={16} /></button>
      </div>
    </div>
  );
}

function L({ t, children }: { t: string; children: React.ReactNode }) {
  return <label className="block text-xs font-bold text-muted">{t}<div className="mt-1 text-sm font-normal text-ink">{children}</div></label>;
}

function Prices() {
  const c = useCatalog();
  const history = useApp((s) => s.catalog.history);
  const [store, setStore] = useState(c.stores[0]?.id || '');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Product | null>(null);
  const n = normalize(q);
  const list = c.products.filter((p) => !n || normalize(p.name.fr).includes(n));
  return (
    <div>
      <div className="flex gap-2">
        <select className="input w-36" value={store} onChange={(e) => setStore(e.target.value)}>{c.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <input className="input" placeholder="Produit…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ul className="mt-3 space-y-1.5">
        {list.map((p) => {
          const pp = productPrice(c, p.id, store);
          return (
            <li key={p.id}>
              <button className="flex w-full items-center gap-2 rounded-2xl bg-white p-2.5 text-start shadow-card" onClick={() => setEdit(p)}>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name.fr} <span className="text-muted">· {qtyLabel(p.size, p.unit, 'fr')}</span></span>
                {pp ? <><StatusBadge p={pp} compact /><span className="text-sm font-bold tabular-nums">{dt(pp.price)}</span><span className="text-[10px] text-muted">{dateLabel(pp.checkedAt, 'fr')}</span></> : <span className="text-xs text-muted">aucun prix</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit ? `Prix · ${edit.name.fr}` : ''}>
        {edit && <PriceForm p={edit} storeId={store} history={history.filter((h) => h.productId === edit.id && h.storeId === store)} onDone={() => setEdit(null)} />}
      </Sheet>
    </div>
  );
}

function PriceForm({ p, storeId, history, onDone }: { p: Product; storeId: string; history: { price: number; at: string; status: PriceStatus; source: string }[]; onDone: () => void }) {
  const c = useCatalog();
  const cur = c.prices.find((x) => x.productId === p.id && x.storeId === storeId && x.source !== 'demo');
  const [f, setF] = useState<{ price: string; available: boolean | null; status: PriceStatus; source: string; checkedAt: string }>({ price: cur ? String(cur.price) : '', available: cur?.available ?? true, status: (cur?.status || 'verified') as PriceStatus, source: cur?.source || '', checkedAt: cur?.checkedAt || today() });
  const price = parseFloat(f.price.replace(',', '.'));
  return (
    <div className="space-y-2 pb-2">
      <div className="grid grid-cols-2 gap-2">
        <L t="Prix (DT)"><input className="input" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></L>
        <L t="Statut"><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as PriceStatus })}><option value="verified">verified</option><option value="receipt">receipt</option><option value="estimate">estimate</option></select></L>
      </div>
      <L t="Source (obligatoire : catalogue, relevé en magasin…)"><input className="input" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></L>
      <div className="grid grid-cols-2 gap-2">
        <L t="Date de vérification"><input type="date" className="input" value={f.checkedAt} onChange={(e) => setF({ ...f, checkedAt: e.target.value })} /></L>
        <L t="Disponible"><select className="input" value={String(f.available)} onChange={(e) => setF({ ...f, available: e.target.value === 'null' ? null : e.target.value === 'true' })}><option value="true">Oui</option><option value="false">Non</option><option value="null">Inconnu</option></select></L>
      </div>
      <button className="btn btn-primary w-full" disabled={!(price > 0) || !f.source.trim()} onClick={async () => {
        const pt: PricePoint = { id: cur?.id || uid('price'), productId: p.id, storeId, price, available: f.available, status: f.status, source: f.source.trim(), checkedAt: f.checkedAt || null };
        patchCatalog((o) => ({
          prices: [...o.prices.filter((x) => !(x.productId === p.id && x.storeId === storeId)), pt],
          history: [...o.history, { productId: p.id, storeId, price, status: f.status, source: pt.source, at: f.checkedAt || today() }],
        }));
        await cloudWrite('prices', [priceRow(pt)]);
        toast('Prix enregistré'); onDone();
      }}>Enregistrer</button>
      {history.length > 0 && (
        <div className="pt-3">
          <p className="mb-1 text-xs font-bold text-muted">Historique</p>
          <ul className="space-y-1 text-xs">{[...history].reverse().map((h, i) => <li key={i} className="flex justify-between"><span>{dateLabel(h.at, 'fr')} · {h.source}</span><b>{dt(h.price)} ({h.status})</b></li>)}</ul>
        </div>
      )}
    </div>
  );
}

function Promos() {
  const c = useCatalog();
  const promos = useApp((s) => s.catalog.promotions);
  const [f, setF] = useState({ productId: '', storeId: c.stores[0]?.id || '', originalPrice: '', promoPrice: '', endsAt: '', source: '', verifiedAt: today() });
  const op = parseFloat(f.originalPrice.replace(',', '.'));
  const pp = parseFloat(f.promoPrice.replace(',', '.'));
  const valid = f.productId && op > 0 && pp > 0 && pp < op && f.endsAt && f.source.trim();
  return (
    <div>
      <div className="card space-y-2 p-4">
        <p className="font-bold">Nouvelle promotion</p>
        <select className="input" value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value })}><option value="">— produit —</option>{c.products.map((p) => <option key={p.id} value={p.id}>{p.name.fr} · {qtyLabel(p.size, p.unit, 'fr')}</option>)}</select>
        <div className="grid grid-cols-3 gap-2">
          <select className="input" value={f.storeId} onChange={(e) => setF({ ...f, storeId: e.target.value })}>{c.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <input className="input" inputMode="decimal" placeholder="Prix initial" value={f.originalPrice} onChange={(e) => setF({ ...f, originalPrice: e.target.value })} />
          <input className="input" inputMode="decimal" placeholder="Prix promo" value={f.promoPrice} onChange={(e) => setF({ ...f, promoPrice: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <L t="Fin"><input type="date" className="input" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} /></L>
          <L t="Vérifiée le"><input type="date" className="input" value={f.verifiedAt} onChange={(e) => setF({ ...f, verifiedAt: e.target.value })} /></L>
        </div>
        <input className="input" placeholder="Source (ex. catalogue officiel semaine 49)" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} />
        <button className="btn btn-primary w-full" disabled={!valid} onClick={async () => {
          const p: Promotion = { id: uid('promo'), productId: f.productId, storeId: f.storeId, originalPrice: op, promoPrice: pp, endsAt: f.endsAt, source: f.source.trim(), verifiedAt: f.verifiedAt };
          patchCatalog((o) => ({ promotions: [...o.promotions, p] }));
          await cloudWrite('promotions', [promoRow(p)]);
          toast('Promotion ajoutée');
          setF({ ...f, productId: '', originalPrice: '', promoPrice: '' });
        }}>Ajouter</button>
      </div>
      <ul className="mt-3 space-y-1.5">
        {promos.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-2xl bg-white p-2.5 text-sm shadow-card">
            <span className="min-w-0 flex-1 truncate"><b>{c.productMap[p.productId]?.name.fr}</b> · {c.stores.find((s) => s.id === p.storeId)?.name} · {dt(p.promoPrice)} (→ {dateLabel(p.endsAt, 'fr')})</span>
            <button className="p-1 text-[#b42318]" onClick={() => patchCatalog((o) => ({ promotions: o.promotions.filter((x) => x.id !== p.id) }))}><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Import() {
  const c = useCatalog();
  const [kind, setKind] = useState<ImportKind>('prices');
  const [res, setRes] = useState<ImportResult | null>(null);
  const onFile = async (file?: File) => {
    if (!file) return;
    let rows;
    if (/\.xlsx?$/i.test(file.name)) {
      const { default: readXlsx } = await import('read-excel-file/browser');
      const sheets = await readXlsx(file);
      rows = rowsFromMatrix((sheets[0]?.data || []) as unknown[][]);
    } else rows = parseCSV(await file.text());
    setRes(validateImport(c, kind, rows));
  };
  const download = (name: string, text: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name;
    a.click();
  };
  const count = res ? res.products.length + res.prices.length + res.promotions.length : 0;
  return (
    <div className="space-y-3">
      <div className="card space-y-3 p-4">
        <p className="font-bold">Import en masse (CSV ou Excel)</p>
        <div className="flex gap-2">{(['products', 'prices', 'promotions'] as const).map((k) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => { setKind(k); setRes(null); }}>{k}</button>)}</div>
        <button className="btn btn-secondary w-full text-sm" onClick={() => download(`modele-${kind}.csv`, TEMPLATES[kind])}><Download size={15} /> Télécharger le modèle</button>
        <label className="btn btn-primary w-full cursor-pointer text-sm"><FileSpreadsheet size={16} /> Choisir un fichier<input type="file" accept=".csv,.xlsx,.xls,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
        <p className="text-[11px] text-muted">Chaque prix doit indiquer sa source et sa date de vérification. Les fichiers sont validés avant toute écriture.</p>
      </div>
      {res && (
        <div className="card p-4">
          <p className="font-bold">{count} ligne(s) valide(s) · {res.errors.length} erreur(s)</p>
          {res.errors.length > 0 && <ul className="mt-2 max-h-40 space-y-0.5 overflow-y-auto text-xs text-[#b42318]">{res.errors.map((e, i) => <li key={i}>Ligne {e.line} : {e.message}</li>)}</ul>}
          <button className="btn btn-primary mt-3 w-full" disabled={!count} onClick={async () => {
            patchCatalog((o) => ({
              products: [...o.products.filter((p) => !res.products.some((x) => x.id === p.id)), ...res.products],
              prices: [...o.prices.filter((p) => !res.prices.some((x) => x.productId === p.productId && x.storeId === p.storeId)), ...res.prices],
              promotions: [...o.promotions, ...res.promotions],
              history: [...o.history, ...res.prices.map((p) => ({ productId: p.productId, storeId: p.storeId, price: p.price, status: p.status, source: p.source, at: p.checkedAt || today() }))],
            }));
            if (res.products.length) await cloudWrite('products', res.products.map(productRow));
            if (res.prices.length) await cloudWrite('prices', res.prices.map(priceRow));
            if (res.promotions.length) await cloudWrite('promotions', res.promotions.map(promoRow));
            toast(`${count} ligne(s) importée(s)`); setRes(null);
          }}>Importer {count} ligne(s)</button>
        </div>
      )}
      <button className="btn btn-ghost w-full text-sm" onClick={() => download('mida-prix.csv', toCSV(c.prices.filter((p) => p.source !== 'demo').map((p) => ({ product_id: p.productId, store: p.storeId, price: p.price, available: p.available, status: p.status, source: p.source, checked_at: p.checkedAt })) ))}><Download size={15} /> Exporter les prix</button>
    </div>
  );
}

function Receipts() {
  const c = useCatalog();
  const receipts = useApp((s) => s.receipts);
  const set = (id: string, status: 'approved' | 'rejected') => {
    setState((s) => {
      const r = s.receipts.find((x) => x.id === id);
      const prices = status === 'approved' && r && r.storeId !== 'other'
        ? s.catalog.prices.map((p) => (p.source === `Ticket ${id}` ? { ...p, status: 'verified' as const, source: `Ticket ${id} (validé)` } : p))
        : status === 'rejected' ? s.catalog.prices.filter((p) => p.source !== `Ticket ${id}`) : s.catalog.prices;
      return { receipts: s.receipts.map((x) => (x.id === id ? { ...x, status } : x)), catalog: { ...s.catalog, prices } };
    });
  };
  if (!receipts.length) return <p className="card p-4 text-sm text-muted">Aucun ticket.</p>;
  return (
    <ul className="space-y-2">
      {[...receipts].reverse().map((r) => (
        <li key={r.id} className="card p-3 text-sm">
          <div className="flex justify-between"><b>{c.stores.find((s) => s.id === r.storeId)?.name || 'Autre'} · {dateLabel(r.date, 'fr')}</b><b>{dt(r.total)}</b></div>
          <p className="text-xs text-muted">{r.lines.length} lignes · {r.status}{r.flags.length ? ` · ⚠ ${r.flags.join(', ')}` : ''}</p>
          {r.status === 'pending' && (
            <div className="mt-2 flex gap-2">
              <button className="btn btn-secondary flex-1 py-2 text-xs" onClick={() => set(r.id, 'approved')}><Check size={14} /> Valider les prix</button>
              <button className="btn btn-danger flex-1 py-2 text-xs" onClick={() => set(r.id, 'rejected')}><X size={14} /> Rejeter</button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Submissions() {
  const c = useCatalog();
  const subs = useApp((s) => s.submissions);
  if (!subs.length) return <p className="card p-4 text-sm text-muted">Aucune soumission.</p>;
  return (
    <ul className="space-y-2">
      {[...subs].reverse().map((s) => (
        <li key={s.id} className="card p-3 text-sm">
          <div className="flex justify-between gap-2"><b className="truncate">{s.name}{s.brand ? ` · ${s.brand}` : ''}</b><b>{dt(s.price)}</b></div>
          <p className="text-xs text-muted">{c.stores.find((x) => x.id === s.storeId)?.name} · {s.barcode || '—'} · {s.size || '?'} {s.unit || ''} · {s.status}</p>
          {s.status === 'pending' && (
            <div className="mt-2 flex gap-2">
              <button className="btn btn-secondary flex-1 py-2 text-xs" onClick={async () => {
                const pid = s.barcode ? `b-${s.barcode}` : uid('prod');
                const prod: Product = { ...(c.productMap[pid] || {}), id: pid, barcode: s.barcode, name: c.productMap[pid]?.name || { fr: s.name, ar: s.name }, brand: s.brand, category: c.productMap[pid]?.category || (s.ingredientKey ? c.ingredients[s.ingredientKey].category : 'other'), size: s.size || c.productMap[pid]?.size || 1, unit: s.unit || c.productMap[pid]?.unit || 'pc', ingredientKey: s.ingredientKey || c.productMap[pid]?.ingredientKey };
                const pt: PricePoint = { id: uid('price'), productId: pid, storeId: s.storeId, price: s.price, available: true, status: 'verified', source: `Soumission utilisateur validée ${s.id}`, checkedAt: s.createdAt.slice(0, 10) };
                setState((st) => ({
                  submissions: st.submissions.map((x) => (x.id === s.id ? { ...x, status: 'approved' } : x)),
                  catalog: { ...st.catalog, products: [...st.catalog.products.filter((p) => p.id !== pid), prod], prices: [...st.catalog.prices.filter((p) => !(p.productId === pid && p.storeId === s.storeId)), pt] },
                }));
                await cloudWrite('products', [productRow(prod)]);
                await cloudWrite('prices', [priceRow(pt)]);
              }}><Check size={14} /> Valider</button>
              <button className="btn btn-danger flex-1 py-2 text-xs" onClick={() => setState((st) => ({ submissions: st.submissions.map((x) => (x.id === s.id ? { ...x, status: 'rejected' } : x)) }))}><X size={14} /> Rejeter</button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Recipes() {
  const overrides = useApp((s) => s.catalog.recipeOverrides);
  const all = useMemo(() => import('@/data/recipes').then((m) => m.RECIPES), []);
  const [list, setList] = useState<{ id: string; name: string; image?: string }[]>([]);
  useEffect(() => { all.then((r) => setList(r.map((x) => ({ id: x.id, name: x.name.fr, image: x.image })))); }, [all]);
  return (
    <ul className="space-y-1.5">
      {list.map((r) => {
        const o = overrides[r.id] || {};
        return (
          <li key={r.id} className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.image || r.image} alt="" className="h-10 w-10 rounded-xl object-cover" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{r.name}</span>
            <button className="text-xs font-bold text-forest-600" onClick={() => { const url = prompt('URL de la nouvelle image (https) — vide pour réinitialiser', o.image || ''); if (url !== null) patchCatalog((c) => ({ recipeOverrides: { ...c.recipeOverrides, [r.id]: { ...o, image: url || undefined } } })); }}>Image</button>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!o.hidden} onChange={(e) => patchCatalog((c) => ({ recipeOverrides: { ...c.recipeOverrides, [r.id]: { ...o, hidden: !e.target.checked } } }))} /> Active</label>
          </li>
        );
      })}
    </ul>
  );
}

function Stores() {
  const c = useCatalog();
  const [f, setF] = useState({ id: '', name: '', color: '#2f7350', website: '' });
  return (
    <div className="space-y-3">
      <ul className="space-y-1.5">{c.stores.map((s) => <li key={s.id} className="flex items-center gap-2 rounded-2xl bg-white p-3 text-sm shadow-card"><span className="h-4 w-4 rounded-full" style={{ background: s.color }} /><b>{s.name}</b><span className="text-muted">({s.id})</span></li>)}</ul>
      <div className="card space-y-2 p-4">
        <p className="font-bold">Ajouter un supermarché</p>
        <div className="grid grid-cols-2 gap-2">
          <input className="input" placeholder="id (ex. monoprix)" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
          <input className="input" placeholder="Nom" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="color" className="input h-12 p-1" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} />
          <input className="input" placeholder="Site web" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
        </div>
        <button className="btn btn-primary w-full" disabled={!f.id || !f.name || c.stores.some((s) => s.id === f.id)} onClick={async () => {
          const s: Store = { id: f.id, name: f.name, short: f.name.toUpperCase().slice(0, 10), color: f.color, active: true, website: f.website || undefined };
          patchCatalog((o) => ({ stores: [...o.stores, s] }));
          await cloudWrite('stores', [{ ...s }]);
          toast('Supermarché ajouté');
          setF({ id: '', name: '', color: '#2f7350', website: '' });
        }}>Ajouter</button>
      </div>
    </div>
  );
}
