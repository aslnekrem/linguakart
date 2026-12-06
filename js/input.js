// Word/phrase input. One entry per line (or separated by comma / semicolon).
// Spaces never split: "look forward to", "auf jeden Fall", "der See" stay whole.
export const MAX_ENTRIES = 500; // 2.20: a whole list from a game or a series (was 50); prepared in rounds, saved round by round

export function parseWordInput(text, lang = 'en') {
  const locale = lang === 'de' ? 'de-DE' : 'en-US';
  const seen = new Set(), entries = [];
  let overflow = 0;
  for (let part of String(text || '').split(/[\n\r,;\t•]+/)) {
    part = part
      .replace(/^\s*(?:\d+\s*[.)-]|[-*–—])\s+/, '')         // "1. word", "- word"
      .replace(/^[\s"'“”„«»‘’`]+|[\s"'“”„«»‘’`]+$/g, '')   // surrounding quotes
      .replace(/\s+/g, ' ').trim();
    if (/^[^.]*\.$/.test(part)) part = part.slice(0, -1).trim(); // trailing full stop, keeps "z.B."
    if (!part || part.length > 90) continue;
    const key = part.toLocaleLowerCase(locale);
    if (seen.has(key)) continue;
    seen.add(key);
    if (entries.length >= MAX_ENTRIES) { overflow++; continue; }
    entries.push(part);
  }
  return { entries, overflow };
}

/** A very long entry is probably a sentence pasted by mistake. */
export const looksLikeSentence = s => s.split(' ').length > 6;
