// Optional direct connection to an AI service with the user's OWN key (Google Gemini free tier,
// Claude or OpenAI pay-as-you-go). Without a key nothing here sends anything anywhere.
// The key stays on this device (localStorage, never in backups or PC backups).
// Plain fetch on purpose: the app has no build step and must work without third-party scripts.
import { LANGS, extractJson, keepOwnVerb, tidyCard, applyTurkishFixes } from './model.js';
import { cardPrompt, reviewPrompt, storyPrompt, scenePrompt, storyPlanPrompt, storyPartPrompt, storySize, CARD_RULES_VERSION } from './prompts.js';
import { focus } from './profiles.js';
import { archiveCard } from './archive.js';
import { busy } from './updates.js';

export const PROVIDERS = {
  gemini: { name: 'Google Gemini', short: 'Gemini', paid: false, badge: 'Ücretsiz', keyUrl: 'https://aistudio.google.com/apikey', keyHint: 'AQ.… veya AIza…' },
  claude: { name: 'Claude (Anthropic)', short: 'Claude', paid: true, badge: 'Ücretli · çok ucuz', keyUrl: 'https://console.anthropic.com/settings/keys', keyHint: 'sk-ant-…',
    // claude-haiku-5-5, US$ per 1M tokens (prompts up to 100K tokens)
    price: { model: 'claude-haiku-5-5', in: 0.10, out: 0.50 } },
  openai: { name: 'OpenAI (ChatGPT)', short: 'OpenAI', paid: true, badge: 'Ücretli · ucuz', keyUrl: 'https://platform.openai.com/api-keys', keyHint: 'sk-…' },
};
// words per request. 2.21: 5 (was 8) — the 2.19 cards are about twice as long, so 8 cards took 1–2 minutes and could hit
// the time limit; smaller requests, sent 2–3 at a time (prepareCards), finish much sooner.
export const CHUNK = 5;
/** The model at work, in plain words (shown while cards are prepared). */
export const modelLabel = m => /flash-lite/.test(m) ? 'Gemini Flash-Lite' : /flash/.test(m) ? 'Gemini Flash' : /haiku/.test(m) ? 'Claude Haiku'
  : /sonnet/.test(m) ? 'Claude Sonnet' : /opus/.test(m) ? 'Claude Opus' : m || '';
/** Claude models the person can choose for cards (2.21, Profil › Yapay zekâ bağlantısı). US$ per 1M tokens (Nov 2026). */
export const CLAUDE_TIERS = {
  haiku: { model: 'claude-haiku-5-5', label: 'Haiku 5.5', note: 'en ucuz', in: 0.10, out: 0.50 },
  sonnet: { model: 'claude-sonnet-5-5', label: 'Sonnet 5.5', note: 'daha kaliteli', in: 2, out: 10 },
  opus: { model: 'claude-opus-5-5', label: 'Opus 5.5', note: 'en kaliteli', in: 4, out: 20 },
};
const PRICE = Object.fromEntries(Object.values(CLAUDE_TIERS).map(t => [t.model, t]));
/** Rough US$ for n cards with a Claude tier (≈500 input and ≈1500 output tokens a card, thinking included). */
export const cardCost = (n, tier = claudeTier()) => { const t = CLAUDE_TIERS[tier]; return n * (500 * t.in + 1500 * t.out) / 1e6; };

const CFG = 'lk2.ai', OLD_KEY = 'lk2.aiKey', REVIEW = 'lk2.aiReview', USAGE = 'lk2.aiUsage';
const ls = {
  get: k => { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } },
  set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (_) {} },
};

/** Keys never contain spaces: drop line breaks or spaces that sneak in when copying on a phone. */
export const cleanKey = key => String(key || '').replace(/[\s\u200b-\u200d\ufeff]+/g, '').replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
/** Which service a key belongs to, from its well-known prefix.
 *  Gemini: new AI Studio keys ("auth keys", since May 2026) start with "AQ.", older ones with "AIza". */
