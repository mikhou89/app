// Curated recipe library (base: 4 servings). Quantities are in the ingredient's
// unit (kg / l / pc). Nutrition values are approximate per serving and are
// labelled "approximatif" in the UI.
//
// meal: breakfast | lunch | dinner | snack
// cuisine: tunisian | mediterranean | international
// equipment: gas | oven | microwave | airfryer | blender  (all need nothing beyond what is listed)

const R = (o) => ({ servings: 4, equipment: ['gas'], ...o });

export const RECIPES = [
  // ───────────── Petit-déjeuner ─────────────
  R({
    id: 'bsissa', fr: 'Bsissa au lait et dattes', ar: 'بسيسة بالحليب والتمر', meal: ['breakfast'], cuisine: 'tunisian',
    time: 5, difficulty: 1, equipment: [], emoji: '🥣', hue: 32,
    ing: [['bsissa', 0.2], ['lait', 0.8], ['dattes', 0.12], ['huile_olive', 0.02], ['sucre', 0.03]],
    steps: {
      fr: ['Mélanger la bsissa avec un filet d\'huile d\'olive.', 'Ajouter le lait petit à petit en remuant jusqu\'à obtenir une crème lisse.', 'Sucrer selon le goût et servir avec les dattes.'],
      ar: ['اخلط البسيسة مع شوية زيت زيتونة.', 'زيد الحليب شوية بشوية وانت تحرّك حتى تولي كريمة.', 'زيد السكر على كيفك وقدّمها مع التمر.'],
    },
    nutrition: { kcal: 380, protein: 13, carbs: 55, fat: 12 },
  }),
  R({
    id: 'tartine_zit', fr: 'Pain, huile d\'olive & olives', ar: 'خبز بزيت الزيتون والزيتون', meal: ['breakfast'], cuisine: 'tunisian',
    time: 5, difficulty: 1, equipment: [], emoji: '🫒', hue: 80,
    ing: [['pain', 2], ['huile_olive', 0.06], ['olives', 0.15], ['fromage_portion', 4], ['the', 0.02], ['sucre', 0.05]],
    steps: {
      fr: ['Couper le pain et le toaster légèrement.', 'Servir avec l\'huile d\'olive, les olives et le fromage.', 'Préparer un thé vert à la menthe pour accompagner.'],
      ar: ['قصّ الخبز وحمّصو شوية.', 'قدّمو مع زيت الزيتونة والزيتون والفرماج.', 'اعمل تاي أخضر بالنعناع معاه.'],
    },
    nutrition: { kcal: 420, protein: 11, carbs: 48, fat: 21 },
  }),
  R({
    id: 'omelette_persil', fr: 'Omelette au persil & fromage', ar: 'عجّة بالمعدنوس والفرماج', meal: ['breakfast', 'dinner'], cuisine: 'mediterranean',
    time: 12, difficulty: 1, emoji: '🍳', hue: 48,
    ing: [['oeuf', 8], ['persil', 1], ['fromage_rape', 0.06], ['huile', 0.02], ['pain', 2], ['sel', 0.005], ['poivre', 0.002]],
    steps: {
      fr: ['Battre les œufs avec le persil ciselé, le sel et le poivre.', 'Chauffer l\'huile dans une poêle, verser les œufs.', 'Parsemer de fromage, plier l\'omelette et servir avec du pain.'],
      ar: ['اخفق العظم مع المعدنوس المقصوص والملح والفلفل.', 'سخّن الزيت في المقلة وصبّ العظم.', 'رشّ الفرماج، اطويها وقدّمها مع الخبز.'],
    },
    nutrition: { kcal: 350, protein: 20, carbs: 28, fat: 17 },
  }),
  R({
    id: 'yaourt_fruits', fr: 'Yaourt, fruits & miel', ar: 'ياغورت بالغلّة والعسل', meal: ['breakfast', 'snack'], cuisine: 'mediterranean',
    time: 5, difficulty: 1, equipment: [], emoji: '🍓', hue: 340,
    ing: [['yaourt', 4], ['banane', 0.4], ['pomme', 0.3], ['miel', 0.04], ['flocons_avoine', 0.12]],
    steps: {
      fr: ['Couper les fruits en morceaux.', 'Répartir le yaourt dans des bols, ajouter les flocons d\'avoine et les fruits.', 'Napper d\'un filet de miel.'],
      ar: ['قصّ الغلّة طرف طرف.', 'حطّ الياغورت في بولات وزيد الشوفان والغلّة.', 'زيد عليه شوية عسل.'],
    },
    nutrition: { kcal: 260, protein: 8, carbs: 46, fat: 5 },
  }),
  R({
    id: 'chamia_pain', fr: 'Halwa chamia & pain', ar: 'حلوى شامية بالخبز', meal: ['breakfast'], cuisine: 'tunisian',
    time: 3, difficulty: 1, equipment: [], emoji: '🍞', hue: 25,
    ing: [['halwa', 0.15], ['pain', 2], ['lait', 0.8], ['cafe', 0.02]],
    steps: {
      fr: ['Trancher le pain.', 'Servir avec la halwa chamia.', 'Accompagner d\'un café au lait.'],
      ar: ['قصّ الخبز.', 'قدّمو مع الحلوى الشامية.', 'اشرب معاه قهوة بالحليب.'],
    },
    nutrition: { kcal: 430, protein: 12, carbs: 58, fat: 17 },
  }),
  R({
    id: 'oeufs_tabouna', fr: 'Œufs au plat, harissa & pain', ar: 'عظم مقلي بالهريسة والخبز', meal: ['breakfast'], cuisine: 'tunisian',
    time: 8, difficulty: 1, emoji: '🍳', hue: 18,
    ing: [['oeuf', 8], ['harissa', 0.03], ['huile_olive', 0.03], ['pain', 2], ['sel', 0.003]],
    steps: {
      fr: ['Chauffer l\'huile d\'olive dans une poêle.', 'Casser les œufs, saler et cuire 3–4 minutes.', 'Servir avec un peu de harissa et du pain.'],
      ar: ['سخّن زيت الزيتونة في المقلة.', 'فرّق العظم، زيد الملح وخلّيه 3–4 دقايق.', 'قدّمو مع شوية هريسة وخبز.'],
    },
    nutrition: { kcal: 360, protein: 16, carbs: 30, fat: 19 },
  }),

  // ───────────── Plats tunisiens ─────────────
  R({
    id: 'couscous_poulet', fr: 'Couscous au poulet et légumes', ar: 'كسكسي بالدجاج والخضرة', meal: ['lunch'], cuisine: 'tunisian',
    time: 75, difficulty: 2, emoji: '🍲', hue: 36,
    ing: [['semoule', 0.6], ['poulet', 1], ['pomme_de_terre', 0.5], ['carotte', 0.4], ['courgette', 0.3], ['navet', 0.2], ['piment', 0.15], ['oignon', 0.15], ['pois_chiches', 0.1], ['concentre_tomate', 0.07], ['harissa', 0.02], ['huile_olive', 0.08], ['tabel', 0.005], ['paprika', 0.005], ['sel', 0.01]],
    steps: {
      fr: ['La veille, faire tremper les pois chiches.', 'Dans le couscoussier, faire revenir oignon et poulet dans l\'huile, ajouter concentré, harissa, épices et pois chiches, puis couvrir d\'eau.', 'Mouiller la semoule, l\'huiler et la cuire à la vapeur au-dessus de la sauce 2 fois 20 minutes en l\'aérant.', 'Ajouter carottes, navets, pommes de terre puis courgettes et piments ; cuire jusqu\'à tendreté.', 'Arroser la semoule de sauce, disposer viande et légumes dessus et servir.'],
      ar: ['من الليلة اللي قبل، نقّع الحمص.', 'في الكسكاس، قلّي البصل والدجاج في الزيت، زيد الطماطم والهريسة والتوابل والحمص وغطّيهم بالماء.', 'فوّر الكسكسي فوق المرقة مرتين 20 دقيقة وفرّكو بين الفورة والفورة.', 'زيد السفنارية واللفت والبطاطا ومن بعد القرع والفلفل، وخلّيهم يطيبو.', 'سقّي الكسكسي بالمرقة، حطّ اللحم والخضرة فوقو وقدّمو.'],
    },
    nutrition: { kcal: 720, protein: 42, carbs: 88, fat: 21 },
  }),
  R({
    id: 'couscous_agneau', fr: 'Couscous à l\'agneau', ar: 'كسكسي بلحم العلوش', meal: ['lunch'], cuisine: 'tunisian',
    time: 90, difficulty: 2, emoji: '🍲', hue: 22,
    ing: [['semoule', 0.6], ['agneau', 0.6], ['pomme_de_terre', 0.4], ['carotte', 0.3], ['potiron', 0.3], ['piment', 0.15], ['oignon', 0.15], ['pois_chiches', 0.1], ['concentre_tomate', 0.07], ['harissa', 0.02], ['huile_olive', 0.08], ['tabel', 0.005], ['carvi', 0.003], ['sel', 0.01]],
    steps: {
      fr: ['Faire tremper les pois chiches la veille.', 'Faire revenir l\'agneau et l\'oignon dans l\'huile, ajouter concentré, harissa, épices, pois chiches et eau ; cuire 45 min.', 'Cuire la semoule à la vapeur deux fois au-dessus de la sauce.', 'Ajouter les légumes en finissant par le potiron et les piments.', 'Arroser la semoule de sauce et servir avec la viande et les légumes.'],
      ar: ['نقّع الحمص من الليلة.', 'قلّي العلوش والبصل، زيد الطماطم والهريسة والتوابل والحمص والماء وخلّيه 45 دقيقة.', 'فوّر الكسكسي مرتين فوق المرقة.', 'زيد الخضرة واختم بالقرع الأحمر والفلفل.', 'سقّي الكسكسي وقدّمو باللحم والخضرة.'],
    },
    nutrition: { kcal: 790, protein: 38, carbs: 86, fat: 31 },
  }),
  R({
    id: 'ojja_merguez', fr: 'Ojja merguez', ar: 'عجّة مرقاز', meal: ['dinner', 'lunch'], cuisine: 'tunisian',
    time: 25, difficulty: 1, emoji: '🍳', hue: 8,
    ing: [['merguez', 0.4], ['oeuf', 6], ['tomate', 0.5], ['poivron', 0.25], ['ail', 0.015], ['harissa', 0.03], ['concentre_tomate', 0.04], ['huile_olive', 0.05], ['carvi', 0.003], ['pain', 2], ['sel', 0.005]],
    steps: {
      fr: ['Faire dorer les merguez coupées dans l\'huile.', 'Ajouter ail, harissa, concentré et carvi, puis les tomates et poivrons en dés ; mijoter 10 min.', 'Casser les œufs dans la sauce, couvrir et cuire 3–5 min.', 'Servir bien chaud avec du pain.'],
      ar: ['حمّر المرقاز المقصوص في الزيت.', 'زيد الثوم والهريسة والطماطم والكروية، ومن بعد الطماطم والفلفل مقصوصين؛ خلّيهم 10 دقايق.', 'فرّق العظم في الصلصة، غطّيها وخلّيها 3–5 دقايق.', 'قدّمها سخونة بالخبز.'],
    },
    nutrition: { kcal: 560, protein: 28, carbs: 32, fat: 35 },
  }),
  R({
    id: 'ojja_crevettes', fr: 'Ojja aux crevettes', ar: 'عجّة بالقمبري', meal: ['dinner'], cuisine: 'tunisian',
    time: 25, difficulty: 2, emoji: '🦐', hue: 14,
    ing: [['crevette', 0.4], ['oeuf', 6], ['tomate', 0.5], ['poivron', 0.2], ['ail', 0.015], ['harissa', 0.03], ['concentre_tomate', 0.04], ['huile_olive', 0.05], ['carvi', 0.003], ['pain', 2], ['sel', 0.005]],
    steps: {
      fr: ['Décortiquer les crevettes.', 'Préparer la sauce : huile, ail, harissa, concentré, carvi, tomates et poivrons ; mijoter 10 min.', 'Ajouter les crevettes 3 min, puis casser les œufs dessus et couvrir.', 'Servir dès que les œufs sont pris.'],
      ar: ['نقّي القمبري.', 'اعمل الصلصة: زيت وثوم وهريسة وطماطم وكروية وطماطم وفلفل؛ خلّيها 10 دقايق.', 'زيد القمبري 3 دقايق، ومن بعد فرّق العظم وغطّي.', 'قدّمها كي يطيب العظم.'],
    },
    nutrition: { kcal: 420, protein: 32, carbs: 30, fat: 19 },
  }),
  R({
    id: 'chakchouka', fr: 'Chakchouka', ar: 'شكشوكة', meal: ['dinner', 'lunch'], cuisine: 'tunisian',
    time: 30, difficulty: 1, emoji: '🥘', hue: 12,
    ing: [['tomate', 0.6], ['poivron', 0.4], ['piment', 0.1], ['oignon', 0.2], ['oeuf', 4], ['ail', 0.01], ['huile_olive', 0.06], ['harissa', 0.015], ['paprika', 0.004], ['pain', 2], ['sel', 0.005]],
    steps: {
      fr: ['Faire fondre l\'oignon émincé dans l\'huile d\'olive.', 'Ajouter poivrons et piments en lanières, puis ail, harissa et paprika.', 'Ajouter les tomates en dés et laisser compoter 15 min.', 'Casser les œufs dessus, couvrir et cuire 4 min. Servir avec du pain.'],
      ar: ['طيّب البصل المقصوص في زيت الزيتونة.', 'زيد الفلفل مقصوص طويل، ومن بعد الثوم والهريسة والفلفل الأحمر.', 'زيد الطماطم مقصوصة وخلّيها 15 دقيقة.', 'فرّق العظم فوقها، غطّي وخلّيها 4 دقايق. قدّمها بالخبز.'],
    },
    nutrition: { kcal: 330, protein: 12, carbs: 34, fat: 17 },
  }),
  R({
    id: 'lablabi', fr: 'Lablabi', ar: 'لبلابي', meal: ['dinner', 'breakfast'], cuisine: 'tunisian',
    time: 40, difficulty: 1, emoji: '🍜', hue: 40,
    ing: [['pois_chiches', 0.4], ['pain', 2], ['ail', 0.02], ['cumin', 0.008], ['harissa', 0.04], ['huile_olive', 0.06], ['citron', 0.15], ['oeuf', 4], ['thon', 0.16], ['capres', 0.02], ['sel', 0.008]],
    steps: {
      fr: ['Faire tremper les pois chiches une nuit puis les cuire 40 min avec ail et sel.', 'Émietter le pain rassis au fond des bols.', 'Verser pois chiches et bouillon, ajouter cumin, harissa, huile d\'olive et citron.', 'Garnir d\'un œuf poché ou mollet, de thon et de câpres.'],
      ar: ['نقّع الحمص الليل الكل، ومن بعد طيّبو 40 دقيقة بالثوم والملح.', 'فتّت الخبز البايت في القصاع.', 'صبّ الحمص والمرقة، زيد الكمون والهريسة وزيت الزيتونة والقارص.', 'زيّن بعظمة مسلوقة والتن والكبار.'],
    },
    nutrition: { kcal: 520, protein: 28, carbs: 62, fat: 18 },
  }),
  R({
    id: 'makrouna_poulet', fr: 'Makrouna bel salsa au poulet', ar: 'مقرونة بالصلصة والدجاج', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 40, difficulty: 1, emoji: '🍝', hue: 6,
    ing: [['pates', 0.5], ['poulet', 0.7], ['concentre_tomate', 0.08], ['harissa', 0.02], ['ail', 0.015], ['oignon', 0.1], ['huile', 0.06], ['tabel', 0.004], ['paprika', 0.004], ['sel', 0.008]],
    steps: {
      fr: ['Faire revenir le poulet et l\'oignon dans l\'huile.', 'Ajouter ail, concentré, harissa et épices ; mouiller d\'eau et mijoter 25 min.', 'Cuire les pâtes al dente dans l\'eau salée.', 'Mélanger les pâtes à la sauce et laisser mijoter 3 min avant de servir.'],
      ar: ['قلّي الدجاج والبصل في الزيت.', 'زيد الثوم والطماطم والهريسة والتوابل؛ زيد الماء وخلّيها 25 دقيقة.', 'اطيّب المقرونة في ماء وملح.', 'اخلط المقرونة مع الصلصة وخلّيها 3 دقايق وقدّمها.'],
    },
    nutrition: { kcal: 650, protein: 36, carbs: 80, fat: 19 },
  }),
  R({
    id: 'makrouna_thon', fr: 'Makrouna au thon', ar: 'مقرونة بالتن', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 25, difficulty: 1, emoji: '🍝', hue: 200,
    ing: [['pates', 0.5], ['thon', 0.32], ['concentre_tomate', 0.07], ['harissa', 0.02], ['ail', 0.012], ['huile_olive', 0.05], ['capres', 0.015], ['olives', 0.08], ['persil', 1], ['sel', 0.008]],
    steps: {
      fr: ['Préparer une sauce rapide : huile, ail, concentré, harissa et un verre d\'eau ; 10 min.', 'Cuire les pâtes al dente.', 'Ajouter thon, câpres et olives à la sauce.', 'Mélanger avec les pâtes et parsemer de persil.'],
      ar: ['اعمل صلصة سريعة: زيت وثوم وطماطم وهريسة وكاس ماء؛ 10 دقايق.', 'اطيّب المقرونة.', 'زيد التن والكبار والزيتون للصلصة.', 'اخلطها مع المقرونة ورشّ المعدنوس.'],
    },
    nutrition: { kcal: 590, protein: 30, carbs: 78, fat: 16 },
  }),
  R({
    id: 'rouz_jerbi', fr: 'Rouz jerbi', ar: 'رز جربي', meal: ['lunch'], cuisine: 'tunisian',
    time: 70, difficulty: 2, emoji: '🍚', hue: 90,
    ing: [['riz', 0.5], ['poulet', 0.6], ['pois_chiches', 0.08], ['carotte', 0.2], ['petits_pois', 0.2], ['persil', 1], ['menthe', 1], ['oignon', 0.15], ['concentre_tomate', 0.04], ['huile_olive', 0.06], ['curcuma', 0.004], ['tabel', 0.004], ['sel', 0.01]],
    steps: {
      fr: ['Couper le poulet en petits morceaux et le mariner avec épices, concentré, huile, oignon et herbes hachées.', 'Mélanger avec le riz rincé, les pois chiches trempés, carottes et petits pois.', 'Cuire à la vapeur dans le couscoussier 45–60 min en remuant de temps en temps.', 'Servir avec une salade.'],
      ar: ['قصّ الدجاج صغير وخلّيه في التوابل والطماطم والزيت والبصل والحشيش المقصوص.', 'اخلطو مع الروز المغسول والحمص المنقوع والسفنارية والجلبانة.', 'فوّرو في الكسكاس 45–60 دقيقة وحرّكو من وقت لوقت.', 'قدّمو مع سلاطة.'],
    },
    nutrition: { kcal: 610, protein: 32, carbs: 84, fat: 15 },
  }),
  R({
    id: 'kafteji', fr: 'Kafteji', ar: 'كفتاجي', meal: ['dinner'], cuisine: 'tunisian',
    time: 40, difficulty: 2, emoji: '🫑', hue: 28,
    ing: [['pomme_de_terre', 0.6], ['poivron', 0.3], ['courgette', 0.3], ['potiron', 0.2], ['tomate', 0.3], ['oeuf', 4], ['huile', 0.3], ['carvi', 0.003], ['harissa', 0.015], ['pain', 2], ['sel', 0.006]],
    steps: {
      fr: ['Frire séparément pommes de terre, poivrons, courgettes, potiron et tomates.', 'Frire les œufs.', 'Hacher grossièrement le tout ensemble avec carvi, harissa et sel.', 'Servir avec du pain, comme dans les gargotes tunisiennes.'],
      ar: ['اقلي البطاطا والفلفل والقرع والقرع الأحمر والطماطم كل وحدة وحدها.', 'اقلي العظم.', 'قطّع الكل مع بعضو بالكروية والهريسة والملح.', 'قدّمو بالخبز كيما في الكفتاجي متاع الحومة.'],
    },
    nutrition: { kcal: 560, protein: 14, carbs: 46, fat: 36 },
  }),
  R({
    id: 'tajine_tunisien', fr: 'Tajine tunisien au poulet & fromage', ar: 'طاجين تونسي بالدجاج والفرماج', meal: ['dinner', 'lunch'], cuisine: 'tunisian',
    time: 55, difficulty: 2, equipment: ['gas', 'oven'], emoji: '🧀', hue: 45,
    ing: [['oeuf', 8], ['escalope', 0.3], ['fromage_rape', 0.15], ['pomme_de_terre', 0.3], ['oignon', 0.1], ['persil', 1], ['pain_mie', 0.3], ['huile', 0.08], ['curcuma', 0.003], ['sel', 0.006], ['poivre', 0.002]],
    steps: {
      fr: ['Cuire le poulet en dés avec l\'oignon et le curcuma ; frire les pommes de terre en petits dés.', 'Battre les œufs avec le fromage, le persil et la mie de pain trempée.', 'Mélanger le tout, verser dans un moule huilé.', 'Cuire au four à 180 °C environ 30 min, jusqu\'à ce que le tajine soit doré.'],
      ar: ['طيّب الدجاج مقصوص مع البصل والكركم، واقلي البطاطا مقصوصة صغيرة.', 'اخفق العظم مع الفرماج والمعدنوس والخبز المنقوع.', 'اخلط الكل وصبّو في قالب مدهون.', 'طيّبو في الفور 180 درجة قريب 30 دقيقة حتى يحمار.'],
    },
    nutrition: { kcal: 520, protein: 34, carbs: 28, fat: 30 },
  }),
  R({
    id: 'brik_thon', fr: 'Brik à l\'œuf et au thon', ar: 'بريك بالعظم والتن', meal: ['dinner', 'snack'], cuisine: 'tunisian',
    time: 20, difficulty: 2, emoji: '🥟', hue: 38,
    ing: [['feuille_brick', 8], ['oeuf', 8], ['thon', 0.16], ['pomme_de_terre', 0.3], ['persil', 1], ['capres', 0.015], ['huile', 0.4], ['citron', 0.1], ['sel', 0.004]],
    steps: {
      fr: ['Cuire et écraser les pommes de terre, mélanger avec thon, persil et câpres.', 'Déposer la farce sur une feuille de brick, creuser un puits et casser un œuf.', 'Plier en triangle et frire 1–2 min de chaque côté.', 'Servir avec du citron.'],
      ar: ['طيّب البطاطا ورحيها، اخلطها مع التن والمعدنوس والكبار.', 'حطّ الحشو على الورقة، اعمل حفرة وفرّق عظمة.', 'اطويها مثلّث واقليها دقيقة ولا زوز على كل جنب.', 'قدّمها بالقارص.'],
    },
    nutrition: { kcal: 480, protein: 22, carbs: 30, fat: 30 },
  }),
  R({
    id: 'mloukhia', fr: 'Mloukhia au bœuf', ar: 'ملوخية باللحم', meal: ['lunch'], cuisine: 'tunisian',
    time: 180, difficulty: 3, emoji: '🫕', hue: 120,
    ing: [['mloukhia_poudre', 0.1], ['boeuf', 0.6], ['huile_olive', 0.25], ['ail', 0.02], ['tabel', 0.006], ['carvi', 0.004], ['concentre_tomate', 0.02], ['pain', 2], ['sel', 0.01]],
    steps: {
      fr: ['Délayer la mloukhia dans l\'huile d\'olive chaude, ajouter de l\'eau progressivement.', 'Cuire à feu doux 1 h en remuant.', 'Ajouter la viande en morceaux et les épices, poursuivre 1 h 30 à feu doux.', 'La sauce doit devenir très foncée, avec l\'huile en surface. Servir avec du pain.'],
      ar: ['حلّ الملوخية في زيت زيتونة سخون وزيد الماء بالشوية.', 'خلّيها على نار هادية ساعة وانت تحرّك.', 'زيد اللحم مقصوص والتوابل وخلّيها ساعة ونص.', 'لازمها تكحال والزيت يطلع فوق. قدّمها بالخبز.'],
    },
    nutrition: { kcal: 690, protein: 34, carbs: 30, fat: 48 },
  }),
  R({
    id: 'marka_jelbana', fr: 'Marka jelbana (ragoût de petits pois)', ar: 'مرقة جلبانة', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 50, difficulty: 1, emoji: '🫛', hue: 100,
    ing: [['petits_pois', 0.8], ['agneau', 0.4], ['pomme_de_terre', 0.3], ['carotte', 0.2], ['oignon', 0.12], ['concentre_tomate', 0.05], ['harissa', 0.01], ['huile', 0.06], ['tabel', 0.004], ['pain', 2], ['sel', 0.008]],
    steps: {
      fr: ['Faire revenir la viande et l\'oignon dans l\'huile.', 'Ajouter concentré, harissa et tabel, mouiller d\'eau ; cuire 25 min.', 'Ajouter petits pois, carottes et pommes de terre ; cuire 20 min.', 'Servir avec du pain.'],
      ar: ['قلّي اللحم والبصل في الزيت.', 'زيد الطماطم والهريسة والتابل وزيد الماء؛ خلّيها 25 دقيقة.', 'زيد الجلبانة والسفنارية والبطاطا؛ 20 دقيقة.', 'قدّمها بالخبز.'],
    },
    nutrition: { kcal: 540, protein: 27, carbs: 50, fat: 25 },
  }),
  R({
    id: 'kammounia', fr: 'Kammounia (bœuf au cumin)', ar: 'كمّونية', meal: ['lunch'], cuisine: 'tunisian',
    time: 70, difficulty: 2, emoji: '🥘', hue: 30,
    ing: [['boeuf', 0.6], ['cumin', 0.015], ['ail', 0.02], ['concentre_tomate', 0.05], ['harissa', 0.01], ['huile_olive', 0.06], ['persil', 1], ['pain', 2], ['sel', 0.008]],
    steps: {
      fr: ['Faire revenir la viande en dés dans l\'huile.', 'Ajouter ail, concentré, harissa et la moitié du cumin ; mouiller et mijoter 50 min.', 'Ajouter le reste du cumin en fin de cuisson et réduire la sauce.', 'Parsemer de persil et servir avec du pain.'],
      ar: ['قلّي اللحم مقصوص في الزيت.', 'زيد الثوم والطماطم والهريسة ونص الكمون؛ زيد الماء وخلّيها 50 دقيقة.', 'زيد باقي الكمون في الآخر وخلّي الصلصة تتقص.', 'رشّ المعدنوس وقدّمها بالخبز.'],
    },
    nutrition: { kcal: 470, protein: 34, carbs: 26, fat: 25 },
  }),
  R({
    id: 'chorba_frik', fr: 'Chorba frik', ar: 'شربة فريك', meal: ['dinner'], cuisine: 'tunisian',
    time: 50, difficulty: 1, emoji: '🍵', hue: 20,
    ing: [['frik', 0.2], ['poulet', 0.4], ['oignon', 0.1], ['concentre_tomate', 0.05], ['harissa', 0.01], ['pois_chiches', 0.06], ['persil', 1], ['menthe', 1], ['citron', 0.1], ['huile_olive', 0.05], ['tabel', 0.004], ['sel', 0.008]],
    steps: {
      fr: ['Faire revenir le poulet en petits morceaux et l\'oignon dans l\'huile.', 'Ajouter concentré, harissa, tabel et 1,5 L d\'eau ; porter à ébullition.', 'Verser le frik et les pois chiches ; cuire 30 min à feu doux.', 'Ajouter persil et menthe ; servir avec du citron.'],
      ar: ['قلّي الدجاج المقصوص صغير مع البصل.', 'زيد الطماطم والهريسة والتابل ولتر ونص ماء وخلّيه يغلي.', 'زيد الفريك والحمص وخلّيها 30 دقيقة على نار هادية.', 'زيد المعدنوس والنعناع وقدّمها بالقارص.'],
    },
    nutrition: { kcal: 380, protein: 24, carbs: 40, fat: 13 },
  }),
  R({
    id: 'loubia', fr: 'Loubia (haricots blancs en sauce)', ar: 'لوبيا', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 60, difficulty: 1, emoji: '🫘', hue: 16,
    ing: [['haricots_blancs', 0.4], ['oignon', 0.12], ['ail', 0.015], ['concentre_tomate', 0.06], ['harissa', 0.015], ['huile_olive', 0.06], ['cumin', 0.004], ['pain', 2], ['sel', 0.008]],
    steps: {
      fr: ['Faire tremper les haricots une nuit.', 'Faire revenir oignon et ail dans l\'huile, ajouter concentré, harissa et cumin.', 'Ajouter les haricots égouttés et couvrir d\'eau ; cuire 45–50 min.', 'Servir avec du pain.'],
      ar: ['نقّع اللوبيا الليل الكل.', 'قلّي البصل والثوم، زيد الطماطم والهريسة والكمون.', 'زيد اللوبيا وغطّيها بالماء؛ خلّيها 45–50 دقيقة.', 'قدّمها بالخبز.'],
    },
    nutrition: { kcal: 430, protein: 19, carbs: 62, fat: 13 },
  }),
  R({
    id: 'poisson_grille', fr: 'Poisson grillé & salade méchouia', ar: 'حوت مشوي وسلاطة مشوية', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 40, difficulty: 2, emoji: '🐟', hue: 195,
    ing: [['poisson', 1], ['poivron', 0.4], ['tomate', 0.3], ['piment', 0.1], ['ail', 0.01], ['citron', 0.2], ['huile_olive', 0.06], ['carvi', 0.003], ['sel', 0.008]],
    steps: {
      fr: ['Écailler et vider le poisson ; saler et arroser de citron.', 'Griller poivrons, tomates et piments, les peler et les hacher avec ail, carvi, sel et huile d\'olive (méchouia).', 'Griller le poisson 6–8 min de chaque côté.', 'Servir avec la méchouia et du citron.'],
      ar: ['نظّف الحوت، زيد الملح والقارص.', 'اشوي الفلفل والطماطم، قشّرهم وقطّعهم مع الثوم والكروية والملح وزيت الزيتونة.', 'اشوي الحوت 6–8 دقايق على كل جنب.', 'قدّمو مع المشوية والقارص.'],
    },
    nutrition: { kcal: 420, protein: 42, carbs: 12, fat: 22 },
  }),
  R({
    id: 'sardines_grillees', fr: 'Sardines grillées & salade tunisienne', ar: 'سردينة مشوية وسلاطة تونسية', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 30, difficulty: 1, emoji: '🐟', hue: 210,
    ing: [['sardine', 1], ['tomate', 0.3], ['concombre', 0.3], ['oignon', 0.08], ['piment', 0.05], ['citron', 0.15], ['huile_olive', 0.05], ['menthe', 1], ['pain', 2], ['sel', 0.008]],
    steps: {
      fr: ['Vider les sardines, les saler.', 'Couper tomates, concombre, oignon et piment en petits dés ; assaisonner d\'huile, citron, sel et menthe.', 'Griller les sardines 3 min de chaque côté.', 'Servir avec la salade et du pain.'],
      ar: ['نظّف السردينة وزيد الملح.', 'قصّ الطماطم والفقوس والبصل والفلفل صغير؛ زيد الزيت والقارص والملح والنعناع.', 'اشوي السردينة 3 دقايق على كل جنب.', 'قدّمها مع السلاطة والخبز.'],
    },
    nutrition: { kcal: 430, protein: 36, carbs: 30, fat: 19 },
  }),
  R({
    id: 'kosksi_hout', fr: 'Couscous au poisson', ar: 'كسكسي بالحوت', meal: ['lunch'], cuisine: 'tunisian',
    time: 70, difficulty: 3, emoji: '🐠', hue: 190,
    ing: [['semoule', 0.6], ['poisson', 1], ['pomme_de_terre', 0.3], ['potiron', 0.3], ['piment', 0.15], ['oignon', 0.12], ['concentre_tomate', 0.07], ['harissa', 0.02], ['ail', 0.015], ['huile_olive', 0.08], ['carvi', 0.004], ['sel', 0.01]],
    steps: {
      fr: ['Préparer une sauce rouge : huile, oignon, ail, concentré, harissa, carvi, eau ; 20 min.', 'Cuire la semoule à la vapeur deux fois au-dessus de la sauce.', 'Ajouter les légumes, puis le poisson en tranches les 12 dernières minutes.', 'Arroser la semoule de sauce et disposer poisson et légumes.'],
      ar: ['اعمل مرقة حمراء: زيت وبصل وثوم وطماطم وهريسة وكروية وماء؛ 20 دقيقة.', 'فوّر الكسكسي مرتين فوق المرقة.', 'زيد الخضرة، والحوت في آخر 12 دقيقة.', 'سقّي الكسكسي وحطّ الحوت والخضرة فوقو.'],
    },
    nutrition: { kcal: 700, protein: 44, carbs: 86, fat: 18 },
  }),
  R({
    id: 'salade_mechouia_thon', fr: 'Salade méchouia au thon et œuf', ar: 'سلاطة مشوية بالتن والعظم', meal: ['dinner', 'lunch'], cuisine: 'tunisian',
    time: 35, difficulty: 1, emoji: '🥗', hue: 70,
    ing: [['poivron', 0.5], ['tomate', 0.4], ['piment', 0.1], ['ail', 0.01], ['oeuf', 4], ['thon', 0.16], ['olives', 0.08], ['huile_olive', 0.06], ['carvi', 0.003], ['pain', 2], ['sel', 0.006]],
    steps: {
      fr: ['Griller poivrons, tomates et piments sur le feu ou au four, puis les peler.', 'Les hacher finement avec ail, carvi, sel et huile d\'olive.', 'Cuire les œufs durs 10 min.', 'Garnir de thon, olives et œufs coupés. Servir avec du pain.'],
      ar: ['اشوي الفلفل والطماطم على النار ولا في الفور وقشّرهم.', 'قطّعهم رقيق مع الثوم والكروية والملح وزيت الزيتونة.', 'اسلق العظم 10 دقايق.', 'زيّن بالتن والزيتون والعظم. قدّمها بالخبز.'],
    },
    nutrition: { kcal: 360, protein: 20, carbs: 28, fat: 19 },
  }),
  R({
    id: 'lentilles_tunisiennes', fr: 'Lentilles à la tunisienne', ar: 'عدس بالطريقة التونسية', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 40, difficulty: 1, emoji: '🍛', hue: 26,
    ing: [['lentilles', 0.4], ['oignon', 0.1], ['ail', 0.012], ['carotte', 0.2], ['concentre_tomate', 0.05], ['harissa', 0.01], ['huile_olive', 0.05], ['cumin', 0.004], ['pain', 2], ['sel', 0.008]],
    steps: {
      fr: ['Rincer les lentilles.', 'Faire revenir oignon, ail et carottes dans l\'huile ; ajouter concentré, harissa et cumin.', 'Ajouter les lentilles et 1 L d\'eau ; cuire 30 min.', 'Servir avec du pain et un filet d\'huile d\'olive.'],
      ar: ['اغسل العدس.', 'قلّي البصل والثوم والسفنارية، زيد الطماطم والهريسة والكمون.', 'زيد العدس ولتر ماء؛ خلّيه 30 دقيقة.', 'قدّمو بالخبز وشوية زيت زيتونة.'],
    },
    nutrition: { kcal: 410, protein: 21, carbs: 62, fat: 9 },
  }),

  // ───────────── Méditerranéen / international ─────────────
  R({
    id: 'pizza_maison', fr: 'Pizza maison thon-olives', ar: 'بيتزا دار بالتن والزيتون', meal: ['dinner'], cuisine: 'international',
    time: 90, difficulty: 2, equipment: ['oven'], emoji: '🍕', hue: 10,
    ing: [['farine', 0.5], ['levure', 1], ['sauce_tomate', 0.4], ['mozzarella', 0.25], ['thon', 0.16], ['olives', 0.08], ['poivron', 0.15], ['huile_olive', 0.04], ['sel', 0.008]],
    steps: {
      fr: ['Pétrir farine, levure, sel, huile et 30 cl d\'eau tiède ; laisser lever 1 h.', 'Étaler la pâte sur une plaque huilée.', 'Garnir de sauce tomate, mozzarella, thon, poivrons et olives.', 'Cuire 15–20 min à 230 °C.'],
      ar: ['اعجن الفارينة والخميرة والملح والزيت و30 سنتيلتر ماء دافي؛ خلّيها ترتاح ساعة.', 'افرد العجينة في صحن مدهون.', 'حطّ الصلصة والموزاريلا والتن والفلفل والزيتون.', 'طيّبها 15–20 دقيقة في 230 درجة.'],
    },
    nutrition: { kcal: 640, protein: 30, carbs: 88, fat: 18 },
  }),
  R({
    id: 'pates_bolognaise', fr: 'Pâtes à la bolognaise', ar: 'مقرونة بولونيز', meal: ['lunch', 'dinner'], cuisine: 'international',
    time: 35, difficulty: 1, emoji: '🍝', hue: 4,
    ing: [['pates', 0.5], ['viande_hachee', 0.4], ['sauce_tomate', 0.4], ['oignon', 0.1], ['carotte', 0.1], ['ail', 0.01], ['huile_olive', 0.04], ['fromage_rape', 0.06], ['sel', 0.008], ['poivre', 0.002]],
    steps: {
      fr: ['Faire revenir oignon, carotte et ail hachés dans l\'huile.', 'Ajouter la viande hachée et la faire dorer.', 'Ajouter la sauce tomate, saler, poivrer et mijoter 20 min.', 'Servir sur les pâtes avec du fromage râpé.'],
      ar: ['قلّي البصل والسفنارية والثوم مرحيين في الزيت.', 'زيد اللحم المرحي وحمّرو.', 'زيد الصلصة والملح والفلفل وخلّيها 20 دقيقة.', 'قدّمها على المقرونة بالفرماج المرحي.'],
    },
    nutrition: { kcal: 680, protein: 34, carbs: 82, fat: 22 },
  }),
  R({
    id: 'poulet_roti', fr: 'Poulet rôti & pommes de terre au four', ar: 'دجاج في الفور بالبطاطا', meal: ['lunch', 'dinner'], cuisine: 'mediterranean',
    time: 70, difficulty: 1, equipment: ['oven'], emoji: '🍗', hue: 34,
    ing: [['poulet', 1.2], ['pomme_de_terre', 0.8], ['citron', 0.1], ['ail', 0.02], ['huile_olive', 0.06], ['paprika', 0.005], ['curcuma', 0.003], ['sel', 0.01], ['poivre', 0.002]],
    steps: {
      fr: ['Mariner le poulet avec huile, ail, citron, paprika, curcuma, sel et poivre.', 'Disposer dans un plat avec les pommes de terre en quartiers.', 'Cuire 55–60 min à 200 °C en arrosant à mi-cuisson.', 'Servir avec une salade verte.'],
      ar: ['خلّي الدجاج في الزيت والثوم والقارص والفلفل الأحمر والكركم والملح والفلفل.', 'حطّو في صحن مع البطاطا مقصوصة.', 'طيّبو 55–60 دقيقة في 200 درجة وسقّيه في النص.', 'قدّمو مع سلاطة خضراء.'],
    },
    nutrition: { kcal: 640, protein: 46, carbs: 38, fat: 32 },
  }),
  R({
    id: 'poulet_airfryer', fr: 'Escalopes croustillantes (air fryer)', ar: 'إسكالوب مقرمش في الإير فراير', meal: ['dinner', 'lunch'], cuisine: 'international',
    time: 25, difficulty: 1, equipment: ['airfryer'], emoji: '🍗', hue: 42,
    ing: [['escalope', 0.6], ['oeuf', 2], ['farine', 0.08], ['pain_mie', 0.3], ['pomme_de_terre', 0.6], ['huile', 0.02], ['paprika', 0.004], ['laitue', 1], ['sel', 0.008]],
    steps: {
      fr: ['Mixer le pain de mie séché en chapelure avec le paprika.', 'Passer les escalopes dans la farine, l\'œuf battu puis la chapelure.', 'Cuire 12 min à 200 °C à l\'air fryer en retournant à mi-cuisson ; cuire les frites 18 min.', 'Servir avec la laitue.'],
      ar: ['رحّي الخبز اليابس مع الفلفل الأحمر.', 'عدّي الإسكالوب في الفارينة والعظم ومن بعد الخبز المرحي.', 'طيّبو 12 دقيقة في 200 درجة في الإير فراير، والبطاطا 18 دقيقة.', 'قدّمو مع السلاطة.'],
    },
    nutrition: { kcal: 560, protein: 40, carbs: 58, fat: 16 },
  }),
  R({
    id: 'riz_poulet_curry', fr: 'Riz au poulet & curcuma', ar: 'روز بالدجاج والكركم', meal: ['lunch', 'dinner'], cuisine: 'international',
    time: 35, difficulty: 1, emoji: '🍛', hue: 50,
    ing: [['riz', 0.4], ['escalope', 0.5], ['oignon', 0.1], ['poivron', 0.15], ['curcuma', 0.005], ['paprika', 0.003], ['huile', 0.04], ['yaourt', 2], ['sel', 0.008]],
    steps: {
      fr: ['Cuire le riz.', 'Faire dorer le poulet en dés avec l\'oignon et le poivron.', 'Ajouter curcuma, paprika et le yaourt ; mijoter 8 min.', 'Servir sur le riz.'],
      ar: ['طيّب الروز.', 'حمّر الدجاج مقصوص مع البصل والفلفل.', 'زيد الكركم والفلفل الأحمر والياغورت؛ 8 دقايق.', 'قدّمو فوق الروز.'],
    },
    nutrition: { kcal: 560, protein: 36, carbs: 74, fat: 12 },
  }),
  R({
    id: 'gratin_pates', fr: 'Gratin de pâtes (makrouna fel four)', ar: 'مقرونة في الفور', meal: ['lunch', 'dinner'], cuisine: 'tunisian',
    time: 50, difficulty: 2, equipment: ['gas', 'oven'], emoji: '🧀', hue: 44,
    ing: [['pates', 0.5], ['escalope', 0.3], ['oeuf', 4], ['lait', 0.3], ['fromage_rape', 0.15], ['beurre', 0.03], ['curcuma', 0.003], ['sel', 0.008], ['poivre', 0.002]],
    steps: {
      fr: ['Cuire les pâtes al dente ; cuire le poulet en dés au curcuma.', 'Battre œufs, lait, la moitié du fromage, sel et poivre.', 'Mélanger avec pâtes et poulet, verser dans un plat beurré, couvrir de fromage.', 'Gratiner 25 min à 190 °C.'],
      ar: ['اطيّب المقرونة، وطيّب الدجاج مقصوص بالكركم.', 'اخفق العظم والحليب ونص الفرماج والملح والفلفل.', 'اخلط مع المقرونة والدجاج، حطّ في صحن مدهون بالزبدة وغطّي بالفرماج.', 'خلّيه 25 دقيقة في 190 درجة.'],
    },
    nutrition: { kcal: 690, protein: 38, carbs: 72, fat: 26 },
  }),
  R({
    id: 'soupe_legumes', fr: 'Velouté de légumes', ar: 'حسوة خضرة', meal: ['dinner'], cuisine: 'mediterranean',
    time: 35, difficulty: 1, equipment: ['gas', 'blender'], emoji: '🥕', hue: 30,
    ing: [['carotte', 0.4], ['courgette', 0.4], ['pomme_de_terre', 0.3], ['oignon', 0.1], ['fromage_portion', 4], ['huile_olive', 0.03], ['pain', 1], ['sel', 0.008], ['poivre', 0.002]],
    steps: {
      fr: ['Faire revenir l\'oignon dans l\'huile.', 'Ajouter les légumes en morceaux et 1,2 L d\'eau ; cuire 25 min.', 'Mixer avec les portions de fromage.', 'Rectifier l\'assaisonnement et servir avec du pain grillé.'],
      ar: ['قلّي البصل في الزيت.', 'زيد الخضرة مقصوصة ولتر و200 ماء؛ خلّيها 25 دقيقة.', 'رحّيها في الخلاط مع الفرماج.', 'زيد الملح والفلفل وقدّمها بالخبز المحمّص.'],
    },
    nutrition: { kcal: 260, protein: 8, carbs: 36, fat: 10 },
  }),
  R({
    id: 'salade_nicoise', fr: 'Salade composée au thon', ar: 'سلاطة مخلوطة بالتن', meal: ['dinner', 'lunch'], cuisine: 'mediterranean',
    time: 20, difficulty: 1, emoji: '🥗', hue: 110,
    ing: [['laitue', 1], ['tomate', 0.3], ['concombre', 0.2], ['pomme_de_terre', 0.3], ['oeuf', 4], ['thon', 0.16], ['olives', 0.08], ['huile_olive', 0.05], ['citron', 0.1], ['pain', 1], ['sel', 0.005]],
    steps: {
      fr: ['Cuire pommes de terre et œufs durs.', 'Laver et couper laitue, tomates et concombre.', 'Assembler avec thon, olives, œufs et pommes de terre.', 'Assaisonner d\'huile d\'olive, citron et sel.'],
      ar: ['اسلق البطاطا والعظم.', 'اغسل وقصّ السلاطة والطماطم والفقوس.', 'اخلطهم مع التن والزيتون والعظم والبطاطا.', 'زيد زيت الزيتونة والقارص والملح.'],
    },
    nutrition: { kcal: 380, protein: 20, carbs: 30, fat: 20 },
  }),
  R({
    id: 'burger_maison', fr: 'Burger maison & frites au four', ar: 'برڨر دار وبطاطا في الفور', meal: ['dinner'], cuisine: 'international',
    time: 40, difficulty: 1, equipment: ['gas', 'oven'], emoji: '🍔', hue: 24,
    ing: [['viande_hachee', 0.5], ['pain_mie', 0.4], ['tomate', 0.2], ['laitue', 1], ['oignon', 0.08], ['fromage_portion', 4], ['pomme_de_terre', 0.8], ['huile', 0.04], ['sel', 0.008], ['poivre', 0.002]],
    steps: {
      fr: ['Couper les pommes de terre en bâtonnets, huiler et cuire 30 min au four à 220 °C.', 'Former 4 steaks, saler, poivrer et les cuire à la poêle.', 'Faire fondre le fromage sur les steaks.', 'Monter les burgers avec laitue, tomate et oignon.'],
      ar: ['قصّ البطاطا طويلة، زيد الزيت وحطّها 30 دقيقة في الفور 220 درجة.', 'اعمل 4 ستيك، زيد الملح والفلفل واطيّبهم في المقلة.', 'ذوّب الفرماج فوق الستيك.', 'ركّب البرڨر بالسلاطة والطماطم والبصل.'],
    },
    nutrition: { kcal: 720, protein: 34, carbs: 70, fat: 33 },
  }),

  // ───────────── En-cas ─────────────
  R({
    id: 'fruits_saison', fr: 'Fruits de saison', ar: 'غلّة الموسم', meal: ['snack'], cuisine: 'mediterranean',
    time: 2, difficulty: 1, equipment: [], emoji: '🍊', hue: 30,
    ing: [['orange', 0.6], ['banane', 0.4]],
    steps: { fr: ['Laver, éplucher et partager les fruits.'], ar: ['اغسل وقشّر الغلّة وقسّمها.'] },
    nutrition: { kcal: 120, protein: 2, carbs: 28, fat: 0 },
  }),
  R({
    id: 'dattes_lben', fr: 'Dattes & lben', ar: 'تمر ولبن', meal: ['snack'], cuisine: 'tunisian',
    time: 2, difficulty: 1, equipment: [], emoji: '🌴', hue: 28,
    ing: [['dattes', 0.16], ['lben', 0.8]],
    steps: { fr: ['Servir les dattes avec un verre de lben bien frais.'], ar: ['قدّم التمر مع كاس لبن بارد.'] },
    nutrition: { kcal: 210, protein: 7, carbs: 38, fat: 3 },
  }),
  R({
    id: 'mix_amandes', fr: 'Poignée d\'amandes & cacahuètes', ar: 'لوز وكاكاوية', meal: ['snack'], cuisine: 'mediterranean',
    time: 1, difficulty: 1, equipment: [], emoji: '🥜', hue: 35,
    ing: [['amandes', 0.06], ['cacahuetes', 0.06]],
    steps: { fr: ['Répartir en petites portions.'], ar: ['قسّمهم في صحون صغار.'] },
    nutrition: { kcal: 180, protein: 7, carbs: 6, fat: 15 },
  }),
];




export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
