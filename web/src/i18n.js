import { useStore } from './store.js';

const fr = {
  appName: 'Qoffa',
  tagline: 'Ta semaine de repas, au meilleur prix.',
  disclaimer: 'Application indépendante. Non affiliée à Carrefour, MG ou Aziza.',
  // nav
  nav_home: 'Accueil', nav_plan: 'Semaine', nav_list: 'Courses', nav_compare: 'Comparer', nav_settings: 'Réglages',
  // onboarding
  ob_start: 'Commencer', ob_next: 'Continuer', ob_back: 'Retour', ob_finish: 'Créer mon menu', ob_step: 'Étape {n} sur {total}',
  ob_welcome_title: 'Mange bien, dépense moins.',
  ob_welcome_text: 'Qoffa prépare ton menu de la semaine selon ton budget, puis compare les prix chez Carrefour, MG et Aziza pour ta liste de courses.',
  ob_household: 'Qui mange à la maison ?', ob_household_sub: 'Les portions et les quantités s\'adaptent automatiquement.',
  adults: 'Adultes', children: 'Enfants', days: 'Jours à planifier', meals_per_day: 'Repas à prévoir',
  meals_week: '{n} repas par semaine',
  ob_budget: 'Ton budget courses de la semaine', ob_budget_sub: 'Glisse ou tape un montant. Tu pourras le changer à tout moment.',
  per_person_week: '≈ {v} par personne et par semaine',
  ob_equipment: 'Ta cuisine', ob_equipment_sub: 'On ne te proposera que des recettes faisables chez toi.',
  ob_cuisine: 'Tu aimes manger…', ob_cuisine_sub: 'Choisis une ou plusieurs cuisines.',
  ob_diet: 'Régime & restrictions', ob_diet_sub: 'Allergies ou aliments que tu ne manges pas.',
  ob_ingredients: 'Tes ingrédients', ob_ingredients_sub: 'Touche une fois pour « j\'aime », deux fois pour « je n\'aime pas ».',
  ob_stores: 'Où fais-tu tes courses ?', ob_stores_sub: 'On compare les prix uniquement dans ces magasins.',
  all_three: 'Les trois',
  like: 'J\'aime', dislike: 'Je n\'aime pas',
  // equipment
  eq_gas: 'Cuisinière / gaz', eq_electric: 'Plaques électriques', eq_oven: 'Four', eq_microwave: 'Micro-ondes', eq_airfryer: 'Air fryer', eq_blender: 'Mixeur',
  // cuisines
  cu_tunisian: 'Tunisienne', cu_mediterranean: 'Méditerranéenne', cu_international: 'Internationale',
  diet_omnivore: 'Je mange de tout', diet_vegetarian: 'Végétarien', diet_vegan: 'Végan', diet_pescatarian: 'Pescétarien',
  rs_red_meat: 'Viande rouge', rs_poultry: 'Volaille', rs_fish: 'Poisson', rs_seafood: 'Fruits de mer', rs_dairy: 'Lactose / produits laitiers', rs_egg: 'Œufs', rs_gluten: 'Gluten', rs_nuts: 'Fruits à coque', rs_sesame: 'Sésame', rs_spicy: 'Pas de piquant',
  // slots
  breakfast: 'Petit-déj', lunch: 'Déjeuner', dinner: 'Dîner', snack: 'En-cas',
  day_0: 'Lundi', day_1: 'Mardi', day_2: 'Mercredi', day_3: 'Jeudi', day_4: 'Vendredi', day_5: 'Samedi', day_6: 'Dimanche',
  dshort_0: 'Lun', dshort_1: 'Mar', dshort_2: 'Mer', dshort_3: 'Jeu', dshort_4: 'Ven', dshort_5: 'Sam', dshort_6: 'Dim',
  // categories
  cat_fruits_legumes: 'Fruits & légumes', cat_viande: 'Viande & volaille', cat_poisson: 'Poisson', cat_cremerie: 'Crèmerie & œufs', cat_epicerie: 'Épicerie', cat_boissons: 'Boissons', cat_entretien: 'Entretien', cat_autres: 'Autres',
  // home
  hello: 'Ahla bik 👋', your_week: 'Ta semaine', budget: 'Budget', basket: 'Panier estimé', remaining: 'Reste', over_budget: 'Dépassement',
  per_person: 'Par personne', per_meal: 'Par repas', savings: 'Économie comparateur',
  savings_hint: 'vs. tout acheter chez {s} (mêmes articles)',
  savings_na: 'Disponible dès que des prix vérifiés existent dans au moins deux magasins.',
  today: 'Aujourd\'hui', see_week: 'Voir la semaine', see_list: 'Voir les courses',
  over_budget_title: 'Ton menu dépasse le budget de {v}',
  over_budget_text: 'On peut remplacer les repas les plus chers par des recettes plus économiques.',
  fit_budget: 'Ajuster au budget', fit_done: '{n} repas remplacés — économie {v}', fit_impossible: 'Impossible de descendre sous le budget avec tes contraintes. Essaie d\'augmenter le budget ou d\'assouplir les restrictions.',
  cheaper_swaps: 'Remplacements moins chers',
  // plan
  generate: 'Générer un nouveau menu', generating: 'Préparation du menu…', ai_generate: 'Menu par l\'IA',
  ai_unavailable: 'IA non configurée sur le serveur — menu calculé par le moteur local.',
  regenerate: 'Autre idée', replace: 'Remplacer', lock: 'Garder', unlock: 'Libérer', remove: 'Retirer', add_meal: 'Ajouter un repas',
  choose_recipe: 'Choisir une recette', search_recipes: 'Chercher une recette…',
  min: 'min', difficulty: 'Difficulté', diff_1: 'Facile', diff_2: 'Moyen', diff_3: 'Élaboré',
  ingredients: 'Ingrédients', steps: 'Préparation', nutrition: 'Valeurs nutritionnelles (approx., par portion)',
  servings_for: 'Pour {n} personnes', cost: 'Coût', cost_person: 'Par personne',
  kcal: 'kcal', protein: 'Protéines', carbs: 'Glucides', fat: 'Lipides',
  ai_recipe: 'Inventer une recette (IA)', ai_recipe_prompt: 'Ex. : un plat tunisien avec des lentilles, prêt en 30 min',
  create: 'Créer', week_total: 'Total de la semaine', meals_cost: 'Coût des repas consommés',
  // pricing labels
  verified: 'Prix vérifié', estimate: 'Estimation', unavailable: 'Indisponible',
  estimate_long: 'Estimation indicative — pas un prix magasin',
  verified_at: 'Vérifié le {d}', stale: 'À re-vérifier', promo: 'Promo', price_unit: '{v}/{u}',
  cost_breakdown: '{v} vérifiés · {e} estimés',
  // list
  list_title: 'Liste de courses', items: '{n} articles', checked: 'Dans le panier',
  add_item: 'Ajouter un article', add: 'Ajouter', quantity: 'Quantité', store: 'Magasin', any_store: 'Le moins cher',
  compare_prices: 'Comparer les prix', compare: 'Comparer', have_it: 'J\'en ai déjà', pantry_note: 'Épices & basiques supposés déjà à la maison',
  for_recipes: 'Pour : {r}', packs: '{n} × {s}', leftover: 'reste {q}', subtotal: 'Sous-total',
  list_empty: 'Ta liste est vide. Génère un menu pour la remplir automatiquement.',
  buy_at: 'Acheter chez {s}', by_store: 'Par magasin', split_basket: 'Panier optimisé',
  split_explain: 'Chaque article est acheté là où il revient le moins cher, en tenant compte du format des paquets.',
  unpriced_items: '{n} articles sans prix vérifié (estimés)',
  manual_name: 'Nom de l\'article', choose_ingredient: 'Choisir un produit',
  share_list: 'Partager', copied: 'Liste copiée',
  // compare
  compare_title: 'Comparateur de prix', search_product: 'Chercher un ingrédient…', cheapest: 'Le moins cher',
  no_offer: 'Pas de prix vérifié', diff: '+{v}', size: 'Format', unit_price: 'Prix unitaire', open_product: 'Voir chez le magasin',
  catalogue: 'Catalogue', compare_all: 'Comparer tout',
  data_status: 'État des données magasins',
  // retailer status
  st_live: 'Prix en direct', st_not_synced: 'Pas encore synchronisé', st_unavailable: 'Intégration indisponible', st_offline: 'Serveur injoignable',
  products_n: '{n} produits avec prix', last_check: 'Dernière vérification : {d}',
  honesty_title: 'Transparence des prix',
  honesty_text: 'Qoffa n\'invente aucun prix. Un prix « vérifié » a été lu sur le site du magasin à la date indiquée. Quand un prix n\'est pas disponible, nous affichons une estimation indicative clairement signalée, jamais présentée comme un prix Carrefour, MG ou Aziza.',
  // settings
  language: 'Langue', server: 'Serveur de prix', server_hint: 'Adresse du serveur Qoffa (laisser vide pour ce site).', save: 'Enregistrer',
  edit_prefs: 'Modifier mes préférences', reset: 'Tout réinitialiser', reset_confirm: 'Effacer toutes tes données locales ?',
  store_penalty: 'Coût d\'un magasin en plus', store_penalty_hint: 'Temps/trajet : on ne t\'envoie pas dans 3 magasins pour 200 millimes.',
  offline: 'Hors ligne — dernières données enregistrées', synced: 'Synchronisé', refresh_prices: 'Actualiser les prix',
  about: 'À propos', version: 'Version',
  no_server: 'Aucun serveur de prix configuré : les coûts sont des estimations. Ajoute l\'adresse de ton serveur Qoffa dans Réglages.',
  rc_unreachable: 'Le site du magasin est injoignable depuis le serveur Qoffa.', rc_robots: 'Le site interdit la lecture automatique (robots.txt) — nous respectons ce choix.', rc_no_endpoint: 'Aucun catalogue en ligne avec prix n\'a été trouvé sur le site.', tech_details: 'Détails techniques',
  cancel: 'Annuler', close: 'Fermer', done: 'OK', retry: 'Réessayer', error: 'Une erreur est survenue',
  install_app: 'Installer l\'application', loading: 'Chargement…',
};

