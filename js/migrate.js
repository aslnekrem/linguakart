// Copies data of the old LinguaKart (1.x) into LinguaKart 2.
// Old data is ONLY READ: no old key or database is changed, created or deleted.
// Running it again is safe: cards are matched by id and by word, nothing is duplicated.
import * as db from './db.js';
import { fromExternal, cardKey, wordKey, LANGS } from './model.js';
import { state, loadLang } from './state.js';
import { h, sheet, toast, uid } from './ui.js';

const OLD = {
  en: { cards: 'linguakart.v1.cards', lists: 'linguakart.v1.lists', reviews: 'linguakart.v1.reviews', pending: 'linguakart.story.pending-cards.v1',
    db: 'LinguaKartStoriesLibrary1', position: 'lk-stories-position-v1:', marks: 'lk-stories-saved-v2:' },
  de: { cards: 'linguakart.de.v1.cards', lists: 'linguakart.de.v1.lists', reviews: 'linguakart.de.v1.reviews', pending: 'linguakart.de.story.pending-cards.v1',
    db: 'LinguaKartStoriesLibrary1_DE', position: 'lk-stories-position-de-v1:', marks: 'lk-stories-saved-de-v2:' },
};
export const BUILTIN_BOOK_ID = 'the-little-bookshop-v1';

function readJson(key) {
  try { const raw = localStorage.getItem(key); if (raw === null) return null; return JSON.parse(raw); } catch (_) { return undefined; }
}

/** Opens an old database only if it already exists (never creates an empty one). */
function openIfExists(name) {
  return new Promise(async resolve => {
    try { if (indexedDB.databases) { const list = await indexedDB.databases(); if (!list.some(d => d.name === name)) return resolve(null); } } catch (_) {}
    let created = false;
    const req = indexedDB.open(name);
    req.onupgradeneeded = () => { created = true; try { req.transaction.abort(); } catch (_) {} };
    req.onsuccess = () => { if (created) { req.result.close(); resolve(null); } else resolve(req.result); };
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}
function readStore(dbh, name) {
  return new Promise(resolve => {
    if (!dbh || !dbh.objectStoreNames.contains(name)) return resolve([]);
    try { const r = dbh.transaction(name).objectStore(name).getAll(); r.onsuccess = () => resolve(r.result || []); r.onerror = () => resolve([]); }
    catch (_) { resolve([]); }
  });
}

/** Reads everything of one language from the old app. */
async function readOld(lang) {
  const k = OLD[lang];
  const cards = readJson(k.cards), lists = readJson(k.lists), reviews = readJson(k.reviews), pending = readJson(k.pending);
  const dbh = await openIfExists(k.db);
  const books = await readStore(dbh, 'books'), images = await readStore(dbh, 'images');
  dbh?.close();
  const reading = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(k.position) && !key.endsWith(':offset')) {
        const id = key.slice(k.position.length);
        (reading[id] ||= {}).index = Number(localStorage.getItem(key));
        reading[id].offset = Number(localStorage.getItem(key + ':offset')) || 0;
      } else if (key?.startsWith(k.marks)) {
        const words = readJson(key);
        if (Array.isArray(words)) (reading[key.slice(k.marks.length)] ||= {}).marks = words.filter(w => typeof w === 'string');
      }
    }
    if (lang === 'en' && !reading[BUILTIN_BOOK_ID]?.marks) { const legacy = readJson('lk-stories-saved-v2'); if (Array.isArray(legacy)) (reading[BUILTIN_BOOK_ID] ||= {}).marks = legacy; }
  } catch (_) {}
  return {
    cards: Array.isArray(cards) ? cards : [], lists: Array.isArray(lists) ? lists : [],
    reviews: reviews && typeof reviews === 'object' && !Array.isArray(reviews) ? reviews : {},
    pending: Array.isArray(pending) ? pending : [], books, images, reading,
    unreadable: [cards, lists, reviews, pending].some(x => x === undefined),
  };
}

export async function detectOld() {
  const out = {};
  for (const lang of ['en', 'de']) {
    const o = await readOld(lang);
    out[lang] = { cards: o.cards.length, lists: o.lists.length, reviews: Object.keys(o.reviews).length, books: o.books.length, pending: o.pending.length, unreadable: o.unreadable, data: o };
  }
  out.any = ['en', 'de'].some(l => out[l].cards || out[l].lists || out[l].books || out[l].pending);
  return out;
}

/** Old EN reading position is a sentence-unit index over the whole book: convert to chapter + paragraph. */
export function enUnitToPosition(chapters, unit) {
  let start = 0;
  for (let c = 0; c < chapters.length; c++) {
    const n = Math.max(1, chapters[c].blocks.length);
    if (unit < start + n) return { chapter: c, para: Math.max(0, unit - start) };
    start += n;
  }
  return { chapter: Math.max(0, chapters.length - 1), para: 0 };
}

