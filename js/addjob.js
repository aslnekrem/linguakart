// 2.26 Kelime ekleme işi. The user (09.12.2026): "kartlar oluşturulurken başka bir ekrana geçip döndüğümde devam eden
// süreç kayboluyor", "10/48'di sonra kayboldu", "eklendi diye popup kaybolmasın, biz çarpıya basalım". Before, the work
// lived inside the Ekle screen: leaving it hid the progress (and a second tap started it again), and one failed batch
// threw away every card of its round of 40. Now there is ONE job per person and language, outside every screen:
// - it goes on while the person moves around (a small bar above the tabs shows it; Ekle shows the details);
// - every batch of 5 is saved as soon as it is ready, so a failure later never takes back what is done;
// - the words not done yet are kept on the phone (the "waiting" list, with their list): when iPhone closes the app, the
//   job goes on at the next start; a lost connection is tried again by itself (20 s, 1 min, 3 min, and when the app is
//   opened again); the daily limit sends the rest to the next day, as before;
// - the result stays until × is pressed.
import { state, onChange, importCards, saveList, removePending, addPending, pendingContext, deleteCards } from './state.js';
import { parseCardPack, displayWord } from './model.js';
import * as ai from './ai.js';
import { cardFinder, remainingWords, queueForTomorrow } from './quickadd.js';
import { archiveEntry } from './archive.js';
import { pkey } from './profiles.js';

const key = lang => pkey('lk2.addJob.' + lang);
const RETRY = [20, 60, 180];               // seconds before trying again by itself after a lost connection or a busy AI
const TRANSIENT = ['network', 'timeout', 'server', 'quota', 'format', 'empty', 'truncated'];
const cache = new Map();                   // lang -> job (the stored copy, read once)
const subs = new Set();
let runner = null, retryTimer = 0, chain = Promise.resolve();
// 2.30: a result that ended before this start of the app is not shown again (the user, 13.12.2026: 48 words added,
// the app closed and opened, "48 kelime hâlâ oradaydı"). Nothing is lost: words that could not be prepared wait in the
// waiting list ("N kelime kart bekliyor" on Ekle). A job that was still running goes on as before.
const OPENED = Date.now();

/** Calls fn after every change of the job (progress, result, error). Returns the unsubscribe function. */
export const onJob = fn => (subs.add(fn), () => subs.delete(fn));
const emit = () => [...subs].forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

function load(lang) {
  if (cache.has(lang)) return cache.get(lang);
  let J = null;
  try { J = JSON.parse(localStorage.getItem(key(lang)) || 'null'); } catch (_) {}
  if (!J || !Array.isArray(J.left)) J = null;
  if (J && J.status === 'done' && (J.endedAt || 0) < OPENED) { J = null; try { localStorage.removeItem(key(lang)); } catch (_) {} }
  cache.set(lang, J);
  return J;
}
function save(J) {
  J.updatedAt = Date.now();
  try { localStorage.setItem(key(J.lang), JSON.stringify(J)); } catch (_) {}
}
function drop(lang) { cache.set(lang, null); try { localStorage.removeItem(key(lang)); } catch (_) {} }

/** The job of the open language, or null. status: running | waiting (tries again by itself) | stopped | error | done */
export const currentJob = () => load(state.lang);
/** While a batch is being prepared: the model and the end of a wait ("busy, trying again in N s"). */
export const liveInfo = () => (runner && runner.lang === state.lang ? { model: runner.model, waitUntil: runner.waitUntil, startedAt: runner.startedAt } : null);
export const jobActive = J => !!J && (J.status === 'running' || J.status === 'waiting');
export const doneCount = J => J.total - J.left.length;

/** Adds words to the job (a new one when none is open) and starts it. entries: [{w, l}] (l: list id or '').
 *  The words also go into the waiting list, so nothing is lost if the app is closed. Returns how many were added.
 *  2.27 (the reader): context = {word: the sentence it was met in} — kept with the waiting word, so the card gets the
 *  meaning the word has THERE, also after a restart; source = how the waiting list shows it ('story' from a book). */
