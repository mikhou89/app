import type { Catalog } from './catalog';
import { uid } from './format';
import type { Category, PricePoint, PriceStatus, Product, Promotion, Unit } from './types';

export type ImportKind = 'products' | 'prices' | 'promotions';
export type Row = Record<string, string>;

/** Minimal RFC-4180 CSV parser (handles quotes, `,` or `;` delimiters). */
export function parseCSV(text: string): Row[] {
  const clean = text.replace(/^﻿/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (q) {
      if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!head) return [];
  const keys = head.map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

export function rowsFromMatrix(m: unknown[][]): Row[] {
  const [head, ...body] = m;
  if (!head) return [];
  const keys = head.map((h) => String(h ?? '').trim().toLowerCase().replace(/\s+/g, '_'));
  return body
    .filter((r) => r.some((c) => c !== null && c !== undefined && String(c).trim()))
    .map((r) => Object.fromEntries(keys.map((k, i) => {
      const v = r[i];
      return [k, v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? '').trim()];
    })));
}

const CATS: Category[] = ['fresh', 'meat', 'dairy', 'grocery', 'bakery', 'spices', 'sweet', 'other'];
const UNITS: Unit[] = ['g', 'ml', 'pc'];
const STATUSES: PriceStatus[] = ['verified', 'receipt', 'estimate'];
const n = (s: string) => parseFloat((s || '').replace(',', '.'));
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}/.test(s);

export interface ImportResult {
  products: Product[];
  prices: PricePoint[];
  promotions: Promotion[];
  errors: { line: number; message: string }[];
}

function findProduct(c: Catalog, r: Row, staged: Product[]): Product | undefined {
  const all = [...staged, ...c.products];
  if (r.product_id) return all.find((p) => p.id === r.product_id);
  if (r.barcode) return all.find((p) => p.barcode === r.barcode);
  return undefined;
}

/** Validate + convert imported rows. Nothing is written until the admin confirms. */
export function validateImport(c: Catalog, kind: ImportKind, rows: Row[]): ImportResult {
  const res: ImportResult = { products: [], prices: [], promotions: [], errors: [] };
  const storeIds = new Set(c.stores.map((s) => s.id));
  rows.forEach((r, idx) => {
    const line = idx + 2;
    const err = (message: string) => res.errors.push({ line, message });
    if (kind === 'products') {
      const size = n(r.size);
      const unit = (r.unit || '').toLowerCase() as Unit;
      const category = (r.category || 'other').toLowerCase() as Category;
      if (!r.name_fr) return err('name_fr manquant');
      if (!(size > 0)) return err('size invalide');
      if (!UNITS.includes(unit)) return err('unit doit être g, ml ou pc');
      if (!CATS.includes(category)) return err(`category inconnue (${CATS.join(', ')})`);
      if (r.ingredient_key && !c.ingredients[r.ingredient_key]) return err(`ingredient_key inconnu: ${r.ingredient_key}`);
      if (r.barcode && !/^\d{8,14}$/.test(r.barcode)) return err('barcode doit contenir 8 à 14 chiffres');
      res.products.push({
        id: r.id || (r.barcode ? `b-${r.barcode}` : uid('prod')),
        barcode: r.barcode || undefined,
        name: { fr: r.name_fr, ar: r.name_ar || r.name_fr },
        brand: r.brand || undefined,
        category, size, unit,
        ingredientKey: r.ingredient_key || undefined,
        image: r.image || undefined,
        bulk: /^(1|true|oui|yes)$/i.test(r.bulk || '') || undefined,
      });
    } else if (kind === 'prices') {
      const p = findProduct(c, r, res.products);
      const price = n(r.price);
      const status = ((r.status || 'verified').toLowerCase() as PriceStatus);
      if (!p) return err('produit introuvable (product_id ou barcode)');
      if (!storeIds.has(r.store)) return err(`store inconnu: ${r.store}`);
      if (!(price > 0) || price > 10000) return err('price invalide');
      if (!STATUSES.includes(status)) return err('status invalide');
      if (!r.source) return err('source obligatoire (ex. "Catalogue Aziza semaine 48")');
      if (status === 'verified' && !isDate(r.checked_at)) return err('checked_at (AAAA-MM-JJ) obligatoire pour un prix vérifié');
      res.prices.push({
        id: uid('price'), productId: p.id, storeId: r.store, price,
        available: r.available ? !/^(0|false|non|no)$/i.test(r.available) : true,
        status, source: r.source, checkedAt: isDate(r.checked_at) ? r.checked_at.slice(0, 10) : null,
      });
    } else {
      const p = findProduct(c, r, res.products);
      const op = n(r.original_price);
      const pp = n(r.promo_price);
      if (!p) return err('produit introuvable (product_id ou barcode)');
      if (!storeIds.has(r.store)) return err(`store inconnu: ${r.store}`);
      if (!(op > 0 && pp > 0 && pp < op)) return err('prix promo doit être < prix initial');
      if (!isDate(r.ends_at)) return err('ends_at (AAAA-MM-JJ) obligatoire');
      if (!r.source) return err('source obligatoire');
      if (!isDate(r.verified_at)) return err('verified_at (AAAA-MM-JJ) obligatoire');
      res.promotions.push({
        id: uid('promo'), productId: p.id, storeId: r.store, originalPrice: op, promoPrice: pp,
        startsAt: isDate(r.starts_at) ? r.starts_at : undefined, endsAt: r.ends_at.slice(0, 10),
        source: r.source, verifiedAt: r.verified_at.slice(0, 10),
      });
    }
  });
  return res;
}

export const TEMPLATES: Record<ImportKind, string> = {
  products: 'id,barcode,name_fr,name_ar,brand,category,size,unit,ingredient_key,image,bulk\n,6190000000000,Concentré de tomate 400g,طماطم مركّزة 400غ,MARQUE,grocery,400,g,tomato_paste,,0\n',
  prices: 'product_id,barcode,store,price,available,status,source,checked_at\np-tomato_paste,,aziza,0.000,1,verified,Relevé en magasin,2026-12-01\n',
  promotions: 'product_id,barcode,store,original_price,promo_price,starts_at,ends_at,source,verified_at\np-pasta,,carrefour,0.000,0.000,2026-12-01,2026-12-14,Catalogue officiel,2026-12-01\n',
};

export function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
}
