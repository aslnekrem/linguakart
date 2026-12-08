// 2.24 "Bugünkü çalışma" (the user's choice, 08.12.2026): ONE button on Bugün and the app picks the order. First the
// cards whose review day has come (a Quiz, 20 at a time, or the cards with "Biliyorum / Bilmiyorum"), then today's new
// cards (look at them, then a short Quiz), last today's story (only with the AI connected; home.js adds that step).
// 2.25: looking at a card is an answer too ("Biliyorum / Bilmiyorum" in Kart çalış), so a new card looked at today has a
// review record: it waits for the short Quiz until a Quiz answered it today (`quizAt`, srs.js). Pure: tests/plan.test.mjs.
import { todayKey, addDays } from './ui.js';
import { stageOf } from './srs.js';

export const QUIZ_MIN = 4;       // a Quiz needs 4 cards (the wrong options)
export const REVIEW_ROUND = 20;  // reviews are asked 20 at a time

const dayOf = iso => (iso ? todayKey(new Date(iso)) : '');
/** The day a card was asked for the first time: `first` (2.24, srs.js); older records: when only one answer exists. */
export const firstDay = r => (!r ? '' : r.first ? dayOf(r.first) : r.count === 1 ? dayOf(r.last) : '');

/** Cards whose review day has come and that were not answered today (a wrong answer today: back tomorrow), the most
 *  overdue first. The same list for the Quiz and for Kart çalış (src=due). */
export function dueCards({ cards, reviews, today = todayKey() }) {
  const rev = c => reviews.get(c.id);
  return cards.filter(c => { const r = !c.learned && rev(c); return r && r.due <= today && dayOf(r.last) !== today; })
    .sort((a, b) => rev(a).due.localeCompare(rev(b).due) || (rev(a).interval || 0) - (rev(b).interval || 0));
}

/** cards: every card of the language; reviews: Map cardId -> review record; seen: ids looked at today in Kart çalış;
 *  newPerDay: new cards a day (the daily goal, more after "Biraz daha çalış").
 *  step: 'review' | 'look' | 'quiz' | null (the card part of today is done). */
export function todayPlan({ cards, reviews, seen = [], newPerDay = 10, today = todayKey() }) {
  const seenSet = new Set(seen), active = cards.filter(c => !c.learned), rev = c => reviews.get(c.id);
  if (cards.length < QUIZ_MIN) { // too few cards for a Quiz: just look at them
    const pool = active.length ? active : cards, look = pool.filter(c => !seenSet.has(c.id));
    return { small: true, step: look.length ? 'look' : null, waiting: 0,
      review: { left: 0, did: 0, ids: [] },
      fresh: { left: look.length, did: pool.length - look.length, ids: pool.map(c => c.id), look: look.map(c => c.id), quiz: [] } };
  }
  const due = dueCards({ cards, reviews, today });
  const reviewed = cards.filter(c => { const r = rev(c); return r && dayOf(r.last) === today && firstDay(r) !== today; }).length;
  // today's new cards: the ones asked for the first time today (in the order they came), then never asked ones
  const when = c => rev(c).first || rev(c).last || '';
  const introduced = active.filter(c => firstDay(rev(c)) === today).sort((a, b) => when(a).localeCompare(when(b)));
  const fresh = active.filter(c => !rev(c)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); // newest first
  const look = fresh.slice(0, Math.max(0, newPerDay - introduced.length));
  // looked at in Kart çalış today but no Quiz yet (a card first asked in a Quiz has its Quiz)
  const quiz = introduced.slice(0, newPerDay).filter(c => { const r = rev(c); return r.cardAt && dayOf(r.quizAt) !== today; });
  return { small: false,
    step: due.length ? 'review' : look.length ? 'look' : quiz.length ? 'quiz' : null,
    review: { left: due.length, did: reviewed, ids: due.slice(0, REVIEW_ROUND).map(c => c.id) },
    fresh: { left: look.length || quiz.length, did: introduced.length, look: look.map(c => c.id), quiz: quiz.map(c => c.id),
      ids: [...quiz, ...look].map(c => c.id) }, // the Quiz after looking: the ones still without a Quiz and the new ones
    waiting: fresh.length - look.length };
}

/** The next review day after today: { days, count } (count = cards due that day), or null. Shown when today is done,
 *  so a card still due today was answered wrong today: it comes back tomorrow. */
export function nextReview({ cards, reviews, today = todayKey() }) {
  let day = '', count = 0;
  const tomorrow = addDays(today, 1);
  for (const c of cards) {
    const r = !c.learned && reviews.get(c.id);
    if (!r?.due) continue;
    const d = r.due > today ? r.due : tomorrow;
    if (!day || d < day) { day = d; count = 1; } else if (d === day) count++;
  }
  return day ? { days: Math.round((Date.parse(day) - Date.parse(today)) / 864e5), count } : null;
}

/** How many words are at each stage (srs.stageOf); learned = marked "Öğrenildi" by hand (not counted in the stages). */
export function stageCounts({ cards, reviews }) {
  const n = { new: 0, learning: 0, good: 0, strong: 0, learned: 0 };
  for (const c of cards) n[c.learned ? 'learned' : stageOf(reviews.get(c.id))]++;
  return n;
}