const ar = {
  appName: 'قفّة',
  tagline: 'ماكلة الجمعة متاعك، بأرخص سوم.',
  disclaimer: 'تطبيقة مستقلة. ماهيش تابعة لكارفور ولا MG ولا عزيزة.',
  nav_home: 'الرئيسية', nav_plan: 'الجمعة', nav_list: 'القضية', nav_compare: 'قارن', nav_settings: 'الإعدادات',
  ob_start: 'يلّا نبداو', ob_next: 'كمّل', ob_back: 'ارجع', ob_finish: 'اعملّي المنيو', ob_step: 'المرحلة {n} من {total}',
  ob_welcome_title: 'كول باهي، واصرف قليل.',
  ob_welcome_text: 'قفّة تحضّرلك منيو الجمعة على قدّ الميزانية متاعك، ومن بعد تقارن الأسوام في كارفور وMG وعزيزة باش تعمل القضية.',
  ob_household: 'شكون ياكل في الدار؟', ob_household_sub: 'الكميات تتبدّل وحدها على حساب العدد.',
  adults: 'كبار', children: 'صغار', days: 'قدّاش من نهار', meals_per_day: 'الماكلات اللي تحب تحضّرها',
  meals_week: '{n} ماكلة في الجمعة',
  ob_budget: 'قدّاش تحب تصرف على القضية في الجمعة؟', ob_budget_sub: 'حرّك ولا اكتب المبلغ. تنجم تبدّلو وقتلي تحب.',
  per_person_week: '≈ {v} للشخص في الجمعة',
  ob_equipment: 'الكوجينة متاعك', ob_equipment_sub: 'باش نقترحولك كان الوصفات اللي تنجم تعملها.',
  ob_cuisine: 'شنوّة تحب تاكل؟', ob_cuisine_sub: 'اختار نوع ولا أكثر.',
  ob_diet: 'الماكلة اللي ما تاكلهاش', ob_diet_sub: 'الحساسية ولا الحاجات اللي ما تاكلهاش.',
  ob_ingredients: 'المكوّنات', ob_ingredients_sub: 'اضغط مرّة «نحبها»، ومرّتين «ما نحبهاش».',
  ob_stores: 'وين تقضّي عادة؟', ob_stores_sub: 'نقارنو الأسوام كان في المغازات هاذي.',
  all_three: 'الثلاثة',
  like: 'نحبها', dislike: 'ما نحبهاش',
  eq_gas: 'طابونة / غاز', eq_electric: 'بلاك كهربائي', eq_oven: 'فور', eq_microwave: 'ميكرو أوند', eq_airfryer: 'إير فراير', eq_blender: 'خلّاط',
  cu_tunisian: 'تونسية', cu_mediterranean: 'متوسطية', cu_international: 'عالمية',
  diet_omnivore: 'ناكل كل شي', diet_vegetarian: 'نباتي', diet_vegan: 'نباتي كامل (فيغان)', diet_pescatarian: 'حوت وخضرة برك',
  rs_red_meat: 'لحم أحمر', rs_poultry: 'دجاج', rs_fish: 'حوت', rs_seafood: 'فواكه البحر', rs_dairy: 'حليب ومشتقاتو', rs_egg: 'عظم', rs_gluten: 'ڨلوتان', rs_nuts: 'فواكه جافة', rs_sesame: 'جلجلان', rs_spicy: 'بلاش حرّ',
  breakfast: 'فطور الصباح', lunch: 'غدا', dinner: 'عشا', snack: 'لمجة',
  day_0: 'الاثنين', day_1: 'الثلاثاء', day_2: 'الإربعاء', day_3: 'الخميس', day_4: 'الجمعة', day_5: 'السبت', day_6: 'الأحد',
  dshort_0: 'اثن', dshort_1: 'ثلا', dshort_2: 'إرب', dshort_3: 'خمي', dshort_4: 'جمع', dshort_5: 'سبت', dshort_6: 'أحد',
  cat_fruits_legumes: 'غلّة وخضرة', cat_viande: 'لحم ودجاج', cat_poisson: 'حوت', cat_cremerie: 'حليب وعظم', cat_epicerie: 'عطرية', cat_boissons: 'مشروبات', cat_entretien: 'تنظيف', cat_autres: 'حاجات أخرى',
  hello: 'أهلا بيك 👋', your_week: 'الجمعة متاعك', budget: 'الميزانية', basket: 'القفّة تقريبًا', remaining: 'يقعدلك', over_budget: 'فايت الميزانية',
  per_person: 'للشخص', per_meal: 'للماكلة', savings: 'اللي وفّرتو بالمقارنة',
  savings_hint: 'مقارنة بالشراء الكل من {s} (نفس الحاجات)',
  savings_na: 'يظهر كي يكونو عندنا أسوام مثبّتة في زوز مغازات على الأقل.',
  today: 'اليوم', see_week: 'شوف الجمعة', see_list: 'شوف القضية',
  over_budget_title: 'المنيو فايت الميزانية بـ {v}',
  over_budget_text: 'نجمو نبدّلو الماكلات الغالية بوصفات أرخص.',
  fit_budget: 'ظبّط على قدّ الميزانية', fit_done: 'بدّلنا {n} ماكلات — وفّرت {v}', fit_impossible: 'ما نجمناش نهبطو تحت الميزانية بالشروط هاذي. زيد في الميزانية ولا خفّف الشروط.',
  cheaper_swaps: 'بدائل أرخص',
  generate: 'اعمل منيو جديد', generating: 'قاعدين نحضّرو المنيو…', ai_generate: 'منيو بالذكاء الاصطناعي',
  ai_unavailable: 'الذكاء الاصطناعي موش مفعّل في السيرفر — المنيو تحسب بالمحرّك المحلي.',
  regenerate: 'فكرة أخرى', replace: 'بدّل', lock: 'خلّيها', unlock: 'سيّبها', remove: 'نحّي', add_meal: 'زيد ماكلة',
  choose_recipe: 'اختار وصفة', search_recipes: 'لوّج على وصفة…',
  min: 'دق', difficulty: 'الصعوبة', diff_1: 'ساهلة', diff_2: 'متوسطة', diff_3: 'تحب وقت',
  ingredients: 'المكوّنات', steps: 'الطريقة', nutrition: 'القيم الغذائية (تقريبًا، للصحن)',
  servings_for: 'لـ {n} أشخاص', cost: 'السوم', cost_person: 'للشخص',
  kcal: 'سعرة', protein: 'بروتين', carbs: 'نشويات', fat: 'دهون',
  ai_recipe: 'اخترع وصفة (ذكاء اصطناعي)', ai_recipe_prompt: 'مثلًا: ماكلة تونسية بالعدس، تحضر في 30 دقيقة',
  create: 'اعمل', week_total: 'مجموع الجمعة', meals_cost: 'سوم الماكلة اللي تتاكل',
  verified: 'سوم مثبّت', estimate: 'تقدير', unavailable: 'موش متوفّر',
  estimate_long: 'تقدير تقريبي — موش سوم المغازة',
  verified_at: 'تثبّت نهار {d}', stale: 'لازم يتعاود يتثبّت', promo: 'برومو', price_unit: '{v}/{u}',
  cost_breakdown: '{v} مثبّت · {e} تقدير',
  list_title: 'ليستة القضية', items: '{n} حاجة', checked: 'في القفّة',
  add_item: 'زيد حاجة', add: 'زيد', quantity: 'الكمية', store: 'المغازة', any_store: 'الأرخص',
  compare_prices: 'قارن الأسوام', compare: 'قارن', have_it: 'عندي منها', pantry_note: 'التوابل والحاجات الأساسية نحسبوها موجودة في الدار',
  for_recipes: 'لـ: {r}', packs: '{n} × {s}', leftover: 'يفضل {q}', subtotal: 'المجموع',
  list_empty: 'الليستة فارغة. اعمل منيو وهي تتعمّر وحدها.',
  buy_at: 'اشري من {s}', by_store: 'حسب المغازة', split_basket: 'قفّة مقسومة بالذكاء',
  split_explain: 'كل حاجة تتشرى من المغازة اللي فيها أرخص، مع حساب حجم الباكو.',
  unpriced_items: '{n} حاجات ما عندهمش سوم مثبّت (تقدير)',
  manual_name: 'اسم الحاجة', choose_ingredient: 'اختار منتوج',
  share_list: 'ابعث', copied: 'الليستة تنسخت',
  compare_title: 'مقارن الأسوام', search_product: 'لوّج على مكوّن…', cheapest: 'الأرخص',
  no_offer: 'ما فماش سوم مثبّت', diff: '+{v}', size: 'الحجم', unit_price: 'سوم الوحدة', open_product: 'شوفها عند المغازة',
  catalogue: 'الكاتالوڨ', compare_all: 'قارن الكل',
  data_status: 'حالة معطيات المغازات',
  st_live: 'أسوام مباشرة', st_not_synced: 'مازال ما تزامنش', st_unavailable: 'الربط موش متوفّر', st_offline: 'السيرفر ما يجاوبش',
  products_n: '{n} منتوج بالسوم', last_check: 'آخر تثبيت: {d}',
  honesty_title: 'شفافية الأسوام',
  honesty_text: 'قفّة ما تخترع حتى سوم. السوم «المثبّت» تقرا من سيت المغازة في التاريخ المكتوب. وكي ما يكونش السوم متوفّر، نوريو تقدير تقريبي مكتوب عليه بالواضح، وعمرو ما نقدّموه كسوم كارفور ولا MG ولا عزيزة.',
  language: 'اللغة', server: 'سيرفر الأسوام', server_hint: 'عنوان سيرفر قفّة (خلّيه فارغ للسيت هذا).', save: 'سجّل',
  edit_prefs: 'بدّل الاختيارات متاعي', reset: 'امسح كل شي', reset_confirm: 'تمسح المعطيات الكل؟',
  store_penalty: 'كلفة مغازة زايدة', store_penalty_hint: 'الوقت والتنقّل: ما نبعثوكش لثلاثة مغازات على 200 مليم.',
  offline: 'من غير كونكسيون — آخر معطيات مسجّلة', synced: 'متزامن', refresh_prices: 'حدّث الأسوام',
  about: 'على التطبيقة', version: 'النسخة',
  no_server: 'ما فماش سيرفر أسوام: الأسوام الكل تقديرات. زيد عنوان سيرفر قفّة في الإعدادات.',
  rc_unreachable: 'سيت المغازة ما يجاوبش من سيرفر قفّة.', rc_robots: 'السيت ما يسمحش بالقراية الأوتوماتيكية (robots.txt) — نحترمو اختيارهم.', rc_no_endpoint: 'ما لقيناش كاتالوڨ بالأسوام في السيت.', tech_details: 'تفاصيل تقنية',
  cancel: 'بطّل', close: 'سكّر', done: 'باهي', retry: 'عاود', error: 'صار مشكل',
  install_app: 'ثبّت التطبيقة', loading: 'قاعد يتحمّل…',
};

const DICTS = { fr, ar };

export function translate(lang, key, vars) {
  let s = DICTS[lang]?.[key] ?? fr[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

export function useT() {
  const lang = useStore((s) => s.prefs.lang);
  return (key, vars) => translate(lang, key, vars);
}

export function useLang() {
  return useStore((s) => s.prefs.lang);
}

export function formatDate(iso, lang) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(lang === 'ar' ? 'ar-TN' : 'fr-TN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
