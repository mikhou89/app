// Fetches openly licensed (CC0 / PDM / CC BY / CC BY-SA) food photos from Openverse,
// with a Wikimedia Commons fallback. Writes candidates + attribution metadata.
// Usage: node scripts/fetch-photos.mjs <outdir>
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = process.argv[2];
const UA = 'MIDA-app-asset-fetcher/1.0 (open-source build script)';
const Q = process.argv[3] ? JSON.parse(process.argv[3]) : {
  'couscous-agneau': ['couscous lamb vegetables', 'couscous tunisien'],
  'couscous-poisson': ['couscous fish', 'couscous poisson'],
  'ojja-merguez': ['ojja merguez', 'shakshuka merguez'],
  'lablabi': ['lablabi', 'chickpea soup bread tunisia'],
  'kafteji': ['kafteji', 'kefteji'],
  'chakchouka': ['shakshuka', 'chakchouka'],
  'makrouna': ['tunisian pasta tomato sauce', 'pasta harissa chicken'],
  'rouz-jerbi': ['rouz jerbi', 'djerba rice'],
  'slata-mechouia': ['salade mechouia', 'mechouia salad'],
  'tajine-tunisien': ['tunisian tajine', 'tajine tunisien'],
  'mloukhiya': ['mulukhiyah', 'molokhia'],
  'chorba-frik': ['chorba frik', 'chorba soup'],
  'brik-oeuf': ['brik tunisian', 'brick egg tunisia'],
  'salade-tunisienne': ['tunisian salad', 'salade tunisienne'],
  'loubia': ['white bean stew tomato', 'loubia'],
  'marka-jelbana': ['peas stew meat tomato', 'jelbana'],
  'kamounia': ['kamounia', 'beef cumin stew'],
  'chorba-adas': ['lentil soup', 'red lentil soup'],
  'ftour-tunisien': ['olive oil olives breakfast bread eggs', 'mediterranean breakfast olives'],
  'spaghetti-bolognaise': ['spaghetti bolognese', 'spaghetti bolognaise'],
  'poulet-roti-legumes': ['roast chicken vegetables', 'roasted chicken potatoes'],
  'bowl-poulet-riz': ['chicken rice broccoli', 'chicken breast rice broccoli meal prep'],
  'omelette-legumes': ['vegetable omelette', 'omelette peppers'],
  'porridge-avoine': ['porridge banana', 'oatmeal banana'],
  'yaourt-fruits': ['yogurt fruit oats honey', 'yogurt granola apple'],
  'pizza-maison': ['homemade pizza', 'pizza tuna olives'],
  'gratin-poulet': ['potato gratin', 'gratin dauphinois'],
  'salade-pates-thon': ['pasta salad tuna', 'tuna pasta salad'],
  'soupe-legumes': ['vegetable soup', 'soupe de légumes'],
  'sardines-four': ['baked sardines', 'grilled sardines'],
  'poulet-champignons': ['chicken mushroom cream sauce', 'creamy mushroom chicken'],
  'riz-saute': ['fried rice egg peas', 'egg fried rice'],
  'escalope-salade': ['grilled chicken salad', 'grilled chicken breast salad'],
  'crepes-banane': ['crepes banana', 'banana pancakes'],
  hero: ['tunisian market vegetables', 'fresh vegetables market stall'],
};
const OK = new Set(['cc0', 'pdm', 'by', 'by-sa']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, json = true) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.status === 429) { await sleep(8000 * (i + 1)); continue; }
    if (!r.ok) throw new Error(r.status + ' ' + url);
    return json ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  throw new Error('rate limited ' + url);
}
async function openverse(q) {
  const u = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=cc0,pdm,by,by-sa&page_size=6&mature=false&size=medium,large`;
  const j = await get(u);
  return (j.results || []).filter((r) => OK.has(r.license)).map((r) => ({
    url: r.url, title: r.title, creator: r.creator, license: r.license, license_version: r.license_version,
    license_url: r.license_url, source: r.foreign_landing_url, provider: r.provider,
  }));
}
const meta = {};
await fs.mkdir(OUT, { recursive: true });
for (const [id, queries] of Object.entries(Q)) {
  const cands = [];
  for (const q of queries) {
    try { cands.push(...(await openverse(q))); } catch (e) { console.error('ov', id, e.message); }
    await sleep(2500);
    if (cands.length >= 6) break;
  }
  meta[id] = [];
  let n = 0;
  for (const c of cands) {
    if (n >= 5) break;
    try {
      const buf = await get(c.url, false);
      if (buf.length < 15000) continue;
      const f = `${id}__${n}.img`;
      await fs.writeFile(path.join(OUT, f), buf);
      meta[id].push({ file: f, ...c });
      n++;
    } catch (e) { console.error('dl', id, e.message); }
  }
  console.log(id, n);
  await fs.writeFile(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 2));
}
console.log('PHOTOS_DONE');
