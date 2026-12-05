export type Lang = 'fr' | 'ar';
export type L10n = { fr: string; ar: string };

export type StoreId = string; // 'carrefour' | 'aziza' | 'mg' | future stores
export type StoreMode = StoreId | 'all';

export interface Store {
  id: StoreId;
  name: string; // official brand name, never translated
  short: string;
  color: string;
  active: boolean;
  website?: string;
}

export type Unit = 'g' | 'ml' | 'pc';
export type Category =
  | 'fresh' // fruits & légumes
  | 'meat' // viandes & poissons
  | 'dairy' // crèmerie & œufs
  | 'grocery' // épicerie salée
  | 'bakery'
  | 'spices'
  | 'sweet' // épicerie sucrée / petit-déjeuner
  | 'other';

export type DietFlag = 'meat' | 'fish' | 'dairy' | 'egg' | 'gluten';

/** A generic ingredient used by recipes. Nutrition per 100 g / 100 ml / 1 piece. */
export interface Ingredient {
  key: string;
  name: L10n;
  category: Category;
  unit: Unit;
  /** grams per piece when unit === 'pc' (for nutrition) */
  pieceGrams?: number;
  /** per 100 g (or per piece for 'pc') */
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  flags: DietFlag[];
  /** Indicative national reference pack used ONLY as a labelled estimate. */
  ref: { size: number; price: number };
}

export type PriceStatus = 'verified' | 'receipt' | 'estimate';

export interface Product {
  id: string;
  barcode?: string;
  name: L10n;
  brand?: string;
  category: Category;
  image?: string;
  size: number; // in `unit`
  unit: Unit;
  ingredientKey?: string; // matching to recipe ingredient
  custom?: boolean;
  /** sold loose by weight (price is per `size`, any quantity can be bought) */
  bulk?: boolean;
}

export interface PricePoint {
  id: string;
  productId: string;
  storeId: StoreId;
  price: number; // DT
  available: boolean | null; // null = unknown
  status: PriceStatus;
  source: string;
  checkedAt: string | null; // ISO date of last verification
}

export interface PriceHistoryEntry {
  productId: string;
  storeId: StoreId;
  price: number;
  status: PriceStatus;
  source: string;
  at: string;
}

export interface Promotion {
  id: string;
  productId: string;
  storeId: StoreId;
  originalPrice: number;
  promoPrice: number;
  startsAt?: string;
  endsAt: string;
  source: string;
  verifiedAt: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner';
export type RecipeTag =
  | 'tunisian'
  | 'international'
  | 'healthy'
  | 'weightloss'
  | 'bodybuilding'
  | 'budget'
  | 'quick'
  | 'family'
  | 'soup';

export interface RecipeIngredient {
  key: string;
  qty: number; // in ingredient unit for base servings
}

export interface Recipe {
  id: string;
  name: L10n;
  description: L10n;
  meals: MealType[];
  tags: RecipeTag[];
  time: number; // minutes
  servings: number;
  ingredients: RecipeIngredient[];
  steps: { fr: string[]; ar: string[] };
  image?: string;
  credit?: { title: string; creator: string; license: string; source: string };
}

export interface Nutrition {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** A resolved price for a product/ingredient in a store */
export interface ResolvedPrice {
  storeId: StoreId;
  productId?: string;
  price: number; // pack price (promo applied if any)
  regular: number;
  packSize: number;
  unit: Unit;
  status: PriceStatus;
  source: string;
  checkedAt: string | null;
  available: boolean | null;
  promo?: Promotion;
  fallback?: boolean; // national reference estimate, not store-specific
}

export interface Profile {
  name: string;
  people: number;
  weeklyBudget: number;
  monthlyBudget: number;
  mealsPerDay: MealType[];
  maxTime: number; // minutes
  cuisines: ('tunisian' | 'international')[];
  diet: ('vegetarian' | 'no-fish' | 'gluten-free' | 'lactose-free' | 'no-egg')[];
  avoid: string[]; // ingredient keys
  goal: 'balanced' | 'weightloss' | 'bodybuilding' | 'budget' | 'family';
  travelCost: number; // DT cost of visiting an extra store (split basket)
}

export interface PlanSlot {
  day: number; // 0..6
  meal: MealType;
  recipeId: string;
  servings: number;
}

export interface MealPlan {
  id: string;
  createdAt: string;
  engine: 'local' | 'claude';
  slots: PlanSlot[];
  note?: string;
}

export interface BasketItem {
  id: string;
  ingredientKey?: string;
  productId?: string; // chosen product (substitution)
  label?: L10n; // manual items
  qty: number; // number of packs
  qtyEdited?: boolean; // user overrode the computed pack count
  needed?: number; // ingredient amount needed (unit of ingredient)
  checked: boolean;
  /** staple probably already at home (excluded from totals until marked "to buy") */
  pantry?: boolean;
  fromPlan: boolean;
  category: Category;
  manualPrice?: number; // manual items without product
}

export interface Expense {
  id: string;
  date: string;
  storeId: StoreId | 'other';
  amount: number;
  note?: string;
  receiptId?: string;
}

export interface ReceiptLine {
  text: string;
  name: string;
  qty: number;
  price: number;
  productId?: string;
}

export interface Receipt {
  id: string;
  hash: string;
  storeId: StoreId | 'other';
  date: string;
  total: number;
  lines: ReceiptLine[];
  status: 'pending' | 'approved' | 'rejected';
  flags: string[];
  createdAt: string;
}

export interface Submission {
  id: string;
  barcode?: string;
  name: string;
  brand?: string;
  storeId: StoreId;
  price: number;
  size?: number;
  unit?: Unit;
  ingredientKey?: string;
  image?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}
