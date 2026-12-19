// LinguaKart 2 — in-memory state of the active language + every write path.
// Screens never touch IndexedDB directly; they call these functions.
import * as db from './db.js';
import { cardKey } from './model.js';
import { uid, todayKey } from './ui.js';
import { isDue, isNew } from './srs.js';

export const state = {
  lang: 'en',
  cards: [], byId: new Map(), byKey: new Map(),
  lists: [], reviews: new Map(), pending: [],
};
const listeners = new Set();
export const onChange = fn => (listeners.add(fn), () => listeners.delete(fn));
// Iterate over a snapshot: a screen that re-renders inside a listener subscribes again,
// and a live Set would call that new listener in the same loop (endless re-render).
const emit = what => [...listeners].forEach(fn => { if (!listeners.has(fn)) return; try { fn(what); } catch (e) { console.error(e); } });

import { pkey } from './profiles.js';
const LANG_KEY = pkey('lk2.lang'); // language is per profile
export function storedLang() { try { const l = localStorage.getItem(LANG_KEY); return l === 'de' ? 'de' : 'en'; } catch (_) { return 'en'; } }

// 2.22.6 (the user: "liste ve listenin içindeki kelimelerin sıralaması hep alfabetik olsun"): lists by name, words by word
const byName = (a, b) => a.name.localeCompare(b.name, 'tr', { sensitivity: 'base', numeric: true });

function index() {
  state.cards.sort((a, b) => a.word.localeCompare(b.word, state.lang, { sensitivity: 'base' }));
  state.byId = new Map(state.cards.map(c => [c.id, c]));
  state.byKey = new Map(state.cards.map(c => [cardKey(c), c]));
}

export async function loadLang(lang) {
  const [cards, lists, reviews, pending] = await Promise.all([
    db.all('cards', lang), db.all('lists', lang), db.all('reviews', lang), db.getMeta('pending:' + lang, []),
  ]);
  Object.assign(state, { lang, cards, lists: lists.sort(byName), reviews: new Map(reviews.map(r => [r.cardId, r])), pending: Array.isArray(pending) ? pending : [] });
  index();
  try { localStorage.setItem(LANG_KEY, lang); } catch (_) {}
  await db.setMeta('lang', lang);
  emit('lang');
}

// ---------- Cards ----------
/**
 * Saves parsed import items. mode: 'skip' keeps existing cards, 'update' replaces their content
 * but keeps id, createdAt, learned flag, lists and review history.
 */
export async function importCards(items, { listId = null, updateExisting = false } = {}) {
  const now = Date.now(), ops = [], saved = [];
  for (const it of items) {
    if (it.status === 'new') {
      const card = { ...it.card, id: it.card.id && !state.byId.has(it.card.id) ? it.card.id : uid('c-'), lang: state.lang, createdAt: now, updatedAt: now };
      ops.push({ store: 'cards', put: card }); saved.push(card);
    } else if (it.status === 'existing' && updateExisting) {
      const old = state.byId.get(it.existing.id) || it.existing;
      const seen = [...new Set([...(old.seen || []), ...(it.card.seen || [])])]; // forms met in books stay known (2.22)
      const card = { ...it.card, id: old.id, lang: state.lang, createdAt: old.createdAt, learned: old.learned, updatedAt: now, seen: seen.length ? seen : undefined };
      card.sourceSentence ||= old.sourceSentence;
      const sentences = [old.sourceSentence, ...(old.bookSentences || []), ...(card.bookSentences || [])];
      card.bookSentences = [...new Set(sentences.filter(s => s && s !== card.sourceSentence))];
      ops.push({ store: 'cards', put: card }); saved.push(card);
    }
  }
  let list = null;
  if (listId) {
    list = state.lists.find(l => l.id === listId);
    const ids = new Set(list?.cardIds || []);
    for (const it of items) { const c = saved.find(s => cardKey(s) === cardKey(it.card || it.draft || {})) || it.existing; if (c && it.status !== 'invalid') ids.add(c.id); }
    if (list) { list = { ...list, cardIds: [...ids] }; ops.push({ store: 'lists', put: list }); }
  }
  // Words that now have a card leave the "to prepare" list.
  const keys = new Set(saved.map(c => c.word.toLocaleLowerCase()));
  const pending = state.pending.filter(p => !keys.has(String(p.word).toLocaleLowerCase()));
  if (pending.length !== state.pending.length) ops.push({ store: 'meta', put: { key: 'pending:' + state.lang, value: pending } });
  await db.write(ops);
  for (const c of saved) { const i = state.cards.findIndex(x => x.id === c.id); if (i >= 0) state.cards[i] = c; else state.cards.push(c); }
  if (list) state.lists = state.lists.map(l => (l.id === list.id ? list : l));
  state.pending = pending;
  index(); emit('cards');
  return saved;
}

