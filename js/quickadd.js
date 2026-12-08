// Direct adding: words -> connected AI -> cards saved at once (with an undo), used by
// Kelime ekle, the reader's word panel and the "words waiting" banner.
import { h, icon, toast, sheet, todayKey } from './ui.js';
import { state, importCards, removePending, deleteCard, addPending, pendingContext } from './state.js';
import * as db from './db.js';
import { parseCardPack, displayWord, cardKey } from './model.js';
import * as ai from './ai.js';
import { CARD_RULES_VERSION } from './prompts.js';
import { isBusy, IN_USE } from './updates.js';
import { pkey } from './profiles.js';

export const QUOTA_QUEUED = 'Gemini’nin bugünkü ücretsiz sınırı doldu; kelime bekleme listesine alındı, yarın uygulamayı açınca kendiliğinden hazırlanır.';

/** Match only valid cards, including a dictionary form returned for the requested inflection. */
export function remainingWords(words, items) {
  const got = new Set(items.filter(i => i.card).flatMap(i => [i.asked, i.card.word, displayWord(i.card)])
    .filter(Boolean).map(w => w.toLowerCase()));
  return words.filter(w => !got.has(w.toLowerCase()) && !state.byKey.has(cardKey({ word: w, lang: state.lang })));
}

/** The card of a typed word, if there is one: same key, same shown form ("der See"), or "sich …" for a German verb
 *  (2.20). Used by Kelime ekle and by a list's own add box (2.22.5). */
export function cardFinder() {
  const byDisplay = new Map(state.cards.map(c => [displayWord(c).toLowerCase(), c]));
  return w => state.byKey.get(cardKey({ word: w, lang: state.lang })) || byDisplay.get(w.toLowerCase())
    || (state.lang === 'de' ? state.byKey.get(cardKey({ word: 'sich ' + w, lang: 'de' })) : null) || null;
}

/** Prepares and saves cards for `words`. Returns {saved, existing, invalid, missing}. Nothing is saved on error. */
export async function autoAddWords(words, { onProgress, signal, listId = null, context = null } = {}) {
  const lang = state.lang;
  const text = await ai.prepareCards(lang, words, { onProgress, signal, context: { ...pendingContext(words), ...context } });
  if (state.lang !== lang) throw new Error('Dil değişti. Kelimelerini eklemek için önceki dile dön.');
  const parsed = parseCardPack(text, state.lang, state.byKey);
  const fresh = parsed.items.filter(i => i.status === 'new');
  // with a list (2.20): new cards AND words that already had a card go into it
  const saved = fresh.length || listId ? await importCards(listId ? parsed.items : fresh, { listId }) : [];
  const missing = remainingWords(words, parsed.items);
  await removePending([...words.filter(w => !missing.includes(w)), ...saved.map(c => c.word), ...saved.map(displayWord)]);
  return {
    saved,
    existing: parsed.items.filter(i => i.status === 'existing').map(i => displayWord(i.card)),
    invalid: parsed.items.filter(i => i.status === 'invalid').map(i => ({ word: i.draft?.word || '?', why: i.errors[0] || '' })),
    missing,
  };
}

/** Short summary after a direct add: what was added (tap to open), what was skipped, and "undo". */
export function resultSheet(r, { onUndo, onRetry } = {}) {
  if (!r.saved.length && !r.existing.length && !r.invalid.length && !r.missing.length) return;
  sheet(close => h('div.add-result#add-result',
    r.saved.length ? h('ul.result-cards', r.saved.slice(0, 30).map(c => h('li', h('a', { href: '#/kelime/' + c.id, onclick: () => close() },
      h('strong', displayWord(c)), h('span', c.meanings.find(m => m.tr)?.tr || ''), icon('chevron'))))) : null,
    r.saved.length > 30 ? h('p.muted', `… ve ${r.saved.length - 30} kart daha.`) : null,
    r.listName ? h('p.ok-text#add-result-list', `Hepsi “${r.listName}” listesinde.`) : null,
    r.existing.length ? h('p.muted', `Zaten vardı: ${r.existing.join(', ')}`) : null,
    r.missing.length ? h('p.warn', `Hazırlanamadı: ${r.missing.join(', ')}. Yazımı kontrol edip yeniden dene.`) : null,
    r.invalid.length ? h('p.warn', `Hatalı geldi, eklenmedi: ${r.invalid.map(x => x.word).join(', ')}`) : null,
    h('div.row-end',
      r.saved.length ? h('button.btn.ghost#add-undo', { type: 'button', onclick: async () => {
        for (const c of r.saved) await deleteCard(c.id);
        close(); toast(`${r.saved.length} kart geri alındı.`, 'info'); onUndo?.();
      } }, 'Geri al') : null,
      r.missing.length && onRetry ? h('button.btn.primary#add-result-retry', { type: 'button', onclick: () => { close(); onRetry(); } }, `Kalan ${r.missing.length} kelimeyi yeniden dene`) :
      h('button.btn.primary#add-result-ok', { type: 'button', onclick: () => close() }, 'Tamam'))),
  { title: r.saved.length ? `${r.saved.length} kart eklendi` : 'Yeni kart eklenmedi' });
}

