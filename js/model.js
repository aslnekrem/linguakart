// LinguaKart 2 — card and story model: conversion, validation, pasted-text parsing.
// External (ChatGPT / old app) card JSON uses `en` or `de` for target-language text;
// internally every card uses `t`, so one code path serves both languages.

export const LANGS = {
  en: { code: 'en', name: 'İngilizce', short: 'EN', format: 'linguakart-v1', tts: 'en-US', storySchema: 'linguakart.story.v1', chapterWord: 'Chapter' },
  de: { code: 'de', name: 'Almanca', short: 'DE', format: 'linguakart-de-v1', tts: 'de-DE', storySchema: 'linguakart.story.de.v1', chapterWord: 'Kapitel' },
};
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const EXAMPLE_LEVELS = ['A1', 'A2', 'A2+', 'B1', 'B2'];
const ARTICLES = ['der', 'die', 'das'];
const other = lang => (lang === 'en' ? 'de' : 'en');
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = 600) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export function isNoun(card) { return /^(nomen|noun|substantiv|isim)$/i.test(card.pos || '') || !!card.grammar?.article; }

/** Identity used for duplicate detection. DE: "der See" and "die See" are different. */
export function cardKey(card) {
  const w = str(card.word, 120).toLocaleLowerCase(card.lang === 'de' ? 'de-DE' : 'en-US');
  return card.lang === 'de' && ARTICLES.includes(card.grammar?.article) ? card.grammar.article + ' ' + w : w;
}
export function wordKey(text, lang) { return str(text, 120).toLocaleLowerCase(lang === 'de' ? 'de-DE' : 'en-US'); }

/** 2.28 (the user's wish): one color per word. German nouns by article (der blue, die red, das green, a known memory
 *  aid), English words by word type (noun, verb, adjective, adverb). '' when there is none; used as the class tone-<x>. */
export function toneOf(card) {
  if (card.lang === 'de') return ARTICLES.includes(card.grammar?.article) ? card.grammar.article : '';
  const p = (card.pos || '').toLowerCase();
  if (/verb/.test(p) && !/adverb/.test(p)) return 'verb';
  return /^(noun|isim)/.test(p) ? 'noun' : /^(adj|sıfat)/.test(p) ? 'adj' : /^(adv|zarf)/.test(p) ? 'adv' : '';
}

/** Word as it should be shown: German nouns with their article. */
export function displayWord(card) {
  return card.lang === 'de' && ARTICLES.includes(card.grammar?.article) ? `${card.grammar.article} ${card.word}` : card.word;
}

// Search only. Card identity and Quiz answers still distinguish spelling and articles.
const searchText = s => (s || '').normalize('NFC').replace(/İ/g, 'i').toLowerCase().replace(/ß/g, 'ss');
const searchTr = s => (s || '').normalize('NFC').toLocaleLowerCase('tr');
export function cardSearch(text, { definitions = false, exactWord = false } = {}) {
  const typed = text.trim(), q = searchText(typed), tr = searchTr(typed);
  if (exactWord) return card => searchText(displayWord(card)) === q || searchText(card.word) === q ||
    (card.lang === 'de' && searchText(card.word) === 'sich ' + q);
  return card => !q || searchText(displayWord(card)).includes(q) ||
    card.meanings.some(m => searchTr(m.tr).includes(tr) || (definitions && searchText(m.t).includes(q)));
}

function cleanGrammar(g) {
  if (!isObj(g)) return {};
  const out = {};
  for (const [k, v] of Object.entries(g).slice(0, 30)) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(k)) continue;
    if (typeof v === 'string') { const s = str(v, 200); if (s) out[k] = s; }
    else if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) out[k] = v;
    else if (Array.isArray(v)) { const a = v.filter(x => typeof x === 'string').map(x => str(x, 60)).filter(Boolean).slice(0, 10); if (a.length) out[k] = a; }
  }
  return out;
}

