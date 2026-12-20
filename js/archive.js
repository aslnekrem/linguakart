// The archive is a dictionary, never a learner's collection. Expand only requested rows.
// Columns: label, forms, level, frequency, IPA, meanings, usage + collocations, synonyms,
// antonyms, family, five examples (A1–B2), optional note. Lists use ; and bilingual pairs use =.
import { nouns } from './archive/de-codex-01.js';
import { verbs, adjectives, adverbs } from './archive/de-claude-01.js';
import { deskItem, labelOf, readyCard } from './desk.js';
import { EXAMPLE_LEVELS } from './model.js';
import { CARD_RULES_VERSION } from './prompts.js';

const index = new Map();
for (const [pos, rows] of Object.entries({ Nomen: nouns, Verb: verbs, Adjektiv: adjectives, Adverb: adverbs })) {
  for (const row of rows) {
    const label = row[0], key = label.toLowerCase();
    const entry = { label, pos, row, tr: row[5].split(';')[0].split('=')[1] };
    index.set(key, entry);
    index.set(key.replace(/^(der|die|das|sich) /, ''), entry);
  }
}

// Avoid a few unambiguous wrong readings in books. No guessing at stems or articles.
function differentSense(lang, key, sentence) {
  if (!sentence) return false;
  if (lang === 'en') return key === 'book' && /\b(?:to|can|will|must|should|could) book\b/i.test(sentence);
  if (key === 'see') return /\b(?:die|auf hoher|an die) See\b/i.test(sentence);
  if (key === 'morgen') return /\b(?:am|heute|jeden|guten|frühen|den|diesem) Morgen\b/i.test(sentence);
  if (key === 'essen') return /\b(?:[Dd]as|[Bb]eim|[Zz]um|[Dd]em|[Mm]ein|[Ss]ein|[Ii]hr|[Uu]nser) Essen\b/.test(sentence);
  if (key === 'leben') return /\b(?:[Dd]as|[Ii]m|[Dd]em|[Mm]ein|[Ss]ein|[Ii]hr|[Uu]nser) Leben\b/.test(sentence);
  if (key === 'weiß') return /\b(?:ich|er|sie|es|man|wer) weiß(?!\p{L})|\bweiß (?:ich|er|sie|es|man)\b/iu.test(sentence);
  if (key === 'liebe') return /\b(?:[Ii]ch liebe|[Ll]iebe ich)\b/.test(sentence);
  if (key === 'meinen') return /\bmeinen (?!Sie\b)\p{Lu}/u.test(sentence);
  if (key === 'kosten') return /\b(?:[Dd]ie|[Dd]en|[Dd]er|[Aa]lle) Kosten\b/.test(sentence);
  return false;
}

export function archiveEntry(lang, asked, sentence) {
  const key = asked?.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!key || differentSense(lang, key, sentence)) return;
  if (lang === 'de' && index.has(key)) return index.get(key);
  const item = deskItem(lang, key);
  if (item) return { label: labelOf(item, lang), tr: item.tr };
}

const list = value => value ? value.split(';') : [];
const pair = value => {
  const [de, tr] = value.split('=');
  return { de, tr };
};

export function archiveCard(lang, asked, sourceSentence) {
  const entry = archiveEntry(lang, asked, sourceSentence);
  if (!entry) return;
  if (!entry.row) return readyCard(lang, asked.trim().replace(/\s+/g, ' '), sourceSentence);
  const { row, pos, label } = entry;
  const [, forms, level, frequency, ipa, definitions, phrases, synonyms, antonyms, family] = row;
  const [usage, ...collocations] = list(phrases);
  const word = label.replace(/^(der|die|das) /, '');
  const grammar = {};
  if (pos === 'Nomen') {
    grammar.article = label.split(' ')[0];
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
    meanings: list(definitions).map(value => ({ ...pair(value), frequency })),
    examples: EXAMPLE_LEVELS.map((level, i) => ({ ...pair(row[10 + i]), level })),
  };
}
