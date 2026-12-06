// Quiz answer checking and question building helpers (no DOM; unit-tested).
// ---------- Question types (pure helpers, unit-tested) ----------
export const TYPES = {
  choice: ['Seçmeli', '4 seçenekten biri'],
  type: ['Yazarak', 'Kelimeyi kendin yaz'],
  cloze: ['Boşluk doldurma', 'Örnek cümleden'],
  listen: ['Dinleyerek', 'Duyduğunu anla'],
  article: ['Artikel', 'der / die / das'],
};
const ARTS = ['der', 'die', 'das'];

/** Lower-case, single spaces, no punctuation at the ends; German umlaut spellings unified. */
export function normalizeAnswer(s, lang) {
  let x = String(s || '').toLocaleLowerCase(lang === 'de' ? 'de-DE' : 'en-US').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim()
    .replace(/^[.,;:!?"'()]+|[.,;:!?"'()]+$/g, '');
  if (lang === 'de') x = x.replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/ue/g, 'ü').replace(/ß/g, 'ss');
  return x;
}
const stripMarks = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
export function editDistance(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
/** Accepted spellings of a card: with/without article (de), with/without "to" (en verbs). */
export function acceptedAnswers(card) {
  const w = card.word, out = new Set([w]);
  if (card.lang === 'de' && card.grammar?.article) out.add(card.grammar.article + ' ' + w);
  if (card.lang === 'en' && /^to\s+/i.test(w)) out.add(w.replace(/^to\s+/i, ''));
  if (card.lang === 'en' && /verb/i.test(card.pos || '') && !/^to\s/i.test(w)) out.add('to ' + w);
  return [...out];
}
/** 'right' | 'near' (one small typo or missing accent: counted as right, spelling shown) | 'wrong' */
export function checkTyped(given, card) {
  const g = normalizeAnswer(given, card.lang);
  if (!g) return 'wrong';
  const acc = acceptedAnswers(card).map(a => normalizeAnswer(a, card.lang));
  if (acc.includes(g)) return 'right';
  if (card.lang === 'de' && card.grammar?.article) {
    const [art, ...rest] = g.split(' ');
    if (ARTS.includes(art) && rest.join(' ') === normalizeAnswer(card.word, 'de')) return 'wrong-article';
  }
  // 2.20: a reflexive verb without "sich" is wrong, but told as such (learning "sich verspäten", not "verspäten")
  if (card.lang === 'de' && /^sich\s+/i.test(card.word) && g === normalizeAnswer(card.word.replace(/^sich\s+/i, ''), 'de')) return 'wrong-sich';
  for (const a of acc) {
    if (stripMarks(a) === stripMarks(g)) return 'near';
    if (a.length >= 5 && editDistance(a, g) === 1) return 'near';
  }
  return 'wrong';
}

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Finds the form of the card's word used in a sentence. Returns {start, end, form} or null. */
export function findForm(sentence, card) {
  const text = String(sentence || ''), lang = card.lang;
  const base = card.word.replace(/^(to|sich)\s+/i, '').trim();
  if (!base) return null;
  const letters = 'A-Za-zÀ-ÖØ-öø-ÿĀ-žẞß';
  const exact = new RegExp(`(^|[^${letters}])(${escapeRe(base)})(?![${letters}])`, 'i').exec(text);
  if (exact) { const start = exact.index + exact[1].length; return { start, end: start + exact[2].length, form: exact[2] }; }
  if (/\s/.test(base)) return null;               // multi-word forms vary too much: no guessing
  const stem = base.length >= 5 ? base.replace(/(en|e|n|y)$/i, '') : base;
  if (stem.length < 3) return null;
  const re = new RegExp(`(^|[^${letters}])(${escapeRe(stem)}[${letters}]{0,4})(?![${letters}])`, 'i');
  const m = re.exec(text);
  if (!m) return null;
  if (lang === 'de' && /^[A-ZÄÖÜ]/.test(base) !== /^[A-ZÄÖÜ]/.test(m[2])) return null; // noun vs. other word
  const start = m.index + m[1].length;
  return { start, end: start + m[2].length, form: m[2] };
}
/** A cloze question from one of the card's own example sentences, or null. */
export function clozeOf(card) {
  for (const ex of card.examples || []) {
    const f = findForm(ex.t, card);
    if (f) return { before: ex.t.slice(0, f.start), after: ex.t.slice(f.end), form: f.form, tr: ex.tr || '' };
  }
  return null;
}
