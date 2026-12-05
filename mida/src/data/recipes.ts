import type { Recipe } from '@/lib/types';

type R = Omit<Recipe, 'ingredients' | 'image'> & { ing: Record<string, number> };

const raw: R[] = [
  // ───────────────────────── Tunisian ─────────────────────────
  {
    id: 'couscous-agneau',
    name: { fr: "Couscous à l'agneau et aux légumes", ar: 'كسكسي بالعلوش والخضرة' },
    description: { fr: 'Le plat du dimanche : semoule vapeur, agneau et légumes de saison.', ar: 'ماكلة نهار الأحد: كسكسي مفوّر، لحم علوش وخضرة الموسم.' },
    meals: ['lunch'], tags: ['tunisian', 'family'], time: 120, servings: 6,
    ing: { couscous: 750, lamb: 700, onion: 150, tomato_paste: 70, potato: 500, carrot: 300, zucchini: 300, pumpkin: 300, chickpea: 100, pepper: 150, olive_oil: 80, harissa: 25, tabel: 5, caraway: 3, salt: 12 },
    steps: {
      fr: ["Faire tremper les pois chiches la veille.", "Faire revenir l'agneau et l'oignon dans l'huile, ajouter concentré, harissa, tabel et carvi, puis 2 L d'eau.", "Ajouter pois chiches, carottes et pommes de terre ; cuire 45 min. Ajouter courgettes, potiron et piments 20 min avant la fin.", "Huiler la semoule et la cuire 3 fois à la vapeur au-dessus de la sauce (couscoussier), en l'aérant entre chaque cuisson.", "Arroser la semoule de sauce, disposer viande et légumes et servir chaud."],
      ar: ['نقّع الحمص من الليلة اللي قبل.', 'قلّي العلوش مع البصل في الزيت، زيد الطماطم والهريسة والتابل والكروية وبعد زيد 2 لتر ماء.', 'زيد الحمص والسفنارية والبطاطا وخليهم 45 دقيقة. القرع والقرع الأحمر والفلفل زيدهم 20 دقيقة قبل ما تكمّل.', 'دهّن الكسكسي بالزيت وفوّرو 3 مرات فوق المرقة في الكسكاس، وفركو بين كل مرة.', 'رشّ الكسكسي بالمرقة، حطّ اللحم والخضرة فوقو وقدّمو سخون.'],
    },
  },
  {
    id: 'couscous-poisson',
    name: { fr: 'Couscous au poisson', ar: 'كسكسي بالحوت' },
    description: { fr: 'Spécialité côtière, sauce bien relevée et poisson tendre.', ar: 'كسكسي البحر، مرقة حارّة وحوت طري.' },
    meals: ['lunch'], tags: ['tunisian', 'family'], time: 90, servings: 6,
    ing: { couscous: 750, fish: 1000, onion: 150, tomato_paste: 80, potato: 500, pumpkin: 300, pepper: 200, garlic: 20, olive_oil: 80, harissa: 30, cumin: 5, caraway: 3, salt: 12 },
    steps: {
      fr: ["Nettoyer et saler le poisson, le mariner avec ail, cumin et un peu d'huile.", "Préparer la sauce : oignon, concentré, harissa, carvi dans l'huile, puis 1,5 L d'eau.", "Cuire pommes de terre et potiron 25 min, ajouter les piments, puis pocher le poisson 15 min.", "Cuire la semoule à la vapeur, l'arroser de sauce et servir avec le poisson."],
      ar: ['نظّف الحوت ومْلّحو وخليه يتشرّب بالثوم والكمون وشوية زيت.', 'حضّر المرقة: بصل وطماطم وهريسة وكروية في الزيت وبعد 1.5 لتر ماء.', 'طيّب البطاطا والقرع 25 دقيقة، زيد الفلفل وبعد حطّ الحوت 15 دقيقة.', 'فوّر الكسكسي، رشّو بالمرقة وقدّمو بالحوت.'],
    },
  },
  {
    id: 'ojja-merguez',
    name: { fr: 'Ojja aux merguez', ar: 'عجّة بالمرقاز' },
    description: { fr: 'Œufs pochés dans une sauce tomate-piment épicée, avec merguez.', ar: 'عضم في صلصة طماطم وفلفل حارّة بالمرقاز.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'quick'], time: 30, servings: 4,
    ing: { egg: 6, merguez: 300, tomato: 400, pepper: 200, garlic: 15, harissa: 15, tomato_paste: 30, olive_oil: 30, caraway: 3, salt: 5 },
    steps: {
      fr: ["Dorer les merguez coupées dans l'huile, réserver.", "Faire revenir ail, harissa, concentré et carvi, ajouter tomates et piments en dés ; cuire 12 min.", "Remettre les merguez, casser les œufs dans la sauce, couvrir 4 à 5 min.", "Servir aussitôt avec du pain."],
      ar: ['حمّر المرقاز مقصوص في الزيت ونحّيه.', 'قلّي الثوم والهريسة والطماطم المركزة والكروية، زيد الطماطم والفلفل مقصوصين وخليهم 12 دقيقة.', 'رجّع المرقاز، اكسر العضم في الصلصة وغطّي 4 ولا 5 دقايق.', 'قدّمها طول بالخبز.'],
    },
  },
  {
    id: 'lablabi',
    name: { fr: 'Lablabi', ar: 'لبلابي' },
    description: { fr: 'Soupe de pois chiches sur pain rassis, cumin, harissa et œuf.', ar: 'حمص مسلوق على خبز يابس بالكمون والهريسة والعضم.' },
    meals: ['breakfast', 'dinner'], tags: ['tunisian', 'budget', 'soup'], time: 40, servings: 4,
    ing: { chickpea: 400, bread: 250, garlic: 20, cumin: 8, harissa: 30, olive_oil: 40, lemon: 100, egg: 4, tuna: 160, capers: 20, salt: 8 },
    steps: {
      fr: ["Tremper les pois chiches 12 h puis les cuire 30 à 40 min avec ail et sel.", "Émietter le pain dans les bols.", "Verser pois chiches et bouillon chaud, ajouter cumin, harissa, huile d'olive et citron.", "Garnir d'un œuf poché ou mollet, de thon et de câpres."],
      ar: ['نقّع الحمص 12 ساعة وبعد اسلقو 30 ولا 40 دقيقة بالثوم والملح.', 'فتّت الخبز في الزلايف.', 'صبّ الحمص والمرقة سخونة، زيد الكمون والهريسة وزيت الزيتونة والقارص.', 'زيّن بعضمة مسلوقة شوية، تن وكبّار.'],
    },
  },
  {
    id: 'kafteji',
    name: { fr: 'Kafteji', ar: 'كفتاجي' },
    description: { fr: 'Légumes frits hachés avec œufs, harissa et tabel.', ar: 'خضرة مقلية مقطّعة بالعضم والهريسة والتابل.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian'], time: 45, servings: 4,
    ing: { potato: 400, pepper: 300, pumpkin: 300, tomato: 300, egg: 4, garlic: 10, harissa: 15, oil: 120, tabel: 4, salt: 6 },
    steps: {
      fr: ["Frire séparément pommes de terre, potiron, piments et tomates.", "Frire les œufs bien cuits.", "Hacher grossièrement tous les légumes et les œufs ensemble avec ail, harissa et tabel.", "Rectifier le sel et servir avec du pain."],
      ar: ['اقلي البطاطا والقرع الأحمر والفلفل والطماطم كل وحدة وحدها.', 'اقلي العضم مليح.', 'قطّع الخضرة والعضم مع بعضهم بالثوم والهريسة والتابل.', 'ذوّق الملح وقدّمو بالخبز.'],
    },
  },
  {
    id: 'chakchouka',
    name: { fr: 'Chakchouka', ar: 'شكشوكة' },
    description: { fr: 'Poivrons et tomates mijotés, œufs pochés. Végétarien.', ar: 'فلفل وطماطم مطيّبين بالعضم. بلاش لحم.' },
    meals: ['breakfast', 'lunch', 'dinner'], tags: ['tunisian', 'quick', 'budget', 'healthy'], time: 30, servings: 4,
    ing: { tomato: 600, pepper: 400, onion: 150, garlic: 10, egg: 4, olive_oil: 40, harissa: 10, tabel: 3, salt: 5 },
    steps: {
      fr: ["Faire revenir l'oignon émincé dans l'huile d'olive.", "Ajouter piments en lanières, ail, harissa et tabel ; cuire 5 min.", "Ajouter les tomates en dés et mijoter 15 min.", "Casser les œufs dessus, couvrir jusqu'à ce que le blanc prenne."],
      ar: ['قلّي البصل مقصوص في زيت الزيتونة.', 'زيد الفلفل مقصوص والثوم والهريسة والتابل وخليهم 5 دقايق.', 'زيد الطماطم مقطّعة وخليها 15 دقيقة على نار هادية.', 'اكسر العضم فوقها وغطّي حتى يجمد البياض.'],
    },
  },
  {
    id: 'makrouna',
    name: { fr: 'Makrouna au poulet (sauce rouge)', ar: 'مقرونة بالدجاج (صلصة حمراء)' },
    description: { fr: 'Les pâtes tunisiennes en sauce tomate harissa, poulet fondant.', ar: 'المقرونة التونسية في صلصة طماطم وهريسة بالدجاج.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'family', 'budget'], time: 45, servings: 4,
    ing: { pasta: 500, chicken: 600, tomato_paste: 70, onion: 100, garlic: 15, harissa: 20, olive_oil: 40, paprika: 5, caraway: 3, salt: 8 },
    steps: {
      fr: ["Faire revenir le poulet et l'oignon dans l'huile.", "Ajouter ail, concentré, harissa, paprika et carvi ; mouiller avec 1 L d'eau et cuire 25 min.", "Ajouter les pâtes dans la sauce avec un peu d'eau et cuire jusqu'à absorption.", "Servir bien chaud."],
      ar: ['قلّي الدجاج والبصل في الزيت.', 'زيد الثوم والطماطم والهريسة والفلفل الأحمر والكروية، زيد 1 لتر ماء وخليها 25 دقيقة.', 'زيد المقرونة في الصلصة بشوية ماء وخليها حتى تشرب.', 'قدّمها سخونة.'],
    },
  },
  {
    id: 'rouz-jerbi',
    name: { fr: 'Rouz jerbi', ar: 'روز جربي' },
    description: { fr: 'Riz de Djerba cuit à la vapeur avec poulet, légumes et persil.', ar: 'روز جربي مفوّر بالدجاج والخضرة والمعدنوس.' },
    meals: ['lunch'], tags: ['tunisian', 'family'], time: 75, servings: 4,
    ing: { rice: 400, chicken: 500, parsley: 100, chickpea: 80, carrot: 150, onion: 100, tomato_paste: 40, olive_oil: 50, peas: 150, tabel: 4, paprika: 4, black_pepper: 2, salt: 8 },
    steps: {
      fr: ["Tremper riz et pois chiches (pois chiches la veille).", "Couper poulet, carottes et oignon en petits morceaux, hacher le persil.", "Mélanger tous les ingrédients avec l'huile, le concentré et les épices.", "Cuire à la vapeur dans le couscoussier 50 à 60 min en remuant à mi-cuisson."],
      ar: ['نقّع الروز والحمص (الحمص من الليلة اللي قبل).', 'قطّع الدجاج والسفنارية والبصل صغار وقطّع المعدنوس.', 'خلّط كل شي بالزيت والطماطم والتوابل.', 'فوّرو في الكسكاس 50 ولا 60 دقيقة وقلّبو في النص.'],
    },
  },
  {
    id: 'slata-mechouia',
    name: { fr: 'Slata mechouia', ar: 'سلاطة مشوية' },
    description: { fr: 'Poivrons et tomates grillés, écrasés à l’ail, thon et œuf.', ar: 'فلفل وطماطم مشويين مدقوقين بالثوم، بالتن والعضم.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'healthy', 'weightloss'], time: 40, servings: 4,
    ing: { pepper: 500, tomato: 400, onion: 80, garlic: 10, olive_oil: 40, caraway: 3, tuna: 160, egg: 2, olives: 50, salt: 5 },
    steps: {
      fr: ["Griller piments, tomates et oignon au four ou sur la flamme.", "Les peler puis les hacher finement avec l'ail et le carvi.", "Assaisonner avec huile d'olive et sel.", "Garnir de thon, œufs durs et olives."],
      ar: ['اشوي الفلفل والطماطم والبصل في الفرن ولا على النار.', 'قشّرهم وقطّعهم صغار بالثوم والكروية.', 'زيد زيت الزيتونة والملح.', 'زيّن بالتن والعضم المسلوق والزيتون.'],
    },
  },
  {
    id: 'tajine-tunisien',
    name: { fr: 'Tajine tunisien au poulet', ar: 'طاجين تونسي بالدجاج' },
    description: { fr: 'Gratin d’œufs au poulet, fromage et persil, coupé en carrés.', ar: 'طاجين عضم بالدجاج والفرماج والمعدنوس.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'family', 'bodybuilding'], time: 60, servings: 6,
    ing: { egg: 8, chicken_breast: 300, potato: 200, cheese: 150, parsley: 50, onion: 100, olive_oil: 30, black_pepper: 2, salt: 6 },
    steps: {
      fr: ["Cuire le poulet en dés avec l'oignon dans l'huile, saler et poivrer.", "Frire ou cuire les pommes de terre en petits dés.", "Battre les œufs avec fromage et persil, ajouter poulet et pommes de terre.", "Verser dans un plat huilé et cuire 30 min à 180 °C. Couper en carrés."],
      ar: ['طيّب الدجاج مقطّع مع البصل في الزيت بالملح والفلفل الأكحل.', 'اقلي ولا طيّب البطاطا مقطّعة صغار.', 'اخفق العضم بالفرماج والمعدنوس وزيد الدجاج والبطاطا.', 'صبّ في طاجين مدهون وخليه 30 دقيقة في 180 درجة. قصّو مربّعات.'],
    },
  },
  {
    id: 'mloukhiya',
    name: { fr: 'Mloukhiya', ar: 'ملوخية' },
    description: { fr: 'Sauce verte de corète mijotée longuement avec du bœuf.', ar: 'مرقة ملوخية خضراء مطيّبة على مهلها باللحم.' },
    meals: ['lunch'], tags: ['tunisian', 'family'], time: 180, servings: 6,
    ing: { mloukhiya: 100, beef: 700, olive_oil: 150, garlic: 15, tabel: 5, caraway: 5, salt: 10 },
    steps: {
      fr: ["Délayer la poudre de mloukhiya dans l'huile d'olive.", "Ajouter 2 L d'eau chaude et cuire à feu doux en remuant souvent.", "Ajouter la viande en morceaux, ail, tabel et carvi.", "Mijoter 2 h 30 à 3 h jusqu'à ce que l'huile remonte. Servir avec du pain."],
      ar: ['خلّط الملوخية مع زيت الزيتونة.', 'زيد 2 لتر ماء سخون وخليها على نار هادية وقلّب ديما.', 'زيد اللحم مقطّع والثوم والتابل والكروية.', 'خليها ساعتين ونص ولا 3 سوايع حتى يطلع الزيت الفوق. تتاكل بالخبز.'],
    },
  },
  {
    id: 'chorba-frik',
    name: { fr: 'Chorba frik', ar: 'شربة فريك' },
    description: { fr: 'La soupe traditionnelle au blé vert concassé et à l’agneau.', ar: 'الشربة التقليدية بالفريك ولحم العلوش.' },
    meals: ['dinner'], tags: ['tunisian', 'soup', 'family'], time: 60, servings: 4,
    ing: { frik: 150, lamb: 300, onion: 100, tomato_paste: 50, chickpea: 60, parsley: 30, olive_oil: 40, lemon: 50, paprika: 4, salt: 8 },
    steps: {
      fr: ["Faire revenir l'agneau en petits dés et l'oignon dans l'huile.", "Ajouter concentré, paprika et pois chiches trempés ; mouiller avec 2 L d'eau.", "Après 30 min, ajouter le frik en pluie en remuant et cuire 20 min.", "Parsemer de persil et servir avec du citron."],
      ar: ['قلّي العلوش مقطّع صغار والبصل في الزيت.', 'زيد الطماطم والفلفل الأحمر والحمص المنقوع، وزيد 2 لتر ماء.', 'بعد 30 دقيقة زيد الفريك شوية بشوية وقلّب وخليها 20 دقيقة.', 'رشّ المعدنوس وقدّمها بالقارص.'],
    },
  },
  {
    id: 'brik-oeuf',
    name: { fr: "Brik à l'œuf et au thon", ar: 'بريك بالعضم والتن' },
    description: { fr: 'Feuille croustillante, œuf coulant, thon, persil et câpres.', ar: 'ملسوقة مقرمشة، عضمة طرية، تن ومعدنوس وكبّار.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'quick'], time: 20, servings: 4,
    ing: { brik: 4, egg: 4, tuna: 160, parsley: 20, capers: 10, potato: 150, oil: 80, lemon: 50, salt: 3 },
    steps: {
      fr: ["Écraser la pomme de terre cuite avec thon, persil et câpres.", "Déposer la farce sur une feuille, creuser un puits et casser l'œuf.", "Plier en triangle et frire 1 à 2 min de chaque côté.", "Égoutter et servir avec du citron."],
      ar: ['اهرس البطاطا المسلوقة بالتن والمعدنوس والكبّار.', 'حطّ الحشوة في الملسوقة، اعمل حفرة واكسر العضمة.', 'طويها مثلث واقليها دقيقة ولا دقيقتين من كل جيهة.', 'نشّفها وقدّمها بالقارص.'],
    },
  },
  {
    id: 'salade-tunisienne',
    name: { fr: 'Salade tunisienne', ar: 'سلاطة تونسية' },
    description: { fr: 'Tomate, concombre, oignon et piment coupés fin, thon et œuf.', ar: 'طماطم، فقوس، بصل وفلفل مقطّعين صغار، بالتن والعضم.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'healthy', 'weightloss', 'quick'], time: 15, servings: 4,
    ing: { tomato: 400, cucumber: 300, onion: 80, pepper: 100, olive_oil: 30, lemon: 50, tuna: 160, egg: 2, olives: 40, salt: 4 },
    steps: {
      fr: ["Couper tomates, concombre, oignon et piment en petits dés.", "Assaisonner d'huile d'olive, citron et sel.", "Ajouter thon émietté, œufs durs et olives."],
      ar: ['قطّع الطماطم والفقوس والبصل والفلفل صغار.', 'زيد زيت الزيتونة والقارص والملح.', 'زيد التن والعضم المسلوق والزيتون.'],
    },
  },
  {
    id: 'loubia',
    name: { fr: 'Loubia (haricots blancs en sauce)', ar: 'لوبيا بالصلصة' },
    description: { fr: 'Haricots blancs mijotés à la tomate et au cumin. Économique.', ar: 'لوبيا مطيّبة بالطماطم والكمون. ماكلة رخيصة.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'budget', 'healthy'], time: 60, servings: 4,
    ing: { beans: 400, tomato_paste: 60, onion: 100, garlic: 10, olive_oil: 40, harissa: 15, paprika: 5, cumin: 5, salt: 6 },
    steps: {
      fr: ["Tremper les haricots une nuit.", "Faire revenir oignon et ail, ajouter concentré, harissa, paprika et cumin.", "Ajouter haricots et 1,5 L d'eau ; mijoter 45 min jusqu'à ce qu'ils soient fondants."],
      ar: ['نقّع اللوبيا ليلة كاملة.', 'قلّي البصل والثوم، زيد الطماطم والهريسة والفلفل الأحمر والكمون.', 'زيد اللوبيا و1.5 لتر ماء وخليها 45 دقيقة حتى تطيب.'],
    },
  },
  {
    id: 'marka-jelbana',
    name: { fr: 'Marka jelbana (petits pois à l’agneau)', ar: 'مرقة جلبانة' },
    description: { fr: 'Ragoût de petits pois et pommes de terre à l’agneau.', ar: 'مرقة جلبانة وبطاطا بلحم العلوش.' },
    meals: ['lunch'], tags: ['tunisian', 'family'], time: 60, servings: 4,
    ing: { peas: 600, lamb: 400, onion: 100, tomato_paste: 50, potato: 300, olive_oil: 40, tabel: 4, salt: 7 },
    steps: {
      fr: ["Faire revenir l'agneau avec l'oignon et le tabel.", "Ajouter concentré et 1 L d'eau, cuire 25 min.", "Ajouter petits pois et pommes de terre, cuire 25 min de plus."],
      ar: ['قلّي العلوش مع البصل والتابل.', 'زيد الطماطم و1 لتر ماء وخليها 25 دقيقة.', 'زيد الجلبانة والبطاطا وخليها 25 دقيقة أخرى.'],
    },
  },
  {
    id: 'kamounia',
    name: { fr: 'Kamounia', ar: 'كمونية' },
    description: { fr: 'Ragoût de bœuf au cumin, sauce rouge parfumée.', ar: 'مرقة لحم بالكمون، صلصة حمراء معطّرة.' },
    meals: ['lunch', 'dinner'], tags: ['tunisian', 'bodybuilding'], time: 75, servings: 4,
    ing: { beef: 600, cumin: 15, garlic: 20, tomato_paste: 40, olive_oil: 50, parsley: 20, salt: 7 },
    steps: {
      fr: ["Piler l'ail avec le cumin.", "Faire revenir la viande en dés dans l'huile, ajouter le mélange ail-cumin et le concentré.", "Mouiller à hauteur et mijoter 60 min. Parsemer de persil."],
      ar: ['ادقّ الثوم بالكمون.', 'قلّي اللحم مقطّع في الزيت، زيد الثوم والكمون والطماطم.', 'غطّيه بالماء وخليه ساعة على نار هادية. رشّ المعدنوس.'],
    },
  },
  {
    id: 'chorba-adas',
    name: { fr: 'Chorba aux lentilles', ar: 'شربة عدس' },
    description: { fr: 'Soupe de lentilles réconfortante, cumin et citron. Végane.', ar: 'شربة عدس دافية بالكمون والقارص. بلاش لحم.' },
    meals: ['dinner'], tags: ['tunisian', 'soup', 'budget', 'healthy', 'weightloss'], time: 40, servings: 4,
    ing: { lentil: 300, carrot: 150, onion: 100, potato: 200, garlic: 10, cumin: 5, olive_oil: 30, lemon: 50, salt: 6 },
    steps: {
      fr: ["Faire revenir oignon et ail dans l'huile.", "Ajouter lentilles rincées, carottes, pommes de terre, cumin et 1,5 L d'eau.", "Cuire 30 min, mixer partiellement et servir avec du citron."],
      ar: ['قلّي البصل والثوم في الزيت.', 'زيد العدس مغسول والسفنارية والبطاطا والكمون و1.5 لتر ماء.', 'خليها 30 دقيقة، اطحن شطر منها وقدّمها بالقارص.'],
    },
  },
  {
    id: 'ftour-tunisien',
    name: { fr: 'Petit-déjeuner tunisien', ar: 'فطور تونسي' },
    description: { fr: "Pain, huile d'olive, olives, œufs et crudités.", ar: 'خبز، زيت زيتونة، زيتون، عضم وخضرة.' },
    meals: ['breakfast'], tags: ['tunisian', 'quick', 'budget'], time: 10, servings: 2,
    ing: { bread: 125, olive_oil: 20, olives: 30, egg: 2, tomato: 100, cucumber: 100, salt: 1 },
    steps: {
      fr: ["Cuire les œufs durs ou au plat.", "Couper tomate et concombre.", "Servir avec pain, huile d'olive et olives."],
      ar: ['اسلق العضم ولا اقليه.', 'قطّع الطماطم والفقوس.', 'قدّم بالخبز وزيت الزيتونة والزيتون.'],
    },
  },
  // ───────────────────────── International ─────────────────────────
  {
    id: 'spaghetti-bolognaise',
    name: { fr: 'Spaghetti bolognaise', ar: 'سباغيتي بولونيز' },
    description: { fr: 'Sauce tomate à la viande hachée, mijotée doucement.', ar: 'صلصة طماطم باللحم المرحي مطيّبة على مهلها.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'family'], time: 40, servings: 4,
    ing: { pasta: 500, minced: 400, onion: 100, garlic: 10, tomato_paste: 70, tomato: 300, carrot: 100, olive_oil: 30, cheese: 60, black_pepper: 2, salt: 7 },
    steps: {
      fr: ["Faire revenir oignon, carotte et ail hachés.", "Ajouter la viande et la dorer, puis tomates et concentré ; mijoter 25 min.", "Cuire les pâtes al dente et servir avec la sauce et le fromage."],
      ar: ['قلّي البصل والسفنارية والثوم مقطّعين صغار.', 'زيد اللحم وحمّرو، وبعد الطماطم والطماطم المركزة وخليها 25 دقيقة.', 'اسلق المقرونة وقدّمها بالصلصة والفرماج.'],
    },
  },
  {
    id: 'poulet-roti-legumes',
    name: { fr: 'Poulet rôti aux légumes', ar: 'دجاج في الفرن بالخضرة' },
    description: { fr: 'Cuisses de poulet au citron et paprika, légumes fondants.', ar: 'دجاج بالقارص والفلفل الأحمر، وخضرة طايبة.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'family', 'healthy'], time: 70, servings: 4,
    ing: { chicken: 1000, potato: 800, carrot: 300, onion: 150, garlic: 20, olive_oil: 50, lemon: 100, paprika: 5, salt: 8 },
    steps: {
      fr: ["Mariner le poulet avec ail, citron, paprika, huile et sel.", "Disposer avec les légumes coupés dans un plat.", "Cuire 55 min à 200 °C en arrosant à mi-cuisson."],
      ar: ['شرّب الدجاج بالثوم والقارص والفلفل الأحمر والزيت والملح.', 'حطّو في طاجين مع الخضرة مقطّعة.', 'خليه 55 دقيقة في 200 درجة ورشّو بالمرقة في النص.'],
    },
  },
  {
    id: 'bowl-poulet-riz',
    name: { fr: 'Bowl protéiné poulet, riz et brocoli', ar: 'صحن بروتين: دجاج وروز وبروكلو' },
    description: { fr: 'Le classique de la prise de masse : simple, riche en protéines.', ar: 'الصحن الكلاسيكي متاع الرياضة: ساهل وفيه برشا بروتين.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'bodybuilding', 'healthy'], time: 30, servings: 3,
    ing: { chicken_breast: 600, rice: 300, broccoli: 400, olive_oil: 20, garlic: 10, lemon: 50, paprika: 4, salt: 5 },
    steps: {
      fr: ["Cuire le riz.", "Saisir le poulet en lanières avec ail et paprika.", "Cuire le brocoli à la vapeur 6 min.", "Assembler et arroser de citron."],
      ar: ['اطيّب الروز.', 'حمّر الدجاج مقصوص بالثوم والفلفل الأحمر.', 'فوّر البروكلو 6 دقايق.', 'جمّع الكل في صحن ورشّ القارص.'],
    },
  },
  {
    id: 'omelette-legumes',
    name: { fr: 'Omelette aux légumes', ar: 'أومليت بالخضرة' },
    description: { fr: 'Rapide et rassasiante : œufs, poivron, tomate et fromage.', ar: 'ساهلة وتشبّع: عضم، فلفل، طماطم وفرماج.' },
    meals: ['breakfast', 'dinner'], tags: ['international', 'quick', 'healthy', 'bodybuilding'], time: 15, servings: 2,
    ing: { egg: 5, pepper: 100, onion: 50, tomato: 100, cheese: 40, olive_oil: 15, parsley: 10, salt: 2 },
    steps: {
      fr: ["Faire revenir oignon, poivron et tomate 5 min.", "Verser les œufs battus avec persil et fromage.", "Cuire à feu doux en pliant l'omelette."],
      ar: ['قلّي البصل والفلفل والطماطم 5 دقايق.', 'صبّ العضم مخفوق بالمعدنوس والفرماج.', 'خليها على نار هادية واطويها.'],
    },
  },
  {
    id: 'porridge-avoine',
    name: { fr: "Porridge d'avoine banane-dattes", ar: 'شوفان بالحليب والبنان والتمر' },
    description: { fr: 'Petit-déjeuner chaud, énergie durable.', ar: 'فطور سخون يعطيك طاقة.' },
    meals: ['breakfast'], tags: ['international', 'healthy', 'quick', 'budget'], time: 10, servings: 2,
    ing: { oats: 80, milk: 400, banana: 120, honey: 15, dates: 40 },
    steps: {
      fr: ["Chauffer le lait avec l'avoine 5 min en remuant.", "Ajouter dattes hachées et banane en rondelles.", "Sucrer avec un filet de miel."],
      ar: ['سخّن الحليب بالشوفان 5 دقايق وقلّب.', 'زيد التمر مقطّع والبنان مقصوص.', 'حلّي بشوية عسل.'],
    },
  },
  {
    id: 'yaourt-fruits',
    name: { fr: 'Bol yaourt, pomme et avoine', ar: 'ياغورت بالتفاح والشوفان' },
    description: { fr: 'Frais et léger pour bien commencer.', ar: 'فطور خفيف وبنين.' },
    meals: ['breakfast'], tags: ['international', 'healthy', 'weightloss', 'quick'], time: 5, servings: 2,
    ing: { yogurt: 250, apple: 150, oats: 40, honey: 15 },
    steps: {
      fr: ["Couper la pomme en dés.", "Répartir le yaourt, ajouter pomme et avoine.", "Napper de miel."],
      ar: ['قطّع التفاح مربعات.', 'حطّ الياغورت في الزلايف وزيد التفاح والشوفان.', 'زيد شوية عسل.'],
    },
  },
  {
    id: 'pizza-maison',
    name: { fr: 'Pizza maison thon-olives', ar: 'بيتزا في الدار بالتن والزيتون' },
    description: { fr: 'Pâte maison, sauce tomate, mozzarella, thon et olives.', ar: 'عجينة دار، صلصة طماطم، موزاريلا، تن وزيتون.' },
    meals: ['dinner'], tags: ['international', 'family'], time: 60, servings: 4,
    ing: { flour: 400, yeast: 8, olive_oil: 30, tomato_paste: 60, tomato: 200, mozzarella: 200, olives: 50, tuna: 160, pepper: 100, salt: 6 },
    steps: {
      fr: ["Pétrir farine, levure, sel, huile et 250 ml d'eau tiède ; laisser lever 40 min.", "Étaler la pâte, napper de sauce tomate.", "Garnir de mozzarella, thon, olives et poivron.", "Cuire 15 min à 230 °C."],
      ar: ['اعجن الفارينة والخميرة والملح والزيت و250 مل ماء دافي وخليها تخمّر 40 دقيقة.', 'افرش العجينة وحطّ عليها الصلصة.', 'زيد الموزاريلا والتن والزيتون والفلفل.', 'خليها 15 دقيقة في 230 درجة.'],
    },
  },
  {
    id: 'gratin-poulet',
    name: { fr: 'Gratin de pommes de terre au poulet', ar: 'غراتان بطاطا بالدجاج' },
    description: { fr: 'Plat familial gratiné, crémeux et doré.', ar: 'ماكلة عايلة في الفرن، كريمية ومحمّرة.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'family'], time: 60, servings: 4,
    ing: { potato: 800, chicken_breast: 300, cream: 200, milk: 200, cheese: 120, garlic: 10, butter: 20, black_pepper: 2, salt: 6 },
    steps: {
      fr: ["Couper les pommes de terre en fines rondelles et le poulet en dés.", "Beurrer un plat frotté à l'ail, alterner pommes de terre et poulet.", "Verser lait et crème assaisonnés, couvrir de fromage.", "Cuire 45 min à 190 °C."],
      ar: ['قصّ البطاطا رقيقة والدجاج مقطّع.', 'ادهن طاجين بالزبدة والثوم وحطّ البطاطا والدجاج طبقات.', 'صبّ الحليب والكريمة بالملح والفلفل وغطّي بالفرماج.', 'خليه 45 دقيقة في 190 درجة.'],
    },
  },
  {
    id: 'salade-pates-thon',
    name: { fr: 'Salade de pâtes au thon', ar: 'سلاطة مقرونة بالتن' },
    description: { fr: 'Rapide, économique et parfaite à emporter.', ar: 'ساهلة، رخيصة وتنجم تهزّها معاك.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'quick', 'budget'], time: 20, servings: 3,
    ing: { pasta: 250, tuna: 160, tomato: 200, cucumber: 150, olives: 40, olive_oil: 30, lemon: 50, parsley: 10, salt: 3 },
    steps: {
      fr: ["Cuire les pâtes, les refroidir.", "Mélanger avec thon, tomates, concombre et olives.", "Assaisonner d'huile, citron, sel et persil."],
      ar: ['اسلق المقرونة وبرّدها.', 'خلّطها بالتن والطماطم والفقوس والزيتون.', 'زيد الزيت والقارص والملح والمعدنوس.'],
    },
  },
  {
    id: 'soupe-legumes',
    name: { fr: 'Soupe de légumes légère', ar: 'شربة خضرة خفيفة' },
    description: { fr: 'Peu calorique et pleine de fibres. Idéale minceur.', ar: 'قليلة الكالوري وفيها برشا ألياف. باهية للرجيم.' },
    meals: ['dinner'], tags: ['international', 'soup', 'weightloss', 'healthy', 'budget'], time: 35, servings: 4,
    ing: { carrot: 200, zucchini: 300, potato: 200, onion: 100, pumpkin: 200, olive_oil: 15, parsley: 20, salt: 5 },
    steps: {
      fr: ["Couper tous les légumes.", "Les faire suer 3 min dans l'huile, couvrir d'eau (1,5 L).", "Cuire 25 min, mixer et parsemer de persil."],
      ar: ['قطّع الخضرة الكل.', 'قلّبها 3 دقايق في الزيت وغطّيها بالماء (1.5 لتر).', 'خليها 25 دقيقة، اطحنها ورشّ المعدنوس.'],
    },
  },
  {
    id: 'sardines-four',
    name: { fr: 'Sardines au four et légumes', ar: 'سردينة في الفرن بالخضرة' },
    description: { fr: 'Poisson bon marché riche en oméga-3.', ar: 'حوت رخيص وفيه أوميغا 3.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'healthy', 'budget'], time: 45, servings: 4,
    ing: { sardine: 800, tomato: 300, pepper: 200, garlic: 15, lemon: 100, olive_oil: 40, cumin: 5, parsley: 30, potato: 600, salt: 6 },
    steps: {
      fr: ["Vider et rincer les sardines, les mariner avec ail, cumin, persil et citron.", "Disposer sur un lit de pommes de terre, tomates et poivrons en rondelles.", "Arroser d'huile et cuire 30 min à 200 °C."],
      ar: ['نظّف السردينة وشرّبها بالثوم والكمون والمعدنوس والقارص.', 'حطّها فوق البطاطا والطماطم والفلفل مقصوصين.', 'رشّ الزيت وخليها 30 دقيقة في 200 درجة.'],
    },
  },
  {
    id: 'poulet-champignons',
    name: { fr: 'Poulet crème-champignons et riz', ar: 'دجاج بالفقّاع والكريمة والروز' },
    description: { fr: 'Escalopes en sauce crémeuse, prêtes en 35 min.', ar: 'إسكالوب في صلصة كريمية، حاضرة في 35 دقيقة.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'family'], time: 35, servings: 4,
    ing: { chicken_breast: 600, mushroom: 250, cream: 200, onion: 80, garlic: 10, olive_oil: 20, rice: 300, black_pepper: 2, salt: 5 },
    steps: {
      fr: ["Cuire le riz.", "Dorer les escalopes en morceaux, réserver.", "Faire revenir oignon, ail et champignons ; ajouter la crème.", "Remettre le poulet 5 min et servir avec le riz."],
      ar: ['اطيّب الروز.', 'حمّر الإسكالوب مقطّع ونحّيه.', 'قلّي البصل والثوم والفقّاع وزيد الكريمة.', 'رجّع الدجاج 5 دقايق وقدّمو بالروز.'],
    },
  },
  {
    id: 'riz-saute',
    name: { fr: 'Riz sauté aux légumes et œufs', ar: 'روز مقلي بالخضرة والعضم' },
    description: { fr: 'Recette anti-gaspi végétarienne en 25 min.', ar: 'وصفة بلاش تبذير وبلاش لحم في 25 دقيقة.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'quick', 'budget'], time: 25, servings: 3,
    ing: { rice: 300, egg: 3, peas: 150, carrot: 150, onion: 80, garlic: 10, oil: 30, salt: 4 },
    steps: {
      fr: ["Cuire le riz (idéalement la veille).", "Faire sauter oignon, ail, carottes en dés et petits pois.", "Ajouter le riz puis les œufs battus en remuant vivement."],
      ar: ['اطيّب الروز (خير من الليلة اللي قبل).', 'قلّي البصل والثوم والسفنارية مقطّعة والجلبانة.', 'زيد الروز وبعد العضم مخفوق وقلّب بالزربة.'],
    },
  },
  {
    id: 'escalope-salade',
    name: { fr: 'Escalope grillée et salade verte', ar: 'إسكالوب مشوي وسلاطة خضراء' },
    description: { fr: 'Riche en protéines, faible en calories.', ar: 'برشا بروتين وشوية كالوري.' },
    meals: ['lunch', 'dinner'], tags: ['international', 'weightloss', 'bodybuilding', 'healthy', 'quick'], time: 25, servings: 2,
    ing: { chicken_breast: 400, lettuce: 1, tomato: 200, cucumber: 200, olive_oil: 15, lemon: 50, garlic: 5, salt: 3 },
    steps: {
      fr: ["Mariner les escalopes avec ail, citron et sel.", "Les griller 4 min de chaque côté.", "Servir avec laitue, tomate et concombre assaisonnés."],
      ar: ['شرّب الإسكالوب بالثوم والقارص والملح.', 'اشويه 4 دقايق من كل جيهة.', 'قدّمو بالسلاطة والطماطم والفقوس.'],
    },
  },
  {
    id: 'crepes-banane',
    name: { fr: 'Crêpes à la banane et au miel', ar: 'كريب بالبنان والعسل' },
    description: { fr: 'Petit-déjeuner gourmand du week-end.', ar: 'فطور بنين متاع آخر الجمعة.' },
    meals: ['breakfast'], tags: ['international', 'family'], time: 25, servings: 3,
    ing: { flour: 150, egg: 2, milk: 300, banana: 150, honey: 30, butter: 10 },
    steps: {
      fr: ["Mélanger farine, œufs et lait jusqu'à obtenir une pâte lisse ; repos 10 min.", "Cuire les crêpes dans une poêle légèrement beurrée.", "Garnir de banane et de miel."],
      ar: ['خلّط الفارينة والعضم والحليب حتى تولّي العجينة ملسة وخليها 10 دقايق.', 'طيّب الكريب في مقلاة مدهونة بشوية زبدة.', 'زيد البنان والعسل.'],
    },
  },
];

import { PHOTOS } from './photos';

export const RECIPES: Recipe[] = raw.map(({ ing, ...r }) => ({
  ...r,
  ingredients: Object.entries(ing).map(([key, qty]) => ({ key, qty })),
  image: PHOTOS[r.id]?.src,
  credit: PHOTOS[r.id]?.credit,
}));

export const RECIPE_MAP: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
