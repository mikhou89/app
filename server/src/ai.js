// Claude-powered planning & recipe creation (server-side only — the API key
// never reaches the app). Everything Claude returns is validated: recipe ids
// must be eligible for the household, ingredient ids must exist in the
// catalogue, and costs are always recomputed locally from verified prices or
// labelled estimates — Claude never supplies prices.

import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { INGREDIENTS, INGREDIENT_BY_ID } from '@qoffa/shared/ingredients.js';
import { eligibleRecipes, MEAL_SLOTS, DEFAULT_PREFS, servingsFactor, generatePlan, adaptRecipe } from '@qoffa/shared/planner.js';
import { recipeCost } from '@qoffa/shared/pricing.js';

const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
let client = null;
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const getClient = () => (client ||= new Anthropic());

async function structured(system, user, schema, { effort = 'medium', maxTokens = 16000 } = {}) {
  const res = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort, format: { type: 'json_schema', schema } },
    system,
    messages: [{ role: 'user', content: user }],
  });
  if (res.stop_reason === 'refusal') throw Object.assign(new Error('AI declined this request'), { status: 422 });
  if (res.stop_reason === 'max_tokens') throw Object.assign(new Error('AI response was truncated'), { status: 502 });
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return JSON.parse(text);
}

const SYSTEM_PLANNER = `Tu es le planificateur de repas de Qoffa, une application tunisienne.
Tu choisis des recettes UNIQUEMENT parmi la liste fournie (par identifiant), pour une semaine.
Priorités : respecter le budget hebdomadaire, la variété (pas la même recette deux jours de suite, alterner poulet/viande/poisson/légumineuses),
les préférences de cuisine du foyer, des repas réalistes au quotidien en Tunisie (plats longs plutôt le week-end).
Les coûts indiqués sont déjà calculés par l'application ; tu ne dois jamais inventer de prix.
Écris la justification en français simple et en derja tunisienne (écriture arabe), deux phrases maximum chacune.`;

/** Ask Claude to compose the week from eligible recipes; returns a validated plan. */
export async function aiPlan(prefs, priceBook) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const factor = servingsFactor(p);
  const slots = MEAL_SLOTS.filter((s) => p.slots.includes(s));
  const catalogue = {};
  for (const slot of slots) {
    catalogue[slot] = eligibleRecipes(p, slot).map((r) => {
      const c = recipeCost(r, factor, priceBook, p.stores);
      return { id: r.id, name: r.fr, cuisine: r.cuisine, minutes: r.time, cost_tnd: c.total, cost_is_estimate: !c.allVerified };
    });
  }
  const ids = [...new Set(Object.values(catalogue).flat().map((r) => r.id))];
  if (!ids.length) throw Object.assign(new Error('No eligible recipes for these preferences'), { status: 422 });
  const schema = {
    type: 'object', additionalProperties: false, required: ['days', 'rationale_fr', 'rationale_ar'],
    properties: {
      days: {
        type: 'array',
        items: { type: 'object', additionalProperties: false, required: slots, properties: Object.fromEntries(slots.map((s) => [s, { type: 'string', enum: catalogue[s].map((r) => r.id) }])) },
      },
      rationale_fr: { type: 'string' },
      rationale_ar: { type: 'string' },
    },
  };
  const user = JSON.stringify({
    foyer: { adultes: p.adults, enfants: p.children, jours: p.days },
    budget_hebdo_tnd: p.budget,
    cuisines_preferees: p.cuisines,
    regime: p.diet,
    ingredients_aimes: p.likes.map((id) => INGREDIENT_BY_ID[id]?.fr).filter(Boolean),
    recettes_eligibles_par_repas: catalogue,
    consigne: `Retourne exactement ${p.days} jours. Le total des coûts doit rester sous le budget si possible.`,
  });
  const out = await structured(SYSTEM_PLANNER, user, schema);
  // Validate & assemble; fall back to the deterministic engine for any gap.
  const base = generatePlan(p, priceBook, { seed: Date.now() % 1e9 });
  const days = base.days.map((d, i) => {
    const meals = { ...d.meals };
    for (const s of slots) {
      const id = out.days?.[i]?.[s];
      if (id && catalogue[s].some((r) => r.id === id)) meals[s] = { recipeId: id };
    }
    return { meals };
  });
  return { plan: { ...base, id: `ai_${Date.now()}`, days, ai: true }, rationale: { fr: out.rationale_fr, ar: out.rationale_ar } };
}

