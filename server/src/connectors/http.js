// Polite HTTP client for catalogue integrations:
//  - identifies itself with a clear User-Agent
//  - honours robots.txt (Disallow / Allow / Crawl-delay for our agent or *)
//  - one request at a time per host with a minimum delay
//  - timeouts and bounded retries

import { EnvHttpProxyAgent, setGlobalDispatcher } from 'undici';

// Honour HTTPS_PROXY / HTTP_PROXY / NO_PROXY when the server runs behind a proxy.
if (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY) setGlobalDispatcher(new EnvHttpProxyAgent());

const UA = process.env.CRAWLER_USER_AGENT || 'QoffaPriceBot/1.0 (+price comparison for households; contact via app operator)';
const MIN_DELAY_MS = Number(process.env.CRAWL_MIN_DELAY_MS || 1500);

const robotsCache = new Map();
const lastHit = new Map();

export class HttpError extends Error {
  constructor(message, { status, url, code } = {}) { super(message); this.status = status; this.url = url; this.code = code; }
}

export function parseRobots(text, agent = 'qoffapricebot') {
  const groups = [];
  let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim().toLowerCase();
    const v = line.slice(i + 1).trim();
    if (k === 'user-agent') {
      if (!cur || cur.rules.length || cur.delay != null) { cur = { agents: [], rules: [], delay: null }; groups.push(cur); }
      cur.agents.push(v.toLowerCase());
    } else if (cur && (k === 'disallow' || k === 'allow')) cur.rules.push({ allow: k === 'allow', path: v });
    else if (cur && k === 'crawl-delay') cur.delay = Number(v);
  }
  const sitemaps = [...text.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
  const mine = groups.find((g) => g.agents.some((a) => a !== '*' && agent.includes(a))) || groups.find((g) => g.agents.includes('*'));
  return { rules: mine?.rules || [], delay: mine?.delay ?? null, sitemaps };
}

export function robotsAllows(robots, pathWithQuery) {
  let best = null;
  for (const r of robots.rules) {
    if (!r.path) continue; // "Disallow:" (empty) allows everything
    const re = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(pathWithQuery) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return !best || best.allow;
}

async function rawFetch(url, opts = {}, { timeoutMs = 20000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal, redirect: 'follow', headers: { 'User-Agent': UA, 'Accept-Language': 'fr-TN,fr;q=0.9,ar;q=0.6', ...(opts.headers || {}) } });
  } catch (e) {
    const chain = []; for (let c = e.cause; c && chain.length < 4; c = c.cause) chain.push(c.code || c.message);
    const cause = chain.filter(Boolean).join(' / ') || e.name;
    throw new HttpError(`Network error for ${url}: ${cause}`, { url, code: e.cause?.code || e.name });
  } finally { clearTimeout(t); }
}

export async function getRobots(origin) {
  if (robotsCache.has(origin)) return robotsCache.get(origin);
  let robots = { rules: [], delay: null, sitemaps: [], missing: true };
  try {
    const res = await rawFetch(`${origin}/robots.txt`, {}, { timeoutMs: 10000 });
    if (res.ok) robots = { ...parseRobots(await res.text()), missing: false };
  } catch (e) {
    // Unreachable host: propagate so the connector reports "unreachable".
    throw e;
  }
  robotsCache.set(origin, robots);
  return robots;
}

/** Fetch respecting robots.txt and per-host delay. Returns { status, url, text, json, headers }. */
export async function politeFetch(url, opts = {}, { as = 'text', retries = 2 } = {}) {
  const u = new URL(url);
  const robots = await getRobots(u.origin);
  if (!robotsAllows(robots, u.pathname + u.search)) throw new HttpError(`Blocked by robots.txt: ${u.pathname}`, { url, code: 'ROBOTS' });
  const delay = Math.max(MIN_DELAY_MS, (robots.delay || 0) * 1000);
  const wait = (lastHit.get(u.host) || 0) + delay - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastHit.set(u.host, Date.now());
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await rawFetch(url, opts);
      if (res.status === 429 || res.status >= 500) throw new HttpError(`HTTP ${res.status}`, { status: res.status, url });
      const body = await res.text();
      let json = null;
      if (as === 'json') { try { json = JSON.parse(body); } catch { /* not JSON */ } }
      return { status: res.status, ok: res.ok, url: res.url, text: body, json, headers: res.headers };
    } catch (e) {
      lastErr = e;
      if (e.code === 'ENOTFOUND' || e.code === 'ROBOTS') break;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
  throw lastErr;
}

export function _resetHttpState() { robotsCache.clear(); lastHit.clear(); }
