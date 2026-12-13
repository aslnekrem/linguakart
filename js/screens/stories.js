// Hikâyeler: library, new story (from my words / random), import (plain + illustrated).
import { h, icon, toast, sheet, menu, confirmBox, download, uid, todayKey, fill, shuffle, selection, selectionBar, trLower, doneFlash } from '../ui.js';
import { state, cardsOfList } from '../state.js';
import { header, go, switchLang } from '../main.js';
import { beginTask, getTask, onTasks, onScreen } from '../tasks.js';
import { LANGS, LEVELS, parseStory, storyToExternal, displayWord, extractJson } from '../model.js';
import { storyPrompt, topicsFor, STORY_LENGTHS, storySize, GENRES, MAX_GENRES, pickGenre, PAGE_WORDS } from '../prompts.js';
import { parseWordInput } from '../input.js';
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

// lang (2.30): the language the story was written in (the person may switch languages while it is being written)
export async function saveBook({ book, images }, { wordIds = [], source = 'import', lang = state.lang } = {}) {
  const id = uid('b-');
  const ops = [{ store: 'books', put: { ...book, id, lang, createdAt: Date.now(), source, wordIds } }];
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

/** "Baştan oku" (2.23): reading starts again from 0 % — before, the book stayed "Okundu" (the user's report). The marked
 *  words stay; `reads` counts the finished readings. */
export const restartReading = (r, bookId) => ({ ...(r || { bookId, lang: state.lang, marks: [] }), chapter: 0, para: 0, page: 0, end: false,
  finished: false, maxPct: 0, reads: (r?.reads || 0) + (r?.finished ? 1 : 0), updatedAt: Date.now() });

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
        try { const id = await saveBook(parsed, { wordIds: chosenIds, source: chosenIds.length || chosenWords.length ? 'mine' : 'import' }); const here = location.hash; await doneFlash(btn, 'Kaydedildi', { ms: 600 }); close(); toast('Hikâye kitaplığına eklendi.'); if (location.hash === here) go('#/oku/' + id, { replace: true }); }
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

const STORY = 'story'; // the task key (tasks.js) of the story being written
// tests: a ready story file goes through the same preview, with the words chosen on the screen
let lastPrompt = '', lastWords = [], lastIds = [];
export const _test = { storyText: text => handleStoryText(text, lastWords, lastIds), get prompt() { return lastPrompt; } };

/** Connected AI: save the new story at once and open it (no extra step). */
/** notes: things the person should still see after saving (only one toast is shown at a time). */
/** 2.30: returns the book's id; the caller opens it only if the person is still on the form (tasks.js). */
/** here = the person is still on the form; elsewhere the bar's "hazır" row is enough unless there is something to tell. */
async function saveDirect(parsed, chosenWords, chosenIds, notes = [], lang = state.lang, here = true) {
  const body = parsed.book.chapters.flatMap(c => c.blocks).join(' ').toLocaleLowerCase();
  const missing = chosenWords.filter(w => !body.includes(w.toLocaleLowerCase().replace(/^(der|die|das|to)\s+/, '')));
  const id = await saveBook(parsed, { wordIds: chosenIds, source: chosenIds.length ? 'mine' : 'ai', lang });
  const all = [...notes, ...(missing.length ? [`Geçmeyen kelimeler: ${missing.join(', ')}.`] : [])];
  if (all.length || here) toast(all.length ? `Hikâye hazır. ${all.join(' ')}` : 'Hikâye hazır, iyi okumalar.', all.length ? 'info' : 'ok', all.length ? 7000 : 4500);
  return id;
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
      { label: 'Baştan oku', icon: 'repeat', onclick: async () => { await db.put('reading', restartReading(rd.get(b.id), b.id)); go('#/oku/' + b.id); } },
      { label: 'Dosya olarak indir', icon: 'file', onclick: () => download(`${b.title.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 40)}.json`, JSON.stringify(storyToExternal(b), null, 1)) },
      { label: 'Kitabı sil', icon: 'trash', danger: true, onclick: async () => {
        if (!await confirmBox(`“${b.title}” kitaplıktan silinsin mi? Okuma konumu ve işaretlerin de silinir.`, { ok: 'Sil', danger: true })) return;
        await deleteBooks([b.id]); toast('Kitap silindi.'); ctx.rerender();
      } },
    ].filter(Boolean), b.title); };
    // 2.28 (the user's wish): a shelf. Two columns, the big cover on top, the reading progress a thin line under it
    return h('div.book-row', { dataset: { id: b.id } },
      h('a.book-cover', { href: '#/oku/' + b.id, 'aria-label': b.title + ' oku', style: cover ? { backgroundImage: `url("${cover}")` } : coverStyle(b.title) }, cover ? null : h('span', b.title.slice(0, 1))),
      h('span.book-progress', { 'aria-hidden': 'true' }, h('i', { style: { width: p + '%' } })),
      h('a.book-info', { href: '#/oku/' + b.id },
        h('strong', b.title), h('small', [b.level, b.continuation ? `yarım · ${b.chapters.length}/${b.continuation.plan.chapters.length} bölüm` : `${b.chapters.length} bölüm`].filter(Boolean).join(' · ')),
        h('small.muted', p >= 100 ? 'Okundu' : p ? `%${p} okundu` : 'Başlanmadı')),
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
      h('a.tile#stories-new', { href: '#/hikaye-yeni' }, icon('star'), h('span', 'Hikâye oluştur'), h('small', 'Kartlarımdan, yazdıklarımla, kelimesiz'))),
    h('div.section-head', h('h2', 'Kitaplığım'), h('small.muted', `${books.length} kitap`)),
    libBox, bar,
    await db.getMeta(sampleBook(state.lang).hiddenKey) ? h('button.link', { type: 'button', onclick: async () => { await db.setMeta(sampleBook(state.lang).hiddenKey, false); ctx.rerender(); } }, 'Örnek kitabı (' + sampleBook(state.lang).title + ') geri getir') : null);
}