export function detectProvider(key) {
  const k = cleanKey(key);
  if (/^AQ\.[\w.-]{20,}$/.test(k) || /^AIza[\w-]{20,}$/.test(k)) return 'gemini';
  if (/^sk-ant-[\w-]{10,}$/.test(k)) return 'claude';
  if (/^sk-[\w-]{10,}$/.test(k)) return 'openai';
  return null;
}

export function config() {
  try { const c = JSON.parse(ls.get(CFG) || 'null'); if (c?.key && PROVIDERS[c.provider]) return c; } catch (_) {}
  const old = ls.get(OLD_KEY); // 2.1 stored a bare Gemini key
  return old ? { provider: 'gemini', key: old, models: [] } : null;
}
const saveConfig = c => { ls.set(CFG, c ? JSON.stringify(c) : ''); ls.set(OLD_KEY, ''); ls.set('lk2.aiModel', ''); };
export const hasKey = () => !!config();
export const getKey = () => config()?.key || '';
export const provider = () => { const c = config(); return c ? { id: c.provider, ...PROVIDERS[c.provider] } : null; };
export const clearKey = () => saveConfig(null);
export const claudeTier = () => { const t = config()?.tier; return CLAUDE_TIERS[t] ? t : 'haiku'; };
export function setClaudeTier(tier) { const c = config(); if (c && CLAUDE_TIERS[tier]) saveConfig({ ...c, tier }); }
/** Paid keys: renewing older cards in the background only when the person switched it on (it costs money). */
const RENEW_PAID = 'lk2.aiRenewPaid';
export const renewPaid = () => ls.get(RENEW_PAID) === '1';
export const setRenewPaid = on => ls.set(RENEW_PAID, on ? '1' : '');
/** "Show before saving" (off by default: words are added directly). */
export const reviewFirst = () => ls.get(REVIEW) === '1';
export const setReviewFirst = on => ls.set(REVIEW, on ? '1' : '');

export class AiError extends Error { constructor(message, code) { super(message); this.code = code; } }

// ---------- Model choice: read what the key can use, pick the cheapest good one ----------
const num = s => (s || '0').split('.').map(Number).reduce((a, b, i) => a + b / 100 ** i, 0);
/** Gemini: the newest stable Flash FIRST — clearly better meanings, translations and German/English than Flash-Lite
 *  (2.16, the user found Flash-Lite cards poor). It is sometimes busy: then it is waited for (generate). Flash-Lite
 *  (fast, highest free limit) is the fallback, then the "latest" aliases. Exported for tests. */
