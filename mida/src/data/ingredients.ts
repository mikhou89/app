import type { Ingredient } from '@/lib/types';

/**
 * Generic ingredients used by recipes.
 * - Nutrition values: per 100 g / 100 ml (or per piece when unit = 'pc'), rounded
 *   from standard food-composition tables (CIQUAL / USDA). Approximate.
 * - `ref` is an INDICATIVE national reference price used only as a clearly labelled
 *   ESTIMATE when no store-specific price has been verified. It is never shown as a
 *   Carrefour / Aziza / MG price.
 */
const I = (
  key: string,
  fr: string,
  ar: string,
  category: Ingredient['category'],
  unit: Ingredient['unit'],
  n: [number, number, number, number],
  flags: Ingredient['flags'],
  ref: [number, number],
  pieceGrams?: number,
): Ingredient => ({
  key,
  name: { fr, ar },
  category,
  unit,
  kcal: n[0],
  protein: n[1],
  carbs: n[2],
  fat: n[3],
  flags,
  ref: { size: ref[0], price: ref[1] },
  pieceGrams,
});

export const INGREDIENTS: Ingredient[] = [
  // Fruits & légumes
  I('tomato', 'Tomates', 'طماطم', 'fresh', 'g', [18, 0.9, 3.9, 0.2], [], [1000, 1.8]),
  I('onion', 'Oignons', 'بصل', 'fresh', 'g', [40, 1.1, 9.3, 0.1], [], [1000, 1.5]),
  I('garlic', 'Ail', 'ثوم', 'fresh', 'g', [149, 6.4, 33, 0.5], [], [250, 3.5]),
  I('pepper', 'Piments verts', 'فلفل', 'fresh', 'g', [20, 0.9, 4.6, 0.2], [], [1000, 2.5]),
  I('potato', 'Pommes de terre', 'بطاطا', 'fresh', 'g', [77, 2, 17, 0.1], [], [1000, 1.6]),
  I('carrot', 'Carottes', 'سفنارية', 'fresh', 'g', [41, 0.9, 10, 0.2], [], [1000, 1.2]),
  I('zucchini', 'Courgettes', 'قرع', 'fresh', 'g', [17, 1.2, 3.1, 0.3], [], [1000, 2]),
  I('pumpkin', 'Potiron', 'قرع أحمر', 'fresh', 'g', [26, 1, 6.5, 0.1], [], [1000, 1.8]),
  I('eggplant', 'Aubergines', 'بادنجان', 'fresh', 'g', [25, 1, 6, 0.2], [], [1000, 2]),
  I('lemon', 'Citrons', 'قارص', 'fresh', 'g', [29, 1.1, 9.3, 0.3], [], [1000, 2.5]),
  I('parsley', 'Persil', 'معدنوس', 'fresh', 'g', [36, 3, 6, 0.8], [], [100, 0.5]),
  I('lettuce', 'Laitue', 'سلاطة خضراء (خس)', 'fresh', 'pc', [60, 5.6, 11.6, 0.8], [], [1, 1], 400),
  I('cucumber', 'Concombres', 'فقوس', 'fresh', 'g', [15, 0.7, 3.6, 0.1], [], [1000, 1.5]),
  I('broccoli', 'Brocoli', 'بروكلو', 'fresh', 'g', [34, 2.8, 7, 0.4], [], [500, 3]),
  I('mushroom', 'Champignons de Paris', 'فقّاع', 'fresh', 'g', [22, 3.1, 3.3, 0.3], [], [250, 3]),
  I('banana', 'Bananes', 'بنان', 'fresh', 'g', [89, 1.1, 23, 0.3], [], [1000, 5.5]),
  I('apple', 'Pommes', 'تفاح', 'fresh', 'g', [52, 0.3, 14, 0.2], [], [1000, 5]),
  I('orange', 'Oranges', 'برتقال', 'fresh', 'g', [47, 0.9, 12, 0.1], [], [1000, 2]),
  // Viandes & poissons
  I('chicken', 'Cuisses de poulet', 'كسكسات دجاج', 'meat', 'g', [177, 19, 0, 11], ['meat'], [1000, 9.5]),
  I('chicken_breast', 'Escalope de poulet', 'إسكالوب دجاج', 'meat', 'g', [120, 22.5, 0, 2.6], ['meat'], [1000, 17]),
  I('lamb', "Viande d'agneau", 'لحم علوش', 'meat', 'g', [250, 18, 0, 20], ['meat'], [1000, 42]),
  I('beef', 'Viande bovine', 'لحم بقري', 'meat', 'g', [200, 26, 0, 10], ['meat'], [1000, 38]),
  I('minced', 'Viande hachée', 'لحم مرحي', 'meat', 'g', [254, 17, 0, 20], ['meat'], [1000, 36]),
  I('merguez', 'Merguez', 'مرقاز', 'meat', 'g', [300, 15, 2, 26], ['meat'], [1000, 28]),
  I('sardine', 'Sardines fraîches', 'سردينة', 'meat', 'g', [135, 20, 0, 6], ['fish'], [1000, 6]),
  I('fish', 'Poisson blanc (pageot, dorade)', 'حوت أبيض', 'meat', 'g', [100, 20, 0, 2], ['fish'], [1000, 25]),
  I('tuna', "Thon à l'huile", 'تن', 'grocery', 'g', [198, 26, 0, 10], ['fish'], [160, 4.5]),
  // Crèmerie & œufs
  I('egg', 'Œufs', 'عضم', 'dairy', 'pc', [86, 7.5, 0.4, 5.7], ['egg'], [6, 2.4], 60),
  I('milk', 'Lait demi-écrémé', 'حليب', 'dairy', 'ml', [46, 3.3, 4.8, 1.6], ['dairy'], [1000, 1.35]),
  I('yogurt', 'Yaourt nature', 'ياغورت', 'dairy', 'g', [61, 3.5, 4.7, 3.3], ['dairy'], [500, 2.2]),
  I('butter', 'Beurre', 'زبدة', 'dairy', 'g', [717, 0.9, 0.1, 81], ['dairy'], [200, 6.5]),
  I('cheese', 'Fromage râpé', 'فرماج مرحي', 'dairy', 'g', [380, 27, 1, 30], ['dairy'], [200, 6.5]),
  I('mozzarella', 'Mozzarella', 'موزاريلا', 'dairy', 'g', [280, 22, 2, 20], ['dairy'], [200, 6]),
  I('cream', 'Crème fraîche', 'كريمة', 'dairy', 'ml', [292, 2, 3, 30], ['dairy'], [200, 3.2]),
  // Épicerie
  I('couscous', 'Couscous moyen', 'كسكسي', 'grocery', 'g', [376, 12.8, 77, 0.6], ['gluten'], [1000, 1.9]),
  I('pasta', 'Pâtes', 'مقرونة', 'grocery', 'g', [371, 13, 75, 1.5], ['gluten'], [500, 1.1]),
  I('rice', 'Riz', 'روز', 'grocery', 'g', [360, 6.6, 80, 0.6], [], [1000, 4.5]),
  I('flour', 'Farine', 'فارينة', 'grocery', 'g', [364, 10, 76, 1], ['gluten'], [1000, 1]),
  I('frik', 'Frik (blé vert concassé)', 'فريك', 'grocery', 'g', [340, 12, 72, 2.5], ['gluten'], [500, 3]),
  I('brik', 'Feuilles de brick (malsouka)', 'ورق ملسوقة', 'grocery', 'pc', [58, 1.6, 12, 0.3], ['gluten'], [10, 1.8], 20),
  I('chickpea', 'Pois chiches secs', 'حمص', 'grocery', 'g', [364, 19, 61, 6], [], [1000, 5.5]),
  I('lentil', 'Lentilles', 'عدس', 'grocery', 'g', [352, 25, 63, 1], [], [1000, 4.5]),
  I('beans', 'Haricots blancs secs', 'لوبيا', 'grocery', 'g', [333, 23, 60, 0.9], [], [1000, 6]),
  I('peas', 'Petits pois', 'جلبانة', 'fresh', 'g', [81, 5.4, 14, 0.4], [], [1000, 3.5]),
  I('olive_oil', "Huile d'olive", 'زيت زيتونة', 'grocery', 'ml', [884, 0, 0, 100], [], [1000, 18]),
  I('oil', 'Huile végétale', 'زيت نباتي', 'grocery', 'ml', [884, 0, 0, 100], [], [1000, 5.5]),
  I('tomato_paste', 'Concentré de tomate', 'طماطم مركّزة', 'grocery', 'g', [82, 4.3, 19, 0.5], [], [400, 2.6]),
  I('harissa', 'Harissa', 'هريسة', 'grocery', 'g', [80, 3, 11, 3], [], [380, 3.2]),
  I('olives', 'Olives', 'زيتون', 'grocery', 'g', [145, 1, 4, 15], [], [500, 4.5]),
  I('capers', 'Câpres', 'كبّار', 'grocery', 'g', [23, 2.4, 5, 0.9], [], [100, 2.5]),
  I('mloukhiya', 'Mloukhiya (poudre de corète)', 'ملوخية', 'grocery', 'g', [290, 30, 40, 5], [], [250, 6]),
  I('vinegar', 'Vinaigre', 'خل', 'grocery', 'ml', [18, 0, 0.6, 0], [], [1000, 1.5]),
  I('yeast', 'Levure boulangère', 'خميرة', 'grocery', 'g', [325, 40, 41, 7.6], [], [33, 0.9]),
  // Boulangerie
  I('bread', 'Baguette', 'خبزة باقات', 'bakery', 'g', [270, 9, 52, 3], ['gluten'], [250, 0.19]),
  // Épices
  I('salt', 'Sel', 'ملح', 'spices', 'g', [0, 0, 0, 0], [], [1000, 0.6]),
  I('black_pepper', 'Poivre noir', 'فلفل أكحل', 'spices', 'g', [251, 10, 64, 3], [], [100, 3.5]),
  I('cumin', 'Cumin', 'كمون', 'spices', 'g', [375, 18, 44, 22], [], [100, 2.5]),
  I('caraway', 'Carvi (karouia)', 'كرويّة', 'spices', 'g', [333, 20, 50, 15], [], [100, 2.5]),
  I('tabel', 'Tabel (coriandre moulue)', 'تابل', 'spices', 'g', [298, 12, 55, 18], [], [100, 2]),
  I('paprika', 'Paprika (piment doux moulu)', 'فلفل أحمر مرحي', 'spices', 'g', [282, 14, 54, 13], [], [100, 2]),
  // Sucré / petit-déjeuner
  I('sugar', 'Sucre', 'سكر', 'sweet', 'g', [400, 0, 100, 0], [], [1000, 1.5]),
  I('oats', "Flocons d'avoine", 'شوفان', 'sweet', 'g', [389, 17, 66, 7], ['gluten'], [500, 4.5]),
  I('honey', 'Miel', 'عسل', 'sweet', 'g', [304, 0.3, 82, 0], [], [500, 18]),
  I('dates', 'Dattes Deglet Nour', 'تمر دقلة', 'sweet', 'g', [282, 2.5, 75, 0.4], [], [500, 5]),
];

export const INGREDIENT_MAP: Record<string, Ingredient> = Object.fromEntries(
  INGREDIENTS.map((i) => [i.key, i]),
);