// ---------- New story ----------
// 2.22.4: the user found "Karışık" unclear and wanted stories from a list, from words typed by hand, a word count to
// choose (− / +) and several genres at once. Now two parts: 1) Kelimeler — from my cards (a group or a list, how many,
// which ones), words I type, or none; 2) Hikâye — level, length, genres, topic, pictures. Each row shows its value and
// opens a small sheet, so the screen stays short.
const MODES = [['mine', 'Kartlarımdan'], ['typed', 'Kendim yazayım'], ['none', 'Kelimesiz']];
const MODE_HINT = {
  mine: 'Kartlarındaki kelimelerden seçilir; hepsi hikâyede geçer.',
  typed: 'İstediğin kelimeleri yaz; kartın olması gerekmez. Hepsi hikâyede geçer.',
  none: 'Kelime seçmezsin; yapay zekâ seviyene uygun kelimelerle yazar.',
};
const LEVEL_NAMES = { A1: 'Başlangıç', A2: 'Temel', B1: 'Orta', B2: 'İyi', C1: 'İleri' };
const PICTURES = { none: 'Resimsiz', few: 'Birkaç resim', all: 'Her bölüme resim' };
let draft = { mode: 'mine', source: 'recent', count: null, chosen: null, manual: false, typed: '', level: '', length: 'medium', topic: '', genres: null, rolledGenre: null, pictures: 'none' };

