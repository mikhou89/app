// Canonical ingredient catalogue used by recipes, the shopping list and the
// supermarket matcher.
//
// `est` = INDICATIVE reference price in TND per `unit` (kg, l or pc).
// These are NOT supermarket prices. They are rough Tunisian market estimates
// used only to estimate a recipe's cost when no verified supermarket price is
// available. The UI always labels them "Estimation" and never shows them as a
// Carrefour / MG / Aziza price. Users (or the server admin) can override them.
// ESTIMATES_REFERENCE_DATE says when they were written.
//
// `pack` = a typical retail pack size (in `unit`), used to round shopping
// quantities when no real product is matched yet.
// `q` = search queries sent to retailer connectors.
// `tags` = diet / allergen flags used by the planner.

export const ESTIMATES_REFERENCE_DATE = '2026-12';

export const CATEGORIES = [
  { id: 'fruits_legumes', icon: '🥬' },
  { id: 'viande', icon: '🍗' },
  { id: 'poisson', icon: '🐟' },
  { id: 'cremerie', icon: '🧀' },
  { id: 'epicerie', icon: '🥫' },
  { id: 'boissons', icon: '🧃' },
  { id: 'entretien', icon: '🧽' },
  { id: 'autres', icon: '🛍️' },
];

const I = (id, fr, ar, cat, unit, pack, est, q, tags = []) => ({ id, fr, ar, cat, unit, pack, est, q, tags, loose: unit === 'kg' && pack === 0.25 });

