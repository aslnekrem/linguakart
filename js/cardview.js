// One card renderer for study, word detail, reader, settings preview and import preview.
// 2.19: the layout of the user's own paper cards.
//   Front (learned language): word, pos · level · frequency, Formen, Verwendung, Typische Verbindungen, Beispiele, Hinweis
//   Back (Turkish):           word, Bedeutung (Türkçe) with frequency dots, Çeviriler, Synonyme, Gegenteile, Hinweis
// Every section can be switched off in Ayarlar › Kart görünümü; the text size too. Nothing is folded away.
// "Çevir": only the back (default) or both sides one under the other (Ayarlar › “Çevir”e basınca).
import { pictureFor, deskImage } from './desk.js';
import { h, icon, dots } from './ui.js';
import { speak, supported } from './speech.js';
import { displayWord, toneOf } from './model.js';
import { settings, EX_LEVELS } from './settings.js';
import { STAGE_NAME } from './srs.js';

/** Section names in the learned language, as on the paper cards (the Turkish side keeps Turkish names). */
export const LABELS = {
  de: { freq: 'Häufigkeit', forms: 'Formen', usage: 'Verwendung', colloc: 'Typische Verbindungen', family: 'Wortfamilie', examples: 'Beispiele',
    defs: 'Erklärung', note: 'Hinweis', meanings: 'Bedeutung (Türkçe)', translations: 'Çeviriler', synonyms: 'Synonyme', antonyms: 'Gegenteile' },
  en: { freq: 'Frequency', forms: 'Forms', usage: 'Usage', colloc: 'Collocations', family: 'Word family', examples: 'Examples',
    defs: 'Definition', note: 'Note', meanings: 'Meaning (Türkçe)', translations: 'Çeviriler', synonyms: 'Synonyms', antonyms: 'Opposites' },
};

export function speakButton(text, lang, label) {
  if (!supported() || !text) return null;
  const b = h('button.icon-btn.speak', { type: 'button', 'aria-label': label || 'Dinle: ' + text });
  b.append(icon('speaker'));
  b.addEventListener('click', e => { e.stopPropagation(); speak(text, lang, b); });
  return b;
}

/** 2.28: classes for the colored strip (card, word rows): "toned tone-die", "toned tone-verb" or ''. */
export const toneClass = card => { const t = toneOf(card); return t ? 'toned tone-' + t : ''; };
/** The word for a row: a German noun's article in its color ("die" red, then "Bank"). */
export function wordText(card) {
  const a = card.lang === 'de' && ['der', 'die', 'das'].includes(card.grammar?.article) ? card.grammar.article : '';
  return a ? [h('span.article', { class: 'art-' + a }, a + ' '), card.word] : [displayWord(card)];
}

export function wordTitle(card) {
  const article = card.lang === 'de' && card.grammar?.article;
  return h('h2.cv-word', article ? h('span.article', { class: 'art-' + article }, article + ' ') : null, card.word);
}

const NO_PLURAL = /^(—|-|–|keine?|kein plural|yok|none|n\/a)$/i;
/** "Formen" line from the grammar fields: bricht ab · brach ab · hat abgebrochen / der Zug · die Züge / go · went · gone. */
export function formsOf(card) {
  const g = card.grammar || {}, w = card.word, join = list => list.filter(Boolean).join(' · ');
  if (card.lang === 'de') {
    if (g.article) return g.plural && !NO_PLURAL.test(g.plural) && g.pluralType !== 'none' ? join([`${g.article} ${w}`, /^die\s/i.test(g.plural) ? g.plural : 'die ' + g.plural]) : '';
    if (g.praesens || g.praeteritum || g.perfekt) return join([g.praesens, g.praeteritum, g.perfekt]);
  } else {
    if (g.past || g.pastParticiple) return join([w, g.past, g.pastParticiple]);
    if (g.plural && !NO_PLURAL.test(g.plural)) return join([w, g.plural]);
  }
  if (g.comparative || g.superlative) return join([w, g.comparative, g.superlative]);
  return '';
}
/** "Verwendung": the card's own pattern, or the cases a German preposition takes. */
export const usageOf = card => card.usage || (card.grammar?.cases ? '+ ' + [].concat(card.grammar.cases).join(' / ') : '');

