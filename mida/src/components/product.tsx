'use client';
import type { Category, Product } from '@/lib/types';

const CAT_EMOJI: Record<Category, string> = {
  fresh: '🥬', meat: '🍗', dairy: '🥛', grocery: '🫙', bakery: '🥖', spices: '🌶️', sweet: '🍯', other: '🛒',
};
const CAT_BG: Record<Category, string> = {
  fresh: '#e3f1e6', meat: '#fbe6dc', dairy: '#eaf1fb', grocery: '#f6eedc', bakery: '#f8ead2', spices: '#fde3de', sweet: '#fbf0d9', other: '#eeeeee',
};

const ING_EMOJI: Record<string, string> = {
  tomato: '🍅', onion: '🧅', garlic: '🧄', pepper: '🫑', potato: '🥔', carrot: '🥕', zucchini: '🥒', pumpkin: '🎃', eggplant: '🍆',
  lemon: '🍋', parsley: '🌿', lettuce: '🥬', cucumber: '🥒', broccoli: '🥦', mushroom: '🍄', banana: '🍌', apple: '🍎', orange: '🍊',
  chicken: '🍗', chicken_breast: '🍗', lamb: '🥩', beef: '🥩', minced: '🥩', merguez: '🌭', sardine: '🐟', fish: '🐟', tuna: '🥫',
  egg: '🥚', milk: '🥛', yogurt: '🥛', butter: '🧈', cheese: '🧀', mozzarella: '🧀', cream: '🥛', couscous: '🍚', pasta: '🍝',
  rice: '🍚', flour: '🌾', frik: '🌾', brik: '🫓', chickpea: '🫘', lentil: '🫘', beans: '🫘', peas: '🫛', olive_oil: '🫒', oil: '🛢️',
  tomato_paste: '🥫', harissa: '🌶️', olives: '🫒', capers: '🫙', mloukhiya: '🌿', vinegar: '🍶', yeast: '🍞', bread: '🥖', salt: '🧂',
  black_pepper: '🧂', cumin: '🧂', caraway: '🧂', tabel: '🧂', paprika: '🌶️', sugar: '🍬', oats: '🥣', honey: '🍯', dates: '🌴',
};

export function ProductThumb({ product, ingredientKey, category, className = 'h-12 w-12' }: { product?: Product; ingredientKey?: string; category?: Category; className?: string }) {
  const cat = product?.category || category || 'other';
  if (product?.image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={product.image} alt="" loading="lazy" className={`shrink-0 rounded-2xl bg-white object-contain ${className}`} />;
  const key = product?.ingredientKey || ingredientKey;
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl text-2xl ${className}`} style={{ background: CAT_BG[cat] }} aria-hidden>
      {(key && ING_EMOJI[key]) || CAT_EMOJI[cat]}
    </span>
  );
}

export const CATEGORY_ORDER: Category[] = ['fresh', 'meat', 'dairy', 'bakery', 'grocery', 'spices', 'sweet', 'other'];
export const CATEGORY_LABEL: Record<Category, { fr: string; ar: string }> = {
  fresh: { fr: 'Fruits & légumes', ar: 'غلال وخضرة' },
  meat: { fr: 'Viandes & poissons', ar: 'لحم وحوت' },
  dairy: { fr: 'Crèmerie & œufs', ar: 'حليب وعضم' },
  bakery: { fr: 'Boulangerie', ar: 'خبز' },
  grocery: { fr: 'Épicerie', ar: 'عطرية' },
  spices: { fr: 'Épices & condiments', ar: 'توابل' },
  sweet: { fr: 'Petit-déjeuner & sucré', ar: 'فطور الصباح والحلو' },
  other: { fr: 'Divers', ar: 'حاجات أخرى' },
};