// 2.20: how many of my words a story uses by default (a long book has room for more; 2.22.4: − / + changes it), and how
// they are chosen from a group (a list may hold 500 words): automatically — words whose review day has come first, then
// words no story has used yet, then never-asked ones — or by hand from the whole group.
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
// out: an element, or (2.30) a function that gets the text (a task's line)
const longProgress = out => (done, n, phase, secs) => {
  const put = typeof out === 'function' ? out : text => { out.textContent = text; };
  put(phase === 'plan' ? 'Hikâyenin planı hazırlanıyor…'
    : phase === 'wait' ? `Yapay zekâ şu an yoğun; ${secs} saniye bekleyip devam ediyor… (${done}/${n})`
    : `Bölümler yazılıyor… ${done}/${n} (birkaç dakika sürebilir)`);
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

/** Tür (2.22.4): one genre or up to MAX_GENRES together ("Polisiye + Gizem"), or Sürpriz. Each tap is applied at once. */
function genreSheet(current, onChange) {
  const chosen = new Set(current.filter(g => g !== 'Sürpriz'));
  sheet(close => {
    const grid = h('div.chips-wrap.genre-grid#story-genre-list');
    const note = h('p.hint#story-genre-note');
    const paint = () => {
      note.textContent = chosen.size > 1 ? `Tek hikâyede birleşir: ${[...chosen].join(' + ')}` : chosen.size ? '' : 'Sürpriz: her hikâyede başka bir tür.';
      grid.replaceChildren(...GENRES.map(g => {
        const on = g === 'Sürpriz' ? !chosen.size : chosen.has(g);
        return h('button.fchip', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on), dataset: { value: g }, onclick: () => {
          if (g === 'Sürpriz') chosen.clear();
          else if (chosen.has(g)) chosen.delete(g);
          else if (chosen.size >= MAX_GENRES) { toast(`En fazla ${MAX_GENRES} tür birlikte seçilir.`, 'info'); return; }
          else chosen.add(g);
          paint(); onChange(chosen.size ? [...chosen] : ['Sürpriz']);
        } }, g);
      }));
    };
    paint();
    return h('div.col#story-genre-sheet', h('p.muted', `Bir tür seç ya da en fazla ${MAX_GENRES} türü birleştir (ör. Polisiye + Gizem).`), grid, note,
      h('button.btn.primary.full#story-genre-done', { type: 'button', onclick: () => close() }, 'Tamam'));
  }, { title: 'Tür' });
}

