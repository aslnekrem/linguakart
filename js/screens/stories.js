// Hikâyeler: library, new story (from my words / random), import (plain + illustrated).
import { h, icon, toast, sheet, menu, confirmBox, download, uid, todayKey, fill, shuffle, selection, selectionBar, trLower } from '../ui.js';
import { state, cardsOfList } from '../state.js';
import { header, go } from '../main.js';
import { LANGS, LEVELS, parseStory, storyToExternal, displayWord, extractJson } from '../model.js';
import { storyPrompt, topicsFor, STORY_LENGTHS, storySize, GENRES, pickGenre, PAGE_WORDS } from '../prompts.js';
import { illustrate, pictureChapters, imageKey, FEW } from '../pictures.js';
import * as ai from '../ai.js';
import { openKeyGuide } from './keyguide.js';
import { aiErrorToast } from '../quickadd.js';
import { focus } from '../profiles.js';
import { builtinBook, sampleBook } from '../migrate.js';
import * as db from '../db.js';

export async function ensureBuiltin(lang = state.lang) {
  const sample = sampleBook(lang);
  if (await db.getMeta(sample.hiddenKey) || await db.get('books', sample.id)) return;
  try { await db.put('books', await builtinBook(lang)); } catch (_) { /* offline before first cache: skip */ }
}

export async function saveBook({ book, images }, { wordIds = [], source = 'import' } = {}) {
  const id = uid('b-');
  const ops = [{ store: 'books', put: { ...book, id, lang: state.lang, createdAt: Date.now(), source, wordIds } }];
  for (const im of images) ops.push({ store: 'images', put: { key: `${id}:${im.chapter}`, bookId: id, chapter: im.chapter, blob: await (await fetch(im.data)).blob() } });
  await db.write(ops);
  return id;
}

/** A colourful cover for books without a picture (same title, same colours). */
export function coverStyle(title) {
  let x = 0; for (const ch of String(title)) x = (x * 31 + ch.codePointAt(0)) >>> 0;
  const hue = x % 360;
  return { backgroundImage: `linear-gradient(140deg, hsl(${hue} 68% 58%), hsl(${(hue + 50) % 360} 62% 42%))` };
}

/** Cover picture URL of a book (object URLs are released on leave). */
async function coverUrl(book, urls) {
  const withImage = book.chapters.findIndex(c => c.image);
  if (withImage >= 0) return book.chapters[withImage].image;
  for (let i = 1; i <= Math.min(book.chapters.length, 3); i++) {
    const im = await db.get('images', `${book.id}:${i}`);
    if (im?.blob) { const u = URL.createObjectURL(im.blob); urls.push(u); return u; }
  }
  return null;
}
/** Reading progress in %: the furthest point reached; 100 once the book was finished (going back does not lower it). */
export function progressOf(book, rd) {
  if (!rd) return 0;
  if (rd.finished) return 100;
  let now = 0;
  if (rd.total > 1 && Number.isInteger(rd.page)) now = Math.round((rd.page + 1) / rd.total * 100);
  else { const ch = book.chapters[rd.chapter]; if (ch) now = Math.round((rd.chapter + Math.min(1, (rd.para || 0) / Math.max(1, ch.blocks.length))) / book.chapters.length * 100); }
  return Math.min(100, Math.max(now, rd.maxPct || 0));
}

/** My cards that appear in a book: the ones it was written with plus every card word found in its text. */
export function bookCardIds(book) {
  const text = ' ' + book.chapters.flatMap(c => c.blocks).join(' ').toLocaleLowerCase() + ' ';
  const ids = new Set((book.wordIds || []).filter(id => state.byId.has(id)));
  for (const c of state.cards) {
    const w = c.word.toLocaleLowerCase().replace(/^(to|sich)\s+/, '');
    if (w.length > 2 && text.includes(w)) ids.add(c.id);
  }
  return [...ids];
}

function previewAndSave(parsed, chosenWords = [], chosenIds = []) {
  const { book, images } = parsed;
  const text = book.chapters.flatMap(c => c.blocks).join(' ').toLocaleLowerCase();
  const missing = chosenWords.filter(w => !text.includes(w.toLocaleLowerCase().replace(/^(der|die|das|to)\s+/, '')));
  sheet(close => h('div.story-preview',
    h('h3', book.title), h('p.muted', [book.level, `${book.chapters.length} bölüm`, `${Object.keys(book.glossary).length} kelimelik sözlük`, images.length ? `${images.length} resim` : null].filter(Boolean).join(' · ')),
    book.description ? h('p', book.description) : null,
    chosenWords.length ? h('p', { class: missing.length ? 'warn' : 'ok-text' }, missing.length ? `Hikâyede geçmeyen kelimeler: ${missing.join(', ')}` : `Seçtiğin ${chosenWords.length} kelimenin hepsi hikâyede geçiyor.`) : null,
    h('p.excerpt', book.chapters[0].blocks.slice(0, 2).join(' ').slice(0, 280) + '…'),
    h('div.row-end',
      h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
      h('button.btn.primary#story-save', { type: 'button', onclick: async e => {
        const btn = e.currentTarget; btn.disabled = true; // currentTarget is null after an await
        try { const id = await saveBook(parsed, { wordIds: chosenIds, source: chosenIds.length || chosenWords.length ? 'mine' : 'import' }); close(); toast('Hikâye kitaplığına eklendi.'); go('#/oku/' + id, { replace: true }); }
        catch (err) { btn.disabled = false; toast('Kaydedilemedi: ' + err.message, 'error'); }
      } }, 'Kitaplığa kaydet ve oku'))), { title: 'Yeni hikâye', wide: true });
}