const LEVEL_ORDER = ['A1', 'A2', 'A2+', 'B1', 'B2', 'C1', 'C2'];
const levelRank = e => { const i = LEVEL_ORDER.indexOf(e.level); return i < 0 ? 99 : i; };
/** Examples the user wants to see (Ayarlar › Örnek cümleler; unusual levels always), always from A1 up (2.22: the
 *  sentence from a story used to come first, so a B2 sentence stood on top). The story sentence keeps its place by level
 *  and its "Hikâyeden" tag; none at all when every level is switched off. */
export function visibleExamples(card) {
  const want = settings().exLevels;
  if (!want.length) return [];
  const sources = new Set([card.sourceSentence, ...(card.bookSentences || [])].map(s => s?.trim()).filter(Boolean));
  const list = card.examples.filter(e => sources.has(e.t.trim()) || !EX_LEVELS.includes(e.level) || want.includes(e.level))
    .map(e => (sources.has(e.t.trim()) ? { ...e, story: true } : e));
  const included = new Set(list.map(e => e.t.trim()));
  for (const src of sources) if (!included.has(src)) list.push({ t: src, tr: '', level: '', story: true });
  return list.map((e, i) => [e, i]).sort((a, b) => levelRank(a[0]) - levelRank(b[0]) || a[1] - b[1]).map(([e]) => e);
}

/** 2.25: how well a word sits (srs.stageOf) as three small bars, lit one by one: Yeni (none), Öğreniliyor, İyi, Kalıcı.
 *  label: the name next to the bars (on the card, on Bugün); without it the name is read out and shown on hover. */
export function stageMark(stage, { label = false } = {}) {
  const name = STAGE_NAME[stage] || '';
  return h('span.stage', { dataset: { s: stage }, title: name, ...(label ? {} : { role: 'img', 'aria-label': 'Durum: ' + name }) },
    h('i'), h('i'), h('i'), label ? h('span.stage-name', name) : null);
}

function pictureDetail(item) {
  const [x, y, size] = item.crop;
  return h('div.desk-detail', { role: 'img', 'aria-label': item.tr, style: {
    backgroundImage: 'url(' + deskImage + ')', backgroundSize: (10000 / size) + '%',
    backgroundPosition: [x, y].map(n => (n - size / 2) * 100 / (100 - size) + '%').join(' '),
  } });
}