/** Edit keeps id, createdAt, lists and history. Rejects a duplicate of another card. */
export async function updateCard(card) {
  const clash = state.byKey.get(cardKey(card));
  if (clash && clash.id !== card.id) throw new Error(`"${clash.word}" kartı zaten var. İki kartı aynı kelimeye çeviremezsin.`);
  const old = state.byId.get(card.id);
  if (!old) throw new Error('Kart bulunamadı; başka bir sekmede silinmiş olabilir.');
  const next = { ...old, ...card, id: old.id, lang: old.lang, createdAt: old.createdAt, updatedAt: Date.now() };
  await db.put('cards', next);
  state.cards[state.cards.findIndex(c => c.id === old.id)] = next;
  index(); emit('cards');
  return next;
}

// Reader taps can arrive while a previous sentence is still being written.
let readingWrites = Promise.resolve();
export function rememberSentence(id, text) {
  const sentence = text?.replace(/\s+/g, ' ').trim().slice(0, 650);
  const lang = state.lang;
  const task = readingWrites.then(async () => {
    const card = state.byId.get(id);
    if (!card || card.lang !== lang || !sentence) return;
    if (card.sourceSentence === sentence || card.bookSentences?.includes(sentence)) return card;
    return updateCard({ id, bookSentences: [...(card.bookSentences || []), sentence] });
  });
  readingWrites = task.catch(() => {});
  return task;
}

export async function setLearned(id, learned) { const c = state.byId.get(id); if (c) await updateCard({ ...c, learned }); }

export const deleteCard = id => deleteCards([id]);
/** Deletes many cards in ONE database transaction (also from lists and the review history). */
export async function deleteCards(ids) {
  const gone = new Set(ids);
  if (!gone.size) return;
  const ops = [...gone].flatMap(id => [{ store: 'cards', del: id }, { store: 'reviews', del: id }]);
  const lists = state.lists.map(l => (l.cardIds.some(x => gone.has(x)) ? { ...l, cardIds: l.cardIds.filter(x => !gone.has(x)) } : l));
  lists.forEach((l, i) => { if (l !== state.lists[i]) ops.push({ store: 'lists', put: l }); });
  await db.write(ops);
  state.cards = state.cards.filter(c => !gone.has(c.id)); for (const id of gone) state.reviews.delete(id); state.lists = lists;
  index(); emit('cards');
}

// ---------- Lists ----------
export async function createList(name) {
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!name) throw new Error('Liste adı boş olamaz.');
  if (state.lists.some(l => l.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) throw new Error('Bu adda bir liste zaten var.');
  const list = { id: uid('l-'), lang: state.lang, name, cardIds: [], createdAt: Date.now() };
  await db.put('lists', list); state.lists = [...state.lists, list].sort(byName); emit('lists');
  return list;
}
export async function saveList(list) {
  await db.put('lists', list); state.lists = state.lists.map(l => (l.id === list.id ? list : l)).sort(byName); emit('lists'); // a new name moves it
}
export const deleteList = id => deleteLists([id]);
/** Deletes lists (the cards stay in the collection). */
export async function deleteLists(ids) {
  const gone = new Set(ids);
  await db.write([...gone].map(id => ({ store: 'lists', del: id })));
  state.lists = state.lists.filter(l => !gone.has(l.id)); emit('lists');
}
/** Sets exactly which lists contain the card. */
export async function setCardLists(cardId, listIds) {
  const want = new Set(listIds), ops = [];
  state.lists = state.lists.map(l => {
    const has = l.cardIds.includes(cardId);
    if (has === want.has(l.id)) return l;
    const next = { ...l, cardIds: has ? l.cardIds.filter(x => x !== cardId) : [...l.cardIds, cardId] };
    ops.push({ store: 'lists', put: next }); return next;
  });
  await db.write(ops); emit('lists');
}
export const listsOf = cardId => state.lists.filter(l => l.cardIds.includes(cardId));
/** The cards of a list in alphabetical order (state.cards is kept sorted; 2.22.6). The list keeps its own order of ids. */
export const cardsOfList = list => { const ids = new Set(list.cardIds); return state.cards.filter(c => ids.has(c.id)); };