function handleStoryText(text, chosenWords, chosenIds = []) {
  try { previewAndSave(parseStory(text, state.lang), chosenWords, chosenIds); }
  catch (e) {
    if (e.wrongLang) toast(e.message + ' Profil’den dili değiştirip yeniden dene.', 'error');
    else toast(e.message, 'error');
  }
}

// tests: a ready story file goes through the same preview, with the words chosen on the screen
let lastPrompt = '', lastWords = [], lastIds = [];
export const _test = { storyText: text => handleStoryText(text, lastWords, lastIds), get prompt() { return lastPrompt; } };

/** Connected AI: save the new story at once and open it (no extra step). */
/** notes: things the person should still see after saving (only one toast is shown at a time). */
async function saveDirect(parsed, chosenWords, chosenIds, notes = []) {
  const body = parsed.book.chapters.flatMap(c => c.blocks).join(' ').toLocaleLowerCase();
  const missing = chosenWords.filter(w => !body.includes(w.toLocaleLowerCase().replace(/^(der|die|das|to)\s+/, '')));
  const id = await saveBook(parsed, { wordIds: chosenIds, source: chosenIds.length ? 'mine' : 'ai' });
  const all = [...notes, ...(missing.length ? [`Geçmeyen kelimeler: ${missing.join(', ')}.`] : [])];
  toast(all.length ? `Hikâye hazır. ${all.join(' ')}` : 'Hikâye hazır, iyi okumalar.', all.length ? 'info' : 'ok', all.length ? 7000 : 4500);
  go('#/oku/' + id, { replace: true }); // × then goes back where the form was opened from, not to the form (2.22)
}

/** Deletes books with their reading position, marks and pictures. */
async function deleteBooks(ids) {
  const gone = new Set(ids);
  const imgs = (await db.all('images')).filter(i => gone.has(i.bookId));
  await db.write([...[...gone].flatMap(id => [{ store: 'books', del: id }, { store: 'reading', del: id }]), ...imgs.map(i => ({ store: 'images', del: i.key }))]);
  const sample = sampleBook(state.lang);
  if (gone.has(sample.id)) await db.setMeta(sample.hiddenKey, true);
}

