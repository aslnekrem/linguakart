// One card renderer for study, word detail and import preview.
// Front: target-language meanings + examples. "Çevir": only the Turkish text (default) or Turkish under the original
// (Ayarlar › Çevir'e basınca). Pronunciation, frequency dots and example levels follow the settings.
import { h, icon, dots } from './ui.js';
import { speak, supported } from './speech.js';
import { displayWord } from './model.js';
import { settings, EX_LEVELS } from './settings.js';

const GRAMMAR_LABELS = {
  past: 'Past simple', pastParticiple: 'Past participle', thirdPerson: '3. tekil şahıs', gerund: '-ing biçimi',
  plural: 'Çoğul', comparative: 'Karşılaştırma', superlative: 'En üstünlük',
  article: 'Artikel', infinitive: 'Infinitiv', praeteritum: 'Präteritum', perfekt: 'Perfekt', auxiliary: 'Yardımcı fiil',
  separable: 'Ayrılabilir', reflexive: 'Dönüşlü', cases: 'Hâller', nonGradable: 'Derecelendirilemez', pluralType: 'Çoğul türü',
};
const PLURAL_TYPES = { form: 'Çoğulu var', none: 'Çoğulu yok', pluralOnly: 'Yalnız çoğul' };

function grammarValue(k, v) {
  if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır';
  if (k === 'pluralType') return PLURAL_TYPES[v] || v;
  return Array.isArray(v) ? v.join(', ') : String(v);
}

export function speakButton(text, lang, label) {
  if (!supported() || !text) return null;
  const b = h('button.icon-btn.speak', { type: 'button', 'aria-label': label || 'Dinle: ' + text });
  b.append(icon('speaker'));
  b.addEventListener('click', e => { e.stopPropagation(); speak(text, lang, b); });
  return b;
}

export function wordTitle(card) {
  const article = card.lang === 'de' && card.grammar?.article;
  return h('h2.cv-word', article ? h('span.article', { class: 'art-' + article }, article + ' ') : null, card.word);
}

/** Examples the user wants to see (Ayarlar › Örnek cümleler). Examples with an unusual level are always shown. */
export const visibleExamples = card => {
  const want = settings().exLevels;
  return card.examples.filter(e => !EX_LEVELS.includes(e.level) || want.includes(e.level));
};

/** opts: {flipped, actions: Node|null, both: show the original and Turkish together (import preview)} */
export function cardView(card, { flipped = false, actions = null, both = false, compact = false } = {}) {
  const L = card.lang, S = settings();
  const grammar = Object.entries(card.grammar || {}).filter(([k]) => !(L === 'de' && k === 'article'));
  const examples = visibleExamples(card);
  const meaningRow = (m, i) => h('li',
    h('span.num', String(i + 1)),
    h('div.m-text', m.t ? h('p.t', m.t) : null, h('p.tr', { class: m.t ? '' : 'always' }, m.tr)),
    S.freq && m.frequency ? dots(m.frequency, 5, 'Bu anlamın sıklığı') : null);
  const exampleRow = e => h('div.ex', h('span.lvl', e.level || ''),
    h('div.ex-text', h('p.t', e.t), e.tr ? h('p.tr', e.tr) : null), speakButton(e.t, L, 'Örneği dinle'));
  const info = [
    S.ipa && card.ipa ? h('p.cv-ipa', card.ipa) : null,
    S.freq && card.frequency ? h('p.cv-freq', h('span', 'Kullanım sıklığı'), dots(card.frequency)) : null];
  const meanings = card.meanings.map(meaningRow);
  const rows = examples.map(exampleRow);
  let lead = null;
  if (compact && card.sourceSentence) {
    const source = card.sourceSentence;
    const match = examples.findIndex(e => e.t.trim() === source.trim());
    lead = match >= 0 ? rows.splice(match, 1)[0] : h('div.source-example', h('p', source), speakButton(source, L, 'Hikâyedeki cümleyi dinle'));
  }
  if (compact && !lead) lead = rows.shift();
  const grammarDetails = grammar.length ? h('details.cv-grammar', h('summary', 'Çekimler ve dilbilgisi'),
    h('dl', grammar.map(([k, v]) => [h('dt', GRAMMAR_LABELS[k] || k), h('dd', grammarValue(k, v))]))) : null;
  const title = h('div.cv-head', wordTitle(card), speakButton(displayWord(card), L, 'Kelimeyi dinle'));
  const meta = h('div.cv-top', h('div.chips', card.level ? h('span.chip', card.level) : null,
    card.pos ? h('span.chip.soft', card.pos) : null, card.learned ? h('span.chip.ok', 'Öğrenildi') : null), compact ? null : actions);
  const el = compact ? h('article.card-view.compact-card', { dataset: { id: card.id || '' } },
    actions, title,
    h('ol.cv-meanings.first-meaning', meanings.shift()),
    lead ? h('div.cv-examples.first-example', card.sourceSentence ? h('small.muted', 'Hikâyedeki cümle') : null, lead) : null,
    h('details.card-details', h('summary', 'Diğer anlamlar ve örnekler'), h('div.card-more',
      meta, info, meanings.length ? h('ol.cv-meanings', meanings) : null,
      rows.length ? h('div.cv-examples', rows) : null, grammarDetails))) :
    h('article.card-view', { class: both ? 'flipped' : '', dataset: { id: card.id || '' } },
      meta, title, info, h('ol.cv-meanings', meanings), rows.length ? h('div.cv-examples', rows) : null, grammarDetails);
  if (flipped && !both) setFlipped(el, true);
  return el;
}

/** Shows the Turkish side: only Turkish ("replace", default) or Turkish under the original ("below"). */
export function setFlipped(el, on) {
  const below = settings().trMode === 'below';
  el.classList.toggle('flipped', on && below);
  el.classList.toggle('show-tr', on && !below);
}

/** A card with its own small "Çevir" switch (word detail, reader). */
export function cardWithToggle(card) {
  let on = false;
  const label = h('span', 'Çevir');
  const btn = h('button.btn.small.ghost.cv-toggle#cv-toggle', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    on = !on; setFlipped(view, on); btn.setAttribute('aria-pressed', String(on)); label.textContent = on ? 'Orijinal' : 'Çevir';
  } }, icon('flip'), label);
  const view = cardView(card, { actions: btn, compact: true });
  return view;
}
