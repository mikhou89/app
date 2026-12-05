// Parsing and normalisation helpers for retailer product data.
// Tunisian dinar (TND) has 1000 millimes: prices are commonly written
// "2,450 DT", "2.450 TND", "2 450 DT", "2DT450", "2,45 DT" or "950 mil".

/**
 * Parse a TND price string. Returns a number in dinars, or null.
 * Rules:
 *  - "2,450 DT" / "2.450" / "2,45" -> decimal separator is the last , or .
 *  - thousand separators (space / narrow nbsp) are stripped: "1 250,000" -> 1250
 *  - "2DT450" / "2 DT 450" -> 2.450
 *  - "950 mil" / "950 millimes" -> 0.95
 */
export function parseTndPrice(input) {
  if (input == null) return null;
  if (typeof input === 'number') return Number.isFinite(input) && input >= 0 ? round3(input) : null;
  let s = String(input).replace(/[  ]/g, ' ').trim().toLowerCase();
  if (!s) return null;
  const mil = s.match(/^(\d+)\s*(mil|millimes?|m)\b/);
  if (mil) return round3(Number(mil[1]) / 1000);
  const dtMid = s.match(/(\d+)\s*(?:dt|tnd|د\.?ت)\s*(\d{1,3})\b/);
  if (dtMid) return round3(Number(dtMid[1]) + Number(dtMid[2].padEnd(3, '0')) / 1000);
  s = s.replace(/(tnd|dt|د\.?ت|dinars?)/g, '').trim();
  const m = s.match(/\d[\d\s.,]*/);
  if (!m) return null;
  let num = m[0].trim().replace(/\s+/g, ' ');
  // Remove grouping spaces between digit groups of 3
  num = num.replace(/(\d) (?=\d{3}\b)/g, '$1').replace(/\s/g, '');
  const lastSep = Math.max(num.lastIndexOf(','), num.lastIndexOf('.'));
  if (lastSep === -1) return round3(Number(num));
  const intPart = num.slice(0, lastSep).replace(/[.,]/g, '');
  const dec = num.slice(lastSep + 1);
  const v = Number(`${intPart || '0'}.${dec}`);
  return Number.isFinite(v) ? round3(v) : null;
}

export const round3 = (n) => Math.round(n * 1000) / 1000;
export const round2 = (n) => Math.round(n * 100) / 100;

const UNIT_ALIASES = {
  kg: ['kg', 'kgs', 'kilo', 'kilos', 'kilogramme', 'kilogrammes'],
  g: ['g', 'gr', 'grs', 'gramme', 'grammes'],
  l: ['l', 'lt', 'litre', 'litres', 'liter'],
  cl: ['cl'],
  ml: ['ml'],
  pc: ['pc', 'pcs', 'pièce', 'pièces', 'piece', 'pieces', 'unité', 'unités', 'u', 'oeufs', 'œufs', 'rouleaux', 'sachets', 'portions'],
};
const ALIAS_TO_UNIT = Object.fromEntries(Object.entries(UNIT_ALIASES).flatMap(([u, as]) => as.map((a) => [a, u])));

/**
 * Extract a size from a product label, e.g. "Lait 1L", "Pâtes 500g",
 * "Eau 6x1,5L", "Thon 3 x 160 g", "Oeufs x30", "Huile 5 L", "Harissa 380gr".
 * Returns { value, unit } normalised to kg / l / pc, or null.
 */
export function parseSize(label) {
  if (!label) return null;
  const s = String(label).toLowerCase().replace(/[  ]/g, ' ');
  const aliasRe = Object.keys(ALIAS_TO_UNIT).sort((a, b) => b.length - a.length).map(escapeRe).join('|');
  // multipack: 6x1,5l / 3 x 160 g / 4*125g
  const multi = s.match(new RegExp(`(\\d+)\\s*[x×*]\\s*(\\d+(?:[.,]\\d+)?)\\s*(${aliasRe})(?![a-zà-ÿ])`));
  if (multi) {
    const n = Number(multi[1]);
    const one = toBase(Number(multi[2].replace(',', '.')), ALIAS_TO_UNIT[multi[3]]);
    if (one) return { value: round3(n * one.value), unit: one.unit, count: n };
  }
  const single = [...s.matchAll(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${aliasRe})(?![a-zà-ÿ])`, 'g'))];
  if (single.length) {
    const last = single[single.length - 1];
    const r = toBase(Number(last[1].replace(',', '.')), ALIAS_TO_UNIT[last[2]]);
    if (r) return r;
  }
  const count = s.match(/(?:x|lot de|pack de|boîte de|boite de)\s*(\d+)\b/);
  if (count) return { value: Number(count[1]), unit: 'pc' };
  return null;
}

function toBase(v, unit) {
  if (!Number.isFinite(v) || v <= 0) return null;
  switch (unit) {
    case 'kg': return { value: round3(v), unit: 'kg' };
    case 'g': return { value: round3(v / 1000), unit: 'kg' };
    case 'l': return { value: round3(v), unit: 'l' };
    case 'cl': return { value: round3(v / 100), unit: 'l' };
    case 'ml': return { value: round3(v / 1000), unit: 'l' };
    case 'pc': return { value: v, unit: 'pc' };
    default: return null;
  }
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/** Price per base unit (TND/kg, TND/l, TND/pc). */
export function unitPrice(price, size) {
  if (price == null || !size || !size.value) return null;
  return round3(price / size.value);
}

/** Whether a product size can satisfy an ingredient expressed in `unit`. */
export function compatibleUnits(a, b) {
  return a === b;
}

export function formatQty(qty, unit, lang = 'fr') {
  const ar = lang === 'ar';
  if (unit === 'kg') {
    if (qty < 1) return `${Math.round(qty * 1000)} ${ar ? 'غ' : 'g'}`;
    return `${trimNum(qty)} ${ar ? 'كغ' : 'kg'}`;
  }
  if (unit === 'l') {
    if (qty < 1) return `${Math.round(qty * 100)} ${ar ? 'صل' : 'cl'}`;
    return `${trimNum(qty)} ${ar ? 'ل' : 'L'}`;
  }
  return `${trimNum(qty)} ${ar ? 'حبة' : qty > 1 ? 'pcs' : 'pc'}`;
}

export function formatTnd(v, lang = 'fr', { decimals = 3 } = {}) {
  if (v == null || !Number.isFinite(v)) return '—';
  const s = v.toFixed(decimals).replace('.', ',');
  return lang === 'ar' ? `${s} د.ت` : `${s} DT`;
}

function trimNum(n) {
  return String(Math.round(n * 100) / 100).replace('.', ',');
}