/** Card preview shows both sides. Study and word detail can also show the learning stage. */
export function cardView(card, { flipped = false, actions = null, both = false, stage = null } = {}) {
  const L = card.lang, S = settings(), T = LABELS[L] || LABELS.en;
  const line = (key, label, text) => text ? h('p.cv-line', { dataset: { sec: key } }, h('strong.cv-label', label + ': '), text) : null;
  const block = (key, label, body) => body ? h('section.cv-sec', { dataset: { sec: key } }, h('h3.cv-label', label), body) : null;
  const examples = visibleExamples(card);
  const g = card.grammar || {};

  const head = h('div.cv-head', wordTitle(card), speakButton(displayWord(card), L, 'Kelimeyi dinle'));
  // 2.28: the word type in the card's color (the strip on the left edge), so the color explains itself
  const metaBits = [card.pos ? h('span.cv-pos', card.pos) : null, card.level, L === 'de' && g.separable === true ? 'trennbar' : null, L === 'de' && g.reflexive === true ? 'reflexiv' : null].filter(Boolean);
  const meta = metaBits.length || (S.freq && card.frequency) || card.learned || stage ? h('p.cv-meta',
    metaBits.flatMap((b, i) => (i ? [' · ', b] : [b])),
    S.freq && card.frequency ? h('span.cv-freq', metaBits.length ? ' · ' : '', T.freq, ' ', dots(card.frequency)) : null,
    card.learned ? h('span.chip.ok', 'Öğrenildi') : stage ? stageMark(stage, { label: true }) : null) : null;

  // 2.21 (the user's wish): the level stands where the number was (A2, B1 …); the Turkish side uses the same labels
  const tag = e => e.level || (e.story ? '★' : '•');
  const exampleRow = e => h('li.ex', { class: e.story ? 'from-story' : '' },
    h('span.lvl', tag(e)),
    h('div.ex-text', h('p.t', e.t), both && e.tr ? h('p.tr', e.tr) : null, e.story ? h('small.story-tag', 'Hikâyeden') : null),
    speakButton(e.t, L, 'Örneği dinle'));
  const defs = S.defs ? card.meanings.filter(m => m.t) : [];

  const front = h('div.cv-side.cv-front',
    S.ipa && card.ipa ? h('p.cv-ipa', card.ipa) : null,
    meta,
    defs.length ? block('defs', T.defs, h('ol.cv-list.cv-defs', defs.map(m => h('li', h('p.t', m.t))))) : null,
    S.forms ? line('forms', T.forms, formsOf(card)) : null,
    S.usage ? line('usage', T.usage, usageOf(card)) : null,
    S.colloc && card.collocations?.length ? line('colloc', T.colloc, card.collocations.join(' · ')) : null,
    S.family && card.family?.length ? line('family', T.family, card.family.join(' · ')) : null,
    examples.length ? block('examples', T.examples, h('ol.cv-list.cv-examples', examples.map(exampleRow))) : null,
    S.note ? line('note', T.note, card.note) : null);

  const meanings = card.meanings.filter(m => m.tr || m.t);
  const picture = pictureFor(card);
  const back = h('div.cv-side.cv-back',
    picture ? pictureDetail(picture) : null,
    block('meanings', T.meanings, h('ol.cv-list.cv-meanings', meanings.map(m => h('li',
      h('span.tr.m-tr', m.tr || m.t), S.freq && m.frequency ? dots(m.frequency, 5, 'Bu anlamın sıklığı') : null)))),
    S.translations && !both && examples.some(e => e.tr) ? block('translations', T.translations,
      h('ol.cv-list.cv-trs', examples.map(e => h('li', h('span.lvl', tag(e)), h('p.tr', e.tr || '—'))))) : null,
    S.synonyms && card.synonyms?.length ? line('synonyms', T.synonyms, card.synonyms.join(' · ')) : null,
    S.antonyms && card.antonyms?.length ? line('antonyms', T.antonyms, card.antonyms.join(' · ')) : null,
    S.note && !both ? line('note', T.note, card.note) : null);

  const size = ['s', 'm', 'l'].includes(S.cardSize) ? S.cardSize : 'm';
  const el = h('article.card-view', { class: [`cv-size-${size}`, both ? 'flipped' : '', toneClass(card)].filter(Boolean).join(' '), dataset: { id: card.id || '' } },
    actions, head, front, back);
  if (flipped && !both) setFlipped(el, true);
  return el;
}

/** Shows the Turkish side: only the back ("replace", default) or both sides one under the other ("below"). */
export function setFlipped(el, on) {
  const below = settings().trMode === 'below';
  el.classList.toggle('flipped', on && below);
  el.classList.toggle('show-tr', on && !below);
}

/** 2.24: the card turns over like a sheet of paper (the user's wish): a quarter turn, the other side, the last quarter.
 *  With "Reduce Motion" (iPhone: Ayarlar › Erişilebilirlik › Hareket) it simply changes. Tapping again during the turn
 *  finishes the first one at once. */
const turning = new WeakMap();
export function flipCard(el, on) {
  turning.get(el)?.();
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!el.animate || still) return setFlipped(el, on);
  const turn = (from, to, easing, fill = 'none') => el.animate([{ transform: `perspective(1200px) rotateY(${from}deg)` }, { transform: `perspective(1200px) rotateY(${to}deg)` }], { duration: 150, easing, fill });
  // 2.25: the first quarter stays edge-on until the side changes (without it the old side showed flat for a frame)
  const first = turn(0, 90, 'ease-in', 'forwards');
  let swapped = false;
  const swap = () => { if (swapped) return; swapped = true; turning.delete(el); first.cancel(); setFlipped(el, on); };
  turning.set(el, swap);
  first.onfinish = () => { if (swapped) return; swap(); turn(-90, 0, 'ease-out'); };
}

/** A card with its own small "Çevir" switch (word detail, reader, settings preview). lead / trail: more buttons in the
 *  same top row inside the card (2.22: the word screen's ‹ and ⋯, so the screen needs no header row). */
