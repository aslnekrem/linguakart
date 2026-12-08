// 2.24 "Bugünkü çalışma" (the user's choice, 08.12.2026): ONE button on Bugün and the app picks the order. First the
// cards whose review day has come (a Quiz, 20 at a time), then today's new cards (look at them, then a short Quiz),
// last today's story (only with the AI connected; home.js adds that step). Before, Bugün had two buttons for the same
// thing ("Kartları çalış" and "Kart çalış", "Hikâye oluştur" and "Bugünün hikâyesi"). Pure: tests/plan.test.mjs.
import { todayKey, addDays } from './ui.js';

export const QUIZ_MIN = 4;       // a Quiz needs 4 cards (the wrong options)
export const REVIEW_ROUND = 20;  // reviews are asked 20 at a time

const dayOf = iso => (iso ? todayKey(new Date(iso)) : '');
/** The day a card was asked for the first time: `first` (2.24, srs.js); older records: when only one answer exists. */
export const firstDay = r => (!r ? '' : r.first ? dayOf(r.first) : r.count === 1 ? dayOf(r.last) : '');

/** cards: every card of the language; reviews: Map cardId -> review record; seen: ids looked at today in Kart çalış;
 *  newPerDay: new cards a day (the daily goal, more after "Biraz daha çalış").
 *  step: 'review' | 'look' | 'quiz' | null (the card part of today is done). */
export function todayPlan({ cards, reviews, seen = [], newPerDay = 10, today = todayKey() }) {
  const seenSet = new Set(seen), active = cards.filter(c => !c.learned), rev = c => reviews.get(c.id);
  if (cards.length < QUIZ_MIN) { // too few cards for a Quiz: just look at them
    const pool = active.length ? active : cards, look = pool.filter(c => !seenSet.has(c.id));
    return { small: true, step: look.length ? 'look' : null, waiting: 0,
      review: { left: 0, did: 0, ids: [] },
      fresh: { left: look.length, did: pool.length - look.length, ids: pool.map(c => c.id), look: look.map(c => c.id) } };
  }
  // a card answered today (also a wrong answer: it comes back tomorrow) is done for today
  const due = active.filter(c => { const r = rev(c); return r && r.due <= today && dayOf(r.last) !== today; })
    .sort((a, b) => rev(a).due.localeCompare(rev(b).due) || (rev(a).interval || 0) - (rev(b).interval || 0));
  const reviewed = cards.filter(c => { const r = rev(c); return r && dayOf(r.last) === today && firstDay(r) !== today; }).length;
  const introduced = cards.filter(c => firstDay(rev(c)) === today).length;
  const fresh = active.filter(c => !rev(c)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); // newest first
  const batch = fresh.slice(0, Math.max(0, newPerDay - introduced));
  const look = batch.filter(c => !seenSet.has(c.id));
  return { small: false,
    step: due.length ? 'review' : !batch.length ? null : look.length ? 'look' : 'quiz',
    review: { left: due.length, did: reviewed, ids: due.slice(0, REVIEW_ROUND).map(c => c.id) },
    fresh: { left: batch.length, did: introduced, ids: batch.map(c => c.id), look: look.map(c => c.id) },
    waiting: fresh.length - batch.length };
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
