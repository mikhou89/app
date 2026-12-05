import { INGREDIENTS } from '@/data/ingredients';
import { SEED_STORES } from '@/data/stores';
import type { PricePoint, Promotion } from './types';

/**
 * DEMO DATA — FICTITIOUS. Only generated when the user explicitly enables
 * "Mode démo" to try the comparison features before real prices are loaded.
 * Every value carries source = 'demo' and is badged "DÉMO · fictif" in the UI.
 */
function h(s: string) {
  let x = 0;
  for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0;
  return (x % 1000) / 1000;
}

let cached: { prices: PricePoint[]; promos: Promotion[] } | null = null;

export function demoData() {
  if (cached) return cached;
  const prices: PricePoint[] = [];
  const promos: Promotion[] = [];
  const end = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  for (const ing of INGREDIENTS) {
    for (const s of SEED_STORES) {
      const r = h(ing.key + s.id);
      const price = Math.round(ing.ref.price * (0.88 + r * 0.24) * 1000) / 1000;
      prices.push({
        id: `demo-${s.id}-${ing.key}`,
        productId: `p-${ing.key}`,
        storeId: s.id,
        price,
        available: r > 0.04,
        status: 'estimate',
        source: 'demo',
        checkedAt: null,
      });
      if (r > 0.86) {
        promos.push({
          id: `demo-promo-${s.id}-${ing.key}`,
          productId: `p-${ing.key}`,
          storeId: s.id,
          originalPrice: price,
          promoPrice: Math.round(price * 0.8 * 1000) / 1000,
          endsAt: end,
          source: 'demo',
          verifiedAt: new Date().toISOString().slice(0, 10),
        });
      }
    }
  }
  cached = { prices, promos };
  return cached;
}