const RecipeOut = z.object({
  fr: z.string().min(2).max(80), ar: z.string().min(2).max(80),
  meal: z.array(z.enum(['breakfast', 'lunch', 'dinner', 'snack'])).min(1),
  cuisine: z.enum(['tunisian', 'mediterranean', 'international']),
  time: z.number().int().min(1).max(300), difficulty: z.number().int().min(1).max(3),
  equipment: z.array(z.enum(['gas', 'oven', 'microwave', 'airfryer', 'blender'])),
  emoji: z.string().max(8),
  ing: z.array(z.object({ id: z.string(), qty: z.number().positive().max(5) })).min(2).max(18),
  steps_fr: z.array(z.string().min(3)).min(2).max(10), steps_ar: z.array(z.string().min(3)).min(2).max(10),
  nutrition: z.object({ kcal: z.number(), protein: z.number(), carbs: z.number(), fat: z.number() }),
});

const SYSTEM_RECIPE = `Tu crées des recettes réalistes réalisables en Tunisie pour l'application Qoffa.
Utilise UNIQUEMENT les identifiants d'ingrédients fournis, avec des quantités pour 4 personnes dans l'unité indiquée (kg, l ou pc).
Étapes claires et courtes. Le nom et les étapes "ar" sont en derja tunisienne écrite en arabe (pas en arabe standard littéraire).
Valeurs nutritionnelles approximatives par portion. N'indique jamais de prix.`;

export async function aiRecipe(prefs, request) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const allowed = INGREDIENTS.filter((i) => i.cat !== 'entretien' && adaptRecipe({ ing: [[i.id, 1]], equipment: [] }, p));
  const schema = {
    type: 'object', additionalProperties: false,
    required: ['fr', 'ar', 'meal', 'cuisine', 'time', 'difficulty', 'equipment', 'emoji', 'ing', 'steps_fr', 'steps_ar', 'nutrition'],
    properties: {
      fr: { type: 'string' }, ar: { type: 'string' },
      meal: { type: 'array', items: { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snack'] } },
      cuisine: { type: 'string', enum: ['tunisian', 'mediterranean', 'international'] },
      time: { type: 'integer' }, difficulty: { type: 'integer' },
      equipment: { type: 'array', items: { type: 'string', enum: p.equipment.filter((e) => ['gas', 'oven', 'microwave', 'airfryer', 'blender'].includes(e)) } },
      emoji: { type: 'string' },
      ing: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'qty'], properties: { id: { type: 'string', enum: allowed.map((i) => i.id) }, qty: { type: 'number' } } } },
      steps_fr: { type: 'array', items: { type: 'string' } }, steps_ar: { type: 'array', items: { type: 'string' } },
      nutrition: { type: 'object', additionalProperties: false, required: ['kcal', 'protein', 'carbs', 'fat'], properties: { kcal: { type: 'number' }, protein: { type: 'number' }, carbs: { type: 'number' }, fat: { type: 'number' } } },
    },
  };
  const user = JSON.stringify({
    demande: String(request || 'Une recette tunisienne économique').slice(0, 300),
    regime: p.diet, equipement: p.equipment,
    ingredients_disponibles: allowed.map((i) => ({ id: i.id, nom: i.fr, unite: i.unit })),
  });
  const raw = RecipeOut.parse(await structured(SYSTEM_RECIPE, user, schema));
  const ing = raw.ing.filter((x) => INGREDIENT_BY_ID[x.id]).map((x) => [x.id, x.qty]);
  const n = Math.min(raw.steps_fr.length, raw.steps_ar.length);
  const recipe = {
    id: `ai_${Date.now().toString(36)}`, fr: raw.fr, ar: raw.ar, meal: raw.meal, cuisine: raw.cuisine, time: raw.time,
    difficulty: raw.difficulty, equipment: raw.equipment, emoji: raw.emoji || '🍽️', hue: Math.floor(Math.random() * 360),
    servings: 4, ing, steps: { fr: raw.steps_fr.slice(0, n), ar: raw.steps_ar.slice(0, n) }, nutrition: raw.nutrition, ai: true,
  };
  if (!adaptRecipe(recipe, p)) throw Object.assign(new Error('Generated recipe does not fit the household constraints'), { status: 422 });
  return recipe;
}
