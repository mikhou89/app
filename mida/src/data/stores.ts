import type { Product, Store } from '@/lib/types';
import { INGREDIENTS } from './ingredients';

/** Supermarkets. Add a row here (or in the admin dashboard / Supabase `stores` table) to support a new chain. */
export const SEED_STORES: Store[] = [
  { id: 'carrefour', name: 'Carrefour', short: 'CARREFOUR', color: '#1E4FA0', active: true, website: 'https://www.carrefour.tn' },
  { id: 'aziza', name: 'Aziza', short: 'AZIZA', color: '#E2231A', active: true, website: 'https://www.aziza.tn' },
  { id: 'mg', name: 'MG', short: 'MG', color: '#F28C00', active: true, website: 'https://www.mg.tn' },
];

/**
 * Generic catalogue products: one per ingredient, in its reference pack size.
 * They carry NO store price. Store prices come only from verified sources
 * (admin entry, CSV/Excel import, Supabase sync, validated receipts).
 */
export const SEED_PRODUCTS: Product[] = INGREDIENTS.map((i) => ({
  id: `p-${i.key}`,
  name: i.name,
  category: i.category,
  size: i.ref.size,
  unit: i.unit,
  ingredientKey: i.key,
  bulk: (i.category === 'fresh' || i.category === 'meat') && i.unit === 'g',
}));