/** Turns a failure into one toast. */
export function aiErrorToast(e) {
  if (e.code === 'cancel') return toast('Durduruldu. Hiçbir şey eklenmedi.', 'info');
  toast(e.message || String(e), e.code === 'timeout' ? 'info' : 'error', 5500);
}

// ---------- Gemini's daily free limit: words wait and are prepared on a later day ----------
const QUOTA_AT = 'quotaDayAt', RETRY_AT = 'quotaRetryAt';
/** The daily limit was reached: the words go to the waiting list (marked 'quota'), with the list they were meant
 *  for (2.20). Returns how many were added. */
export async function queueForTomorrow(words, context = {}, listId = null) {
  const n = await addPending(words, 'quota', context, listId);
  if (!(await db.getMeta(QUOTA_AT, 0))) await db.setMeta(QUOTA_AT, Date.now());
  await db.setMeta(RETRY_AT, Date.now());
  return n;
}
export const waitingForQuota = () => state.pending.filter(p => p.source === 'quota');

/** Prepares waiting words (items of state.pending), each group with the list it was meant for. Returns one merged
 *  result like autoAddWords. */
export async function prepareWaiting(items, opts = {}) {
  const groups = new Map();
  for (const p of items) { const k = p.listId && state.lists.some(l => l.id === p.listId) ? p.listId : ''; groups.set(k, [...(groups.get(k) || []), p.word]); }
  const all = { saved: [], existing: [], invalid: [], missing: [] };
  for (const [listId, words] of groups) {
    const r = await autoAddWords(words, { ...opts, listId: listId || null });
    for (const k of Object.keys(all)) all[k].push(...r[k]);
  }
  return all;
}

let retrying = false;
/** Prepares the waiting words quietly: not on the day the limit was hit, then at most every 2 hours
 *  (the free limit resets once a day; opening the app very early may still be too soon). */
export async function maybeRetryPending({ force = false } = {}) {
  if (retrying || !ai.hasKey()) return null;
  const waiting = waitingForQuota();
  if (!waiting.length) return null;
  if (!force) {
    const [first, last] = await Promise.all([db.getMeta(QUOTA_AT, 0), db.getMeta(RETRY_AT, 0)]);
    if (first && ai.quotaDay(new Date(first)) === ai.quotaDay()) return null; // Google's day (2.19): it restarts at 11:00 in Turkey
    if (last && Date.now() - last < 2 * 3600e3) return null;
  }
  retrying = true;
  try {
    await db.setMeta(RETRY_AT, Date.now());
    const r = await prepareWaiting(waiting.slice(0, 80)); // a long list waits too (2.20): 80 words = 10 requests
    if (!waitingForQuota().length) await db.setMeta(QUOTA_AT, 0);
    if (r.saved.length) toast(`Bekleyen ${r.saved.length} kelime hazırlandı ve eklendi.`, 'ok', 5000);
    return r;
  } catch (e) {
    if (force) aiErrorToast(e);   // asked by hand: say why; on its own: try again later quietly
    return null;
  } finally { retrying = false; }
}