export async function renderCreate(ctx) {
  const L = LANGS[state.lang];
  if (ctx.query.mod === 'rastgele') draft.mode = 'none';
  if (ctx.query.mod === 'karisik') { draft.mode = 'mine'; draft.source = 'all'; draft.chosen = null; }
  // 2.23: "Hikâye yaz" on a list opens the form with that list chosen: one tap to "Hikâye oluştur"
  if (ctx.query.liste && state.lists.some(l => l.id === ctx.query.liste)) Object.assign(draft, { mode: 'mine', source: 'list:' + ctx.query.liste, chosen: null, count: null, manual: false });
  if (!draft.genres) draft.genres = [focus() === 'work' ? 'İş hayatı' : 'Sürpriz'];
  if (!STORY_LENGTHS[draft.length]) draft.length = 'medium';
  const today = todayKey();
  const usedInStory = new Set((await db.all('books', state.lang)).flatMap(b => b.wordIds || []));
  const active = () => state.cards.filter(c => !c.learned);
  // each group is the whole pool; the story takes some of it (2.20; the count can be changed, 2.22.4)
  const sources = {
    recent: ['Son eklediklerim', () => [...state.cards].sort((a, b) => b.createdAt - a.createdAt).slice(0, 40)],
    all: ['Tüm kartlarım (karışık)', () => state.cards],
    due: ['Tekrar zamanı gelenler', () => active().filter(c => { const r = state.reviews.get(c.id); return r && r.due <= today; })],
    fresh: ['Henüz Quiz’e girmeyenler', () => active().filter(c => !state.reviews.get(c.id))],
    wrong: ['Yanlış yaptıklarım', () => active().filter(c => state.reviews.get(c.id)?.lastWrong)],
    ...Object.fromEntries(state.lists.map(l => ['list:' + l.id, ['Liste: ' + l.name, () => cardsOfList(l)]])),
  };
  if (!sources[draft.source]) { draft.source = 'recent'; draft.chosen = null; draft.manual = false; }
  const pool = () => sources[draft.source][1]();
  const target = p => Math.max(1, Math.min(draft.count ?? WORDS_FOR[draft.length] ?? 12, MAX_PICK, p.length));
  const autoPick = (n, avoid = new Set()) => {
    const p = pool();
    return draft.source === 'recent' && !avoid.size ? p.slice(0, n).map(c => c.id) // the newest words, newest first
      : smartPick(p, n, { usedInStory, avoid, today });
  };
  const chosenCards = () => {
    if (draft.mode !== 'mine') return [];
    const p = pool(), inPool = new Set(p.map(c => c.id));
    if (!draft.chosen) { draft.chosen = autoPick(target(p)); draft.manual = false; }
    return draft.chosen.filter(id => inPool.has(id)).map(id => state.byId.get(id)).filter(Boolean);
  };
  const typedWords = () => parseWordInput(draft.typed, state.lang).entries;
  const box = h('div#story-form');
  // 2.30: the writing is a task (tasks.js): leaving the form does not lose it, the form shows it again on return
  // ("Durdur", the progress line), the bar above the tabs shows it on other screens
  let liveBtn = null, liveProgress = null, liveCan = () => true;
  const paintRun = () => {
    if (!liveBtn || !ai.hasKey()) return;
    const T = getTask(STORY), on = T?.status === 'run';
    liveProgress.textContent = on ? T.sub : '';
    liveBtn.classList.toggle('busy', on);
    if (on) { liveBtn.replaceChildren(T.pictures ? 'Resimleri bekleme' : 'Durdur'); liveBtn.disabled = false; }
    else { liveBtn.replaceChildren(icon('spark'), 'Hikâye oluştur'); liveBtn.disabled = !liveCan(); }
  };
  ctx.onLeave(onTasks(paintRun));
  function draw() {
    const lengths = Object.entries(STORY_LENGTHS).filter(([, v]) => ai.hasKey() || !v.needsAi); // very long is written in many parts: needs the connected AI
    if (!lengths.some(([k]) => k === draft.length)) draft.length = 'long';
    const p = draft.mode === 'mine' ? pool() : [];
    const cards = chosenCards(), ids = cards.map(c => c.id);
    if (!draft.level) { const lv = state.cards.map(c => c.level).filter(Boolean).sort(); draft.level = lv[Math.floor(lv.length / 2)] || 'A2'; if (draft.level > 'B2') draft.level = 'B2'; }
    const surprise = draft.genres.includes('Sürpriz');
    if (surprise && !draft.rolledGenre) draft.rolledGenre = pickGenre('Sürpriz');
    const genre = surprise ? draft.rolledGenre : draft.genres.join(' + ');
    // the words are read when the button is pressed: typing does not redraw the form (the keyboard stays open)
    const words = () => draft.mode === 'mine' ? cards.map(displayWord) : draft.mode === 'typed' ? typedWords().slice(0, MAX_PICK) : [];
    const opts = () => ({ level: draft.level, length: draft.length, words: words(), topic: draft.topic, genre });
    const remember = () => { lastPrompt = storyPrompt(state.lang, opts()); lastWords = words(); lastIds = draft.mode === 'mine' ? ids : []; };
    remember();
    const chip = (label, on, onclick) => h('button', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on), onclick }, label);
    const progress = h('p.hint#story-progress', { 'aria-live': 'polite' });
    const canWrite = () => draft.mode === 'none' || words().length > 0;
    const len = STORY_LENGTHS[draft.length], size = sizeText(draft.length, draft.level);
    const wantPictures = ai.hasKey() && draft.pictures !== 'none';
    const pictureCount = wantPictures ? pictureChapters(len.chapters, draft.pictures).length : 0;

    // one button: write -> (pictures) -> save and open. While pictures load it becomes "Resimleri bekleme":
    // the story is then saved with the pictures made so far.
    const autoBtn = h('button.btn.primary.big#story-auto', { type: 'button', disabled: ai.hasKey() && !canWrite(), onclick: async () => {
      if (!ai.hasKey()) { openKeyGuide({ back: 'hikaye-yeni' }); return; }
      const now = getTask(STORY);
      if (now?.status === 'run') { if (now.pictures) now.pictures.abort('cancel'); else now.stop(); return; }
      const o = opts(), picked = o.words, pickedIds = draft.mode === 'mine' ? ids : [], lang = state.lang;
      const T = beginTask(STORY, { title: 'Hikâye yazılıyor', href: '#/hikaye-yeni', sub: 'Hikâye yazılıyor… (genelde 15–60 saniye)' });
      const say = text => T.set({ sub: text });
      const onRetry = () => say('Cevap bozuk geldi; yeniden yazılıyor…');
      try {
        let parsed, incomplete = false; const notes = [];
        if (len.parts) {
          const r = await ai.writeLongStory(lang, { ...o, illustrated: wantPictures }, { signal: T.signal, onRetry, onProgress: longProgress(say) });
          parsed = parseStory(r.text, lang); parsed.characters = JSON.parse(r.text).characters || ''; incomplete = r.incomplete;
          if (r.continuation) parsed.book.continuation = r.continuation;
        } else {
          parsed = await ai.generateParsed(storyPrompt(lang, { ...o, illustrated: wantPictures }), text => {
            const ps = parseStory(text, lang);
            try { ps.characters = String(extractJson(text).characters || '').slice(0, 300); } catch (_) {}
            return ps;
          }, { signal: T.signal, onRetry, onWait: s => say(`Yapay zekâ şu an yoğun; ${s} saniye bekleyip yeniden deniyor…`) });
        }
        if (wantPictures) {
          T.pictures = new AbortController(); T.set({ title: 'Hikâyenin resimleri çiziliyor', sub: 'Resimler hazırlanıyor…' });
          const r = await illustrate(parsed.book, { characters: parsed.characters, mode: draft.pictures, signal: T.pictures.signal,
            onNotice: msg => { notes.push(msg); toast(msg, 'info', 4500); },
            onProgress: (i, n, kind) => say(kind === 'drawn' ? `Resimler çiziliyor… ${i}/${n}` : `Resimler hazırlanıyor… ${i}/${n}${kind === 'free' ? ' (her resim yaklaşık 30 saniye)' : ''}`) });
          parsed.images = r.images;
          if (r.failed && r.images.length) notes.push(`${r.failed} resim hazırlanamadı.`);
        }
        if (incomplete) notes.unshift(`Yapay zekâ şu an çok yoğun; yazılan ${parsed.book.chapters.length} bölüm kaydedildi. Kalanı için kitaplıkta kitabın menüsünden “Hikâyeyi tamamla”.`);
        // still on the form: as before (the preview, or the book opens); elsewhere: the bar says it is ready
        const here = () => state.lang === lang && onScreen('#/hikaye-yeni');
        if (ai.reviewFirst()) {
          const open = async () => { if (state.lang !== lang) await switchLang(lang); previewAndSave(parsed, picked, pickedIds); };
          if (here()) { T.end(); open(); } else T.ready({ title: 'Hikâye hazır', sub: 'Bakıp kaydetmek için dokun', open });
          if (notes.length) toast(notes.join(' '), 'info', 7000);
        } else {
          const id = await saveDirect(parsed, picked, pickedIds, notes, lang, here());
          if (here()) { T.end(); go('#/oku/' + id, { replace: true }); } // × then goes back where the form was opened from (2.22)
          else T.ready({ title: `“${parsed.book.title}” hazır`, sub: 'Okumak için dokun', open: () => go('#/oku/' + id) });
        }
      }
      catch (e) { T.end(); aiErrorToast(e); }
    } }, icon('spark'), 'Hikâye oluştur');
    if (!ai.hasKey()) autoBtn.replaceChildren(icon('spark'), 'Yapay zekâyı bağla (ücretsiz)');
    liveBtn = autoBtn; liveProgress = progress; liveCan = canWrite;

    const row = (id, label, value, onclick) => h('button.opt-row', { type: 'button', id, onclick }, h('span.opt-label', label), h('span.opt-value', value), icon('chevron'));
    const set = (k, v) => { draft[k] = v; draw(); };

    // ---- 1. Kelimeler ----
    let wordPart = null;
    if (draft.mode === 'mine') {
      const n = cards.length, most = Math.min(MAX_PICK, p.length);
      const more = () => { const have = new Set(ids), rest = p.filter(c => !have.has(c.id));
        return draft.source === 'recent' ? rest.slice(0, 1).map(c => c.id) : smartPick(rest, 1, { usedInStory, today }); };
      const stepper = h('div.opt-row.count-row#story-count', h('span.opt-label', 'Kelime sayısı'),
        h('span.stepper',
          h('button.step#story-count-minus', { type: 'button', 'aria-label': 'Bir kelime az', disabled: n <= 1, onclick: () => { draft.chosen = ids.slice(0, -1); draft.count = draft.chosen.length; draw(); } }, '−'),
          h('strong#story-count-value', String(n)),
          h('button.step#story-count-plus', { type: 'button', 'aria-label': 'Bir kelime fazla', disabled: n >= most, onclick: () => { draft.chosen = [...ids, ...more()]; draft.count = draft.chosen.length; draw(); } }, '+')));
      wordPart = [
        h('div.opt-list#story-word-options',
          row('story-source', 'Hangi kartlar', `${sources[draft.source][0]} · ${p.length}`, () =>
            pickSheet('Hangi kartlardan?', Object.entries(sources).map(([k, [label, get]]) => [k, label, `${get().length} kelime`]), draft.source,
              v => { draft.chosen = null; draft.manual = false; set('source', v); }, { note: 'Listelerin de burada. Hikâyede geçecek kelimeler bu kartlardan seçilir.' })),
          p.length ? stepper : null),
        // the two buttons stay in the same place above the words (before, "Başka kelimeler" moved with them)
        p.length ? h('div.row.story-pick-row',
          h('button.btn.small.ghost#story-more', { type: 'button', disabled: n > 0 && p.length <= n, onclick: () => {
            if (!n) draft.count = null; draft.chosen = autoPick(n || target(p), new Set(ids)); draft.manual = false; draw(); } }, icon('shuffle'), 'Başka kelimeler'),
          h('button.btn.small.ghost#story-pick', { type: 'button', onclick: () => pickWordsSheet(p, ids, list => { draft.chosen = list; draft.count = list.length; draft.manual = true; draw(); }) },
            icon('list'), draft.source.startsWith('list:') ? 'Listeden seç' : 'Kendin seç')) : null,
        n ? h('div.word-chips#story-words', cards.map(c => h('span.wchip', h('span', displayWord(c)), h('button', { type: 'button', 'aria-label': displayWord(c) + ' çıkar', onclick: () => {
            draft.chosen = ids.filter(x => x !== c.id); draft.count = draft.chosen.length; draft.manual = true; draw(); } }, '×'))))
          : p.length ? h('p.warn#story-none-chosen', 'Hiç kelime seçili değil: “+” ya da “Başka kelimeler”e bas.')
          : h('p.warn', state.cards.length ? 'Bu grupta kelime yok; başka kartlar seç, kelimeleri kendin yaz ya da “Kelimesiz”i dene.' : 'Henüz kartın yok. Kelimeleri kendin yazabilir ya da “Kelimesiz” hikâye yazdırabilirsin.'),
        n ? h('p.hint#story-pick-hint', draft.manual ? `Senin seçtiğin ${n} kelime (${p.length} kelimeden).`
          : draft.source === 'recent' ? `En son eklediğin ${n} kelime.` : `Akıllı seçim: önce tekrar zamanı gelenler ve hikâyelerde henüz geçmeyenler (${p.length} kelimeden ${n}).`) : null];
    } else if (draft.mode === 'typed') {
      const count = h('p.hint#story-typed-count');
      const paintCount = () => {
        const all = typedWords();
        count.textContent = !all.length ? 'Virgülle ya da alt alta yaz.' : all.length > MAX_PICK ? `${all.length} kelime: ilk ${MAX_PICK} tanesi kullanılır.` : `${all.length} kelime hikâyede geçecek.`;
      };
      const area = h('textarea.input#story-typed', { rows: 3, placeholder: state.lang === 'de' ? 'ör. der Bahnhof, sich verspäten, pünktlich' : 'ör. airport, look forward to, on time',
        autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: e => { draft.typed = e.target.value; paintCount(); remember(); autoBtn.disabled = ai.hasKey() && !canWrite(); } });
      area.value = draft.typed;
      paintCount();
      wordPart = [area, count];
    }

    fill(box,
      h('p.set-label', 'Kelimeler'),
      h('div.segmented#story-mode', MODES.map(([k, label]) => chip(label, draft.mode === k, () => { draft.mode = k; draw(); }))),
      h('p.hint#story-mode-hint', MODE_HINT[draft.mode]),
      wordPart,
      h('p.set-label', 'Hikâye'),
      h('div.opt-list#story-options',
        row('story-level', 'Seviye', `${draft.level} · ${LEVEL_NAMES[draft.level] || ''}`, () =>
          pickSheet('Seviye', LEVELS.slice(0, 5).map(l => [l, `${l} · ${LEVEL_NAMES[l]}`, l === 'A1' ? 'çok kısa, basit cümleler' : l === 'A2' ? 'kısa cümleler, günlük kelimeler' : l === 'B1' ? 'orta uzunlukta cümleler' : l === 'B2' ? 'akıcı, doğal anlatım' : 'zengin, ayrıntılı anlatım']), draft.level, v => set('level', v))),
        row('story-length', 'Uzunluk', `${len.label} · ${len.chapters} bölüm`, () =>
          pickSheet('Uzunluk', lengths.map(([k, v]) => { const z = sizeText(k, draft.level); return [k, `${v.label} · ${v.chapters} bölüm`, `${z.words} · ${z.minutes} dakikalık okuma${v.parts ? ' · bölüm bölüm yazılır, birkaç dakika sürer' : ''}`]; }), draft.length,
            v => { if (draft.count == null) draft.chosen = null; set('length', v); })), // the default word count follows the length
        row('story-genre', 'Tür', surprise ? `Sürpriz (${genre})` : genre, () =>
          genreSheet(draft.genres, list => { draft.genres = list; draft.rolledGenre = null; draft.topic = ''; draw(); })),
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
    paintRun();
  }
  draw();
  return h('section.screen.story-new', header('Yeni hikâye', { backTo: '#/hikayeler', sub: `${L.name} hikâye` }), box);
}