export async function renderLibrary(ctx) {
  await ensureBuiltin();
  const L = LANGS[state.lang];
  const [books, reading] = await Promise.all([db.all('books', state.lang), db.all('reading', state.lang)]);
  const rd = new Map(reading.map(r => [r.bookId, r]));
  books.sort((a, b) => (rd.get(b.id)?.updatedAt || b.createdAt) - (rd.get(a.id)?.updatedAt || a.createdAt));
  const urls = []; ctx.onLeave(() => urls.forEach(u => URL.revokeObjectURL(u)));
  const lastRead = reading.filter(r => books.some(b => b.id === r.bookId)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const bookRow = async b => {
    const cover = await coverUrl(b, urls), p = progressOf(b, rd.get(b.id));
    const more = () => { const ids = bookCardIds(b); menu([
      b.continuation ? { label: `Hikâyeyi tamamla (${b.chapters.length}/${b.continuation.plan.chapters.length} bölüm)`, icon: 'spark', onclick: () => continueBook(b, ctx) } : null,
      ids.length ? { label: `Kelimeleriyle Quiz (${ids.length})`, icon: 'quiz', onclick: () => go('#/quiz?pool=' + encodeURIComponent('ids:' + ids.join(','))) } : null,
      { label: 'Baştan oku', icon: 'repeat', onclick: async () => { const r = rd.get(b.id); await db.put('reading', { ...(r || { bookId: b.id, lang: state.lang, marks: [] }), chapter: 0, para: 0, page: 0, updatedAt: Date.now() }); go('#/oku/' + b.id); } },
      { label: 'Dosya olarak indir', icon: 'file', onclick: () => download(`${b.title.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 40)}.json`, JSON.stringify(storyToExternal(b), null, 1)) },
      { label: 'Kitabı sil', icon: 'trash', danger: true, onclick: async () => {
        if (!await confirmBox(`“${b.title}” kitaplıktan silinsin mi? Okuma konumu ve işaretlerin de silinir.`, { ok: 'Sil', danger: true })) return;
        await deleteBooks([b.id]); toast('Kitap silindi.'); ctx.rerender();
      } },
    ].filter(Boolean), b.title); };
    return h('div.book-row', { dataset: { id: b.id } },
      h('a.book-cover', { href: '#/oku/' + b.id, 'aria-label': b.title + ' oku', style: cover ? { backgroundImage: `url("${cover}")` } : coverStyle(b.title) }, cover ? null : h('span', b.title.slice(0, 1))),
      h('a.book-info', { href: '#/oku/' + b.id },
        h('strong', b.title), h('small', [b.level, b.continuation ? `yarım · ${b.chapters.length}/${b.continuation.plan.chapters.length} bölüm` : `${b.chapters.length} bölüm`].filter(Boolean).join(' · ')),
        h('span.book-progress', h('i', { style: { width: p + '%' } })), h('small.muted', p >= 100 ? 'Okundu' : p ? `%${p} okundu` : 'Başlanmadı')),
      h('button.icon-btn', { type: 'button', 'aria-label': b.title + ' işlemleri', onclick: more }, icon('more')));
  };
  const rows = await Promise.all(books.map(bookRow));
  const lastBook = lastRead && books.find(b => b.id === lastRead.bookId);
  const libBox = h('div.book-list#stories-library', rows.length ? rows : h('div.empty', h('p', `Henüz ${L.name} kitabın yok. “Yeni hikâye” ile kendi kelimelerinden bir hikâye yazdır.`)));
  const bar = h('div.action-bar#stories-actions', { hidden: true });
  const selectBtn = books.length ? h('button.btn.small.ghost#stories-select', { type: 'button', onclick: () => (sel.on ? sel.stop() : sel.start()) }, 'Seç') : null;
  const sel = selection(libBox, '.book-row[data-id]', () => {
    if (selectBtn) selectBtn.textContent = sel.on ? 'Vazgeç' : 'Seç';
    bar.hidden = !sel.on; libBox.closest('.screen')?.classList.toggle('has-bar', sel.on);
    if (!sel.on) return;
    bar.replaceChildren(...selectionBar(sel, { noun: 'kitap', allIds: () => books.map(b => b.id), actions: [
      { id: 'stories-sel-delete', icon: 'trash', label: 'Sil', danger: true, onclick: async () => {
        const ids = [...sel.ids];
        if (!await confirmBox(`${ids.length} kitap kitaplıktan silinsin mi? Okuma konumları, işaretlerin ve resimleri de silinir. Geri alınamaz.`, { ok: `${ids.length} kitabı sil`, danger: true, title: 'Kitapları sil' })) return;
        await deleteBooks(ids); toast(`${ids.length} kitap silindi.`); ctx.rerender();
      } },
    ] }));
  });
  lastWords = []; lastIds = [];
  return h('section.screen.stories',
    header('Hikâyeler', { right: selectBtn }),
    lastBook ? h('a.banner#stories-continue', { href: '#/oku/' + lastBook.id }, h('div', h('strong', 'Kaldığın yerden devam et'), h('p', lastBook.title)), icon('chevron')) : null,
    h('div.tiles.one',
      h('a.tile#stories-new', { href: '#/hikaye-yeni' }, icon('star'), h('span', 'Hikâye oluştur'), h('small', 'Kelimelerimden, karışık, rastgele'))),
    h('div.section-head', h('h2', 'Kitaplığım'), h('small.muted', `${books.length} kitap`)),
    libBox, bar,
    await db.getMeta(sampleBook(state.lang).hiddenKey) ? h('button.link', { type: 'button', onclick: async () => { await db.setMeta(sampleBook(state.lang).hiddenKey, false); ctx.rerender(); } }, 'Örnek kitabı (' + sampleBook(state.lang).title + ') geri getir') : null);
}

// ---------- New story ----------
// One compact card of settings (Kelimeler, Seviye, Uzunluk, Tür, Konu, Resimler). Each row shows its value and opens
// a small choice sheet, so the screen stays short.
const MODES = [['mine', 'Kelimelerimden'], ['mixed', 'Karışık'], ['random', 'Rastgele']];
const MODE_HINT = {
  mine: 'Seçtiğin kelimelerin hepsi hikâyede geçer.',
  mixed: 'Kelimelerinden rastgele birkaçı hikâyede geçer.',
  random: 'Kelimeler sürpriz; seviyene uygun.',
};
const LEVEL_NAMES = { A1: 'Başlangıç', A2: 'Temel', B1: 'Orta', B2: 'İyi', C1: 'İleri' };
const PICTURES = { none: 'Resimsiz', few: 'Birkaç resim', all: 'Her bölüme resim' };
let draft = { mode: 'mine', source: 'recent', level: '', length: 'medium', topic: '', genre: null, rolledGenre: null, chosen: null, manual: false, mixed: null, pictures: 'none' };

// 2.20: how many of my words a story uses (a long book has room for more), and how they are chosen from a group
// (a list may hold 500 words): automatically — words whose review day has come first, then words no story has used
// yet, then never-asked ones — or by hand from the whole group.
const WORDS_FOR = { short: 8, medium: 12, long: 16, xlong: 20 };
const MAX_PICK = 25;
/** ids of `n` cards of `pool`, best first; `avoid` (the words shown now) go last, so "Başka kelimeler" brings new ones. */
export function smartPick(pool, n, { usedInStory = new Set(), avoid = new Set(), today = todayKey() } = {}) {
  const score = c => { const r = state.reviews.get(c.id); return (r && r.due <= today ? 0 : 4) + (usedInStory.has(c.id) ? 2 : 0) + (r ? 1 : 0); };
  const active = pool.filter(c => !c.learned).length ? pool.filter(c => !c.learned) : pool;
  const first = shuffle(active.filter(c => !avoid.has(c.id))).sort((a, b) => score(a) - score(b));
  return [...first, ...shuffle(active.filter(c => avoid.has(c.id)))].slice(0, n).map(c => c.id);
}

/** "Listeden seç": every word of the group with a search box; at most MAX_PICK. */
function pickWordsSheet(pool, chosenIds, onDone) {
  const chosen = new Set(chosenIds);
  sheet(close => {
    const search = h('input.input#story-pick-search', { type: 'search', placeholder: 'Kelime veya Türkçe ara', autocomplete: 'off', autocapitalize: 'off' });
    const count = h('strong.pick-count#story-pick-count');
    const box = h('div.check-list.pick-words#story-pick-list');
    const sorted = [...pool].sort((a, b) => displayWord(a).localeCompare(displayWord(b), state.lang, { sensitivity: 'base' }));
    const done = h('button.btn.primary#story-pick-done', { type: 'button', onclick: () => { close(); onDone([...chosen]); } }, 'Tamam');
    const paint = () => { count.textContent = `${chosen.size} seçili`; done.disabled = !chosen.size; };
    const draw = () => {
      const q = trLower(search.value.trim());
      box.replaceChildren(...sorted.filter(c => !q || trLower(displayWord(c)).includes(q) || c.meanings.some(m => trLower(m.tr).includes(q))).slice(0, 300).map(c => h('label.check',
        h('input', { type: 'checkbox', checked: chosen.has(c.id), dataset: { id: c.id }, onchange: e => {
          if (e.target.checked && chosen.size >= MAX_PICK) { e.target.checked = false; toast(`Bir hikâyede en fazla ${MAX_PICK} kelime olur.`, 'info'); return; }
          e.target.checked ? chosen.add(c.id) : chosen.delete(c.id); paint();
        } }),
        h('span', displayWord(c)), h('small.muted', c.meanings.find(m => m.tr)?.tr || ''))));
      paint();
    };
    search.addEventListener('input', draw);
    draw();
    return h('div.col', search, box, h('div.row-end', count, h('button.btn.ghost#story-pick-clear', { type: 'button', onclick: () => { chosen.clear(); draw(); } }, 'Temizle'), done));
  }, { title: 'Kelimeleri seç', wide: true });
}

/** Bottom sheet with one choice per row. items: [value, label, sub?] */
function pickSheet(title, items, current, onPick, { id = '', note = '' } = {}) {
  sheet(close => h('div.pick-list', { id: id || null },
    note ? h('p.hint', note) : null,
    items.map(([value, label, sub]) => h('button.pick-row', { type: 'button', class: value === current ? 'on' : '', 'aria-pressed': String(value === current), dataset: { value: String(value) },
      onclick: () => { close(); onPick(value); } }, h('span', h('strong', label), sub ? h('small', sub) : null), value === current ? icon('check') : null))), { title });
}

/** Topic: "the AI picks one that fits the genre", my own topic, or one of the ideas for this genre. */
function topicSheet(genre, current, onPick) {
  sheet(close => {
    const input = h('input.input#story-topic-input', { value: current, placeholder: 'Kendi konunu yaz (ör. ilk iş günüm)', maxlength: 120, autocomplete: 'off' });
    const save = () => { close(); onPick(input.value.trim()); };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    return h('div.col.pick-list#story-topic-sheet',
      h('button.pick-row#story-topic-auto', { type: 'button', class: current ? '' : 'on', onclick: () => { close(); onPick(''); } },
        h('span', h('strong', 'Yapay zekâ seçsin'), h('small', genre ? `${genre} türüne uygun, özgün bir konu` : 'Özgün bir konu')), current ? null : icon('check')),
      h('div.row', input, h('button.btn.primary#story-topic-save', { type: 'button', onclick: save }, 'Tamam')),
      h('p.set-label', genre ? `${genre} için fikirler` : 'Fikirler'),
      h('div.chips-wrap#story-topic-ideas', shuffle(topicsFor(genre)).slice(0, 10).map(t => h('button.fchip', { type: 'button', onclick: () => { close(); onPick(t); } }, t))));
  }, { title: 'Konu' });
}

/** Progress text for long stories (plan, chapters, waiting for a busy AI). */
const longProgress = el => (done, n, phase, secs) => {
  el.textContent = phase === 'plan' ? 'Hikâyenin planı hazırlanıyor…'
    : phase === 'wait' ? `Yapay zekâ şu an yoğun; ${secs} saniye bekleyip devam ediyor… (${done}/${n})`
    : `Bölümler yazılıyor… ${done}/${n} (birkaç dakika sürebilir)`;
};

/** Writes the rest of an unfinished long story (its plan was kept) and adds the chapters to the same book. */
async function continueBook(b, ctx) {
  if (!ai.hasKey()) { toast('Tamamlamak için yapay zekâ bağlantısı gerekli (Profil › Yapay zekâ bağlantısı).', 'info', 4500); return; }
  const ctrl = new AbortController(), status = h('p#continue-status', 'Başlıyor…');
  const s = sheet(close => h('div.col', h('p.muted', `“${b.title}”: ${b.chapters.length}/${b.continuation.plan.chapters.length} bölüm yazılmıştı.`), status,
    h('button.btn.ghost.full#continue-stop', { type: 'button', onclick: () => { ctrl.abort('cancel'); close(); } }, 'Durdur')), { title: 'Hikâye tamamlanıyor', onClose: () => ctrl.abort('cancel') });
  try {
    const r = await ai.writeLongStory(b.lang, b.continuation.opts, { signal: ctrl.signal, onProgress: longProgress(status),
      resume: { plan: b.continuation.plan, chapters: b.chapters.map(c => ({ chapter: c.title, blocks: c.blocks, ...(c.imageAlt ? { scene: c.imageAlt } : {}) })) } });
    const more = parseStory(r.text, b.lang).book;
    const next = { ...b, chapters: more.chapters, glossary: { ...b.glossary, ...more.glossary } };
    if (r.incomplete) next.continuation = b.continuation; else delete next.continuation;
    await db.put('books', next);
    const rd = await db.get('reading', b.id); // the book is longer now: "finished" no longer true
    if (rd) await db.put('reading', { ...rd, finished: false, end: false, maxPct: Math.round((rd.maxPct || 0) * b.chapters.length / next.chapters.length) });
    s.close();
    toast(r.incomplete ? `${next.chapters.length - b.chapters.length} bölüm daha yazıldı; yapay zekâ yine yoğun. Sonra tekrar “Hikâyeyi tamamla”.` : `Hikâye tamamlandı: ${next.chapters.length} bölüm.`, r.incomplete ? 'info' : 'ok', 6000);
    ctx.rerender();
  } catch (e) { if (e.code !== 'cancel') { s.close(); aiErrorToast(e); } }
}

/** Extra waiting for pictures: free service ~30 s each, own key a few seconds each. */
const waitText = n => `yaklaşık ${Math.max(1, Math.round(n * (imageKey() ? 6 : 32) / 60))} dakika ek bekleme`;

// long stories vary from run to run (measured 80–90 % of the goal): show a range there
const sizeText = (length, level) => {
  const s = storySize(length, level), low = Math.round(s.pages * 0.8 / 5) * 5;
  return { s, words: STORY_LENGTHS[length]?.parts ? `yaklaşık ${low}–${s.pages} sayfa` : `yaklaşık ${s.pages} sayfa`, minutes: Math.max(2, Math.round(s.pages * 0.9 * PAGE_WORDS / 90)) };
};

export async function renderCreate(ctx) {
  const L = LANGS[state.lang];
  if (ctx.query.mod === 'rastgele') draft.mode = 'random';
  if (ctx.query.mod === 'karisik') draft.mode = 'mixed';
  if (!draft.genre) draft.genre = focus() === 'work' ? 'İş hayatı' : 'Sürpriz';
  if (!STORY_LENGTHS[draft.length]) draft.length = 'medium';
  const today = todayKey();
  const usedInStory = new Set((await db.all('books', state.lang)).flatMap(b => b.wordIds || []));
  const active = () => state.cards.filter(c => !c.learned);
  // each group is the whole pool; the story takes WORDS_FOR[length] of it (2.20)
  const sources = {
    recent: ['Son eklediklerim', () => [...state.cards].sort((a, b) => b.createdAt - a.createdAt).slice(0, 40)],
    due: ['Tekrar zamanı gelenler', () => active().filter(c => { const r = state.reviews.get(c.id); return r && r.due <= today; })],
    fresh: ['Henüz Quiz’e girmeyenler', () => active().filter(c => !state.reviews.get(c.id))],
    wrong: ['Yanlış yaptıklarım', () => active().filter(c => state.reviews.get(c.id)?.lastWrong)],
    ...Object.fromEntries(state.lists.map(l => ['list:' + l.id, ['Liste: ' + l.name, () => cardsOfList(l)]])),
  };
  if (!sources[draft.source]) { draft.source = 'recent'; draft.chosen = null; draft.manual = false; }
  const mixPick = () => shuffle(active().length ? active() : state.cards).slice(0, 6).map(c => c.id);
  const box = h('div#story-form');
  const want = () => WORDS_FOR[draft.length] || 12;
  const autoPick = (avoid = new Set()) => {
    const pool = sources[draft.source][1]();
    return draft.source === 'recent' && !avoid.size ? pool.slice(0, want()).map(c => c.id) // the newest words, newest first
      : smartPick(pool, want(), { usedInStory, avoid, today });
  };
  const chosenCards = () => {
    if (draft.mode === 'random') return [];
    if (draft.mode === 'mixed') { if (!draft.mixed) draft.mixed = mixPick(); return draft.mixed.map(id => state.byId.get(id)).filter(Boolean); }
    const inPool = new Set(sources[draft.source][1]().map(c => c.id));
    if (!draft.chosen || (!draft.manual && draft.chosenFor !== draft.length)) { draft.chosen = autoPick(); draft.manual = false; draft.chosenFor = draft.length; }
    return draft.chosen.filter(id => inPool.has(id)).map(id => state.byId.get(id)).filter(Boolean);
  };
  let running = null, pictures = null;
  function draw() {
    const lengths = Object.entries(STORY_LENGTHS).filter(([, v]) => ai.hasKey() || !v.needsAi); // very long is written in many parts: needs the connected AI
    if (!lengths.some(([k]) => k === draft.length)) draft.length = 'long';
    const cards = chosenCards(), picked = cards.map(displayWord), ids = cards.map(c => c.id);
    const pool = draft.mode === 'mine' ? sources[draft.source][1]() : [];
    if (!draft.level) { const lv = state.cards.map(c => c.level).filter(Boolean).sort(); draft.level = lv[Math.floor(lv.length / 2)] || 'A2'; if (draft.level > 'B2') draft.level = 'B2'; }
    if (draft.genre === 'Sürpriz' && !draft.rolledGenre) draft.rolledGenre = pickGenre('Sürpriz');
    const genre = draft.genre === 'Sürpriz' ? draft.rolledGenre : draft.genre;
    const opts = { level: draft.level, length: draft.length, words: picked, topic: draft.topic, genre };
    lastPrompt = storyPrompt(state.lang, opts); lastWords = picked; lastIds = ids;
    const chip = (label, on, onclick) => h('button', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on), onclick }, label);
    const progress = h('p.hint#story-progress', { 'aria-live': 'polite' });
    const canWrite = draft.mode === 'random' || picked.length > 0;
    const len = STORY_LENGTHS[draft.length], size = sizeText(draft.length, draft.level);
    const wantPictures = ai.hasKey() && draft.pictures !== 'none';
    const pictureCount = wantPictures ? pictureChapters(len.chapters, draft.pictures).length : 0;

    // one button: write -> (pictures) -> save and open. While pictures load it becomes "Resimleri bekleme":
    // the story is then saved with the pictures made so far.
    const autoBtn = h('button.btn.primary.big#story-auto', { type: 'button', disabled: ai.hasKey() && !canWrite, onclick: async () => {
      if (!ai.hasKey()) { openKeyGuide({ back: 'hikaye-yeni' }); return; }
      if (pictures) { pictures.abort('cancel'); return; }
      if (running) { running.abort('cancel'); return; }
      running = new AbortController(); autoBtn.replaceChildren('Durdur'); autoBtn.classList.add('busy');
      const onRetry = () => { progress.textContent = 'Cevap bozuk geldi; yeniden yazılıyor…'; };
      progress.textContent = 'Hikâye yazılıyor… (genelde 15–60 saniye)';
      try {
        let parsed, incomplete = false; const notes = [];
        if (len.parts) {
          const r = await ai.writeLongStory(state.lang, { ...opts, illustrated: wantPictures }, { signal: running.signal, onRetry, onProgress: longProgress(progress) });
          parsed = parseStory(r.text, state.lang); parsed.characters = JSON.parse(r.text).characters || ''; incomplete = r.incomplete;
          if (r.continuation) parsed.book.continuation = r.continuation;
        } else {
          parsed = await ai.generateParsed(storyPrompt(state.lang, { ...opts, illustrated: wantPictures }), text => {
            const p = parseStory(text, state.lang);
            try { p.characters = String(extractJson(text).characters || '').slice(0, 300); } catch (_) {}
            return p;
          }, { signal: running.signal, onRetry, onWait: s => { progress.textContent = `Yapay zekâ şu an yoğun; ${s} saniye bekleyip yeniden deniyor…`; } });
        }
        if (wantPictures) {
          pictures = new AbortController(); autoBtn.replaceChildren('Resimleri bekleme');
          const r = await illustrate(parsed.book, { characters: parsed.characters, mode: draft.pictures, signal: pictures.signal,
            onNotice: msg => { notes.push(msg); toast(msg, 'info', 4500); },
            onProgress: (i, n, kind) => { progress.textContent = kind === 'drawn' ? `Resimler çiziliyor… ${i}/${n}` : `Resimler hazırlanıyor… ${i}/${n}${kind === 'free' ? ' (her resim yaklaşık 30 saniye)' : ''}`; } });
          parsed.images = r.images;
          if (r.failed && r.images.length) notes.push(`${r.failed} resim hazırlanamadı.`);
        }
        progress.textContent = '';
        if (incomplete) notes.unshift(`Yapay zekâ şu an çok yoğun; yazılan ${parsed.book.chapters.length} bölüm kaydedildi. Kalanı için kitaplıkta kitabın menüsünden “Hikâyeyi tamamla”.`);
        if (ai.reviewFirst()) { previewAndSave(parsed, picked, ids); if (notes.length) toast(notes.join(' '), 'info', 7000); }
        else await saveDirect(parsed, picked, ids, notes);
      }
      catch (e) { progress.textContent = ''; aiErrorToast(e); }
      finally { running = null; pictures = null; autoBtn.classList.remove('busy'); autoBtn.replaceChildren(icon('spark'), 'Hikâye oluştur'); }
    } }, icon('spark'), 'Hikâye oluştur');
    if (!ai.hasKey()) autoBtn.replaceChildren(icon('spark'), 'Yapay zekâyı bağla (ücretsiz)');

    const row = (id, label, value, onclick) => h('button.opt-row', { type: 'button', id, onclick }, h('span.opt-label', label), h('span.opt-value', value), icon('chevron'));
    const set = (k, v) => { draft[k] = v; draw(); };
    fill(box,
      h('div.segmented#story-mode', MODES.map(([k, label]) => chip(label, draft.mode === k, () => {
        draft.mode = k; if (k === 'mixed') draft.mixed = mixPick(); draw();
      }))),
      h('p.hint#story-mode-hint', MODE_HINT[draft.mode]),
      draft.mode !== 'random' ? (picked.length
        ? h('div.word-chips#story-words', cards.map(c => h('span.wchip', h('span', displayWord(c)), h('button', { type: 'button', 'aria-label': displayWord(c) + ' çıkar', onclick: () => {
            if (draft.mode === 'mixed') draft.mixed = draft.mixed.filter(x => x !== c.id); else { draft.chosen = ids.filter(x => x !== c.id); draft.manual = true; }
            draw(); } }, '×'))),
          draft.mode === 'mixed' ? h('button.wchip.add#story-reroll', { type: 'button', onclick: () => { draft.mixed = mixPick(); draw(); } }, icon('shuffle'), 'Başka kelimeler') : null)
        : h('p.warn', state.cards.length ? 'Bu grupta kelime yok; başka bir grup seç veya “Rastgele”yi dene.' : 'Henüz kartın yok. “Rastgele” hikâye yazdırabilirsin.')) : null,
      draft.mode === 'mine' && pool.length ? h('div.row.story-pick-row',
        pool.length > picked.length ? h('button.btn.small.ghost#story-more', { type: 'button', onclick: () => { draft.chosen = autoPick(new Set(ids)); draft.manual = false; draft.chosenFor = draft.length; draw(); } }, icon('shuffle'), 'Başka kelimeler') : null,
        h('button.btn.small.ghost#story-pick', { type: 'button', onclick: () => pickWordsSheet(pool, ids, list => { draft.chosen = list; draft.manual = true; draw(); }) },
          icon('list'), draft.source.startsWith('list:') ? 'Listeden seç' : 'Kendin seç')) : null,
      draft.mode === 'mine' && pool.length ? h('p.hint#story-pick-hint', draft.manual ? `Senin seçtiğin ${picked.length} kelime (${pool.length} kelimeden).`
        : draft.source === 'recent' ? `En son eklediğin ${picked.length} kelime.` : `Akıllı seçim: önce tekrar zamanı gelenler ve hikâyelerde henüz geçmeyenler (${pool.length} kelimeden ${picked.length}).`) : null,
      h('div.opt-list#story-options',
        draft.mode === 'mine' ? row('story-source', 'Kelimeler', `${sources[draft.source][0]} · ${sources[draft.source][1]().length}`, () =>
          pickSheet('Hangi kelimeler?', Object.entries(sources).map(([k, [label, get]]) => [k, label, `${get().length} kelime`]), draft.source, v => { draft.chosen = null; draft.manual = false; set('source', v); })) : null,
        row('story-level', 'Seviye', `${draft.level} · ${LEVEL_NAMES[draft.level] || ''}`, () =>
          pickSheet('Seviye', LEVELS.slice(0, 5).map(l => [l, `${l} · ${LEVEL_NAMES[l]}`, l === 'A1' ? 'çok kısa, basit cümleler' : l === 'A2' ? 'kısa cümleler, günlük kelimeler' : l === 'B1' ? 'orta uzunlukta cümleler' : l === 'B2' ? 'akıcı, doğal anlatım' : 'zengin, ayrıntılı anlatım']), draft.level, v => set('level', v))),
        row('story-length', 'Uzunluk', `${len.label} · ${len.chapters} bölüm`, () =>
          pickSheet('Uzunluk', lengths.map(([k, v]) => { const z = sizeText(k, draft.level); return [k, `${v.label} · ${v.chapters} bölüm`, `${z.words} · ${z.minutes} dakikalık okuma${v.parts ? ' · bölüm bölüm yazılır, birkaç dakika sürer' : ''}`]; }), draft.length, v => set('length', v))),
        row('story-genre', 'Tür', draft.genre === 'Sürpriz' ? `Sürpriz (${genre})` : draft.genre, () =>
          pickSheet('Tür', GENRES.map(g => [g, g]), draft.genre, v => { draft.rolledGenre = null; draft.topic = ''; set('genre', v); })),
        row('story-topic', 'Konu', draft.topic || 'Yapay zekâ seçsin', () => topicSheet(genre, draft.topic, v => set('topic', v))),
        ai.hasKey() ? row('story-pictures', 'Resimler', PICTURES[draft.pictures] + (wantPictures ? ` · ${pictureCount}` : ''), () =>
          pickSheet('Resimler', [['none', PICTURES.none, 'hikâye hemen açılır'],
            ['few', PICTURES.few, `kapak + ${Math.min(FEW, len.chapters) - 1} resim · ${waitText(Math.min(FEW, len.chapters))}`],
            ['all', PICTURES.all, `${len.chapters} resim · ${waitText(len.chapters)}`]], draft.pictures, v => set('pictures', v),
            { note: 'Resimler ücretsiz bir servisten gelir (köşede küçük logo); her resim yaklaşık 30 saniye. Beklemek istemezsen “Resimleri bekleme”ye basarsın.' })) : null),
      h('p.hint#story-length-hint', `${len.chapters} bölüm · ${size.words} · ${size.minutes} dakikalık okuma${pictureCount ? ` · ${pictureCount} resim` : ''}`),
      ai.hasKey()
        ? [autoBtn, progress, h('p.hint.center', `${ai.provider().short} yazar; hikâye hazır olunca kendiliğinden açılır.`)]
        : [autoBtn,
          h('p.hint.center#story-ai-hint', 'Hikâyeyi yapay zekâ yazar. Bir kez bağlaman yeter: ücretsiz, 2 dakika.')]);
  }
  draw();
  return h('section.screen.story-new', header('Yeni hikâye', { backTo: '#/hikayeler', sub: `${L.name} hikâye` }), box);
}