// ---------- 2.17: older cards get the richer content (several meanings, examples across them) in the background ----------
// Quietly, a few a day: free Gemini Flash allows only ~20 requests a day and the person's own new words come first.
// Kept: id, review history, lists, "learned". Cards changed by hand (edited) are never touched. Only the best model is
// used (no fallback): a card renewed with the light model would not be better. A card that fails twice is left as it is.
const RENEW = { batch: 8, perDay: 6, gap: 30_000 };   // 8 words a request, at most 6 requests (48 cards) a day, 30 s apart
// 2.21: a paid key (Claude, OpenAI) renews only when the person switched it on (it costs money); it has no small daily
// limit, so it goes faster: 10 cards at a time, at most 30 times (300 cards) a day
const RENEW_PAID = { batch: 10, perDay: 30, gap: 5_000 };
const tries = () => { try { return JSON.parse(localStorage.getItem(pkey('lk2.renewTries')) || '{}'); } catch (_) { return {}; } };
const saveTries = t => { try { localStorage.setItem(pkey('lk2.renewTries'), JSON.stringify(t)); } catch (_) {} };
const renewDay = () => { try { const v = JSON.parse(localStorage.getItem(pkey('lk2.renewDay')) || 'null'); return v && v.day === todayKey() ? v : { day: todayKey(), n: 0, stop: false }; } catch (_) { return { day: todayKey(), n: 0, stop: false }; } };
const saveRenewDay = v => { try { localStorage.setItem(pkey('lk2.renewDay'), JSON.stringify(v)); } catch (_) {} };
/** Cards still made with older card rules (this language). */
export function cardsToRenew() {
  const t = tries();
  return state.cards.filter(c => (c.gen || 1) < CARD_RULES_VERSION && !c.edited && (t[c.id] || 0) < 2);
}
const nap = ms => new Promise(r => setTimeout(r, ms));
let renewing = false;
/** Runs while the app is in front: one small batch, a pause, the next… until today's share is used. */
export async function renewOldCards({ gap = null } = {}) {
  // 2.19: free Gemini key; 2.21: a paid key only when switched on in Profil › Yapay zekâ bağlantısı
  const free = ai.provider()?.id === 'gemini', R = free ? RENEW : RENEW_PAID;
  if (renewing || !ai.hasKey() || !(free || ai.renewPaid())) return;
  gap ??= R.gap;
  try { if (localStorage.getItem('lk2.noRenew')) return; } catch (_) {} // switched off (browser tests)
  renewing = true;
  try {
    while (document.visibilityState === 'visible') {
      const day = renewDay();
      if (day.stop || day.n >= R.perDay) return;
      if (ai.bestOutToday()) return; // the best model's daily share is used up (Google's day): no request, no count
      if (isBusy() || IN_USE.test(location.hash)) { await nap(gap); continue; } // the person's own work first
      const todo = cardsToRenew().slice(0, R.batch);
      if (!todo.length) return;
      saveRenewDay({ ...day, n: day.n + 1 });
      const t = tries(); for (const c of todo) t[c.id] = (t[c.id] || 0) + 1; saveTries(t);
      try {
        const context = Object.fromEntries(todo.filter(c => c.sourceSentence).map(c => [displayWord(c), c.sourceSentence]));
        // free Gemini: all 8 in one request (its daily limit counts requests); paid: 5 a request, sent together
        const text = await ai.prepareCards(state.lang, todo.map(displayWord), { keepWords: true, bestOnly: true, context, chunk: free ? R.batch : ai.CHUNK });
        const ids = new Set(todo.map(c => c.id)), byWord = new Map(todo.map(c => [displayWord(c).toLowerCase(), c]));
        const items = parseCardPack(text, state.lang, state.byKey).items.map(i => {
          // 2.20: a German verb that is really reflexive comes back as "sich …" ("verspäten" → "sich verspäten"):
          // it renews the same card (only this one change of the word is accepted)
          const bare = i.status === 'new' && state.lang === 'de' && /^sich\s+/i.test(i.card.word) ? i.card.word.replace(/^sich\s+/i, '').toLowerCase() : null;
          const old = bare && byWord.get(bare);
          return old && old.word.toLowerCase() === bare ? { ...i, status: 'existing', existing: old } : i;
        }).filter(i => i.status === 'existing' && ids.has(i.existing?.id) && !i.existing.edited && !state.byId.get(i.existing.id)?.edited);
        if (items.length) await importCards(items, { updateExisting: true });
      } catch (e) {
        // a key problem stops it for today; the daily limit is remembered per model (Google's day) and checked above
        if (['nokey', 'key', 'billing'].includes(e.code)) saveRenewDay({ ...renewDay(), stop: true });
        return; // busy, per-minute limit, network, a broken answer: next time the app comes to the front
      }
      await nap(gap);
    }
  } finally { renewing = false; }
}
