// Okuyucu — the whole book flows through CSS columns; every chapter starts a new page.
// Pages are exact multiples of the viewport width, so text is never cut and the
// book-wide page counter is simply scrollWidth / width. Position = chapter + paragraph.
import { h, icon, sheet, toast, toastShowing, fill, doneFlash } from '../ui.js';
import { archiveEntry } from '../archive.js';
import { rememberSentence, state, addPending, findCardByWord, createList, saveList } from '../state.js';
import { backTo, back, go } from '../main.js';
import { LANGS, displayWord } from '../model.js';
import { speak, stop as stopSpeech, supported as ttsSupported } from '../speech.js';
import { cardWithToggle } from '../cardview.js';
import * as db from '../db.js';
import { logActivity } from './stats.js';
import { ensureBuiltin, bookCardIds } from './stories.js';
import { sampleBook } from '../migrate.js';
import { hasKey as aiConnected, generate as aiGenerate } from '../ai.js';
import { aiErrorToast } from '../quickadd.js';
import { startJob, currentJob, onJob, jobActive, liveInfo } from '../addjob.js';
import { jobPill, jobSheet } from '../jobview.js';
import { ensureQuestions, questionsSheet, questionCount } from '../questions.js';
import { beginTask, onTasks, running, onScreen } from '../tasks.js';

const EN_IRREGULAR = { went: 'go', gone: 'go', was: 'be', were: 'be', been: 'be', is: 'be', are: 'be', am: 'be', had: 'have', has: 'have', did: 'do', does: 'do', done: 'do',
  said: 'say', made: 'make', took: 'take', taken: 'take', came: 'come', saw: 'see', seen: 'see', got: 'get', gave: 'give', given: 'give', found: 'find', thought: 'think',
  told: 'tell', felt: 'feel', left: 'leave', ran: 'run', ate: 'eat', eaten: 'eat', wrote: 'write', written: 'write', bought: 'buy', brought: 'bring', began: 'begin', begun: 'begin',
  knew: 'know', known: 'know', sat: 'sit', stood: 'stand', children: 'child', men: 'man', women: 'woman', people: 'person', mice: 'mouse', feet: 'foot', teeth: 'tooth',
  chose: 'choose', chosen: 'choose', kept: 'keep', slept: 'sleep', met: 'meet', paid: 'pay', sent: 'send', spent: 'spend', built: 'build', lost: 'lose', held: 'hold',
  heard: 'hear', understood: 'understand', taught: 'teach', caught: 'catch', fell: 'fall', fallen: 'fall', flew: 'fly', drew: 'draw', grew: 'grow', threw: 'throw', wore: 'wear',
  better: 'good', best: 'good', worse: 'bad', worst: 'bad' };