// ---------- Bugünün hikâyesi: one tap, a short story with the words due today ----------
const dailyKey = () => `dailyStory:${state.lang}:${todayKey()}`;
/** Words for today's story: due for review first, then never practised, then the newest (at most 8). */
export function dailyWords() {
  const today = todayKey(), active = state.cards.filter(c => !c.learned);
  const due = active.filter(c => { const r = state.reviews.get(c.id); return r && r.due <= today; });
  const fresh = active.filter(c => !state.reviews.get(c.id));
  const recent = [...state.cards].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return { cards: [...new Set([...due, ...fresh, ...recent])].slice(0, 8), due: due.length };
}
export const dailyStoryId = () => db.getMeta(dailyKey(), null);
/** Writes today's short story (level: the last one chosen for stories, else the middle level of my cards) and saves it. */
export async function writeDailyStory({ signal } = {}) {
  const { cards } = dailyWords(), words = cards.map(displayWord), ids = cards.map(c => c.id);
  let level = draft.level;
  if (!level) { const lv = state.cards.map(c => c.level).filter(Boolean).sort(); level = lv[Math.floor(lv.length / 2)] || 'A2'; if (level > 'B2') level = 'B2'; }
  const genre = focus() === 'work' ? 'İş hayatı' : pickGenre('Sürpriz');
  const parsed = await ai.generateParsed(storyPrompt(state.lang, { level, length: 'short', words, topic: '', genre }), text => parseStory(text, state.lang), { signal });
  const id = await saveBook(parsed, { wordIds: ids, source: 'daily' });
  await db.setMeta(dailyKey(), id);
  return id;
}