async function migrateLang(lang, old) {
  const report = { cards: 0, skipped: 0, lists: 0, reviews: 0, books: 0, images: 0, positions: 0, pending: 0 };
  const now = Date.now();
  const existing = await db.all('cards', lang);
  const byId = new Map(existing.map(c => [c.id, c])), byKey = new Map(existing.map(c => [cardKey(c), c]));
  const idMap = new Map(); // old id -> v2 id
  const ops = [];
  for (const raw of old.cards) {
    const r = fromExternal(raw, lang, { now });
    const card = r.card || (r.draft?.word ? r.draft : null); // keep even incomplete old cards
    if (!card) { report.skipped++; continue; }
    const key = cardKey(card);
    const same = (card.id && byId.get(card.id)) || byKey.get(key);
    if (same) { if (raw.id) idMap.set(raw.id, same.id); continue; }
    if (!card.id || byId.has(card.id)) card.id = uid('c-');
    card.lang = lang;
    ops.push({ store: 'cards', put: card }); byId.set(card.id, card); byKey.set(key, card);
    if (raw.id) idMap.set(raw.id, card.id);
    report.cards++;
  }
  const byWord = new Map([...byId.values()].map(c => [wordKey(c.word, lang), c]));
  // Reviews: EN keyed by word, DE keyed by card id.
  for (const [k, rec] of Object.entries(old.reviews)) {
    if (!rec || typeof rec !== 'object') continue;
    const card = lang === 'en' ? byWord.get(wordKey(k, lang)) : byId.get(idMap.get(k) || k);
    if (!card || typeof rec.due !== 'string') continue;
    ops.push({ store: 'reviews', put: { cardId: card.id, lang, interval: Number(rec.interval) || 0, due: rec.due, last: rec.last || new Date(now).toISOString(),
      count: Number(rec.count) || 1, correct: Number(rec.correct) || 0, wrong: Number(rec.wrong) || 0, rating: rec.rating || 'good' } });
    report.reviews++;
  }
  // Lists: EN by words, DE by card ids.
  const v2Lists = await db.all('lists', lang);
  for (const l of old.lists) {
    if (!l || typeof l.name !== 'string') continue;
    const ids = lang === 'en'
      ? (l.words || []).map(w => byWord.get(wordKey(w, lang))?.id)
      : (l.cardIds || []).map(id => byId.get(idMap.get(id) || id)?.id);
    const cardIds = [...new Set(ids.filter(Boolean))];
    const same = v2Lists.find(x => x.id === l.id || x.name === l.name);
    const list = same ? { ...same, cardIds: [...new Set([...same.cardIds, ...cardIds])] } : { id: l.id || uid('l-'), lang, name: l.name.slice(0, 60), cardIds, createdAt: now };
    ops.push({ store: 'lists', put: list }); report.lists++;
  }
  // Words waiting for a card
  const pendingNow = await db.getMeta('pending:' + lang, []);
  const pendingWords = new Set(pendingNow.map(p => p.word.toLowerCase()));
  for (const p of old.pending) {
    const word = typeof p === 'string' ? p : p?.word;
    if (typeof word !== 'string' || !word.trim() || pendingWords.has(word.toLowerCase()) || byWord.has(wordKey(word, lang))) continue;
    pendingWords.add(word.toLowerCase()); pendingNow.push({ word: word.trim(), source: 'story', addedAt: now }); report.pending++;
  }
  ops.push({ store: 'meta', put: { key: 'pending:' + lang, value: pendingNow } });
  await db.write(ops);

  // Books, pictures and reading positions (separate transactions: pictures can be large)
  const v2Books = new Map((await db.all('books', lang)).map(b => [b.id, b]));
  for (const row of old.books) {
    const story = row?.story; if (!row?.id || !story?.chapters) continue;
    if (v2Books.has(row.id)) continue;
    const chapters = story.chapters.map((ch, i) => ({ title: String(ch.chapter || ch.title || `${LANGS[lang].chapterWord} ${i + 1}`),
      blocks: (ch.blocks || []).filter(b => typeof b === 'string' && b.trim() && !/^the end\.?$/i.test(b.trim())), imageAlt: ch.imageAlt || '' }));
    const glossary = {};
    for (const [w, v] of Object.entries(story.glossary || {})) { const tr = Array.isArray(v) ? v[0] : typeof v === 'string' ? v : v?.tr; if (tr) glossary[w] = { tr: String(tr), type: Array.isArray(v) ? String(v[1] || '') : String(v?.type || '') }; }
    const book = { id: row.id, lang, title: String(story.title || 'Adsız kitap'), level: story.level || '', description: story.description || '', glossary, chapters, createdAt: Number(row.createdAt) || now, source: 'old-app' };
    const imgs = old.images.filter(im => im.bookId === row.id && im.blob instanceof Blob);
    await db.write([{ store: 'books', put: book }, ...imgs.map(im => ({ store: 'images', put: { key: `${row.id}:${im.chapter}`, bookId: row.id, chapter: im.chapter, blob: im.blob } }))]);
    v2Books.set(book.id, book); report.books++; report.images += imgs.length;
  }
  for (const [bookId, pos] of Object.entries(old.reading)) {
    const exists = await db.get('reading', bookId);
    if (exists) continue;
    const book = v2Books.get(bookId) || (bookId === BUILTIN_BOOK_ID && lang === 'en' ? await builtinBook() : null);
    if (!book) continue;
    let where = { chapter: 0, para: 0 };
    if (Number.isSafeInteger(pos.index) && pos.index >= 0) {
      where = lang === 'en' ? enUnitToPosition(book.chapters, pos.index) : { chapter: Math.min(pos.index, book.chapters.length - 1), para: pos.offset || 0 };
    }
    await db.put('reading', { bookId, lang, ...where, marks: pos.marks || [], updatedAt: now });
    report.positions++;
  }
  return report;
}