export async function startJob(entries, { context = {}, source = 'add' } = {}) {
  const lang = state.lang;
  let J = load(lang);
  if (!J || J.status === 'done') {
    J = { v: 1, lang, status: 'running', startedAt: Date.now(), total: 0, left: [], saved: [], existing: [], invalid: [], missing: [], quota: [], lists: [], retries: 0, error: null };
    cache.set(lang, J);
  }
  const have = new Set(J.left.map(x => x.w.toLowerCase()));
  const fresh = [];
  for (const { w, l = '' } of entries) {
    const word = String(w || '').trim(), k = word.toLowerCase();
    if (!word || have.has(k)) continue;
    have.add(k); fresh.push({ w: word, l: l || '' });
  }
  // the same words again after a stop or an error: the job goes on with them
  if (!fresh.length && (jobActive(J) || !J.left.length)) return 0;
  for (const [l, words] of groups(fresh)) await addPending(words, source, context, l || null);
  J.left.push(...fresh); J.total += fresh.length;
  if (J.status !== 'running') { J.status = 'running'; J.error = null; J.retries = 0; }
  save(J); emit();
  pump();
  return fresh.length;
}
const groups = entries => { const m = new Map(); for (const x of entries) m.set(x.l || '', [...(m.get(x.l || '') || []), x.w]); return m; };

/** "Durdur": the batch at work is given up; the words wait (they are in the waiting list and in the job). */
export function stopJob() {
  const J = currentJob();
  if (!J) return;
  clearTimeout(retryTimer);
  if (runner && runner.lang === J.lang) { runner.why = 'cancel'; runner.ctrl.abort('cancel'); return; }
  if (jobActive(J)) { J.status = 'stopped'; save(J); emit(); }
}
/** "Yeniden dene" / "Devam et" / "Şimdi dene". */
export function retryJob() {
  const J = currentJob();
  if (!J || runner) return;
  if (J.missing.length) { J.left.push(...J.missing); J.missing = []; }
  if (!J.left.length) return;
  J.status = 'running'; J.error = null; J.retries = 0; save(J); emit();
  pump();
}
/** ×: the result goes away (words not done stay in the waiting list, shown on Ekle). Not while it runs. */
export function dismissJob() {
  const J = currentJob();
  if (!J || jobActive(J)) return;
  drop(J.lang); emit();
}
/** "Geri al": the cards this job added are deleted. Returns how many. */
export async function undoJob() {
  const J = currentJob();
  if (!J || jobActive(J)) return 0;
  const ids = J.saved.filter(id => state.byId.has(id));
  await deleteCards(ids);
  drop(J.lang); emit();
  return ids.length;
}

/** At start, on coming back to the app, back online, or back in this language: a job that was at work goes on. */
export function resumeJob({ now = false } = {}) {
  const J = currentJob();
  if (!J || runner) return;
  if (J.status === 'waiting') {
    if (now || J.retryAt <= Date.now()) { J.status = 'running'; save(J); emit(); }
    else { schedule(J); return; }
  }
  if (J.status === 'running') pump();
}
function schedule(J) {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => resumeJob(), Math.max(0, J.retryAt - Date.now()));
}

// saves one after another: two batches finishing together must not both rewrite the same list from the same old copy
const serial = fn => { const p = chain.then(fn); chain = p.catch(() => {}); return p; };

async function pump() {
  const J = currentJob();
  if (!J || runner || J.status !== 'running') return;
  if (!J.left.length) { finish(J); return; }
  const R = runner = { lang: J.lang, ctrl: new AbortController(), why: '', working: new Set(), model: '', waitUntil: 0, startedAt: Date.now(), failure: null };
  emit();
  // the next batch: up to 5 words meant for the same list, none of them already at work
  const take = () => {
    const free = J.left.filter(x => !R.working.has(x.w));
    if (!free.length) return null;
    // Save ready cards separately so a connection failure cannot discard them.
    const context = pendingContext(free.map(x => x.w));
    const ready = free.filter(x => archiveEntry(J.lang, x.w, context[x.w]));
    const pool = ready.length ? ready : free;
    const l = pool[0].l || '', chunk = pool.filter(x => (x.l || '') === l).slice(0, ai.CHUNK);
    chunk.forEach(x => R.working.add(x.w));
    return { words: chunk.map(x => x.w), listId: l && state.lists.some(z => z.id === l) ? l : null };
  };
  const worker = async () => {
    for (let c; !R.failure && !R.ctrl.signal.aborted && (c = take());) {
      try { await batch(J, R, c); J.retries = 0; }
      catch (e) { R.failure ||= e; }
      finally { c.words.forEach(w => R.working.delete(w)); emit(); }
    }
  };
  // 2.21: several requests at once — free Gemini 2 (its per-minute limit), paid services 3
  const parallel = ai.provider()?.id === 'gemini' ? 2 : 3;
  await Promise.all(Array.from({ length: parallel }, worker));
  await chain;
  runner = null;
  await settle(J, R);
}