export const INGREDIENTS = [
  // Fruits & légumes
  I('tomate', 'Tomates', 'طماطم', 'fruits_legumes', 'kg', 0.25, 2.5, ['tomate'], ['vegetable']),
  I('oignon', 'Oignons', 'بصل', 'fruits_legumes', 'kg', 0.25, 1.8, ['oignon'], ['vegetable']),
  I('ail', 'Ail', 'ثوم', 'fruits_legumes', 'kg', 0.25, 14, ['ail'], ['vegetable']),
  I('pomme_de_terre', 'Pommes de terre', 'بطاطا', 'fruits_legumes', 'kg', 0.25, 2.0, ['pomme de terre'], ['vegetable']),
  I('poivron', 'Poivrons', 'فلفل حلو', 'fruits_legumes', 'kg', 0.25, 3.2, ['poivron'], ['vegetable']),
  I('piment', 'Piments verts', 'فلفل حار', 'fruits_legumes', 'kg', 0.25, 3.5, ['piment'], ['vegetable']),
  I('carotte', 'Carottes', 'سفنارية', 'fruits_legumes', 'kg', 0.25, 1.8, ['carotte'], ['vegetable']),
  I('courgette', 'Courgettes', 'قرع', 'fruits_legumes', 'kg', 0.25, 2.5, ['courgette'], ['vegetable']),
  I('aubergine', 'Aubergines', 'بادنجان', 'fruits_legumes', 'kg', 0.25, 2.5, ['aubergine'], ['vegetable']),
  I('navet', 'Navets', 'لفت', 'fruits_legumes', 'kg', 0.25, 1.5, ['navet'], ['vegetable']),
  I('potiron', 'Potiron', 'قرع أحمر', 'fruits_legumes', 'kg', 0.25, 2.0, ['potiron', 'courge'], ['vegetable']),
  I('petits_pois', 'Petits pois', 'جلبانة', 'fruits_legumes', 'kg', 0.25, 4.0, ['petits pois'], ['vegetable']),
  I('concombre', 'Concombres', 'فقوس', 'fruits_legumes', 'kg', 0.25, 2.0, ['concombre'], ['vegetable']),
  I('laitue', 'Laitue', 'سلاطة خضراء', 'fruits_legumes', 'pc', 1, 1.2, ['laitue', 'salade verte'], ['vegetable']),
  I('citron', 'Citrons', 'قارص', 'fruits_legumes', 'kg', 0.25, 3.5, ['citron'], ['fruit']),
  I('persil', 'Persil (botte)', 'معدنوس', 'fruits_legumes', 'pc', 1, 0.5, ['persil'], ['herb']),
  I('coriandre', 'Coriandre (botte)', 'قصبر', 'fruits_legumes', 'pc', 1, 0.5, ['coriandre'], ['herb']),
  I('menthe', 'Menthe (botte)', 'نعناع', 'fruits_legumes', 'pc', 1, 0.5, ['menthe'], ['herb']),
  I('banane', 'Bananes', 'بنان', 'fruits_legumes', 'kg', 0.25, 7.0, ['banane'], ['fruit']),
  I('pomme', 'Pommes', 'تفاح', 'fruits_legumes', 'kg', 0.25, 5.0, ['pomme'], ['fruit']),
  I('orange', 'Oranges', 'برتقال', 'fruits_legumes', 'kg', 0.25, 2.5, ['orange'], ['fruit']),
  I('dattes', 'Dattes', 'تمر', 'fruits_legumes', 'kg', 0.5, 10, ['dattes', 'deglet nour'], ['fruit']),

  // Viande & volaille
  I('poulet', 'Poulet (cuisses / entier)', 'دجاج', 'viande', 'kg', 0.25, 9.5, ['poulet', 'cuisse de poulet'], ['meat', 'poultry']),
  I('escalope', 'Escalope de dinde', 'إسكالوب', 'viande', 'kg', 0.5, 19, ['escalope dinde', 'escalope poulet'], ['meat', 'poultry']),
  I('agneau', 'Viande d\'agneau', 'لحم علوش', 'viande', 'kg', 0.25, 42, ['agneau', 'viande ovine'], ['meat', 'red_meat']),
  I('boeuf', 'Viande de veau / bœuf', 'لحم بقري', 'viande', 'kg', 0.25, 38, ['viande bovine', 'veau'], ['meat', 'red_meat']),
  I('viande_hachee', 'Viande hachée', 'لحم مرحي', 'viande', 'kg', 0.5, 35, ['viande hachée'], ['meat', 'red_meat']),
  I('merguez', 'Merguez', 'مرقاز', 'viande', 'kg', 0.5, 30, ['merguez'], ['meat', 'red_meat']),
  I('dinde_fumee', 'Jambon de dinde', 'جمبون دندي', 'viande', 'kg', 0.2, 28, ['jambon de dinde', 'charcuterie dinde'], ['meat', 'poultry']),

  // Poisson
  I('poisson', 'Poisson frais (dorade / loup)', 'حوت طازج', 'poisson', 'kg', 0.25, 28, ['dorade', 'loup de mer', 'poisson'], ['fish']),
  I('sardine', 'Sardines fraîches', 'سردينة', 'poisson', 'kg', 0.25, 8, ['sardine'], ['fish']),
  I('crevette', 'Crevettes', 'قمبري', 'poisson', 'kg', 0.5, 45, ['crevette'], ['fish', 'seafood']),
  I('thon', 'Thon en conserve', 'تن', 'epicerie', 'kg', 0.16, 30, ['thon'], ['fish']),

  // Crèmerie
  I('oeuf', 'Œufs', 'عظم', 'cremerie', 'pc', 6, 0.42, ['oeufs'], ['egg']),
  I('lait', 'Lait demi-écrémé', 'حليب', 'cremerie', 'l', 1, 1.4, ['lait demi écrémé'], ['dairy']),
  I('lben', 'Lben', 'لبن', 'cremerie', 'l', 1, 1.7, ['lben', 'leben'], ['dairy']),
  I('yaourt', 'Yaourt nature', 'ياغورت', 'cremerie', 'pc', 4, 0.55, ['yaourt nature'], ['dairy']),
  I('beurre', 'Beurre', 'زبدة', 'cremerie', 'kg', 0.2, 32, ['beurre'], ['dairy']),
  I('fromage_rape', 'Fromage râpé', 'فرماج مرحي', 'cremerie', 'kg', 0.2, 30, ['fromage râpé', 'gruyère râpé'], ['dairy']),
  I('mozzarella', 'Mozzarella', 'موزاريلا', 'cremerie', 'kg', 0.2, 30, ['mozzarella'], ['dairy']),
  I('fromage_portion', 'Fromage fondu en portions', 'فرماج بورسيون', 'cremerie', 'pc', 8, 0.35, ['fromage portions', 'fromage fondu'], ['dairy']),
  I('ricotta', 'Ricotta', 'ريكوتا', 'cremerie', 'kg', 0.25, 16, ['ricotta'], ['dairy']),

  // Épicerie
  I('huile_olive', 'Huile d\'olive', 'زيت زيتون', 'epicerie', 'l', 1, 17, ['huile d\'olive'], []),
  I('huile', 'Huile végétale', 'زيت نباتي', 'epicerie', 'l', 1, 5.5, ['huile végétale', 'huile de tournesol'], []),
  I('semoule', 'Semoule / couscous', 'كسكسي', 'epicerie', 'kg', 1, 2.0, ['couscous', 'semoule'], ['gluten']),
  I('pates', 'Pâtes (makrouna)', 'مقرونة', 'epicerie', 'kg', 0.5, 2.4, ['pâtes', 'spaghetti', 'macaroni'], ['gluten']),
  I('riz', 'Riz', 'روز', 'epicerie', 'kg', 1, 3.5, ['riz'], []),
  I('farine', 'Farine', 'فارينة', 'epicerie', 'kg', 1, 1.3, ['farine'], ['gluten']),
  I('pain', 'Pain (baguette)', 'خبز', 'epicerie', 'pc', 1, 0.2, ['baguette', 'pain'], ['gluten']),
  I('pain_mie', 'Pain de mie', 'خبز كوميرة', 'epicerie', 'pc', 1, 2.6, ['pain de mie'], ['gluten']),
  I('feuille_brick', 'Feuilles de brick', 'ورقة ملسوقة', 'epicerie', 'pc', 10, 0.18, ['feuilles de brick', 'malsouka'], ['gluten']),
  I('frik', 'Frik (blé vert concassé)', 'فريك', 'epicerie', 'kg', 0.5, 6, ['frik', 'blé concassé'], ['gluten']),
  I('pois_chiches', 'Pois chiches secs', 'حمص', 'epicerie', 'kg', 1, 6, ['pois chiches'], ['legume']),
  I('lentilles', 'Lentilles', 'عدس', 'epicerie', 'kg', 1, 6, ['lentilles'], ['legume']),
  I('haricots_blancs', 'Haricots blancs secs', 'لوبيا', 'epicerie', 'kg', 1, 7, ['haricots blancs'], ['legume']),
  I('concentre_tomate', 'Concentré de tomate', 'طماطم معجون', 'epicerie', 'kg', 0.4, 7.5, ['double concentré de tomate'], []),
  I('harissa', 'Harissa', 'هريسة', 'epicerie', 'kg', 0.38, 7, ['harissa'], []),
  I('sel', 'Sel', 'ملح', 'epicerie', 'kg', 1, 0.6, ['sel'], []),
  I('sucre', 'Sucre', 'سكر', 'epicerie', 'kg', 1, 1.5, ['sucre'], []),
  I('cumin', 'Cumin', 'كمون', 'epicerie', 'kg', 0.1, 25, ['cumin'], []),
  I('carvi', 'Carvi', 'كروية', 'epicerie', 'kg', 0.1, 25, ['carvi'], []),
  I('tabel', 'Tabel (coriandre moulue)', 'تابل', 'epicerie', 'kg', 0.1, 22, ['tabel', 'coriandre moulue'], []),
  I('paprika', 'Paprika / piment doux', 'فلفل أحمر مرحي', 'epicerie', 'kg', 0.1, 22, ['paprika', 'piment doux'], []),
  I('curcuma', 'Curcuma', 'كركم', 'epicerie', 'kg', 0.1, 25, ['curcuma'], []),
  I('poivre', 'Poivre noir', 'فلفل أكحل', 'epicerie', 'kg', 0.1, 40, ['poivre noir'], []),
  I('olives', 'Olives', 'زيتون', 'epicerie', 'kg', 0.5, 9, ['olives'], []),
  I('capres', 'Câpres', 'كبار', 'epicerie', 'kg', 0.1, 30, ['câpres'], []),
  I('mloukhia_poudre', 'Mloukhia en poudre', 'ملوخية', 'epicerie', 'kg', 0.25, 40, ['mloukhia', 'corète'], []),
  I('bsissa', 'Bsissa', 'بسيسة', 'epicerie', 'kg', 0.5, 10, ['bsissa'], ['gluten']),
  I('halwa', 'Halwa chamia', 'حلوى شامية', 'epicerie', 'kg', 0.5, 14, ['halwa chamia', 'chamia'], ['nuts', 'sesame']),
  I('miel', 'Miel', 'عسل', 'epicerie', 'kg', 0.5, 35, ['miel'], ['animal']),
  I('confiture', 'Confiture', 'معجون', 'epicerie', 'kg', 0.37, 11, ['confiture'], []),
  I('cafe', 'Café moulu', 'قهوة', 'epicerie', 'kg', 0.25, 30, ['café moulu'], []),
  I('the', 'Thé vert', 'تاي أخضر', 'epicerie', 'kg', 0.2, 25, ['thé vert'], []),
  I('levure', 'Levure boulangère', 'خميرة', 'epicerie', 'pc', 1, 0.6, ['levure boulangère'], []),
  I('sauce_tomate', 'Coulis / tomates pelées', 'طماطم مصبرة', 'epicerie', 'kg', 0.4, 6, ['tomates pelées', 'coulis de tomate'], []),
  I('amandes', 'Amandes', 'لوز', 'epicerie', 'kg', 0.25, 38, ['amandes'], ['nuts']),
  I('cacahuetes', 'Cacahuètes', 'كاكاوية', 'epicerie', 'kg', 0.25, 14, ['cacahuètes'], ['nuts']),
  I('flocons_avoine', 'Flocons d\'avoine', 'شوفان', 'epicerie', 'kg', 0.5, 9, ['flocons d\'avoine'], ['gluten']),

  // Boissons
  I('eau', 'Eau minérale 1,5 L', 'ماء معدني', 'boissons', 'pc', 6, 0.75, ['eau minérale 1.5l'], []),
  I('jus', 'Jus de fruits 1 L', 'عصير', 'boissons', 'pc', 1, 3.2, ['jus'], []),

  // Entretien (manual add only, never used by recipes)
  I('liquide_vaisselle', 'Liquide vaisselle', 'صابون ماعون', 'entretien', 'pc', 1, 3.5, ['liquide vaisselle'], []),
  I('javel', 'Eau de Javel', 'جافال', 'entretien', 'pc', 1, 1.5, ['javel'], []),
  I('lessive', 'Lessive', 'تيد', 'entretien', 'pc', 1, 12, ['lessive'], []),
  I('papier_toilette', 'Papier toilette', 'كاغذ حمام', 'entretien', 'pc', 1, 6, ['papier hygiénique'], []),
];

export const INGREDIENT_BY_ID = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

export function ingredientName(id, lang = 'fr') {
  const ing = INGREDIENT_BY_ID[id];
  if (!ing) return id;
  return lang === 'ar' ? ing.ar : ing.fr;
}

/** Dislike / restriction groups exposed in onboarding. */
export const RESTRICTION_GROUPS = [
  { id: 'red_meat', tags: ['red_meat'] },
  { id: 'poultry', tags: ['poultry'] },
  { id: 'fish', tags: ['fish'] },
  { id: 'seafood', tags: ['seafood'] },
  { id: 'dairy', tags: ['dairy'] },
  { id: 'egg', tags: ['egg'] },
  { id: 'gluten', tags: ['gluten'] },
  { id: 'nuts', tags: ['nuts'] },
  { id: 'sesame', tags: ['sesame'] },
  { id: 'spicy', ingredients: ['harissa', 'piment'] },
];
