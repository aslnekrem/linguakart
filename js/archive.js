// The archive is a dictionary, never a learner's collection. Expand only requested rows.
// Columns: label, forms, level, frequency, IPA, meanings, usage + collocations, synonyms,
// antonyms, family, five examples (A1–B2), optional note. Lists use ; and bilingual pairs use =.
import { nouns as nouns05a } from './archive/de-05a.js';
import { nouns as nouns05b } from './archive/de-05b.js';
import { nouns as nouns06a } from './archive/de-06a.js';
import { nouns as nouns06b } from './archive/de-06b.js';
import { nouns as nouns07 } from './archive/de-07.js';
import { nouns as nouns08a } from './archive/de-08a.js';
import { nouns as nouns08b } from './archive/de-08b.js';
import { nouns as nouns08c } from './archive/de-08c.js';
import { nouns as englishNouns } from './archive/en-01.js';
import { nouns as codex04 } from './archive/de-codex-04.js';
import { nouns as claude04 } from './archive/de-claude-04.js';
import { nouns } from './archive/de-codex-01.js';
import { verbs, adjectives, adverbs } from './archive/de-claude-01.js';
import { nouns as nouns03 } from './archive/de-codex-03.js';
import { verbs as verbs03, adjectives as adjectives03, adverbs as adverbs03 } from './archive/de-claude-03.js';
import { nouns as nouns02, phrases } from './archive/de-codex-02.js';
import { verbs as verbs02, adjectives as adjectives02, adverbs as adverbs02 } from './archive/de-claude-02.js';
import { deskItem, labelOf, readyCard } from './desk.js';
import { EXAMPLE_LEVELS } from './model.js';
import { CARD_RULES_VERSION } from './prompts.js';

const index = new Map();
for (const [pos, rows] of Object.entries({
  Nomen: [...nouns, ...nouns02, ...nouns03, ...codex04, ...claude04, ...nouns05a, ...nouns05b, ...nouns06a, ...nouns06b, ...nouns07, ...nouns08a, ...nouns08b, ...nouns08c], Verb: [...verbs, ...verbs02, ...verbs03],
  Adjektiv: [...adjectives, ...adjectives02, ...adjectives03], Adverb: [...adverbs, ...adverbs02, ...adverbs03], Ausdruck: phrases,
})) {
  for (const row of rows) {
    const label = row[0], key = label.toLowerCase();
    const entry = { label, pos, row, tr: row[5].split(';')[0].split('=')[1] };
    index.set(key, entry);
    index.set(key.replace(/^(der|die|das|sich) /, ''), entry);
  }
}

// Alternative spellings of the same expression should open one and the same card.
for (const [alias, key] of [
  ['zuhause', 'zu hause'], ['infrage kommen', 'in frage kommen'], ['gerne geschehen', 'gern geschehen'],
  ['symphonie', 'sinfonie'],
]) index.set(alias, index.get(key));

const englishIndex = new Map(englishNouns.map(row => {
  const label = row[0];
  return [label, { label, pos: 'Noun', row, tr: row[5].split(';')[0].split('=')[1] }];
}));
for (const [alias, key] of [['neighbour', 'neighbor'], ['counsellor', 'counselor']]) {
  englishIndex.set(alias, englishIndex.get(key));
}

const englishVerbs = new Set([
  'arm', 'bargain', 'beat', 'book', 'chalk', 'cook', 'cost', 'discount', 'exit', 'experience',
  'fear', 'film', 'fire', 'flood', 'handle', 'hope', 'increase', 'lock', 'nurse', 'orbit',
  'exchange', 'paint', 'photograph', 'queue', 'refund', 'respect', 'rise', 'risk', 'shampoo', 'smoke',
  'stamp', 'stress', 'support', 'tie', 'travel', 'trust', 'volunteer', 'water', 'worry',
]);