/**
 * Converts one external card (ChatGPT, old app, backup) to the internal shape.
 * Returns {card, errors, warnings}. A card with errors must not be saved.
 */
export function fromExternal(raw, lang, { now = Date.now() } = {}) {
  const errors = [], warnings = [];
  if (!isObj(raw)) return { card: null, errors: ['Kart nesnesi değil.'], warnings };
  const t = x => (isObj(x) ? str(x[lang] ?? x.t, 650) : '');
  const hasOther = x => isObj(x) && typeof x[other(lang)] === 'string' && typeof x[lang] !== 'string' && typeof x.t !== 'string';
  let word = str(raw.word, 90);
  const grammar = cleanGrammar(raw.grammar);
  const pos = str(raw.pos, 40);
  if (lang === 'de') {
    const m = /^(der|die|das)\s+(.+)$/i.exec(word);
    if (m && (!pos || /nomen|noun|substantiv/i.test(pos) || !grammar.article)) {
      const art = m[1].toLowerCase();
      if (grammar.article && grammar.article !== art) errors.push(`Artikel çelişkili: "${m[1]}" / grammar.article "${grammar.article}".`);
      grammar.article = art; word = str(m[2], 90);
    }
    if (grammar.article && !ARTICLES.includes(grammar.article)) { warnings.push('Artikel der/die/das değil; gösterilmeyecek.'); delete grammar.article; }
  }
  if (!word) errors.push('Kelime (word) boş.');
  const meaningsIn = Array.isArray(raw.meanings) ? raw.meanings : [];
  const examplesIn = Array.isArray(raw.examples) ? raw.examples : [];
  if ([...meaningsIn, ...examplesIn].some(hasOther)) {
    errors.push(lang === 'en' ? 'Bu kart Almanca alanlar (de) içeriyor; İngilizce koleksiyona eklenemez.' : 'Bu kart İngilizce alanlar (en) içeriyor; Almanca koleksiyona eklenemez.');
  }
  const meanings = meaningsIn.slice(0, 5).map(m => ({
    t: t(m), tr: isObj(m) ? str(m.tr, 300) : '',
    frequency: clampInt(isObj(m) ? m.frequency : null, 1, 5),
  })).filter(m => m.t || m.tr);
  if (!meanings.length) errors.push('En az bir anlam (meanings) gerekli.');
  const examples = examplesIn.slice(0, 8).map((e, i) => ({
    level: str(isObj(e) ? e.level : '', 4) || EXAMPLE_LEVELS[i] || '', t: t(e), tr: isObj(e) ? str(e.tr, 650) : '',
  })).filter(e => e.t);
  if (!examples.length) errors.push('En az bir örnek cümle (examples) gerekli.');
  else if (examples.length !== 5) warnings.push(`${examples.length} örnek cümle var (5 bekleniyordu).`);
  if (examples.some(e => !e.tr)) warnings.push('Bazı örneklerin Türkçe çevirisi eksik.');
  const usage = str(raw.usage, 200);
  const collocations = strList(raw.collocations, 6, 90);
  const synonyms = strList(raw.synonyms, 6, 60);
  const antonyms = strList(raw.antonyms, 6, 60);
  const family = strList(raw.family, 6, 80);
  // 2.22: the forms the person met ("gebrühtem" for the card "brühen"), so the reader finds the card again
  const display = lang === 'de' && grammar.article ? grammar.article + ' ' + word : word;
  const seen = strList([...(Array.isArray(raw.seen) ? raw.seen : []), raw.asked], 10, 90)
    .filter(x => ![word, display].some(w => w.toLowerCase() === x.toLowerCase()));
  const note = str(raw.note, 400);
  const level = LEVELS.includes(String(raw.level || '').toUpperCase()) ? String(raw.level).toUpperCase() : '';
  if (!level) warnings.push('Seviye (A1–C2) eksik.');
  const frequency = clampInt(raw.frequency, 1, 5);
  if (!frequency) warnings.push('Kullanım sıklığı (1–5) eksik.');
  const card = {
    id: typeof raw.id === 'string' && raw.id.length <= 160 && raw.id.trim() ? raw.id : null,
    lang, word, pos, level, frequency, ipa: str(raw.ipa, 100), meanings, examples, grammar,
    // 2.19 (the user's own paper cards): Verwendung, Typische Verbindungen, Synonyme, Gegenteile, Hinweis
    usage: usage || undefined, collocations: collocations.length ? collocations : undefined,
    synonyms: synonyms.length ? synonyms : undefined, antonyms: antonyms.length ? antonyms : undefined, note: note || undefined,
    family: family.length ? family : undefined, // 2.20: Wortfamilie (der Abbruch, abgebrochen)
    seen: seen.length ? seen : undefined,
    learned: raw.learned === true,
    createdAt: validTime(raw.createdAt) || now, updatedAt: validTime(raw.updatedAt) || now,
    gen: clampInt(raw.gen, 1, 99) || undefined, // version of the card rules it was prepared with (2.17)
    sourceSentence: str(raw.sourceSentence, 650) || undefined,
    bookSentences: Array.isArray(raw.bookSentences) ? strList(raw.bookSentences, raw.bookSentences.length, 650) : undefined,
    edited: raw.edited === true || undefined,   // changed by hand: never renewed
  };
  return { card: errors.length ? null : card, draft: card, errors, warnings };
}
// ---------- 2.22.1: a card speaks only of its own verb ----------
// The user's "brühen" card had "Ich brühe morgens immer Tee auf." (that is aufbrühen) and "etwas brühen / aufbrühen" in
// its usage. A German verb with a separable prefix is another word: examples whose clause ends with such a prefix next to a
// form of the card's verb, and usage / collocation parts naming the prefixed verb, are left out before the card is saved.
const DE_PREFIXES = ['ab', 'an', 'auf', 'aus', 'bei', 'ein', 'fest', 'fort', 'her', 'hin', 'los', 'mit', 'nach', 'vor', 'weg', 'zu', 'zurück', 'zusammen', 'weiter', 'um', 'durch', 'über', 'unter', 'wieder', 'heraus', 'herein', 'hinaus', 'hinein', 'vorbei', 'entgegen'];
const deVerbBase = raw => {
  const w = typeof raw?.word === 'string' ? raw.word.trim().replace(/^sich\s+/i, '') : '';
  const verb = /verb/i.test(raw?.pos || '') || ['praesens', 'praeteritum', 'perfekt'].some(k => raw?.grammar?.[k]);
  return verb && /^[a-zäöüß]+$/i.test(w) && /n$/.test(w) && !DE_PREFIXES.some(p => w.toLowerCase().startsWith(p) && w.length > p.length + 3) ? w.toLowerCase() : '';
};
/** True when the sentence uses the card's verb with a split-off prefix ("Ich brühe Tee auf." for "brühen"). */
export function usesOtherVerb(sentence, base) {
  if (!base) return false;
  const stem = base.replace(/e?n$/, '');
  if (stem.length < 3) return false;
  return String(sentence || '').toLowerCase().split(/[.,;:!?„“"«»()–—]+/).some(clause => {
    const words = clause.split(/\s+/).filter(Boolean);
    const last = words.at(-1);
    return words.length > 1 && DE_PREFIXES.includes(last) && words.slice(0, -1).some(t => t.startsWith(stem) || t.startsWith(stem.replace(/[äöü]/g, m => ({ ä: 'a', ö: 'o', ü: 'u' })[m])));
  });
}
/** Leaves out the parts of a German verb card that belong to a prefixed verb (raw card from the AI, before fromExternal). */
export function keepOwnVerb(raw, lang) {
  if (lang !== 'de' || !raw || typeof raw !== 'object') return raw;
  const base = deVerbBase(raw);
  if (!base) return raw;
  const prefixed = new RegExp(`(^|[^a-zäöüß])(${DE_PREFIXES.join('|')})${base}($|[^a-zäöüß])`, 'i');
  const out = { ...raw };
  if (Array.isArray(raw.examples)) {
    const kept = raw.examples.filter(e => !(e && typeof e === 'object' && (usesOtherVerb(e.de ?? e.t, base) || prefixed.test(String(e.de ?? e.t ?? '')))));
    if (kept.length) out.examples = kept; // never leave a card without examples
  }
  if (typeof raw.usage === 'string') out.usage = raw.usage.split(/\s*\/\s*/).filter(p => !prefixed.test(p) && !usesOtherVerb(p, base)).join(' / ');
  if (Array.isArray(raw.collocations)) out.collocations = raw.collocations.filter(c => typeof c !== 'string' || (!prefixed.test(c) && !usesOtherVerb(c, base)));
  return out;
}

