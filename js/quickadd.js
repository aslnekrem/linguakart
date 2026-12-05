// Direct adding: words -> connected AI -> cards saved at once (with an undo), used by
// Kelime ekle, the reader's word panel and the "words waiting" banner.
import { h, icon, toast, sheet, todayKey } from './ui.js';
import { state, importCards, removePending, deleteCard, addPending } from './state.js';
import * as db from './db.js';
import { parseCardPack, displayWord, cardKey } from './model.js';
import * as ai from './ai.js';

export const QUOTA_QUEUED = 'Gemini’nin bugünkü ücretsiz sınırı doldu; kelime bekleme listesine alındı, yarın uygulamayı açınca kendiliğinden hazırlanır.';

/** Prepares and saves cards for `words`. Returns {saved, existing, invalid, missing}. Nothing is saved on error. */
export async function autoAddWords(words, { onProgress, signal, listId = null, context = null } = {}) {
  const text = await ai.prepareCards(state.lang, words, { onProgress, signal, context });
  const parsed = parseCardPack(text, state.lang, state.byKey);
  const fresh = parsed.items.filter(i => i.status === 'new');
  const saved = fresh.length ? await importCards(fresh, { listId }) : [];
  const got = new Set(parsed.items.filter(i => i.card || i.draft).flatMap(i => { const c = i.card || i.draft; return [c.word.toLocaleLowerCase(), displayWord(c).toLocaleLowerCase()]; }));
  // a card in dictionary form answers the inflected word it was asked for ("überging" → übergehen)
  try { for (const c of JSON.parse(text).cards || []) if (c?.asked) got.add(String(c.asked).toLocaleLowerCase()); } catch (_) {}
  const missing = words.filter(w => !got.has(w.toLocaleLowerCase()) && !state.byKey.has(cardKey({ word: w, lang: state.lang })));
  await removePending([...words, ...saved.map(c => c.word), ...saved.map(displayWord)]);
  return {
    saved,
    existing: parsed.items.filter(i => i.status === 'existing').map(i => displayWord(i.card)),
    invalid: parsed.items.filter(i => i.status === 'invalid').map(i => ({ word: i.draft?.word || '?', why: i.errors[0] || '' })),
    missing,
  };
}

/** Short summary after a direct add: what was added (tap to open), what was skipped, and "undo". */
export function resultSheet(r, { onUndo } = {}) {
  if (!r.saved.length && !r.existing.length && !r.invalid.length && !r.missing.length) return;
  sheet(close => h('div.add-result#add-result',
    r.saved.length ? h('ul.result-cards', r.saved.map(c => h('li', h('a', { href: '#/kelime/' + c.id, onclick: () => close() },
      h('strong', displayWord(c)), h('span', c.meanings.find(m => m.tr)?.tr || ''), icon('chevron'))))) : null,
    r.existing.length ? h('p.muted', `Zaten vardı: ${r.existing.join(', ')}`) : null,
    r.missing.length ? h('p.warn', `Hazırlanamadı: ${r.missing.join(', ')}. Yazımı kontrol edip yeniden dene.`) : null,
    r.invalid.length ? h('p.warn', `Hatalı geldi, eklenmedi: ${r.invalid.map(x => x.word).join(', ')}`) : null,
    h('div.row-end',
      r.saved.length ? h('button.btn.ghost#add-undo', { type: 'button', onclick: async () => {
        for (const c of r.saved) await deleteCard(c.id);
        close(); toast(`${r.saved.length} kart geri alındı.`, 'info'); onUndo?.();
      } }, 'Geri al') : null,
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
/** The daily limit was reached: the words go to the waiting list (marked 'quota'). Returns how many were added. */
export async function queueForTomorrow(words) {
  // words already in the list (e.g. from a story) are marked too, so they are retried as well
  const keys = new Set(words.map(w => String(w).toLocaleLowerCase()));
  if (state.pending.some(p => keys.has(p.word.toLocaleLowerCase()) && p.source !== 'quota')) {
    state.pending = state.pending.map(p => (keys.has(p.word.toLocaleLowerCase()) ? { ...p, source: 'quota' } : p));
    await db.setMeta('pending:' + state.lang, state.pending);
  }
  const n = await addPending(words, 'quota');
  if (!(await db.getMeta(QUOTA_AT, 0))) await db.setMeta(QUOTA_AT, Date.now());
  await db.setMeta(RETRY_AT, Date.now());
  return n;
}
export const waitingForQuota = () => state.pending.filter(p => p.source === 'quota');

let retrying = false;
/** Prepares the waiting words quietly: not on the day the limit was hit, then at most every 2 hours
 *  (the free limit resets once a day; opening the app very early may still be too soon). */
export async function maybeRetryPending({ force = false } = {}) {
  if (retrying || !ai.hasKey()) return null;
  const waiting = waitingForQuota().map(p => p.word);
  if (!waiting.length) return null;
  if (!force) {
    const [first, last] = await Promise.all([db.getMeta(QUOTA_AT, 0), db.getMeta(RETRY_AT, 0)]);
    if (first && todayKey(new Date(first)) === todayKey()) return null;
    if (last && Date.now() - last < 2 * 3600e3) return null;
  }
  retrying = true;
  try {
    await db.setMeta(RETRY_AT, Date.now());
    const r = await autoAddWords(waiting.slice(0, 40));
    if (!waitingForQuota().length) await db.setMeta(QUOTA_AT, 0);
    if (r.saved.length) toast(`Bekleyen ${r.saved.length} kelime hazırlandı ve eklendi.`, 'ok', 5000);
    return r;
  } catch (e) {
    if (force) aiErrorToast(e);   // asked by hand: say why; on its own: try again later quietly
    return null;
  } finally { retrying = false; }
}