export function cardWithToggle(card, { lead = null, trail = null, stage = null } = {}) {
  let on = false;
  const label = h('span', 'Çevir');
  const btn = h('button.btn.small.ghost.cv-toggle#cv-toggle', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    on = !on; flipCard(view, on); btn.setAttribute('aria-pressed', String(on)); label.textContent = on ? 'Orijinal' : 'Çevir';
  } }, icon('flip'), label);
  const view = cardView(card, { actions: h('div.cv-bar', lead, h('span.cv-bar-gap'), btn, trail), stage });
  return view;
}

/** Sample cards for the settings preview (every section filled in), built on the user's own paper card. */
export const SAMPLE_CARDS = {
  de: { id: 'sample-de', lang: 'de', word: 'abbrechen', pos: 'Verb', level: 'B1', frequency: 5, ipa: '/ˈapˌbʁɛçn̩/',
    meanings: [{ t: 'etwas Begonnenes vorzeitig beenden', tr: 'yarıda kesmek, sonlandırmak', frequency: 5 }, { t: 'einen geplanten Vorgang stoppen', tr: 'iptal etmek', frequency: 4 }, { t: 'ein Stück von etwas lösen', tr: 'koparmak', frequency: 3 }],
    examples: [
      { level: 'A1', t: 'Der Download bricht immer bei 80 Prozent ab.', tr: 'İndirme her zaman yüzde 80’de yarıda kesiliyor.' },
      { level: 'A2', t: 'Wir mussten das Gespräch abbrechen.', tr: 'Konuşmayı yarıda kesmek zorunda kaldık.' },
      { level: 'A2+', t: 'Ich habe das Spiel nach zehn Minuten abgebrochen.', tr: 'Oyunu on dakika sonra yarıda kestim.' },
      { level: 'B1', t: 'Wenn der Fehler wieder auftritt, wird der Job automatisch abgebrochen.', tr: 'Hata tekrar ortaya çıkarsa iş otomatik olarak iptal edilecek.' },
      { level: 'B2', t: 'Der wegen eines Timeouts abgebrochene Test muss erneut ausgeführt werden.', tr: 'Zaman aşımı nedeniyle yarıda kesilen test yeniden çalıştırılmalıdır.' }],
    grammar: { praesens: 'bricht ab', praeteritum: 'brach ab', perfekt: 'hat abgebrochen', separable: true },
    usage: 'etwas abbrechen + Akk. / etwas bricht ab', collocations: ['einen Test abbrechen', 'ein Gespräch abbrechen', 'die Verbindung bricht ab'],
    synonyms: ['beenden', 'unterbrechen'], antonyms: ['fortsetzen', 'abschließen'], family: ['der Abbruch (Nomen)', 'abgebrochen (Adjektiv)'],
    note: 'abbrechen = başlamış olanı durdurmak; verzichten = hiç yapmamaya karar vermek.' },
  en: { id: 'sample-en', lang: 'en', word: 'charge', pos: 'verb', level: 'B1', frequency: 4, ipa: '/tʃɑːdʒ/',
    meanings: [{ t: 'to ask an amount of money for something', tr: 'ücret almak', frequency: 5 }, { t: 'to put electricity into a battery', tr: 'şarj etmek', frequency: 4 }, { t: 'to accuse someone of a crime officially', tr: 'suçlamak', frequency: 3 }],
    examples: [
      { level: 'A1', t: 'I charge my phone at night.', tr: 'Telefonumu geceleri şarj ederim.' },
      { level: 'A2', t: 'The hotel charges 20 euros for breakfast.', tr: 'Otel kahvaltı için 20 avro alıyor.' },
      { level: 'A2+', t: 'How much do you charge for a haircut?', tr: 'Saç kesimi için ne kadar alıyorsunuz?' },
      { level: 'B1', t: 'My laptop is charging, so I can’t take it with me.', tr: 'Dizüstü bilgisayarım şarj oluyor, yanıma alamam.' },
      { level: 'B2', t: 'He was charged with fraud last year.', tr: 'Geçen yıl dolandırıcılıkla suçlandı.' }],
    grammar: { past: 'charged', pastParticiple: 'charged' },
    usage: 'charge sb (money) for sth / charge sth (a battery)', collocations: ['charge a fee', 'charge a phone', 'be charged with a crime'],
    synonyms: ['bill', 'accuse'], antonyms: [], family: ['charger (noun)', 'rechargeable (adjective)'],
    note: 'charge (ücret almak) ile cost (tutmak) karışır: The hotel charges $100. / The room costs $100.' },
};
