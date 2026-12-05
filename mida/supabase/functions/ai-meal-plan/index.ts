// Supabase Edge Function (Deno): Claude-assisted weekly meal plan.
//
// The app sends the user's profile and a list of candidate recipes. Their costs are computed
// on the device from the product database, never by the model. Claude only CHOOSES among
// those candidate IDs; a JSON schema with an enum of the IDs guarantees it cannot invent a
// recipe or a price. The API key stays here, as a function secret:
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//   supabase functions deploy ai-meal-plan
import Anthropic from 'npm:@anthropic-ai/sdk@1';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = 'claude-opus-5-5';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

type Candidate = { id: string; name: string; meals: string[]; tags: string[]; time: number; costPerServing: number; kcal: number; protein: number };
type Input = {
  profile: { people: number; weeklyBudget: number; mealsPerDay: string[]; maxTime: number; goal: string; cuisines?: string[]; diet?: string[]; avoid?: string[] };
  storeId: string;
  lang: string;
  candidates: Candidate[];
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  // Signed-in users only (the gateway also verifies the JWT unless deployed with --no-verify-jwt).
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'ANTHROPIC_API_KEY secret not set' }, 500);

  let input: Input;
  try {
    input = await req.json();
  } catch {
    return json({ error: 'bad json' }, 400);
  }
  const candidates = (input.candidates || []).filter((c) => c && typeof c.id === 'string').slice(0, 80);
  const meals = (input.profile?.mealsPerDay || []).filter((m) => ['breakfast', 'lunch', 'dinner'].includes(m));
  if (!candidates.length || !meals.length) return json({ error: 'no candidates' }, 400);

  const schema = {
    type: 'object',
    additionalProperties: false,
    required: ['slots', 'note'],
    properties: {
      slots: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['day', 'meal', 'recipeId'],
          properties: {
            day: { type: 'integer', enum: [0, 1, 2, 3, 4, 5, 6] },
            meal: { type: 'string', enum: meals },
            recipeId: { type: 'string', enum: candidates.map((c) => c.id) },
          },
        },
      },
      note: { type: 'string' },
    },
  };

  const p = input.profile;
  const noteLang = input.lang === 'ar' ? 'Tunisian Derja written in Arabic script (not Modern Standard Arabic)' : 'French';
  const prompt = [
    `Plan 7 days (day 0 = Monday … 6 = Sunday) for a Tunisian household. Fill exactly one recipe for each day × meal in: ${meals.join(', ')}.`,
    `Household: ${p.people} people. Weekly food budget: ${p.weeklyBudget} DT for the planned meals. Max cooking time per meal: ${p.maxTime} min.`,
    `Goal: ${p.goal}. Cuisines: ${(p.cuisines || []).join(', ') || 'any'}. Diet: ${(p.diet || []).join(', ') || 'none'}. Avoid: ${(p.avoid || []).join(', ') || 'nothing'}.`,
    'Only use a recipe for a meal listed in its "meals". Keep the total (costPerServing × people, summed) within the budget; prefer variety (avoid repeating a recipe more than twice) and dishes that suit the goal.',
    'costPerServing values come from the store price database (DT); treat them as given and do not invent prices.',
    `In "note", write 1-2 short sentences in ${noteLang} explaining the plan's logic. Do not quote prices or promise availability.`,
    'Candidates (JSON):',
    JSON.stringify(candidates),
  ].join('\n');

  const client = new Anthropic({ apiKey });
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
      messages: [{ role: 'user', content: prompt }],
    });
    // deno-lint-ignore no-explicit-any
    const r = res as any;
    if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') return json({ error: r.stop_reason }, 502);
    const text = (r.content as { type: string; text?: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join('');
    const out = JSON.parse(text);
    return json({ slots: out.slots, note: out.note, model: r.model });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'rate_limited' }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: `anthropic ${e.status ?? ''}` }, 502);
    return json({ error: 'plan_failed' }, 500);
  }
});