// Avoid a few unambiguous wrong readings in books. No guessing at stems or articles.
function differentSense(lang, key, sentence) {
  if (!sentence) return false;
  if (lang === 'en') {
    if (key === 'turkey' && /\bTurkey\b/.test(sentence) && !/\bturkey\b/.test(sentence)) return true;
    return englishVerbs.has(key) && new RegExp(`\\b(?:to|can|will|must|should|could|would)\\s+${key}\\b`, 'i').test(sentence);
  }
  if (key === 'see') return /\b(?:die|auf hoher|an die) See\b/i.test(sentence);
  if (key === 'morgen') return /\b(?:am|heute|jeden|guten|frühen|den|diesem) Morgen\b/i.test(sentence);
  if (key === 'essen') return /\b(?:[Dd]as|[Bb]eim|[Zz]um|[Dd]em|[Mm]ein|[Ss]ein|[Ii]hr|[Uu]nser) Essen\b/.test(sentence);
  if (key === 'leben') return /\b(?:[Dd]as|[Ii]m|[Dd]em|[Mm]ein|[Ss]ein|[Ii]hr|[Uu]nser) Leben\b/.test(sentence);
  if (key === 'weiß') return /\b(?:ich|er|sie|es|man|wer) weiß(?!\p{L})|\bweiß (?:ich|er|sie|es|man)\b/iu.test(sentence);
  if (key === 'liebe') return /\b(?:[Ii]ch liebe|[Ll]iebe ich)\b/.test(sentence);
  if (key === 'zuhause') return /\b(?:[Dd]as|[Ee]in|[Mm]ein|[Ss]ein|[Ii]hr|[Uu]nser|neues) Zuhause\b/.test(sentence);
  if (key === 'sein') return /\b[Ss]ein (?!Sie\b)\p{Lu}/u.test(sentence);
  if (key === 'wissen') return /\b(?:[Dd]as|[Dd]em|[Mm]ein|[Ss]ein|[Ii]hr|[Uu]nser) Wissen\b/.test(sentence);
  if (key === 'bitte') return /\bbitte\b|^Bitte\b(?! (?:um|an)\b)/.test(sentence);
  if (key === 'meinen') return /\bmeinen (?!Sie\b)\p{Lu}/u.test(sentence);
  if (key === 'kosten') return /\b(?:[Dd]ie|[Dd]en|[Dd]er|[Aa]lle) Kosten\b/.test(sentence);
  return false;
}

export function archiveEntry(lang, asked, sentence) {
  const key = asked?.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!key || differentSense(lang, key, sentence)) return;
  const row = (lang === 'de' ? index : lang === 'en' ? englishIndex : null)?.get(key);
  if (row) return row;
  const item = deskItem(lang, key);
  if (item) return { label: labelOf(item, lang), tr: item.tr };
}

const list = value => value ? value.split(';') : [];
const pair = (lang, value) => {
  const [target, tr] = value.split('=');
  return { [lang]: target, tr };
};

export function archiveCard(lang, asked, sourceSentence) {
  const entry = archiveEntry(lang, asked, sourceSentence);
  if (!entry) return;
  if (!entry.row) return readyCard(lang, asked.trim().replace(/\s+/g, ' '), sourceSentence);
  const { row, pos, label } = entry;
  const [, forms, level, frequency, ipa, definitions, phrases, synonyms, antonyms, family] = row;
  const [usage, ...collocations] = list(phrases);
  const germanNoun = lang === 'de' && pos === 'Nomen';
  const word = germanNoun ? label.slice(label.indexOf(' ') + 1) : label;
  const grammar = {};
  if (germanNoun || pos === 'Noun') {
    if (germanNoun) grammar.article = label.split(' ')[0];
    grammar.plural = forms;
  } else if (pos === 'Verb') {
    [grammar.praesens, grammar.praeteritum, grammar.perfekt] = list(forms);
    grammar.reflexive = word.startsWith('sich ');
    grammar.separable = grammar.praesens.replace(/\bsich\b/g, '').trim().includes(' ');
  } else if (forms && forms !== '—') {
    [grammar.comparative, grammar.superlative] = list(forms);
  }
  return {
    word, asked, pos, grammar, ipa, level, frequency, usage, collocations, sourceSentence,
    gen: CARD_RULES_VERSION, synonyms: list(synonyms), antonyms: list(antonyms), family: list(family), note: row[15],
    meanings: list(definitions).map(value => ({ ...pair(lang, value), frequency })),
    examples: EXAMPLE_LEVELS.map((level, i) => ({ ...pair(lang, row[10 + i]), level })),
  };
}
