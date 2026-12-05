import type { Catalog } from './catalog';
import { hash, normalize } from './format';
import type { Receipt, ReceiptLine, StoreId } from './types';

const STORE_PATTERNS: [RegExp, StoreId][] = [
  [/carrefour/i, 'carrefour'],
  [/aziza/i, 'aziza'],
  [/magasin\s*g[eé]n[eé]ral|\bmg\b/i, 'mg'],
];

const PRICE = /(-?\d{1,4}[.,]\d{3}|\d{1,4}[.,]\d{2})\s*(?:dt|tnd|d)?\s*$/i;

function num(s: string): number {
  return parseFloat(s.replace(',', '.'));
}

/** Parse raw OCR text of a Tunisian supermarket receipt. Heuristic — the user validates every field. */
export function parseReceiptText(text: string): Omit<Receipt, 'id' | 'hash' | 'status' | 'flags' | 'createdAt'> {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let storeId: StoreId | 'other' = 'other';
  for (const [re, id] of STORE_PATTERNS) if (re.test(text)) { storeId = id; break; }

  let date = '';
  const dm = text.match(/(\d{2})[\/.\-](\d{2})[\/.\-](\d{2,4})/);
  if (dm) {
    const y = dm[3].length === 2 ? `20${dm[3]}` : dm[3];
    date = `${y}-${dm[2]}-${dm[1]}`;
  }

  let total = 0;
  const out: ReceiptLine[] = [];
  for (const l of lines) {
    const m = l.match(PRICE);
    if (!m) continue;
    const price = num(m[1]);
    const label = l.slice(0, m.index).trim();
    if (/total|a\s*payer|net\s*a|montant/i.test(label)) {
      if (price > total) total = price;
      continue;
    }
    if (/esp[eè]ces|rendu|monnaie|tva|timbre|carte|cb\b|ticket|remise\s*total/i.test(label)) continue;
    if (!label || label.length < 3 || price <= 0 || price > 500) continue;
    let qty = 1;
    let name = label;
    const q = label.match(/^(\d+(?:[.,]\d+)?)\s*[xX*]\s*(.+)$/) || label.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*[xX*]\s*\d/);
    if (q) {
      if (/^\d/.test(q[1])) { qty = num(q[1]); name = q[2]; } else { name = q[1]; qty = num(q[2]); }
    }
    name = name.replace(/\s{2,}/g, ' ').replace(/[*#]+/g, '').trim();
    out.push({ text: l, name, qty: qty || 1, price });
  }
  if (!total) total = Math.round(out.reduce((a, b) => a + b.price, 0) * 1000) / 1000;
  return { storeId, date, total, lines: out };
}

/** Fuzzy-match a receipt label to a catalogue product. */
export function matchProduct(c: Catalog, label: string): string | undefined {
  const n = normalize(label);
  if (!n) return undefined;
  let best: { id: string; s: number } | undefined;
  for (const p of c.products) {
    const words = normalize(p.name.fr).split(' ').filter((w) => w.length > 2);
    let s = 0;
    for (const w of words) if (n.includes(w.slice(0, Math.max(4, w.length - 1)))) s += w.length;
    if (p.brand && n.includes(normalize(p.brand))) s += 3;
    if (s > 0 && (!best || s > best.s)) best = { id: p.id, s };
  }
  return best && best.s >= 4 ? best.id : undefined;
}

export function receiptHash(r: { storeId: string; date: string; total: number; lines: ReceiptLine[] }) {
  return hash(`${r.storeId}|${r.date}|${r.total.toFixed(3)}|${r.lines.map((l) => `${normalize(l.name)}:${l.price}`).join(',')}`);
}

/**
 * Fraud / quality checks. Returns flag codes; a receipt with blocking flags cannot update prices.
 */
export function receiptChecks(
  c: Catalog,
  r: { storeId: string; date: string; total: number; lines: ReceiptLine[] },
  existingHashes: string[],
): { flags: string[]; blocking: boolean } {
  const flags: string[] = [];
  if (existingHashes.includes(receiptHash(r))) flags.push('duplicate');
  if (!r.date) flags.push('no_date');
  else {
    const age = (Date.now() - new Date(r.date).getTime()) / 864e5;
    if (age < -1) flags.push('future_date');
    if (age > 60) flags.push('too_old');
  }
  if (r.storeId === 'other') flags.push('unknown_store');
  const sum = r.lines.reduce((a, l) => a + l.price, 0);
  if (r.total > 0 && Math.abs(sum - r.total) / r.total > 0.15) flags.push('total_mismatch');
  for (const l of r.lines) {
    if (!l.productId) continue;
    const p = c.productMap[l.productId];
    const ing = p?.ingredientKey ? c.ingredients[p.ingredientKey] : undefined;
    if (!ing) continue;
    const unit = l.price / Math.max(1, l.qty);
    const ref = (ing.ref.price / ing.ref.size) * p.size;
    if (unit > ref * 3 || unit < ref / 3) { flags.push('price_outlier'); break; }
  }
  const blocking = flags.some((f) => ['duplicate', 'future_date', 'too_old', 'unknown_store'].includes(f));
  return { flags, blocking };
}
