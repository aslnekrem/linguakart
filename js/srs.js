// Spaced repetition: a correct answer grows the interval. A wrong answer brings the card back today, but it does not
// start from zero: after the next correct answer it continues at half of its old interval (like Anki's "lapse"),
// so a 60-day card that slipped once comes back in 30 days, not after 1, 2, 4… days again.
// 2.25 (the user: "biliyorum demek o kartı öğrendiğim anlamına gelmez, bir kartı çok fazla tekrar etmek gerekli"): the
// steps grow more slowly, so a word is asked more often before it goes far away. Before: 1, 3, 7, 16, 36, 80, 176, 180
// (8 right answers to the end). Now 11 steps; "Kalıcı" (60 days) needs 8 right answers on their days, about 3 months.
import { todayKey, addDays } from './ui.js';

export const STEPS = [1, 2, 4, 7, 12, 20, 35, 60, 100, 150, 180];
export const MAX_INTERVAL = 180;

export function nextInterval(prev, correct) {
  if (!correct) return 0;
  const p = Number(prev) || 0;
  return STEPS.find(s => s > p) || MAX_INTERVAL; // older intervals (3, 16, 36, 80…) go on to the next step
}

/** How well a word sits (2.25, shown in Kelimeler, on the card and on Bugün): from its interval.
 *  new: never answered · learning: 0–11 days (the first 4 right answers) · good: 12–59 · strong ("Kalıcı"): 60 days and more. */
export const STAGES = [
  ['new', 'Yeni', 'Hiç cevaplanmadı'],
  ['learning', 'Öğreniliyor', '1, 2, 4, 7 gün arayla'],
  ['good', 'İyi', '12, 20, 35 gün arayla'],
  ['strong', 'Kalıcı', '60 gün ve daha uzun aralıkla'],
];
export const STAGE_NAME = Object.fromEntries(STAGES.map(([k, name]) => [k, name]));
export function stageOf(review) {
  if (!review) return 'new';
  const i = Number(review.interval) || 0;
  return i >= 60 ? 'strong' : i >= 12 ? 'good' : 'learning';
}

/** Returns the new review record after one answer. via: 'quiz' (a Quiz) or 'card' (Kart çalış, 2.25: "Biliyorum /
 *  Bilmiyorum"); both move the schedule the same way. The last day of each is kept (quizAt / cardAt): "Bugünkü
 *  çalışma" asks a short Quiz on today's new cards after they were looked at.
 *  2.19: a card asked BEFORE its day (a quiz over all words, several quizzes in one day) keeps its interval and day
 *  when the answer is right: before, every right answer grew it, so a word answered right 5 times on its first day
 *  jumped to 36 days. A wrong answer still brings it back today. */
export function applyAnswer(old, cardId, lang, correct, at = new Date(), via = 'quiz') {
  const prev = Number(old?.interval) || 0;
  const early = !!old?.due && old.due > todayKey(at);
  const marks = { ...(old?.quizAt ? { quizAt: old.quizAt } : {}), ...(old?.cardAt ? { cardAt: old.cardAt } : {}), [via === 'card' ? 'cardAt' : 'quizAt']: at.toISOString() };
  let interval, lapse = 0;
  if (correct && early) {
    return { ...old, cardId, lang, last: at.toISOString(), count: (old.count || 0) + 1, correct: (old.correct || 0) + 1, rating: 'good', ...marks };
  }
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
    // 2.24: the day a card was asked for the first time ("Bugünkü çalışma" counts today's new cards with it)
    ...(!old ? { first: at.toISOString() } : old.first ? { first: old.first } : {}),
    ...marks,
  };
}

export const isDue = (review, today = todayKey()) => !!review && review.due <= today;
export const isNew = review => !review;