const DE_ENDINGS = ['en', 'n', 'e', 'er', 'es', 's', 'em', 'et', 'st', 't', 'te', 'ten', 'test', 'tet', 'ste', 'sten', 'ern'];
const WORD_RE = { en: /[A-Za-z]+(?:['’][A-Za-z]+)?/g, de: /[A-Za-zÄÖÜäöüß]+/g };
const SIZES = ['s', 'm', 'l'];

function candidates(token, lang) {
  const t = token.toLocaleLowerCase(lang === 'de' ? 'de-DE' : 'en-US').replace(/['’]s$/, '');
  const out = [t];
  if (lang === 'en') {
    if (EN_IRREGULAR[t]) out.push(EN_IRREGULAR[t]);
    const rules = [[/ies$/, 'y'], [/ied$/, 'y'], [/(ss|sh|ch|x|z|o)es$/, '$1'], [/s$/, ''], [/ed$/, ''], [/d$/, ''], [/ing$/, ''], [/ing$/, 'e'], [/([b-df-hj-np-tv-z])\1(ed|ing)$/, '$1'], [/est$/, ''], [/er$/, ''], [/ly$/, '']];
    for (const [re, rep] of rules) if (re.test(t)) out.push(t.replace(re, rep));
  } else {
    // stems by removing endings, and the infinitive guess stem+en / stem+n ("freut" -> "freuen").
    // A guess is only shown when it exists in the glossary or in my cards (see lookup).
    for (const e of DE_ENDINGS) if (t.length > e.length + 2 && t.endsWith(e)) { const s = t.slice(0, -e.length); out.push(s, s + 'en', s + 'n'); }
    out.push(t + 'en', t + 'n');
    for (const s of [...out]) if (/^ge.{3,}t$/.test(s)) out.push(s.slice(2, -1) + 'en'); // participle -> infinitive (2.22)
    out.push(t.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u'));
  }
  return [...new Set(out.filter(Boolean))];
}

// 2.22: a card is found from the forms the person met in a book ("gebrühtem" for "brühen") and from its own
// conjugated forms (brach ab, abgebrochen, Züge, went …); before, going back a page showed "Kartını yap" again.
const NOT_FORMS = /^(hat|ist|sich|haben|sein|die|der|das|am|the|has|have|had|been|be|ich|du|er|sie|es|wir|ihr|i|you|he|she|it|we|they)$/i;
// 2.29: a form of several words stays one phrase ("gibt auf", "sah wieder"): split into single words (as before), every
// "auf", "gab" and "sah" of a book counted as the card and opened it (found in the trial book, 10.12.2026). A German
// separable verb (the second word starts the card's word: aufgeben) is kept as "gab … auf": the particle closes the
// clause ("Elif gab nicht auf."), see buildLexicon.
export function cardForms(c) {
  const g = c.grammar || {}, out = new Set(c.seen || []), word = c.word.toLowerCase();
  for (const k of ['praesens', 'praeteritum', 'perfekt', 'past', 'pastParticiple', 'thirdPerson', 'gerund', 'plural', 'comparative', 'superlative'])
    for (const alt of String(typeof g[k] === 'string' ? g[k] : '').replace(/\([^)]*\)/g, ' ').split(/[,/;]+/)) {
      const words = alt.trim().split(/\s+/).filter(w => w.length > 1 && !NOT_FORMS.test(w));
      if (words.length === 1) { if (words[0].length > 2) out.add(words[0]); }
      else if (words.length === 2 && c.lang === 'de' && word.startsWith(words[1].toLowerCase())) out.add(`${words[0]} … ${words[1]}`);
      else if (words.length > 1) out.add(words.join(' '));
    }
  return [...out].map(f => f.toLowerCase()).filter(f => f && f !== word);
}

/** lemma -> {display, tr, type, card} from the book glossary and my cards. */
function buildLexicon(book) {
  // Match candidates in the book's language even on Turkish devices (Innenhof → innenhof).
  const lex = new Map(), phrases = [];
  const add = (lemma, entry) => {
    lemma = lemma.trim().toLowerCase(); if (!lemma) return;
    const prev = lex.get(lemma);
    lex.set(lemma, { ...prev, ...entry, tr: prev?.tr || entry.tr, card: entry.card || prev?.card, display: prev?.display || entry.display });
    if (lemma.includes(' ')) phrases.push(lemma);
  };
  for (const [key, g] of Object.entries(book.glossary || {})) {
    const lemma = book.lang === 'de' ? key.replace(/^(der|die|das)\s+/i, '') : key.replace(/^to\s+/i, '');
    add(lemma, { display: key, tr: g.tr, type: g.type });
    // reflexive verbs: "sich freuen" is also found from "freut" (word order varies)
    if (book.lang === 'de' && /^sich\s+\S+$/i.test(lemma)) add(lemma.replace(/^sich\s+/i, ''), { display: key, tr: g.tr, type: g.type, alias: lemma.toLowerCase() });
  }
  for (const c of state.cards) {
    add(c.word, { display: displayWord(c), tr: c.meanings.find(m => m.tr)?.tr || '', card: c });
    for (const f of cardForms(c)) add(f, { display: displayWord(c), tr: c.meanings.find(m => m.tr)?.tr || '', card: c, alias: c.word.toLowerCase() });
    if (c.lang === 'de' && /^sich\s+\S+$/i.test(c.word)) add(c.word.replace(/^sich\s+/i, ''), { display: c.word, tr: c.meanings.find(m => m.tr)?.tr || '', card: c, alias: c.word.toLowerCase() });
  }
  // word -> phrases containing it, each with a ready regex (first word may be inflected:
  // "looking forward to"). \p{L} keeps umlauts and ß inside words.
  const byWord = new Map();
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const ph of new Set(phrases)) {
    const words = ph.split(/\s+/).filter(w => w !== '…');
    // 2.29: "gab … auf" = the verb, then the particle where the clause ends (before . , ! ? ; : a closing quote or the
    // end): "Elif gab nicht auf." yes, "Es gab alte Kisten auf dem Regal." no
    const re = ph.includes(' … ')
      ? new RegExp('(?<!\\p{L})' + esc(words[0]) + '\\p{L}{0,3}(?!\\p{L})[^.!?;:,]*?(?<!\\p{L})' + esc(words[1]) + '(?=\\s*(?:[.,!?;:"“”„»«)]|$))', 'gu')
      : new RegExp('(?<!\\p{L})' + words.map((w, i) => (i === 0 ? esc(w.replace(/e$/, '')) + '\\p{L}*' : esc(w))).join('\\s+') + '(?!\\p{L})', 'gu');
    for (const w of words) { if (!byWord.has(w)) byWord.set(w, []); byWord.get(w).push({ ph, re }); }
  }
  return { lex, byWord, lowerCache: new Map() };
}
/**
 * offset = position of the token in the paragraph. A phrase only matches when that
 * occurrence lies inside it: in "freut sich auf das Fest, auf jeden Fall" only the
 * second "auf" belongs to "auf jeden Fall".
 */
function lookup(lexicon, token, paragraph, lang, offset = -1) {
  const cands = candidates(token, lang);
  let text = lexicon.lowerCache.get(paragraph);
  if (text === undefined) { text = paragraph.toLowerCase(); if (lexicon.lowerCache.size > 2000) lexicon.lowerCache.clear(); lexicon.lowerCache.set(paragraph, text); }
  for (const c of cands) for (const { ph, re } of lexicon.byWord.get(c) || []) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) if (offset < 0 || (offset >= m.index && offset < m.index + m[0].length)) return { lemma: ph, ...lexicon.lex.get(ph) };
  }
  for (const c of cands) { const e = lexicon.lex.get(c); if (e) return { lemma: e.alias || c, ...e }; }
  return null;
}
/** Character offset of a word span inside its paragraph. */
/** Sentences of a paragraph (keeps the end marks and closing quotes). */
export const sentencesOf = text => (String(text).match(/[^.!?…]+[.!?…]+["”»“)]*\s*|[^.!?…]+$/g) || [String(text)]).map(x => x.trim()).filter(Boolean);
/** The sentence that contains character `offset` of the paragraph. */
function sentenceAt(text, offset) {
  let pos = 0;
  for (const part of String(text).match(/[^.!?…]+[.!?…]+["”»“)]*\s*|[^.!?…]+$/g) || [text]) { if (offset < pos + part.length) return part.trim(); pos += part.length; }
  return String(text).trim();
}

function spanOffset(span) {
  let n = 0;
  for (let node = span.previousSibling; node; node = node.previousSibling) n += node.textContent.length;
  return n;
}

// ---------- "Kartını yap" ----------
// 2.19: the progress stays visible and the end is always told. 2.27 (the user: the reader may lose cards as Kelime ekle
// did): the card is made by the one word job (addjob.js), as on Kelime ekle — it goes on while the person reads on,
// leaves the book or closes the app, and a small button at the bottom of the page shows the job until × is pressed.
const secs = ms => `${Math.max(0, Math.round(ms / 1000))} sn`;
/** The job's state for one word: null (not in the job) or {busy, text, again}. */
function wordJob(key) {
  const J = currentJob();
  if (!J || !key) return null;
  const same = x => x.w.toLowerCase() === key;
  if (J.missing.some(same)) return { busy: false, text: 'Kart hazırlanamadı. Yeniden deneyebilirsin.', again: 'Yeniden dene' };
  if (!J.left.some(same)) return null;
  if (J.status === 'running') {
    const live = liveInfo();
    if (live && live.waitUntil > Date.now()) return { busy: true, text: `Yapay zekâ şu an yoğun; ${Math.ceil((live.waitUntil - Date.now()) / 1000)} sn sonra yeniden deniyor… (${secs(Date.now() - J.startedAt)})` };
    return { busy: true, text: `Kart hazırlanıyor… ${secs(Date.now() - J.startedAt)}. Okumaya devam edebilirsin; hazır olunca kelime kitapta işaretlenir.` };
  }
  if (J.status === 'waiting') return { busy: true, text: `Bağlantı bekleniyor; ${Math.max(0, Math.ceil((J.retryAt - Date.now()) / 1000))} sn sonra kendiliğinden yeniden denenecek.` };
  return { busy: false, text: J.error?.message ? `Durdu: ${J.error.message}` : 'Durduruldu; kelime bekliyor.', again: 'Devam et' };
}

export async function render(ctx) {
  const id = ctx.params.id;
  let book = await db.get('books', id);
  if (!book && id === sampleBook(state.lang).id) { await ensureBuiltin(); book = await db.get('books', id); } // sample book not added yet
  if (!book || book.lang !== state.lang) {
    return h('section.reader.fs', h('div.rd-top', h('button.icon-btn.rd-close#reader-close', { type: 'button', 'aria-label': 'Kitaplığa dön', onclick: () => backTo('#/hikayeler') }, icon('close'))),
      h('div.empty', h('h2', 'Kitap bulunamadı'), h('p', 'Silinmiş ya da diğer dile ait olabilir.')));
  }
  const L = book.lang;
  const saved = (await db.get('reading', id)) || { bookId: id, lang: L, chapter: 0, para: 0, marks: [] };
  const marks = new Set(saved.marks || []);
  const markSentences = new Map(Object.entries(saved.markSentences || {}));
  let size = (await db.getMeta('readerSize')) || 'm';
  let lexicon = buildLexicon(book);
  logActivity('read');
  // one-time tip, shown when no other message is on screen (e.g. "Hikâye hazır")
  db.getMeta('tipHoldWord').then(seen => {
    if (seen) return;
    let tries = 0;
    const show = () => { if (!root.isConnected) return; if (toastShowing() && ++tries < 12) { setTimeout(show, 1500); return; }
      db.setMeta('tipHoldWord', true); toast('İpucu: bir kelimenin anlamı için üstüne basılı tut.', 'info', 5000); };
    setTimeout(show, 900);
  }).catch(() => {});

  // ---------- pictures ----------
  const urls = [];
  const pictures = await Promise.all(book.chapters.map(async (ch, i) => {
    let src = ch.image || null;
    if (!src) { const im = await db.get('images', `${id}:${i + 1}`); if (im?.blob) { src = URL.createObjectURL(im.blob); urls.push(src); } }
    if (!src) return null;
    const img = new Image(); img.src = src;
    try { await img.decode(); } catch (_) {}
    return { src, w: img.naturalWidth || 4, h: img.naturalHeight || 3, alt: ch.imageAlt || '' };
  }));

  // ---------- DOM ----------
  const flow = h('div.rd-flow#reader-flow', { class: 'size-' + size, lang: L });
  book.chapters.forEach((ch, c) => {
    const head = h('div.rd-chapter', { dataset: { c }, class: c ? 'break' : '' },
      /^\s*(chapter|kapitel)\s*\d/i.test(ch.title) ? null : h('p.rd-eyebrow', `${LANGS[L].chapterWord} ${c + 1}`),
      h('h2.rd-heading', ch.title));
    flow.append(head);
    const pic = pictures[c];
    if (pic) flow.append(h('figure.rd-figure', h('img', { src: pic.src, width: pic.w, height: pic.h, alt: pic.alt, decoding: 'async' })));
    ch.blocks.forEach((text, p) => {
      const para = h('p.rd-p', { dataset: { c, p } });
      let last = 0;
      for (const m of text.matchAll(WORD_RE[L])) {
        if (m.index > last) para.append(text.slice(last, m.index));
        const hit = lookup(lexicon, m[0], text, L, m.index);
        const key = hit?.lemma || m[0].toLowerCase();
        para.append(h('span.w', { class: [hit ? (hit.card ? 'mine' : 'gl') : '', marks.has(key) ? 'marked' : ''].filter(Boolean).join(' ') || null }, m[0]));
        last = m.index + m[0].length;
      }
      if (last < text.length) para.append(text.slice(last));
      flow.append(para);
    });
  });
  const quizIds = bookCardIds(book);
  // comprehension questions: made when first asked (no AI request for books that are never finished)
  function questionsButton() {
    const label = () => `Anlama soruları (${book.questions?.length || questionCount(book)})${book.questionsBest != null ? ` · en iyi ${book.questionsBest}/${book.questions.length}` : ''}`;
    // 2.30: a task (tasks.js): leaving the book while the questions are made does not lose them; back in the book the
    // button still says so; ready while the person is elsewhere, the bar says so (a tap opens the questions)
    const key = 'questions:' + book.id, here = '#/oku/' + book.id;
    const waiting = () => { btn.disabled = true; btn.textContent = 'Sorular hazırlanıyor…'; };
    const btn = h('button.btn.ghost#reader-questions', { type: 'button', onclick: async () => {
      if (btn.disabled || running(key)) return;
      if (!book.questions?.length) {
        const T = beginTask(key, { title: 'Anlama soruları hazırlanıyor', href: here, sub: `“${book.title}”` });
        waiting();
        try { await ensureQuestions(book, { signal: T.signal }); }
        catch (e) { T.end(); btn.disabled = false; btn.textContent = label(); aiErrorToast(e); return; }
        if (!onScreen(here)) { T.ready({ title: 'Anlama soruları hazır', sub: `“${book.title}” · başlamak için dokun`, open: () => questionsSheet(book) }); return; }
        T.end(); btn.disabled = false; btn.textContent = label();
      }
      questionsSheet(book);
    } }, label());
    if (running(key)) waiting();
    // the questions were made while this page was closed (the book was opened again meanwhile): take them
    ctx.onLeave(onTasks(() => {
      if (!btn.disabled || running(key)) return;
      db.get('books', book.id).then(b => { if (b?.questions?.length) book.questions = b.questions; btn.disabled = false; btn.textContent = label(); });
    }));
    return btn;
  }
  flow.append(h('div.rd-end', h('p', 'Son'),
    (aiConnected() || book.questions?.length) ? questionsButton() : null,
    quizIds.length ? h('button.btn.primary#reader-quiz', { type: 'button', onclick: async () => { if (closing) return; closing = true; clearTimeout(saveTimer); await savePosition(); go('#/quiz?pool=' + encodeURIComponent('ids:' + quizIds.join(','))); } }, `Kelimeleriyle Quiz (${quizIds.length})`) : null,
    h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Kitaplığa dön')));

  const viewport = h('div.rd-viewport#reader-viewport', flow);
  const counter = h('span.rd-counter#reader-counter', { 'aria-live': 'polite' });
  const chapterTitle = h('span.rd-title#reader-chapter');
  const panel = h('div.rd-panel#reader-panel', { hidden: true, role: 'dialog', 'aria-label': 'Kelime' });
  let listening = false, autoTurn = false;
  const listenBtn = ttsSupported() ? h('button.icon-btn#reader-listen', { type: 'button', 'aria-label': 'Sesli oku', 'aria-pressed': 'false', onclick: () => (listening ? stopListening() : startListening()) }, icon('speaker')) : null;
  const root = h('section.reader.fs#reader', { class: 'lang-' + L },
    h('div.rd-top',
      h('button.icon-btn.rd-close#reader-close', { type: 'button', 'aria-label': 'Kitaplığa dön', onclick: () => close() }, icon('close')),
      chapterTitle,
      listenBtn,
      h('button.icon-btn#reader-menu', { type: 'button', 'aria-label': 'Okuyucu seçenekleri', onclick: () => openMenu() }, icon('more'))),
    viewport,
    h('div.rd-bottom', jobPill(ctx), counter),
    panel);

  // ---------- layout & paging ----------
  let W = 1, page = 0, total = 1, chapterPages = [], settleTimer = null, saveTimer = null;
  function layout() {
    const r = viewport.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false; // hidden: keep everything as it is
    W = Math.floor(r.width);
    flow.style.width = W + 'px'; flow.style.height = Math.floor(r.height) + 'px';
    flow.style.columnWidth = W + 'px';
    const base = flow.getBoundingClientRect().left;
    total = Math.max(1, Math.round(flow.scrollWidth / W));
    chapterPages = [...flow.querySelectorAll('.rd-chapter')].map(el => Math.floor((el.getBoundingClientRect().left - base + 1) / W));
    return true;
  }
  function pageOf(el) {
    const rect = el.getClientRects()[0] || el.getBoundingClientRect();
    return Math.max(0, Math.min(total - 1, Math.floor((rect.left - flow.getBoundingClientRect().left + 1) / W)));
  }
  function anchor() {
    const vr = viewport.getBoundingClientRect();
    for (const p of flow.querySelectorAll('.rd-p')) {
      if ([...p.getClientRects()].some(r => r.width > 0 && r.right > vr.left + 4 && r.left < vr.right - 4)) return { chapter: +p.dataset.c, para: +p.dataset.p };
    }
    let c = 0; chapterPages.forEach((pg, i) => { if (pg <= page) c = i; });
    // the closing "Son" page has no paragraph: remember that the book was finished
    if (page === total - 1) return { chapter: book.chapters.length - 1, para: book.chapters.at(-1).blocks.length - 1, end: true };
    return { chapter: c, para: 0 };
  }
  function goToAnchor(a) {
    if (a.end) return setPage(total - 1, false);
    const el = flow.querySelector(`.rd-p[data-c="${a.chapter}"][data-p="${a.para}"]`) || flow.querySelector(`.rd-chapter[data-c="${a.chapter}"]`);
    setPage(el ? pageOf(el) : 0, false);
  }
  function setPage(n, animate = true) {
    if (listening && !autoTurn) stopListening();     // turning pages by hand stops reading aloud
    page = Math.max(0, Math.min(total - 1, n));
    flow.style.transition = animate ? 'transform .28s cubic-bezier(.2,.8,.25,1)' : 'none';
    flow.style.transform = `translate3d(${-page * W}px,0,0)`;
    counter.textContent = total > 1 ? `${page + 1} / ${total}` : '';
    let c = 0; chapterPages.forEach((pg, i) => { if (pg <= page) c = i; });
    chapterTitle.textContent = book.chapters[c]?.title || book.title;
    clearTimeout(saveTimer); saveTimer = setTimeout(savePosition, 450);
  }
  // progress = the furthest point ever reached (going back to page 5 of a finished book keeps it "finished")
  let furthest = Math.max(saved.maxPct || 0, saved.total > 1 && Number.isInteger(saved.page) ? Math.round((saved.page + 1) / saved.total * 100) : 0);
  let finished = !!(saved.finished || saved.end);
  // "Baştan başla" (2.23): the progress starts again from 0 % too, as "Baştan oku" in the library
  function restart() { if (finished) reads++; finished = false; furthest = 0; setPage(0, false); }
  let reads = saved.reads || 0;
  async function savePosition() {
    if (!layoutReady) return;
    const a = anchor();
    if (a.end || (total > 1 && page === total - 1)) finished = true;
    if (total > 1) furthest = Math.max(furthest, Math.round((page + 1) / total * 100));
    const rec = { bookId: id, lang: L, ...a, page, total, size, marks: [...marks], markSentences: Object.fromEntries(markSentences), maxPct: furthest, finished, reads, updatedAt: Date.now() };
    try { await db.put('reading', rec); } catch (e) { toast('Okuma konumu kaydedilemedi: ' + e.message, 'error'); }
  }
  let layoutReady = false;
  function relayout() {
    const first = !layoutReady;
    const a = first ? { chapter: saved.chapter || 0, para: saved.para || 0, end: !!saved.end } : anchor();
    if (!layout()) return;
    layoutReady = true;
    // Same screen and text size as when saved: the saved page is exact (also the
    // last "Son" page, which has no paragraph to anchor to). Otherwise use the anchor.
    if (first && Number.isInteger(saved.page) && saved.total === total && saved.size === size) setPage(saved.page, false);
    else goToAnchor(a);
  }

  // ---------- swipe (pointer events: touch and mouse) ----------
  // A word opens with a LONG PRESS (~0.45 s, finger still); a short tap only closes an open panel, so reading
  // and turning pages never opens words by accident. Right-click (desktop) also opens the word.
  let drag = null, holdTimer = null;
  const stopHold = d => { clearTimeout(holdTimer); holdTimer = null; d?.word?.classList.remove('pressing'); };
  viewport.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopHold(drag);
    // while the word panel is open, gestures on the page never turn it
    drag = { x: e.clientX, y: e.clientY, dx: 0, axis: null, t: performance.now(), panelOpen: !panel.hidden, word: e.target.closest?.('.w'), held: false };
    const d = drag;
    if (d.word) {
      d.word.classList.add('pressing');
      holdTimer = setTimeout(() => { holdTimer = null; d.word.classList.remove('pressing'); if (drag === d && !d.axis) { d.held = true; navigator.vibrate?.(12); openWord(d.word); } }, 450);
    }
  });
  viewport.addEventListener('pointermove', e => {
    if (!drag || drag.panelOpen || drag.held) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis && Math.hypot(dx, dy) > 8) { drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; stopHold(drag); }
    if (drag.axis !== 'x') return;
    drag.dx = dx;
    const edge = (page === 0 && dx > 0) || (page === total - 1 && dx < 0);
    flow.style.transition = 'none';
    flow.style.transform = `translate3d(${-page * W + (edge ? dx / 3 : dx)}px,0,0)`;
  });
  const endDrag = e => {
    if (!drag) return;
    const d = drag; drag = null;
    stopHold(d);
    if (d.held) return;                                  // the long press already opened the word
    // a short tap: closes an open panel (it does not open words)
    if (!d.axis && e?.type === 'pointerup' && performance.now() - d.t < 600) { if (d.panelOpen) closePanel(); return; }
    if (d.axis !== 'x' || d.panelOpen) return;
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 60);
    const fast = Math.abs(d.dx) / Math.max(1, performance.now() - d.t) > 0.45;
    if ((Math.abs(d.dx) > W * 0.18 || (fast && Math.abs(d.dx) > 24)) && !((page === 0 && d.dx > 0) || (page === total - 1 && d.dx < 0))) setPage(page + (d.dx < 0 ? 1 : -1));
    else setPage(page);
  };
  let suppressClick = false;
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') endDrag(e); });

  // ---------- word panel ----------
  let currentKey = null, lastSpan = null;
  // a card made from the reader (also one started before the book was reopened): the word becomes "my word" in the
  // text, and an open panel for it shows "Kartı gör"
  const onCardMade = e => {
    const { key, card } = e.detail || {};
    if (card) {
      lexicon = buildLexicon(book);
      const forms = new Set([card.word.toLowerCase(), ...cardForms(card).flatMap(f => [f, ...f.split(/\s+/)])]); // the words of "gab … auf" too
      for (const s of flow.querySelectorAll('.w:not(.mine)')) {
        if (!candidates(s.textContent, L).some(x => forms.has(x))) continue;
        if (lookup(lexicon, s.textContent, s.closest('.rd-p').textContent, L, spanOffset(s))?.card) { s.classList.add('mine'); s.classList.remove('gl'); }
      }
    }
    if (panel.hidden || !lastSpan?.isConnected || !panel.querySelector('#panel-make')) return;
    const hit = lookup(lexicon, lastSpan.textContent, lastSpan.closest('.rd-p')?.textContent || '', L, spanOffset(lastSpan));
    if (panel.dataset.word === key || hit?.card || findCardByWord(hit?.lemma || lastSpan.textContent)) {
      openWord(lastSpan);
      doneFlash(panel.querySelector('#panel-card'), 'Kart hazır', { ms: 1400 }); // 2.29: the result where the eye is
    }
  };
  /** The open panel's word in the job: its progress, a wait, a stop (2.27). */
  function paintWordJob() {
    const status = panel.querySelector('#panel-status'), btn = panel.querySelector('#panel-make');
    if (!status || !btn) return;
    const W = wordJob(status.dataset.word);
    status.textContent = W?.text || '';
    btn.disabled = !!W?.busy; btn.classList.toggle('busy', !!W?.busy);
    btn.textContent = W?.busy ? 'Kart hazırlanıyor…' : W?.again || '+ Kartını yap';
  }
  const offJob = onJob(paintWordJob);
  const jobTick = setInterval(() => { if (!panel.hidden && jobActive(currentJob())) paintWordJob(); }, 1000);
  /** "Kartını yap": into the word job, with the sentence (the meaning it has HERE) and the book's list. */
  async function makeCard(word, context) {
    const btn = panel.querySelector('#panel-make');
    if (btn) { btn.disabled = true; btn.classList.add('busy'); btn.textContent = 'Kart hazırlanıyor…'; }
    const list = await bookList();
    await startJob([{ w: word, l: list.id }], { context, source: 'story' });
    paintWordJob();
  }
  document.addEventListener('lk-card-made', onCardMade);
  // Clicks from the keyboard or assistive tech (detail 0) still open a word; taps and mouse clicks do not.
  viewport.addEventListener('click', e => {
    if (suppressClick || e.detail !== 0) return;
    const w = e.target.closest('.w'); if (!w) return;
    openWord(w);
  });
  viewport.addEventListener('contextmenu', e => {
    const w = e.target.closest('.w'); if (!w) return;
    e.preventDefault();                                  // no system menu on long press / right-click
    if (!(drag?.held) && panel.hidden) openWord(w);
  });
  // ---------- read aloud (device voice): the visible page sentence by sentence, then the next pages ----------
  // Sentence by sentence because some browsers cut off long utterances.
  let spoken = new Set(), queue = [];
  const visibleParas = () => { const vr = viewport.getBoundingClientRect(); return [...flow.querySelectorAll('.rd-p')].filter(p => [...p.getClientRects()].some(r => r.width > 0 && r.right > vr.left + 4 && r.left < vr.right - 4)); };
  function startListening() {
    if (!panel.hidden) closePanel();
    listening = true; spoken = new Set(); queue = [];
    listenBtn.classList.add('playing'); listenBtn.setAttribute('aria-pressed', 'true');
    readNext();
  }
  function stopListening() {
    listening = false; queue = []; stopSpeech();
    listenBtn?.classList.remove('playing'); listenBtn?.setAttribute('aria-pressed', 'false');
    for (const p of flow.querySelectorAll('.rd-p.reading')) p.classList.remove('reading');
  }
  function readNext() {
    if (!listening || !root.isConnected) return;
    if (!queue.length) {
      const p = visibleParas().find(x => !spoken.has(x));
      if (!p) {
        if (page < total - 1) { autoTurn = true; setPage(page + 1); autoTurn = false; setTimeout(readNext, 450); }
        else stopListening();
        return;
      }
      spoken.add(p);
      for (const x of flow.querySelectorAll('.rd-p.reading')) x.classList.remove('reading');
      p.classList.add('reading');
      queue = sentencesOf(p.textContent);
    }
    if (!speak(queue.shift(), L, null, { onEnd: () => setTimeout(readNext, 150) })) stopListening();
  }
  const translations = new Map();

  function openWord(span) {
    if (listening) stopListening();
    const surface = span.textContent, paragraph = span.closest('.rd-p')?.textContent || '';
    const hit = lookup(lexicon, surface, paragraph, L, spanOffset(span));
    const card = hit?.card || findCardByWord(hit?.lemma || surface);
    currentKey = hit?.lemma || surface.toLowerCase();
    const word = hit?.lemma?.includes(' ') ? hit.lemma : (hit?.display || surface);
    const sentence = sentenceAt(paragraph, spanOffset(span));
    const context = { [word]: sentence };
    const inPending = state.pending.some(p => p.word.toLowerCase() === word.toLowerCase() && p.sentence);
    const jobKey = word.toLowerCase();
    panel.dataset.word = jobKey; lastSpan = span;
    const ready = archiveEntry(L, word, sentence);
    const canMake = ready || aiConnected();
    const remembered = card && rememberSentence(card.id, sentence).catch(() => {
      toast('Kitaptaki cümle kaydedilemedi.', 'error');
    });
    const status = !card && canMake ? h('p.rp-status#panel-status', { dataset: { word: jobKey } }) : null;
    const markBtn = h('button.btn.small.ghost#panel-mark', { type: 'button', onclick: () => toggleMark(sentence) }, marks.has(currentKey) ? '★ İşareti kaldır' : '☆ İşaretle');
    fill(panel,
      h('div.rp-head', h('h3#panel-word', surface),
        ttsSupported() ? h('button.icon-btn#panel-speak', { type: 'button', 'aria-label': 'Dinle', onclick: e => speak(surface, L, e.currentTarget) }, icon('speaker')) : null,
        h('button.icon-btn#panel-close', { type: 'button', 'aria-label': 'Kapat', onclick: () => closePanel() }, icon('close'))),
      hit && hit.lemma !== surface.toLowerCase() ? h('p.muted', 'temel biçim: ' + (hit.display || hit.lemma)) : null,
      h('p.rp-meaning#panel-meaning', hit?.tr || card?.meanings.find(m => m.tr)?.tr || ready?.tr || 'Bu kelimenin anlamı kitabın sözlüğünde ve kartlarında yok.'),
      translateRow(sentence),
      hit?.type ? h('p.muted', hit.type) : null,
      h('div.row', markBtn,
        card ? h('button.btn.small.primary#panel-card', { type: 'button', onclick: async () => {
            await remembered;
            if (panel.dataset.word === jobKey && panel.isConnected) sheet(cardWithToggle(state.byId.get(card.id) || card), { title: displayWord(card), wide: true });
          } }, 'Kartı gör')
          : canMake ? h('button.btn.small.primary#panel-make', { type: 'button', onclick: () => makeCard(word, context) }, '+ Kartını yap')
          : h('button.btn.small.primary#panel-prepare', { type: 'button', disabled: inPending, onclick: async e => {
            const btn = e.currentTarget; // currentTarget is null after an await
            btn.disabled = true;
            const n = await addPending([word], 'story', context, (await bookList()).id);
            doneFlash(btn, 'Hazırlama listesinde', { stay: true });
            toast(n ? 'Kart hazırlama listesine eklendi. Kelime ekle ekranında hazırlayabilirsin.' : 'Bu kelime zaten listede.');
          } }, inPending ? '✓ Hazırlama listesinde' : '+ Kart hazırlama listesine ekle')),
      status);
    panel.hidden = false;
    paintWordJob(); // a card already on its way for this word: its progress, not a fresh button
    for (const s of flow.querySelectorAll('.w.active')) s.classList.remove('active');
    span.classList.add('active');
    panel.querySelector('#panel-close').focus({ preventScroll: true });
  }
  /** "Cümleyi çevir": the Turkish of the sentence around the word (connected AI; remembered while reading). */
  function translateRow(sentence) {
    if (!aiConnected() || !sentence) return null;
    const out = h('p.rp-translation#panel-translation', { 'aria-live': 'polite' }, translations.get(sentence) || '');
    const btn = h('button.btn.small.ghost#panel-translate', { type: 'button', hidden: translations.has(sentence), onclick: async () => {
      btn.disabled = true; out.textContent = 'Çevriliyor…';
      try {
        // 2.19: the light model (free: ~500 a day) translates one sentence well; the best model's ~20 a day stay for cards
        const tr = (await aiGenerate(`Şu ${LANGS[L].name} cümleyi doğal Türkçeye çevir. Yalnız Türkçe çeviriyi yaz, başka hiçbir şey yazma.\n\n${sentence}`, { json: false, prefer: 'lite', effort: 'low' }))
          .trim().replace(/^["“„«]|["”»]$/g, '');
        translations.set(sentence, tr); out.textContent = tr; btn.hidden = true;
      } catch (e) { out.textContent = ''; btn.disabled = false; aiErrorToast(e); }
    } }, 'Cümleyi çevir');
    return h('div.rp-sentence', btn, out);
  }
  function closePanel() { stopSpeech(); panel.hidden = true; for (const s of flow.querySelectorAll('.w.active')) s.classList.remove('active'); }
  function toggleMark(sentence) {
    if (marks.has(currentKey)) marks.delete(currentKey); else marks.add(currentKey);
    const on = marks.has(currentKey);
    if (on) markSentences.set(currentKey, sentence); else markSentences.delete(currentKey);
    for (const s of flow.querySelectorAll('.w')) {
      const hit = lookup(lexicon, s.textContent, s.closest('.rd-p').textContent, L, spanOffset(s));
      if ((hit?.lemma || s.textContent.toLowerCase()) === currentKey) s.classList.toggle('marked', on);
    }
    panel.querySelector('#panel-mark').textContent = on ? '★ İşareti kaldır' : '☆ İşaretle';
    savePosition();
  }
  root.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && !e.target.closest('.w')) closePanel(); }, true);

  // ---------- menu ----------
  function openMenu() {
    closePanel();
    sheet(close2 => h('div.reader-menu',
      h('h3', 'Bölümler'),
      h('div.chapter-list', book.chapters.map((ch, i) => h('button.chapter-choice', { type: 'button', class: chapterPages[i] <= page && (chapterPages[i + 1] ?? Infinity) > page ? 'on' : '', onclick: () => { close2(); setPage(chapterPages[i] || 0, false); } },
        h('span', `${i + 1}. ${ch.title}`), h('small', `s. ${(chapterPages[i] || 0) + 1}`)))),
      h('h3', 'Yazı boyutu'),
      h('div.segmented', SIZES.map(s => h('button', { type: 'button', class: s === size ? 'on' : '', onclick: async () => { size = s; flow.className = 'rd-flow size-' + s; await db.setMeta('readerSize', s); close2(); relayout(); } }, { s: 'Küçük', m: 'Orta', l: 'Büyük' }[s]))),
      h('h3', `İşaretlediğim kelimeler (${marks.size})`),
      marks.size ? h('div', h('ul.marked-list', [...marks].map(k => h('li', h('strong', lexicon.lex.get(k)?.display || k), ' — ', lexicon.lex.get(k)?.tr || '?'))),
        h('button.btn.primary.full#reader-make-marked', { type: 'button', onclick: () => { close2(); makeMarked(); } }, aiConnected() || [...marks].some(k => archiveEntry(L, lexicon.lex.get(k)?.display || k, markSentences.get(k))) ? `Kartlarını yap (${marks.size})` : `Hazırlama listesine ekle (${marks.size})`),
        h('p.hint', `Kartlar “${book.title}” listesine de eklenir.`))
        : h('p.muted', 'Bir kelimeye basılı tutup “İşaretle” dersen burada görünür.'),
      h('button.btn.ghost.full#reader-restart', { type: 'button', onclick: () => { close2(); restart(); } }, 'Baştan başla'),
      h('p.muted', `${book.title} · ${total} sayfa`)), { title: 'Okuyucu' });
  }

  // ---------- keyboard, resize, leave ----------
  const onKey = e => {
    if (document.body.classList.contains('has-sheet')) return;
    if (e.key === 'Escape') { if (!panel.hidden) closePanel(); else close(); return; }
    if (!panel.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); setPage(page + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); setPage(page - 1); }
  };
  let resizeTimer = null;
  const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(relayout, 160); };
  const onHide = () => { if (document.visibilityState === 'hidden') savePosition(); };
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', savePosition);
  for (const img of flow.querySelectorAll('img')) if (!img.complete) img.addEventListener('load', onResize, { once: true });
  let closing = false;
  // the position is written before leaving, so the library shows the right progress
  // 2.22: back where the person came from (Bugün, the library …), not always the library
  async function close() { if (closing) return; closing = true; clearTimeout(saveTimer); await savePosition(); back('#/hikayeler'); }

  // 2.22: the book's own list — every card made while reading this book goes into it (the user's wish)
  async function bookList() {
    const found = state.lists.find(l => l.bookId === id);
    if (found) return found;
    let name = book.title.slice(0, 54);
    if (state.lists.some(l => l.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) name = name.slice(0, 50) + ' (kitap)';
    const list = { ...(await createList(name)), bookId: id };
    await saveList(list);
    return list;
  }
  /** Marked words: cards with one button (those that have a card go into the book's list as they are). */
  async function makeMarked() {
    const list = await bookList();
    const keys = [...marks];
    const owned = keys.map(k => lexicon.lex.get(k)?.card).filter(Boolean).map(c => c.id);
    if (owned.length) { const l = state.lists.find(x => x.id === list.id); await saveList({ ...l, cardIds: [...new Set([...l.cardIds, ...owned])] }); }
    const todo = keys.filter(k => !lexicon.lex.get(k)?.card), words = todo.map(k => lexicon.lex.get(k)?.display || k);
    const context = Object.fromEntries(todo.map((k, i) => [words[i], markSentences.get(k)]).filter(([, s]) => s));
    if (!words.length) { toast(`İşaretlediğin kelimelerin hepsinin kartı var; “${list.name}” listesine eklendi.`, 'ok', 5000); return; }
    if (!aiConnected()) {
      const ready = words.filter(w => archiveEntry(L, w, context[w]));
      if (ready.length) await startJob(ready.map(w => ({ w, l: list.id })), { context, source: 'story' });
      if (ready.length === words.length) return;
      const n = await addPending(words.filter(w => !ready.includes(w)), 'story', context, list.id);
      toast(n ? `${n} kelime hazırlama listesine eklendi; yapay zekâyı bağlayınca kartları yapılır.` : 'Bu kelimeler zaten hazırlama listesinde.', 'info', 6000);
      return;
    }
    await startJob(words.map(w => ({ w, l: list.id })), { context, source: 'story' });
    jobSheet();
  }
  ctx.onLeave(() => {
    if (!closing) savePosition();
    clearTimeout(saveTimer); clearTimeout(resizeTimer); clearTimeout(settleTimer);
    document.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize);
    window.visualViewport?.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', savePosition);
    document.removeEventListener('lk-card-made', onCardMade); offJob(); clearInterval(jobTick);
    urls.forEach(u => URL.revokeObjectURL(u));
  });
  // first layout after the element is in the document
  requestAnimationFrame(() => requestAnimationFrame(() => { relayout(); document.fonts?.ready?.then(() => relayout()); }));
  // test/diagnostic hook (read-only)
  root.lkReader = { get page() { return page; }, get total() { return total; }, get chapterPages() { return chapterPages.slice(); }, get closing() { return closing; } };
  return root;
}
