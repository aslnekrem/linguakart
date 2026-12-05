// Spaced repetition: a correct answer grows the interval. A wrong answer brings the card back today, but it does not
// start from zero: after the next correct answer it continues at half of its old interval (like Anki's "lapse"),
// so a 60-day card that slipped once comes back in 30 days, not after 1, 3, 7… days again.
import { todayKey, addDays } from './ui.js';

export function nextInterval(prev, correct) {
  if (!correct) return 0;
  const p = Number(prev) || 0;
  if (p <= 0) return 1;
  if (p === 1) return 3;
  return Math.min(180, Math.ceil(p * 2.2));
}

/** Returns the new review record after one answer. */
export function applyAnswer(old, cardId, lang, correct, at = new Date()) {
  const prev = Number(old?.interval) || 0;
  let interval, lapse = 0;
  if (!correct) { interval = 0; lapse = Math.max(Number(old?.lapse) || 0, Math.floor(prev / 2)); }
  else if (old?.lapse) interval = Math.max(1, old.lapse);   // relearned: half of the old interval
  else interval = nextInterval(prev, true);
  return {
    cardId, lang, interval,
    due: addDays(todayKey(at), interval),
    last: at.toISOString(),
    count: (old?.count || 0) + 1,
    correct: (old?.correct || 0) + (correct ? 1 : 0),
    wrong: (old?.wrong || 0) + (correct ? 0 : 1),
    rating: correct ? 'good' : 'again',
    lastWrong: correct ? (old?.lastWrong || null) : at.toISOString(),
    ...(lapse ? { lapse } : {}),
  };
}

export const isDue = (review, today = todayKey()) => !!review && review.due <= today;
export const isNew = review => !review;
