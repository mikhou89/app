import type { Lang, Unit } from './types';

/** Tunisian dinar: 3 decimals (millimes). */
export function dt(v: number, lang: Lang = 'fr', digits = 3): string {
  const n = Number.isFinite(v) ? v : 0;
  const s = n.toLocaleString(lang === 'ar' ? 'fr-TN' : 'fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return lang === 'ar' ? `${s} د.ت` : `${s} DT`;
}

export function qtyLabel(q: number, unit: Unit, lang: Lang): string {
  if (unit === 'pc') return `${round(q, 1)} ${lang === 'ar' ? 'حبة' : 'pc'}`;
  if (unit === 'g') return q >= 1000 ? `${round(q / 1000, 2)} kg` : `${Math.round(q)} g`;
  return q >= 1000 ? `${round(q / 1000, 2)} L` : `${Math.round(q)} ml`;
}

export function round(v: number, d = 2) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

export function dateLabel(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return lang === 'ar' ? 'مش متحقق' : 'non vérifié';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === 'ar' ? 'ar-TN' : 'fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

/** Simple, stable string hash (FNV-1a) used for receipt duplicate detection. */
export function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9؀-ۿ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