export function pickGemini(names) {
  const ok = names.map(n => n.replace(/^models\//, '')).filter(n => /^gemini-(\d+(?:\.\d+)?)-flash(-lite)?$|^gemini-flash(-lite)?-latest$/.test(n));
  const v = n => num((/^gemini-(\d+(?:\.\d+)?)/.exec(n) || [])[1]);
  const flash = ok.filter(n => /-flash$/.test(n)).sort((a, b) => v(b) - v(a));
  const lite = ok.filter(n => /-flash-lite$/.test(n)).sort((a, b) => v(b) - v(a));
  const alias = ok.filter(n => /latest$/.test(n)).sort((a, b) => /lite/.test(a) - /lite/.test(b));
  return [...new Set([...flash.slice(0, 2), ...lite.slice(0, 2), ...alias])];
}
/** Claude: Haiku 5.5 (cheapest current model), else the newest Haiku the key offers. Exported for tests. */
export function pickClaude(ids) {
  const haiku = ids.filter(id => /haiku/.test(id));
  return [...new Set([...(ids.includes('claude-haiku-5-5') ? ['claude-haiku-5-5'] : []), ...haiku.slice(0, 2)])];
}
/** OpenAI: newest small "mini" chat model. Exported for tests. */
export function pickOpenAI(ids) {
  const mini = ids.filter(id => /^gpt-\d+(\.\d+)?o?-mini$/.test(id)).sort((a, b) => num((/\d+(\.\d+)?/.exec(b) || [])[0]) - num((/\d+(\.\d+)?/.exec(a) || [])[0]));
  return [...new Set([...mini.slice(0, 2), ...(ids.includes('gpt-4o-mini') ? ['gpt-4o-mini'] : [])])];
}

const API = {
  gemini: {
    list: key => ['https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } }],
    models: data => pickGemini((data.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name)),
    fallback: ['gemini-flash-latest', 'gemini-flash-lite-latest'],
    request: (model, prompt, key, json, _effort, think) => [`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], ...(json || think ? { generationConfig: { ...(json ? { responseMimeType: 'application/json' } : {}), ...(think ? { thinkingConfig: { thinkingLevel: think } } : {}) } } : {}) }) }],
    answer: data => {
      const cand = data?.candidates?.[0];
      if (!cand) throw new AiError(data?.promptFeedback?.blockReason ? 'İstek içerik filtresine takıldı. Kelimeleri değiştirip yeniden dene.' : 'Boş cevap geldi. Yeniden dene.', 'empty');
      if (cand.finishReason === 'MAX_TOKENS') throw truncated();
      const u = data.usageMetadata || {};
      return { text: (cand.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join(''), in: u.promptTokenCount || 0, out: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0) };
    },
  },
  claude: {
    headers: key => ({ 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }),
    list: key => ['https://api.anthropic.com/v1/models?limit=100', { headers: API.claude.headers(key) }],
    models: data => pickClaude((data.data || []).map(m => m.id)),
    fallback: ['claude-haiku-5-5'],
    request: (model, prompt, key, json, effort = 'medium') => ['https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: API.claude.headers(key),
      body: JSON.stringify({ model, max_tokens: 16000, output_config: { effort }, messages: [{ role: 'user', content: prompt }] }) }],
    answer: data => {
      if (data?.stop_reason === 'refusal') throw new AiError('Yapay zekâ bu isteği yanıtlamadı. Kelimeleri değiştirip yeniden dene.', 'empty');
      if (data?.stop_reason === 'max_tokens') throw truncated();
      return { text: (data?.content || []).filter(b => b.type === 'text').map(b => b.text).join(''), in: data?.usage?.input_tokens || 0, out: data?.usage?.output_tokens || 0 };
    },
  },
  openai: {
    list: key => ['https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + key } }],
    models: data => pickOpenAI((data.data || []).map(m => m.id)),
    fallback: ['gpt-4o-mini'],
    request: (model, prompt, key, json) => ['https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], ...(json ? { response_format: { type: 'json_object' } } : {}) }) }],
    answer: data => {
      const c = data?.choices?.[0];
      if (c?.finish_reason === 'length') throw truncated();
      return { text: c?.message?.content || '', in: data?.usage?.prompt_tokens || 0, out: data?.usage?.completion_tokens || 0 };
    },
  },
};
const truncated = () => new AiError('Cevap yarım kaldı. Daha az kelimeyle veya daha kısa bir hikâyeyle dene.', 'truncated');

/** Maps an HTTP failure to a short Turkish message. Exported for tests. */
export function classify(http, body, providerId = 'gemini') {
  const err = body?.error || {}, msg = String(err.message || ''), type = String(err.type || err.status || err.code || '');
  const name = PROVIDERS[providerId]?.short || 'Yapay zekâ';
  // 2.22.3: not "billing" for Gemini: every Gemini 429 (per minute or per day, free keys too) says "check your plan and
  // billing details". Since 2.11 that was read as "no credit": wrong message, no waiting and no Flash-Lite fallback.
  if (http === 402 || /credit balance|insufficient_quota/i.test(msg + ' ' + type) || (providerId !== 'gemini' && /billing/i.test(msg + ' ' + type)))
    return new AiError(`${name} hesabında kullanılabilir kredi yok. Hesabına kredi yükle ya da ücretsiz Gemini anahtarı kullan.`, 'billing');
  if (http === 401 || (http === 400 && /api[ _-]?key/i.test(msg + type))) return new AiError('Anahtar geçersiz. Profil › Yapay zekâ bağlantısı’ndan kontrol et.', 'key');
  if (http === 403) return new AiError('Anahtar bu hizmete izinli değil. Yeni bir anahtar oluşturup dene.', 'key');
  if (http === 404) return new AiError('Model bulunamadı.', 'model');
  // Gemini says which limit was hit: the per-minute one passes in a minute, the daily one only tomorrow
  if (http === 429 && providerId === 'gemini' && /per ?day/i.test(JSON.stringify(body || ''))) return new AiError('Gemini’nin bugünkü ücretsiz sınırı doldu. Yarın yeniden dene.', 'quota-day');
  if (http === 429) return new AiError(providerId === 'gemini' ? 'Ücretsiz kullanım sınırı şimdilik doldu. Biraz sonra yeniden dene.' : 'Çok sık istek gönderildi. Bir dakika sonra yeniden dene.', 'quota');
  if (http >= 500) return new AiError(`${name} şu an cevap vermiyor. Biraz sonra yeniden dene.`, 'server');
  return new AiError('İstek reddedildi' + (msg ? ': ' + msg.slice(0, 160) : '.'), 'other');
}

async function send(providerId, [url, init], signal) {
  let r;
  try { r = await fetch(url, { ...init, signal }); }
  catch (e) {
    if (e.name === 'AbortError') throw new AiError(signal?.reason === 'cancel' ? 'İptal edildi.' : 'Cevap çok uzun sürdü. Yeniden dene.', signal?.reason === 'cancel' ? 'cancel' : 'timeout');
    throw new AiError('İnternete veya yapay zekâ hizmetine ulaşılamadı. Bağlantını kontrol et.', 'network');
  }
  let data = null; try { data = await r.json(); } catch (_) {}
  if (!r.ok) throw classify(r.status, data, providerId);
  return data;
}

/** Pulls the text out of a Gemini answer (kept for tests and older callers). */
export const answerText = data => API.gemini.answer(data).text;

function recordUsage(providerId, inTok, outTok, model = '') {
  try {
    const month = new Date().toISOString().slice(0, 7), u = JSON.parse(ls.get(USAGE) || '{}');
    const m = u[month] ||= {}; const p = m[providerId] ||= { in: 0, out: 0, calls: 0 };
    p.in += inTok; p.out += outTok; p.calls++;
    const price = PRICE[model] || PROVIDERS[providerId]?.price;
    if (price) p.usd = (p.usd || 0) + (inTok * price.in + outTok * price.out) / 1e6; // 2.21: each model at its own price
    for (const k of Object.keys(u).sort().slice(0, -12)) delete u[k];
    ls.set(USAGE, JSON.stringify(u));
  } catch (_) {}
}
/** This month's use of the connected service: {calls, in, out, usd|null}. */
export function usageThisMonth() {
  const c = config(); if (!c) return null;
  try {
    const p = JSON.parse(ls.get(USAGE) || '{}')[new Date().toISOString().slice(0, 7)]?.[c.provider] || { in: 0, out: 0, calls: 0 };
    const price = PROVIDERS[c.provider].price;
    return { ...p, usd: p.usd ?? (price ? (p.in * price.in + p.out * price.out) / 1e6 : null), free: !PROVIDERS[c.provider].paid };
  } catch (_) { return null; }
}

/** Checks a key (reading its model list proves it works) and remembers the models it can use. 2.19: no extra test
 *  answer any more — its result was never used and it cost one of Flash's ~20 free requests a day. */
export async function connect(key) {
  key = cleanKey(key);
  const id = detectProvider(key);
  if (!id) throw new AiError('Bu bir Gemini (AQ.… veya AIza…), Claude (sk-ant-…) veya OpenAI (sk-…) anahtarına benzemiyor. Anahtarın tamamını kopyaladığından emin ol.', 'key');
  const data = await send(id, API[id].list(key));
  let models = API[id].models(data);
  if (!models.length) models = API[id].fallback;
  const cfg = { provider: id, key, models };
  saveConfig(cfg);
  return { provider: id, model: cfg.models[0] };
}
/** 2.1 name; tests and older screens. */
export const testKey = async key => { await connect(key); return true; };

// Gemini's best model is worth waiting for when it is only busy (503) or at its per-minute limit (seconds)
const BEST_WAIT = [10, 20, 40];
// Free Gemini (Oct 2026): Flash ~20 requests a day, Flash-Lite ~500. A model that said "daily limit" is skipped until
// tomorrow instead of being asked (and refused) again for every request.
// 2.19: "tomorrow" is Google's day: the free limits restart at midnight in California (Pacific time) = 11:00 in Turkey
// (10:00 in summer). Before, the phone's own day was used: a model that ran out in the afternoon was asked again after
// midnight, refused, and then skipped for the whole next day, also after Google had restarted it.
export function quotaDay(at = new Date()) {
  try { return at.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }); }
  catch (_) { return new Date(at.getTime() - 8 * 3600e3).toISOString().slice(0, 10); } // no time zone data: UTC−8
}
const DAY_OUT = 'lk2.aiDayOut';
const outToday = () => { try { const v = JSON.parse(ls.get(DAY_OUT) || 'null'); return v && v.day === quotaDay() ? v.models : []; } catch (_) { return []; } };
const markOut = model => { const m = outToday(); if (!m.includes(model)) ls.set(DAY_OUT, JSON.stringify({ day: quotaDay(), models: [...m, model] })); };
/** Gemini's best model already said "daily limit" today (Google's day): background work does not try it. */
export function bestOutToday() {
  const c = config();
  if (c?.provider !== 'gemini') return false;
  const best = pickGemini([...(c.models || []), ...API.gemini.fallback])[0];
  return !!best && outToday().includes(best);
}
/** Sends one prompt. Gemini: the best model first (also for keys saved by older versions, which put Flash-Lite
 *  first); busy → wait and ask it again; still busy, out of its daily quota, missing or not answering → the next
 *  model. onWait(seconds) is told about each wait. prefer: 'lite' puts Flash-Lite first (long stories: many requests,
 *  Flash's small daily limit stays for cards). bestOnly: no fallback (background card renewal: only the best model).
 *  While it runs, a downloaded new app version waits (busy). */
export const generate = (prompt, opts) => busy(() => generateNow(prompt, opts));
async function generateNow(prompt, { signal, json = true, onWait, prefer = 'best', bestOnly = false, onModel, onAsk, effort = 'medium' } = {}) {
  const c = config();
  if (!c) throw new AiError('Yapay zekâ bağlantısı yok.', 'nokey');
  const gemini = c.provider === 'gemini';
  let order = gemini ? pickGemini([...(c.models || []), ...API.gemini.fallback]) : [...new Set([...(c.models || []), ...API[c.provider].fallback])];
  if (gemini && prefer === 'lite') order = [...order.filter(m => /lite/.test(m)), ...order.filter(m => !/lite/.test(m))];
  if (c.provider === 'claude') order = [...new Set([CLAUDE_TIERS[claudeTier()].model, ...order])]; // the chosen model first
  if (bestOnly) order = order.slice(0, 1);
  if (gemini) { const out = outToday(), left = order.filter(m => !out.includes(m)); if (left.length) order = left; else if (bestOnly) throw new AiError('Gemini’nin bugünkü ücretsiz sınırı doldu. Yarın yeniden dene.', 'quota-day'); }
  let last, timeouts = 0; const missing = [];
  for (let mi = 0; mi < order.length; mi++) {
    const model = order[mi];
    for (let attempt = 0; ; attempt++) {
      // 2.21: 3 / 4 minutes (was 1.5 / 2.5): a long answer that is still being written is not thrown away.
      // 2.22.3: Gemini 6 minutes: in a real test (busy hours) Flash took 110–290 s for 5 cards; at 3 minutes the cards
      // were thrown away and made again by a weaker model.
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort('timeout'), gemini ? 360_000 : 240_000);
      const onAbort = () => ctrl.abort('cancel'); signal?.addEventListener('abort', onAbort);
      try {
        onAsk?.(model);
        const out = API[c.provider].answer(await send(c.provider, API[c.provider].request(model, prompt, c.key, json, effort), ctrl.signal));
        recordUsage(c.provider, out.in, out.out, model);
        if (!out.text.trim()) throw new AiError('Boş cevap geldi. Yeniden dene.', 'empty');
        if (missing.length) saveConfig({ ...c, models: (c.models || []).filter(m => !missing.includes(m)) }); // not asked again
        onModel?.(model);
        return out.text;
      } catch (e) {
        last = e;
        if (e.code === 'cancel') throw e;
        if (gemini && mi === 0 && ['server', 'quota'].includes(e.code) && attempt < BEST_WAIT.length) {
          onWait?.(BEST_WAIT[attempt]);
          await pause(BEST_WAIT[attempt] * 1000, signal);
          continue;
        }
        if (e.code === 'model') missing.push(model);
        if (gemini && e.code === 'quota-day') markOut(model);
        const next = ['model', 'server'].includes(e.code) || (gemini && (e.code === 'quota' || e.code === 'quota-day' || (e.code === 'timeout' && timeouts++ < 1)));
        if (!next) throw e;
        break;
      } finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
    }
  }
  throw last;
}

/** Asks once more when the answer cannot be read (small models sometimes break the JSON). */
const BROKEN = 'Yapay zekânın cevabı bozuk geldi (iki kez). Biraz sonra yeniden dene.';
export async function generateParsed(prompt, parse, { signal, onRetry, onWait, prefer, bestOnly, onModel, onAsk } = {}) {
  for (let attempt = 0; ; attempt++) {
    const text = await generate(prompt, { signal, onWait, prefer, bestOnly, onModel, onAsk });
    try { return parse(text); }
    catch (e) { if (e instanceof AiError || attempt >= 1) throw e instanceof AiError ? e : new AiError(BROKEN, 'format'); onRetry?.(); }
  }
}

/** Prepares cards for many words in small batches; returns one pack text (old file format). Cards carry the version of
 *  the card rules (gen) so older cards can be renewed. context: {word: sentence it came from} — that meaning must be on
 *  the card. keepWords + bestOnly: renewal of existing cards (same word, best model only). */
export const prepareCards = (lang, words, opts) => busy(() => prepareCardsNow(lang, words, opts));
async function prepareCardsNow(lang, words, { onProgress, signal, context = null, keepWords = false, bestOnly = false, chunk = CHUNK } = {}) {
  const local = new Map();
  if (!keepWords) words = words.filter(w => {
    const card = archiveCard(lang, w, context?.[w]);
    if (card && (!local.has(card.word) || card.sourceSentence)) local.set(card.word, card);
    return !card;
  });
  const chunks = [];
  for (let i = 0; i < words.length; i += chunk) chunks.push(words.slice(i, i + chunk));
  const perChunk = new Array(chunks.length);
  let next = 0, finished = 0, failed = null;
  onProgress?.(0, chunks.length);
  const one = async i => {
    // many words = many requests: a busy AI or the per-minute limit is waited out instead of losing the batch
    const onWait = s => onProgress?.(finished, chunks.length, 'wait', s);
    const onAsk = m => onProgress?.(finished, chunks.length, 'ask', m);
    let used = '';
    const data = await patiently(() => generateParsed(cardPrompt(lang, chunks[i], { focus: focus(), context, keepWords }), extractJson, { signal, onWait, bestOnly, onAsk, onModel: m => { used = m; } }), { signal, onWait });
    const list = Array.isArray(data) ? data : Array.isArray(data?.cards) ? data.cards : [];
    // made by Flash-Lite (Flash's daily limit was used up): marked one version lower, so Flash renews it on a later day
    const gen = /flash-lite/.test(used) ? CARD_RULES_VERSION - 1 : CARD_RULES_VERSION;
    perChunk[i] = [];
    for (const c of list) {
      if (!c || typeof c !== 'object') continue;
      const asked = chunks[i].find(w => [c.asked, c.word, [c.grammar?.article, c.word].filter(Boolean).join(' ')]
        .some(value => typeof value === 'string' && value.toLowerCase() === w.toLowerCase()));
      const sourceSentence = asked && context && Object.hasOwn(context, asked) ? context[asked] : undefined;
      perChunk[i].push(tidyCard(keepOwnVerb({ ...c, gen, sourceSentence }, lang), lang)); // 2.22.1–2: only the card's own word
    }
    perChunk[i] = await reviewTurkish(lang, perChunk[i], signal);
  };
  // 2.21: several requests at once — free Gemini 2 (its per-minute limit), paid services 3
  const worker = async () => {
    while (!failed && next < chunks.length) {
      const i = next++;
      try { await one(i); finished++; onProgress?.(finished, chunks.length); }
      catch (e) { failed ||= e; }
    }
  };
  const parallel = config()?.provider === 'gemini' ? 2 : 3;
  await Promise.all(Array.from({ length: Math.min(parallel, chunks.length) }, worker));
  if (failed) throw failed;
  const cards = [...local.values(), ...perChunk.flat()];
  onProgress?.(chunks.length, chunks.length);
  return JSON.stringify({ format: LANGS[lang].format, language: lang, cards });
}

export const writeStory = (lang, options, { signal } = {}) => generate(storyPrompt(lang, options), { signal });

// The free Gemini tier answers "busy" (503) or "too many requests per minute" (429) during long stories. These are
// waited out (15 s, 30 s, 60 s) instead of ending the story.
const PATIENCE = [15, 30, 60];
/** 2.22.3: a second look at the Turkish of new cards (free Gemini only; paid keys would pay twice). Flash-Lite, thinking
 *  first: it has the large daily limit, so Flash's ~20 requests stay for cards. Never in the way: busy, out of quota or an
 *  answer that cannot be read leaves the cards as they are. Exported for tests. */
export async function reviewTurkish(lang, cards, signal) {
  const c = config();
  if (c?.provider !== 'gemini' || !cards.length) return cards;
  const out = outToday();
  const lite = pickGemini([...(c.models || []), ...API.gemini.fallback]).find(m => /lite/.test(m) && !out.includes(m));
  if (!lite) return cards;
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort('timeout'), 90_000);
  const onAbort = () => ctrl.abort('cancel'); signal?.addEventListener('abort', onAbort);
  try {
    const res = API.gemini.answer(await send('gemini', API.gemini.request(lite, reviewPrompt(lang, cards), c.key, true, null, 'high'), ctrl.signal));
    recordUsage('gemini', res.in, res.out, lite);
    return applyTurkishFixes(cards, extractJson(res.text)?.fixes);
  } catch (e) {
    if (e.code === 'cancel') throw e;
    if (e.code === 'quota-day') markOut(lite);
    return cards;
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
}

/** Tests: every wait is shortened (scale 0.01 = a hundred times faster). */
export const timing = { scale: 1 };
const pause = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) { reject(new AiError('İptal edildi.', 'cancel')); return; }
  const t = setTimeout(resolve, ms * timing.scale);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new AiError('İptal edildi.', 'cancel')); }, { once: true });
});
async function patiently(fn, { signal, onWait } = {}) {
  for (let i = 0, timeouts = 0; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (e.code === 'cancel' || !['quota', 'server', 'timeout', 'network'].includes(e.code) || i >= PATIENCE.length) throw e;
      if (e.code === 'timeout' && timeouts++ >= 1) throw e; // 2.21: one more try only (each can take minutes)
      onWait?.(PATIENCE[i]);
      await pause(PATIENCE[i] * 1000, signal);
    }
  }
}

/** Long stories: a plan first, then the chapters in small parts (size.perPart; each part sees the whole plan and the
 *  last paragraph before it). Returns {text (story file JSON), incomplete, continuation}. If a later part still fails
 *  after waiting, the chapters written so far are kept and `continuation` (the plan) lets the book be finished later
 *  (resume: {plan, chapters}). onProgress(done, total, phase) with phase 'plan' | 'write' | 'wait' (+ seconds). */
export const writeLongStory = (lang, opts, more) => busy(() => writeLongStoryNow(lang, opts, more));
async function writeLongStoryNow(lang, opts, { signal, onProgress, onRetry, resume = null } = {}) {
  const size = storySize(opts.length, opts.level);
  let plan = resume?.plan;
  if (!plan) {
    onProgress?.(0, size.chapters, 'plan');
    plan = await patiently(() => generateParsed(storyPlanPrompt(lang, opts), text => {
      const j = extractJson(text);
      if (!Array.isArray(j?.chapters) || j.chapters.length < 2) throw new Error('Plan eksik geldi.');
      return j;
    }, { signal, onRetry, prefer: 'lite', onWait: s => onProgress?.(0, size.chapters, 'wait', s) }), { signal, onWait: s => onProgress?.(0, size.chapters, 'wait', s) });
    plan.chapters = plan.chapters.slice(0, size.chapters);
  }
  const n = plan.chapters.length, chapters = [...(resume?.chapters || [])], glossary = {}, parts = [];
  for (let i = chapters.length; i < n; i += size.perPart) parts.push([i + 1, Math.min(n, i + size.perPart)]);
  const words = opts.words || [], wordsFor = k => words.filter((_, i) => i % Math.max(1, parts.length) === k);
  let incomplete = false;
  for (let k = 0; k < parts.length; k++) {
    const [from, to] = parts[k];
    onProgress?.(from - 1, n, 'write');
    try {
      const part = await patiently(() => generateParsed(storyPartPrompt(lang, opts, plan, from, to, { words: wordsFor(k), previous: chapters.at(-1)?.blocks.at(-1) || '' }), text => {
        const j = extractJson(text), list = Array.isArray(j) ? j : j?.chapters;
        if (!Array.isArray(list) || !list.length || list.some(c => !Array.isArray(c?.blocks) || !c.blocks.length)) throw new Error('Bölümler eksik geldi.');
        return { list, glossary: (!Array.isArray(j) && j.glossary) || {} };
      }, { signal, onRetry, prefer: 'lite', onWait: s => onProgress?.(from - 1, n, 'wait', s) }), { signal, onWait: s => onProgress?.(from - 1, n, 'wait', s) });
      part.list.slice(0, to - from + 1).forEach((c, i) => {
        const planned = plan.chapters[from - 1 + i] || {};
        chapters.push({ chapter: c.chapter || planned.chapter || `${from + i}`, blocks: c.blocks.map(String), ...(planned.scene ? { scene: planned.scene } : {}) });
      });
      Object.assign(glossary, part.glossary);
    } catch (e) {
      if (e.code === 'cancel' || !chapters.length) throw e;
      incomplete = true; break;
    }
  }
  onProgress?.(chapters.length, n, 'write');
  const keep = { level: opts.level, length: opts.length, genre: opts.genre || '', topic: opts.topic || '', words };
  return {
    incomplete,
    continuation: incomplete ? { plan: { title: plan.title, characters: plan.characters || '', chapters: plan.chapters }, opts: keep } : null,
    text: JSON.stringify({ schema: LANGS[lang].storySchema, language: lang, title: plan.title, level: opts.level,
      description: plan.description || '', characters: plan.characters || '', glossary, chapters }),
  };
}

/** Keeps only a safe, self-contained SVG picture (no scripts, events, links or embedded files). Exported for tests. */
export function cleanSvg(text) {
  let svg = String(text || '').replace(/```(?:svg|xml|html)?/gi, '');
  const a = svg.indexOf('<svg'), b = svg.lastIndexOf('</svg>');
  if (a < 0 || b < a) return null;
  svg = svg.slice(a, b + 6);
  if (svg.length > 400_000) return null;
  if (/<\s*(script|foreignObject|iframe|object|embed|image|use|a|style)\b/i.test(svg)) return null;
  if (/\son[a-z]+\s*=|javascript:|data:|https?:|@import/i.test(svg.replace(/xmlns(:\w+)?="http:\/\/www\.w3\.org\/[^"]*"/g, ''))) return null;
  if (!/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  // pictures need a real size inside <img>; default to the 4:3 page the prompt asks for
  const root = /^<svg\b[^>]*>/.exec(svg)[0];
  if (!/\swidth=/.test(root)) svg = svg.replace('<svg', '<svg width="800" height="600"');
  if (!/\sviewBox=/.test(root)) svg = svg.replace('<svg', '<svg viewBox="0 0 800 600"');
  return svg;
}

/** A free picture for one chapter: the connected text AI draws it as SVG. Returns an SVG data URL or null. */
export async function drawScene(scene, { title = '', signal } = {}) {
  // the light model draws (2.19): when the picture service is down a book needs one drawing per chapter, which
  // would use up the best model's small daily share
  const svg = cleanSvg(await generate(scenePrompt(scene, { title }), { signal, json: false, prefer: 'lite' }));
  return svg ? 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg))) : null;
}