// ---------- Bugünün hikâyesi: the last step of "Bugünkü çalışma" (2.24), a short story with today's words ----------
const dailyKey = () => `dailyStory:${state.lang}:${todayKey()}`;
/** Words for today's story: due for review first, then never practised, then the newest (at most 8). */
export function dailyWords(seen = []) {
  const today = todayKey(), active = state.cards.filter(c => !c.learned);
  // 2.24: the story is the last step of "Bugünkü çalışma", so it takes today's words first (missed ones first)
  const missed = r => (r.rating === 'again' ? 0 : 1);
  const studied = state.cards.filter(c => { const r = state.reviews.get(c.id); return r?.last && todayKey(new Date(r.last)) === today; })
    .sort((a, b) => missed(state.reviews.get(a.id)) - missed(state.reviews.get(b.id)));
  const looked = seen.map(id => state.byId.get(id)).filter(Boolean);
  const due = active.filter(c => { const r = state.reviews.get(c.id); return r && r.due <= today; });
  const fresh = active.filter(c => !state.reviews.get(c.id));
  const recent = [...state.cards].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return { cards: [...new Set([...studied, ...looked, ...due, ...fresh, ...recent])].slice(0, 8), due: due.length, today: studied.length };
}
export const dailyStoryId = () => db.getMeta(dailyKey(), null);
/** Writes today's short story (level: the last one chosen for stories, else the middle level of my cards) and saves it. */
export async function writeDailyStory({ signal } = {}) {
  const study = await db.getMeta('studyDay:' + state.lang);
  const { cards } = dailyWords(study?.day === todayKey() && Array.isArray(study.ids) ? study.ids : []), words = cards.map(displayWord), ids = cards.map(c => c.id);
  let level = draft.level;
  if (!level) { const lv = state.cards.map(c => c.level).filter(Boolean).sort(); level = lv[Math.floor(lv.length / 2)] || 'A2'; if (level > 'B2') level = 'B2'; }
  const genre = focus() === 'work' ? 'İş hayatı' : pickGenre('Sürpriz');
  const parsed = await ai.generateParsed(storyPrompt(state.lang, { level, length: 'short', words, topic: '', genre }), text => parseStory(text, state.lang), { signal });
  const id = await saveBook(parsed, { wordIds: ids, source: 'daily' });
  await db.setMeta(dailyKey(), id);
  return id;
}