// ---------- 2.22.2: more checks on every card from the AI, before it is saved ----------
const lowerDe = s => String(s || '').toLocaleLowerCase('de-DE');
const tokensOf = s => lowerDe(s).split(/[^a-zäöüßà-ÿ'’-]+/i).filter(Boolean);
/** The forms and stems by which a sentence or phrase mentions the card's word (null for multi-word cards: not checked). */
function mentionForms(raw, lang) {
  const word = lowerDe(raw.word).replace(/^(sich|to|der|die|das)\s+/, '');
  if (!word || /\s/.test(word)) return null;
  const forms = new Set([word, ...(Array.isArray(raw.seen) ? raw.seen : []), raw.asked].filter(x => typeof x === 'string' && x).map(lowerDe));
  for (const v of Object.values(raw.grammar || {})) if (typeof v === 'string') for (const t of tokensOf(v)) if (t.length > 2) forms.add(t);
  if (lang === 'en') { const b = word.replace(/e$/, ''), d = word + word.slice(-1); for (const f of [word + 's', word + 'es', word + 'ed', word + 'd', b + 'ing', d + 'ing', d + 'ed', word + 'er', word + 'est']) forms.add(f); } // go: going, goes
  const stems = new Set();
  const stem = w => { const s = lang === 'de' ? w.replace(/(e?n|e)$/, '') : w.replace(/(e|y)$/, ''); if (s.length >= 3) stems.add(s); };
  stem(word);
  if (lang === 'de') for (const p of DE_PREFIXES) if (word.startsWith(p) && word.length > p.length + 3) {
    const rest = word.slice(p.length);
    stem(rest); // aufstehen: "stehe … auf"
    stem(p + 'ge' + rest); // 2.22.3: "aufgefallen" without its Perfekt in grammar
  }
  return { forms, stems };
}
// 2.22.3: the 2.22.2 check dropped good sentences in a real test: a known form with an ending ("umfuhr" → "umfuhren",
// "Züge" → "in vollen Zügen") and the zu-infinitive inside a separable verb ("kennenzulernen", "aufzufallen") count too.
const ENDING = /^(e|n|en|em|er|es|s|st|t|et|est|ern|ens)$/;
const withoutZu = t => { const out = []; for (let i = t.indexOf('zu', 2); i > 0; i = t.indexOf('zu', i + 1)) out.push(t.slice(0, i) + t.slice(i + 2)); return out; };
/** True when the text uses a form of the card's word (exported for tests). */
export function mentionsWord(text, raw, lang) {
  const m = mentionForms(raw, lang);
  if (!m) return true;
  const hit = t => m.forms.has(t) || [...m.forms].some(f => f.length >= 3 && t.startsWith(f) && ENDING.test(t.slice(f.length)))
    || [...m.stems].some(s => t.startsWith(s) || (t.startsWith('ge') && t.slice(2).startsWith(s)));
  return tokensOf(text).some(t => hit(t) || (lang === 'de' && withoutZu(t).some(hit)));
}
// 2.22.3: a prefixed verb's word family holds its own derivatives, not another prefixed verb's ("auffallen": auffällig,
// not "der Einfall"; "bekommen": bekömmlich, not "das Einkommen" — seen in a real test of the card prompt)
const DE_INSEP = ['be', 'ge', 'er', 'ver', 'zer', 'ent', 'emp', 'miss'];
const foldDe = s => s.replace(/[äöü]/g, m => ({ ä: 'a', ö: 'o', ü: 'u' })[m]);
function deVerbParts(raw) {
  const w = lowerDe(typeof raw?.word === 'string' ? raw.word.trim().replace(/^sich\s+/i, '') : '');
  const verb = /verb/i.test(raw?.pos || '') || ['praesens', 'praeteritum', 'perfekt'].some(k => raw?.grammar?.[k]);
  if (!verb || !/^[a-zäöüß]+n$/.test(w)) return null;
  const p = [...DE_PREFIXES, ...DE_INSEP].filter(x => w.startsWith(x) && w.length - x.length >= 4).sort((a, b) => b.length - a.length)[0];
  const root = p ? foldDe(w.slice(p.length).replace(/e?n$/, '')) : '';
  return root.length >= 3 ? { prefix: p, root } : null;
}
const otherPrefixed = (x, parts) => {
  const b = foldDe(lowerDe(x).replace(/\s*\(.*\)$/, '').replace(/^(der|die|das)\s+/, '').trim());
  return [...DE_PREFIXES, ...DE_INSEP].some(q => q !== parts.prefix && b.startsWith(q) && b.slice(q.length).startsWith(parts.root));
};
/** Leaves out what does not belong to the card (raw card from the AI): examples without the word (at least 3 stay),
 *  usage and collocations without it, synonyms / antonyms / family that are the word itself, a meaning given twice. */
export function tidyCard(raw, lang) {
  if (!raw || typeof raw !== 'object' || typeof raw.word !== 'string') return raw;
  const out = { ...raw }, t = x => (x && typeof x === 'object' ? x[lang] ?? x.t : '');
  const word = lowerDe(raw.word), same = x => typeof x === 'string' && [word, word.replace(/^(sich|to)\s+/, '')].includes(lowerDe(x).replace(/\s*\(.*\)$/, ''));
  if (Array.isArray(raw.examples)) {
    const kept = raw.examples.filter(e => mentionsWord(t(e), raw, lang));
    if (kept.length >= 3 || kept.length === raw.examples.length) out.examples = kept;
  }
  if (typeof raw.usage === 'string' && raw.usage && !mentionsWord(raw.usage, raw, lang)) out.usage = '';
  if (Array.isArray(raw.collocations)) out.collocations = raw.collocations.filter(c => typeof c === 'string' && mentionsWord(c, raw, lang));
  for (const k of ['synonyms', 'antonyms', 'family']) if (Array.isArray(raw[k])) out[k] = raw[k].filter(x => !same(x));
  const parts = lang === 'de' ? deVerbParts(raw) : null;
  if (parts && Array.isArray(out.family)) out.family = out.family.filter(x => typeof x !== 'string' || !otherPrefixed(x, parts));
  // 2.22.3: one noun spelled alike with two articles ("der / die See"): the card keeps the first (most common) one; the
  // other one's meaning names its article. Before, "der / die" was not an article and the card showed none.
  if (lang === 'de' && raw.grammar && typeof raw.grammar === 'object' && typeof raw.grammar.article === 'string') {
    const arts = lowerDe(raw.grammar.article).match(/\b(der|die|das)\b/g) || [];
    if (arts.length > 1 && /[/,]|\boder\b/.test(raw.grammar.article)) {
      const g = { ...raw.grammar, article: arts[0] };
      if (typeof g.plural === 'string' && /\//.test(g.plural)) g.plural = g.plural.split('/')[0].trim();
      out.grammar = g;
    }
  }
  if (Array.isArray(raw.meanings)) {
    const seenTr = new Set();
    out.meanings = raw.meanings.filter(m => { const k = lowerDe(m?.tr).trim(); if (!k) return true; if (seenTr.has(k)) return false; seenTr.add(k); return true; });
  }
  if (lang === 'de' && /^sich\s/i.test(raw.word) && raw.grammar && typeof raw.grammar === 'object') out.grammar = { ...raw.grammar, reflexive: true };
  return out;
}

/** 2.22.3: puts the corrected Turkish from the translation check (prompts.reviewPrompt) into raw cards. fixes: [{id:"e0.2"
 *  (example 2 of card 0) or "m1.0" (meaning 0 of card 1), tr}]. Anything else is ignored; the cards are not changed in place. */
export function applyTurkishFixes(cards, fixes) {
  const copy = x => (Array.isArray(x) ? x.map(y => (isObj(y) ? { ...y } : y)) : x);
  const out = cards.map(c => (isObj(c) ? { ...c, meanings: copy(c.meanings), examples: copy(c.examples) } : c));
  for (const f of Array.isArray(fixes) ? fixes : []) {
    const m = /^([me])(\d+)\.(\d+)$/.exec(String(f?.id || '').trim());
    const tr = typeof f?.tr === 'string' ? f.tr.trim() : '';
    if (!m || !tr || tr.length > 400) continue;
    const item = out[+m[2]]?.[m[1] === 'm' ? 'meanings' : 'examples']?.[+m[3]];
    if (isObj(item)) item.tr = tr;
  }
  return out;
}

/** A short list of words or phrases: an array, or one string separated by commas, semicolons or "·". */
function strList(v, n, max) {
  const items = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\s*[\n;,·•|]\s*/) : [];
  const seen = new Set();
  return items.map(x => str(x, max)).filter(x => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, n);
}
function clampInt(v, min, max) { const n = Number(v); return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : null; }
function validTime(v) { const n = typeof v === 'string' ? Date.parse(v) : Number(v); return Number.isFinite(n) && n > 946684800000 ? n : null; }

/** Internal card -> old/ChatGPT compatible JSON (used for export). */
export function toExternal(card) {
  const L = card.lang;
  const out = { id: card.id, word: card.word, pos: card.pos, level: card.level, frequency: card.frequency, ipa: card.ipa || undefined,
    meanings: card.meanings.map(m => ({ [L]: m.t, tr: m.tr, frequency: m.frequency || undefined })),
    examples: card.examples.map(e => ({ level: e.level, [L]: e.t, tr: e.tr })),
    grammar: Object.keys(card.grammar || {}).length ? card.grammar : undefined,
    usage: card.usage || undefined, collocations: card.collocations?.length ? card.collocations : undefined,
    synonyms: card.synonyms?.length ? card.synonyms : undefined, antonyms: card.antonyms?.length ? card.antonyms : undefined,
    note: card.note || undefined, family: card.family?.length ? card.family : undefined, seen: card.seen?.length ? card.seen : undefined, learned: card.learned || undefined,
    sourceSentence: card.sourceSentence || undefined, bookSentences: card.bookSentences, gen: card.gen || undefined, edited: card.edited || undefined };
  return JSON.parse(JSON.stringify(out));
}

// ---------- Pasted text -> JSON ----------
/** Accepts raw JSON, a ```json fenced block, or JSON surrounded by chat text. */
export function extractJson(text) {
  if (typeof text !== 'string') throw new Error('Metin boş.');
  let s = text.replace(/^﻿/, '').trim();
  if (!s) throw new Error('Yapıştırılan metin boş.');
  if (s.length > 25_000_000) throw new Error('Metin çok büyük.');
  const fence = /```(?:json|JSON)?\s*([\s\S]*?)```/.exec(s);
  if (fence) s = fence[1].trim();
  const start = s.search(/[{[]/);
  if (start < 0) throw new Error('Metinde JSON bulunamadı. Yapay zekânın verdiği kod bloğunun tamamını kopyala.');
  const open = s[start], close = open === '{' ? '}' : ']';
  const end = s.lastIndexOf(close);
  if (end <= start) throw new Error('JSON yarım görünüyor (kapanış parantezi yok). Kod bloğunun tamamını kopyaladığından emin ol.');
  const body = s.slice(start, end + 1);
  // 2.29: the JSON as it is first. German text has „…“ inside its strings; turning every smart quote into " first (as
  // before) broke valid JSON ("JSON biçimi bozuk" for German stories, found 10.12.2026). Repairs only when that fails:
  // trailing commas, then smart quotes from some keyboards used as JSON quotes.
  const noTrailing = t => t.replace(/,\s*([}\]])/g, '$1');
  const smart = body.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'");
  const tries = smart === body ? [body, noTrailing(body)] : [body, noTrailing(body), smart, noTrailing(smart)];
  let first = null;
  for (const t of tries) { try { return JSON.parse(t); } catch (e) { first ??= e; } }
  throw new Error('JSON biçimi bozuk: ' + first.message.replace(/^JSON\.parse: /, '') + '. Yapay zekâdan kod bloğunu yeniden iste.');
}

/** Detects the language of a card pack from its header or fields. */
export function detectPackLang(data) {
  if (isObj(data)) {
    if (data.language === 'de' || data.format === 'linguakart-de-v1') return 'de';
    if (data.language === 'en' || data.format === 'linguakart-v1') return 'en';
  }
  const cards = Array.isArray(data) ? data : data?.cards;
  if (!Array.isArray(cards)) return null;
  let en = 0, de = 0;
  for (const c of cards.slice(0, 20)) for (const x of [...(c?.meanings || []), ...(c?.examples || [])]) {
    if (isObj(x) && typeof x.en === 'string') en++;
    if (isObj(x) && typeof x.de === 'string') de++;
  }
  return de > en ? 'de' : en > de ? 'en' : null;
}

/**
 * Parses a pasted/loaded card pack for the current language.
 * Returns {packLang, items:[{card, draft, errors, warnings, status}]}; status: new | existing | invalid.
 * `existingByKey` maps cardKey -> existing card.
 */
export function parseCardPack(text, lang, existingByKey = new Map()) {
  const data = extractJson(text);
  if (isObj(data) && data.format === 'linguakart-backup-2') throw new Error('Bu bir yedek dosyası. Profil › Yedekleme bölümünden geri yükle.');
  if (isObj(data) && (data.chapters || data.story || data.format === 'linguakart-illustrated-book-v1')) throw new Error('Bu bir hikâye/kitap dosyası. Hikâyeler › Kitap ekle bölümünden yükle.');
  const cards = Array.isArray(data) ? data : data?.cards;
  if (!Array.isArray(cards)) throw new Error('Kart listesi (cards) bulunamadı.');
  if (!cards.length) throw new Error('Kart listesi boş.');
  if (cards.length > 500) throw new Error('Bir seferde en fazla 500 kart eklenebilir.');
  const packLang = detectPackLang(data);
  if (packLang && packLang !== lang) {
    const e = new Error(`Bu ${LANGS[packLang].name} kart paketi; şu an ${LANGS[lang].name} açık.`);
    e.wrongLang = packLang; throw e;
  }
  const seen = new Set();
  const items = cards.map(raw => {
    const r = fromExternal(raw, lang);
    let status = r.card ? 'new' : 'invalid';
    if (r.card) {
      const key = cardKey(r.card);
      if (seen.has(key)) { status = 'invalid'; r.errors.push('Aynı kart pakette iki kez var.'); r.card = null; }
      else { seen.add(key); if (existingByKey.has(key)) { status = 'existing'; r.existing = existingByKey.get(key); } }
    }
    return { ...r, status, asked: str(raw?.asked, 90) };
  });
  return { packLang: packLang || lang, items };
}

// ---------- Stories ----------
/** Parses a story JSON (plain story or illustrated book). Returns {book, images:[{chapter, dataUrl}]} */
export function parseStory(text, lang) {
  const data = typeof text === 'string' ? extractJson(text) : text;
  let story = data, images = [];
  if (isObj(data) && data.format === 'linguakart-illustrated-book-v1') {
    story = data.story;
    if (data.language && data.language !== (story?.language || data.language)) throw new Error('Kitap dili tutarsız.');
    images = (Array.isArray(data.images) ? data.images : []).slice(0, 60).filter(im => isObj(im) && Number.isInteger(im.chapter) &&
      typeof im.data === 'string' && /^data:image\/(png|jpeg|webp);base64,/i.test(im.data));
  }
  if (isObj(data) && isObj(data.story) && !data.chapters) story = data.story;
  if (!isObj(story)) throw new Error('Hikâye bulunamadı.');
  if (isObj(data) && data.format === 'linguakart-backup-2') throw new Error('Bu bir yedek dosyası. Profil › Yedekleme bölümünden geri yükle.');
  if (Array.isArray(story.cards) || Array.isArray(data?.cards)) throw new Error('Bu bir kart dosyası. Kelime ekle ekranından yükle.');
  const storyLang = story.language || data?.language || (story.schema === 'linguakart.story.de.v1' ? 'de' : story.schema === 'linguakart.story.v1' ? 'en' : null);
  if (storyLang && storyLang !== lang) {
    const e = new Error(`Bu ${LANGS[storyLang]?.name || storyLang} bir hikâye; şu an ${LANGS[lang].name} açık.`); e.wrongLang = storyLang; throw e;
  }
  const title = str(story.title, 140);
  if (!title) throw new Error('Hikâyenin başlığı (title) yok.');
  const chaptersIn = Array.isArray(story.chapters) ? story.chapters : [];
  const chapters = chaptersIn.slice(0, 80).map((ch, i) => {
    const blocks = (Array.isArray(ch?.blocks) ? ch.blocks : Array.isArray(ch?.paragraphs) ? ch.paragraphs : typeof ch?.text === 'string' ? ch.text.split(/\n{2,}|\n/) : [])
      .map(b => str(b, 3000)).filter(b => b && !/^the end\.?$|^ende\.?$/i.test(b));
    return { title: str(ch?.chapter ?? ch?.title, 140) || `${LANGS[lang].chapterWord} ${i + 1}`, blocks, imageAlt: str(ch?.imageAlt, 300) || str(ch?.scene, 300) };
  }).filter(ch => ch.blocks.length);
  if (!chapters.length) throw new Error('Hikâyede okunabilir bölüm yok (chapters › blocks).');
  const glossary = {};
  if (isObj(story.glossary)) for (const [w, v] of Object.entries(story.glossary).slice(0, 400)) {
    const key = str(w, 80); if (!key) continue;
    const tr = Array.isArray(v) ? str(v[0], 200) : typeof v === 'string' ? str(v, 200) : isObj(v) ? str(v.tr, 200) : '';
    const type = Array.isArray(v) ? str(v[1], 40) : isObj(v) ? str(v.type, 40) : '';
    if (tr) glossary[key] = { tr, type };
  }
  const book = { lang, title, level: LEVELS.includes(String(story.level || '').toUpperCase()) ? String(story.level).toUpperCase() : '',
    description: str(story.description, 400), glossary, chapters };
  return { book, images: images.filter(im => im.chapter >= 1 && im.chapter <= chapters.length) };
}

/** Builds a plain story file (old-compatible) for export. */
export function storyToExternal(book) {
  return { schema: LANGS[book.lang].storySchema, language: book.lang, title: book.title, level: book.level, description: book.description,
    glossary: Object.fromEntries(Object.entries(book.glossary || {}).map(([w, g]) => [w, [g.tr, g.type || '']])),
    chapters: book.chapters.map(ch => ({ chapter: ch.title, blocks: ch.blocks, imageAlt: ch.imageAlt || undefined })) };
}
