// Product ↔ ingredient matching. Scores how well a retailer product label
// matches a canonical ingredient, so "Tomate Ronde Vrac 1kg" matches
// `tomate` but "Sauce tomate 400g" and "Chips saveur tomate" do not.

import { INGREDIENT_BY_ID } from './ingredients.js';

export function normalise(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe').replace(/['’`]/g, ' ')
    .replace(/[^a-z0-9؀-ۿ ]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'au', 'aux', 'en', 'et', 'vrac', 'kg', 'g', 'gr', 'l', 'cl', 'ml', 'x', 'pc']);
const tokens = (s) => normalise(s).split(' ').filter((t) => t && !STOP.has(t) && !/^\d/.test(t)).map(stem);
function stem(t) { return t.length > 4 ? t.replace(/(es|s|x)$/, '') : t; }

/** Words that indicate a processed / different product for each ingredient. */
const NEGATIVE = {
  tomate: ['sauce', 'concentre', 'ketchup', 'chips', 'pelee', 'coulis', 'jus', 'sechee', 'cerise'],
  oignon: ['chips', 'soupe', 'frit'],
  pomme_de_terre: ['chips', 'frite', 'surgele', 'puree'],
  pomme: ['terre', 'jus', 'compote', 'chips'],
  orange: ['jus', 'boisson', 'nectar', 'sirop'],
  banane: ['chips', 'yaourt', 'jus'],
  citron: ['jus', 'boisson', 'the', 'sirop', 'soda'],
  poulet: ['bouillon', 'cube', 'saucisse', 'pate', 'nugget', 'chips', 'cordon'],
  thon: ['salade', 'pizza'],
  lait: ['chocolat', 'poudre', 'concentre', 'yaourt', 'riz', 'coco', 'soja', 'lavant', 'demaquillant', 'corps'],
  beurre: ['cacahuete', 'karite', 'biscuit'],
  pates: ['pizza', 'feuillete', 'brisee', 'tartiner', 'dentifrice'],
  riz: ['lait', 'galette', 'soufle'],
  huile: ['olive', 'moteur', 'corps', 'cheveux', 'massage'],
  huile_olive: ['savon', 'cheveux', 'corps'],
  sucre: ['sans', 'biscuit', 'bonbon'],
  sel: ['sans', 'bain'],
  eau: ['javel', 'parfum', 'toilette', 'micellaire', 'gazeuse'],
  fromage_rape: ['portion'],
  oeuf: ['pate', 'chocolat', 'kinder'],
  miel: ['bonbon', 'cereale', 'shampoing'],
  menthe: ['sirop', 'chewing', 'bonbon', 'the'],
};

/** Score in [0, 1]. ≥ 0.6 is considered a usable match. */
export function matchScore(ingredientId, productName) {
  const ing = INGREDIENT_BY_ID[ingredientId];
  if (!ing) return 0;
  const name = new Set(tokens(productName));
  if (!name.size) return 0;
  const neg = NEGATIVE[ingredientId] || [];
  if (neg.some((n) => name.has(stem(n)))) return 0;
  let best = 0;
  for (const q of ing.q) {
    const qt = tokens(q);
    if (!qt.length) continue;
    const hit = qt.filter((t) => name.has(t)).length / qt.length;
    // shorter product names that contain the query are better matches
    const precision = qt.filter((t) => name.has(t)).length / Math.max(qt.length, Math.min(name.size, qt.length + 3));
    best = Math.max(best, 0.75 * hit + 0.25 * precision);
  }
  return Math.round(best * 100) / 100;
}

export const MATCH_THRESHOLD = 0.6;