async function batch(J, R, { words, listId }) {
  // a word that got its card meanwhile (e.g. typed twice) just goes into the list
  const cardOf = cardFinder(), known = [], ask = [];
  for (const w of words) { const c = cardOf(w); if (c) known.push([w, c]); else ask.push(w); }
  if (known.length) await serial(async () => {
    const list = listId && state.lists.find(l => l.id === listId);
    if (list) await saveList({ ...list, cardIds: [...new Set([...list.cardIds, ...known.map(([, c]) => c.id)])] });
    J.existing.push(...known.map(([, c]) => displayWord(c)));
    await removePending(known.map(([w]) => w));
    done(J, known.map(([w]) => w), listId);
  });
  if (!ask.length) return;
  const context = pendingContext(ask);
  if (!ai.hasKey() && ask.some(w => !archiveEntry(J.lang, w, context[w]))) throw Object.assign(new Error('Yapay zekâ bağlı değil. Profil’den bağlayınca kalan kelimeler hazırlanır.'), { code: 'nokey' });
  const text = await ai.prepareCards(J.lang, ask, { signal: R.ctrl.signal, context, onProgress: (i, n, phase, x) => {
    if (phase === 'ask') R.model = x; else if (phase === 'wait') R.waitUntil = Date.now() + x * 1000;
    emit();
  } });
  await serial(async () => {
    if (state.lang !== J.lang) throw Object.assign(new Error('Dil değişti.'), { code: 'lang' });
    const parsed = parseCardPack(text, J.lang, state.byKey);
    const fresh = parsed.items.filter(i => i.status === 'new');
    // with a list (2.20): new cards AND words that already had a card go into it
    const saved = fresh.length || listId ? await importCards(listId ? parsed.items : fresh, { listId }) : [];
    const missing = remainingWords(ask, parsed.items);
    await removePending([...ask.filter(w => !missing.includes(w)), ...saved.map(c => c.word), ...saved.map(displayWord)]);
    J.saved.push(...saved.map(c => c.id));
    J.existing.push(...parsed.items.filter(i => i.status === 'existing').map(i => displayWord(i.card)));
    J.invalid.push(...parsed.items.filter(i => i.status === 'invalid').map(i => ({ word: i.draft?.word || '?', why: i.errors[0] || '' })));
    J.missing.push(...missing.map(w => ({ w, l: listId || '' })));
    done(J, ask, listId);
    // the reader marks the word as "mine" in the text and an open word panel shows "Kartı gör"
    if (typeof document !== 'undefined') for (const card of saved) document.dispatchEvent(new CustomEvent('lk-card-made', { detail: { key: card.word.toLowerCase(), card } }));
  });
}
function done(J, words, listId) {
  const gone = new Set(words);
  J.left = J.left.filter(x => !gone.has(x.w));
  if (listId && !J.lists.includes(listId)) J.lists.push(listId);
  save(J); emit();
}

async function settle(J, R) {
  if (R.why === 'lang' || state.lang !== J.lang) { emit(); return; }   // goes on when this language is open again
  const e = R.failure;
  if (R.why === 'cancel' || e?.code === 'cancel') { J.status = 'stopped'; J.error = null; save(J); emit(); return; }
  if (!e) { if (J.left.length) return pump(); finish(J); return; }      // words added while the last batch ran
  if (e.code === 'quota-day') {
    // the rest waits for Google's next day and is prepared by itself then, each word into its list (as before)
    for (const [l, words] of groups(J.left)) await queueForTomorrow(words, pendingContext(words), l || null);
    J.quota.push(...J.left.map(x => x.w)); J.left = [];
    finish(J);
    return;
  }
  if (TRANSIENT.includes(e.code) && (J.retries || 0) < RETRY.length) {
    J.status = 'waiting'; J.retryAt = Date.now() + RETRY[J.retries || 0] * 1000 * ai.timing.scale; J.retries = (J.retries || 0) + 1;
    J.error = { code: e.code, message: e.message || String(e) };
    save(J); emit(); schedule(J);
    return;
  }
  fail(J, e);
}
function fail(J, e) { J.status = 'error'; J.error = { code: e.code || 'other', message: e.message || String(e) }; save(J); emit(); }
function finish(J) { J.status = 'done'; J.endedAt = Date.now(); J.error = null; save(J); emit(); }

// another language opened: the batch at work is given up (its words wait); back in a language, its job goes on
onChange(what => {
  if (what !== 'lang') return;
  if (runner && runner.lang !== state.lang) { runner.why = 'lang'; runner.ctrl.abort('cancel'); }
  emit(); resumeJob();
});
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resumeJob({ now: true }); });
  window.addEventListener('online', () => resumeJob({ now: true }));
}

/** Tests. */
export const _test = { get runner() { return runner; }, reset() { clearTimeout(retryTimer); cache.clear(); } };