// ---------- Reviews ----------
export async function saveReviews(records, quizRecord) {
  const ops = records.map(r => ({ store: 'reviews', put: r }));
  if (quizRecord) ops.push({ store: 'quizzes', put: quizRecord });
  await db.write(ops);
  for (const r of records) state.reviews.set(r.cardId, r);
  emit('reviews');
}
/** 2.25 Kart çalış ("Biliyorum / Bilmiyorum", "Geri al"): one card's record (null = remove it). It counts at once (the
 *  next card, the round after, Bugün) and is written in order, so an undo right after an answer lands after it. */
let reviewWrites = Promise.resolve();
export function setReview(cardId, record) {
  if (record) state.reviews.set(cardId, record); else state.reviews.delete(cardId);
  const p = reviewWrites.then(() => db.write([record ? { store: 'reviews', put: record } : { store: 'reviews', del: cardId }]));
  reviewWrites = p.catch(() => {});
  emit('reviews');
  return p;
}
export function counts() {
  const today = todayKey();
  let due = 0, fresh = 0, learned = 0;
  for (const c of state.cards) {
    if (c.learned) { learned++; continue; }
    const r = state.reviews.get(c.id);
    if (isNew(r)) fresh++; else if (isDue(r, today)) due++;
  }
  return { total: state.cards.length, due, fresh, learned };
}

// ---------- Words waiting for a card ----------
export function pendingContext(words) {
  const sources = new Map(state.pending.map(p => [p.word.toLowerCase(), p.sentence]));
  return Object.fromEntries(words.filter(w => sources.get(w.toLowerCase())).map(w => [w, sources.get(w.toLowerCase())]));
}
/** listId (2.20): the list the words were meant for (a long list that waited for the daily limit goes there later). */
export async function addPending(words, source = 'manual', context = {}, listId = null) {
  const pending = new Map(state.pending.map(p => [p.word.toLowerCase(), p]));
  const before = pending.size;
  let changed = false;
  for (const word of words) {
    if (!word || state.byKey.has(cardKey({ word, lang: state.lang }))) continue;
    const key = word.toLowerCase(), old = pending.get(key);
    const sentence = Object.hasOwn(context, word) && String(context[word]).trim().slice(0, 650);
    if (old && !(sentence && !old.sentence) && !(source === 'quota' && old.source !== source) && !(listId && !old.listId)) continue;
    const item = old ? { ...old } : { word, source, addedAt: Date.now() };
    if (source === 'quota') item.source = source;
    if (sentence && !item.sentence) item.sentence = sentence;
    if (listId && !item.listId) item.listId = listId;
    pending.set(key, item);
    changed = true;
  }
  if (changed) {
    state.pending = [...pending.values()];
    await db.setMeta('pending:' + state.lang, state.pending);
    emit('pending');
  }
  return pending.size - before;
}
export async function removePending(words) {
  const drop = new Set(words.map(w => w.toLocaleLowerCase()));
  state.pending = state.pending.filter(p => !drop.has(p.word.toLocaleLowerCase()));
  await db.setMeta('pending:' + state.lang, state.pending); emit('pending');
}
export const findCardByWord = word => state.byKey.get(cardKey({ word, lang: state.lang }))
  || state.cards.find(c => c.word.toLocaleLowerCase() === String(word).toLocaleLowerCase());