const samples = {
  en: { id: BUILTIN_BOOK_ID, file: 'the-little-bookshop', title: 'The Little Bookshop', hiddenKey: 'builtinHidden' },
  de: { id: 'der-verlorene-schluessel-v1', file: 'der-verlorene-schluessel', title: 'Der verlorene Schlüssel', hiddenKey: 'builtinHidden:de' },
};
export const sampleBook = lang => samples[lang];
export async function builtinBook(lang = 'en') {
  const res = await fetch('books/' + sampleBook(lang).file + '.json');
  if (!res.ok) throw new Error('Örnek kitap yüklenemedi.');
  return res.json();
}

export async function runMigration(found) {
  const report = {};
  for (const lang of ['en', 'de']) report[lang] = await migrateLang(lang, found[lang].data);
  await db.setMeta('migration', { at: Date.now(), report });
  await loadLang(state.lang);
  return report;
}

const summaryLine = (lang, x) => {
  const parts = [x.cards && `${x.cards} kart`, x.lists && `${x.lists} liste`, x.reviews && `${x.reviews} tekrar kaydı`, x.books && `${x.books} kitap`, x.pending && `${x.pending} hazırlanacak kelime`].filter(Boolean);
  return parts.length ? h('li', h('strong', LANGS[lang].name + ': '), parts.join(', ')) : null;
};

/** Shows the copy offer once on first start. Resolves true when a sheet was shown. */
export async function maybeOfferMigration({ force = false } = {}) {
  if (!force && await db.getMeta('migration')) return false;
  const found = await detectOld();
  if (!found.any) { if (!force) await db.setMeta('migration', { at: Date.now(), none: true }); else toast('Bu tarayıcıda eski LinguaKart verisi bulunamadı.', 'info'); return false; }
  return new Promise(resolve => {
    const s = sheet(close => {
      const btn = h('button.btn.primary.full', { type: 'button', autofocus: true, onclick: async () => {
        btn.disabled = true; btn.textContent = 'Kopyalanıyor…';
        try {
          const r = await runMigration(found);
          const total = ['en', 'de'].reduce((n, l) => n + r[l].cards, 0);
          close(); toast(`Aktarıldı: ${total} yeni kart. Eski uygulamadaki veriler yerinde duruyor.`, 'ok', 5000);
          location.reload();
        } catch (e) { btn.disabled = false; btn.textContent = 'Tekrar dene'; toast('Aktarma yapılamadı: ' + e.message, 'error'); }
      } }, 'Verilerimi kopyala');
      return h('div.migrate',
        h('p', 'Bu tarayıcıda eski LinguaKart uygulamasının verilerini buldum:'),
        h('ul', summaryLine('en', found.en), summaryLine('de', found.de)),
        found.en.unreadable || found.de.unreadable ? h('p.warn', 'Bazı eski kayıtlar okunamadı; okunabilenler kopyalanacak.') : null,
        h('p.muted', 'Eski veriler silinmez ve değişmez. Eski uygulama aynen çalışmaya devam eder.'),
        btn,
        h('button.btn.ghost.full', { type: 'button', onclick: async () => { if (!force) await db.setMeta('migration', { at: Date.now(), declined: true }); close(); } }, 'Şimdi değil (Profil’den sonra yapabilirim)'));
    }, { title: 'Eski verilerin', onClose: () => resolve(true) });
  });
}
