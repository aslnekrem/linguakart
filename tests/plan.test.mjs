// 2.24 "Bugünkü çalışma": the order of today's steps (js/plan.js) and the first-answer day (js/srs.js).
// 2.25: Kart çalış answers too ("Biliyorum / Bilmiyorum"), slower steps, how well a word sits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { todayPlan, nextReview, firstDay, dueCards, stageCounts } from '../js/plan.js';
import { applyAnswer, nextInterval, stageOf, STEPS } from '../js/srs.js';

const today = '2026-12-08', at = new Date(2026, 11, 8, 10), yesterday = new Date(2026, 11, 7, 10).toISOString();
const card = (id, createdAt = 0, extra = {}) => ({ id, word: id, createdAt, ...extra });
const rev = (cardId, due, extra = {}) => [cardId, { cardId, due, interval: 3, count: 3, last: yesterday, ...extra }];
const min = m => new Date(2026, 11, 8, 10, m);

test('order: reviews first, then new cards (cards, then Quiz), then nothing left', () => {
  const cards = [card('a'), card('b'), card('c'), card('d'), card('n1', 5), card('n2', 9)];
  const reviews = new Map([rev('a', '2026-12-08'), rev('b', '2026-12-01'), rev('c', '2026-12-20'), rev('d', '2026-12-08')]);
  let p = todayPlan({ cards, reviews, today });
  assert.equal(p.step, 'review');
  assert.deepEqual(p.review.ids, ['b', 'a', 'd'], 'most overdue first');
  assert.deepEqual(dueCards({ cards, reviews, today }).map(c => c.id), ['b', 'a', 'd'], 'Kart çalış src=due: the same cards');
  assert.equal(p.fresh.left, 2); assert.deepEqual(p.fresh.ids, ['n2', 'n1'], 'newest new card first');

  // the review: a, b right, d wrong — a wrong card is done for today too (it comes back tomorrow)
  for (const [id, ok] of [['a', true], ['b', true], ['d', false]]) reviews.set(id, applyAnswer(reviews.get(id), id, 'en', ok, at));
  p = todayPlan({ cards, reviews, today });
  assert.equal(p.step, 'look'); assert.equal(p.review.left, 0); assert.equal(p.review.did, 3);
  assert.deepEqual(p.fresh.look, ['n2', 'n1']);
  assert.deepEqual(todayPlan({ cards, reviews, seen: ['n2', 'n1'], today }).fresh.look, ['n2', 'n1'], 'looking without an answer is not enough');

  // Kart çalış: n2 "Biliyorum", n1 "Bilmiyorum" — then the short Quiz on both
  reviews.set('n2', applyAnswer(undefined, 'n2', 'en', true, min(1), 'card'));
  p = todayPlan({ cards, reviews, today });
  assert.equal(p.step, 'look'); assert.deepEqual(p.fresh.look, ['n1']); assert.deepEqual(p.fresh.ids, ['n2', 'n1'], 'the Quiz after looking: both');
  reviews.set('n1', applyAnswer(undefined, 'n1', 'en', false, min(2), 'card'));
  p = todayPlan({ cards, reviews, today });
  assert.equal(p.step, 'quiz'); assert.deepEqual(p.fresh.quiz, ['n2', 'n1']); assert.equal(p.fresh.left, 2);

  for (const id of ['n1', 'n2']) reviews.set(id, applyAnswer(reviews.get(id), id, 'en', true, min(5)));
  p = todayPlan({ cards, reviews, today });
  assert.equal(p.step, null, 'cards done for today'); assert.equal(p.fresh.did, 2);
  assert.deepEqual(nextReview({ cards, reviews, today }), { days: 1, count: 3 }, 'tomorrow: n1, n2 and d (wrong today)');
  assert.equal(reviews.get('a').due, '2026-12-12', '3 days → 4 (2.25 steps)');
  assert.equal(reviews.get('n2').interval, 1, 'the Quiz before its day keeps it');
});

test('new cards a day = the daily goal; reviews 20 at a time; learned cards never', () => {
  const cards = Array.from({ length: 30 }, (_, i) => card('n' + i, i)).concat(card('L', 99, { learned: true }));
  const reviews = new Map(Array.from({ length: 25 }, (_, i) => rev('n' + i, '2026-12-0' + (1 + (i % 8)))));
  let p = todayPlan({ cards, reviews, newPerDay: 3, today });
  assert.equal(p.review.left, 25); assert.equal(p.review.ids.length, 20);
  assert.equal(p.fresh.left, 3); assert.equal(p.waiting, 2); assert.ok(!p.fresh.ids.includes('L'));
  // three new cards were asked today in a Quiz: no more new ones, unless "Biraz daha çalış" raised the number
  const r2 = new Map([...reviews].map(([k, v]) => [k, { ...v, last: at.toISOString() }]));
  for (const id of ['n29', 'n28', 'n27']) r2.set(id, applyAnswer(undefined, id, 'en', true, at));
  p = todayPlan({ cards, reviews: r2, newPerDay: 3, today });
  assert.equal(p.step, null); assert.equal(p.fresh.did, 3);
  p = todayPlan({ cards, reviews: r2, newPerDay: 6, today });
  assert.equal(p.step, 'look'); assert.deepEqual(p.fresh.ids, ['n26', 'n25']);
});

test('many new cards looked at in a list: no more new ones, a Quiz on the first daily goal of them', () => {
  const cards = Array.from({ length: 12 }, (_, i) => card('w' + i, i));
  const reviews = new Map();
  for (let i = 0; i < 8; i++) reviews.set('w' + i, applyAnswer(undefined, 'w' + i, 'en', i % 2 === 0, min(i), 'card'));
  const p = todayPlan({ cards, reviews, newPerDay: 5, today });
  assert.equal(p.step, 'quiz'); assert.deepEqual(p.fresh.quiz, ['w0', 'w1', 'w2', 'w3', 'w4']); assert.deepEqual(p.fresh.look, []);
  assert.equal(p.waiting, 4);
});

test('fewer than 4 cards: only look at them', () => {
  const cards = [card('a'), card('b')];
  let p = todayPlan({ cards, reviews: new Map(), today });
  assert.equal(p.small, true); assert.equal(p.step, 'look'); assert.deepEqual(p.fresh.look, ['a', 'b']);
  p = todayPlan({ cards, reviews: new Map(), seen: ['a', 'b'], today });
  assert.equal(p.step, null);
});

test('first answer day: new field, and old records with one answer', () => {
  const r = applyAnswer(undefined, 'x', 'de', true, at);
  assert.equal(firstDay(r), today);
  const later = applyAnswer(r, 'x', 'de', false, new Date(2026, 11, 9, 10));
  assert.equal(later.first, r.first, 'kept by later answers');
  assert.equal(firstDay({ count: 1, last: at.toISOString() }), today);
  assert.equal(firstDay({ count: 4, last: at.toISOString() }), '');
  assert.equal(applyAnswer({ interval: 3, due: '2026-12-08', count: 2 }, 'y', 'de', true, at).first, undefined, 'not invented for old cards');
});

test('2.25: Quiz and card answers are marked and kept', () => {
  const c = applyAnswer(undefined, 'x', 'en', true, at, 'card');
  assert.equal(c.cardAt, at.toISOString()); assert.equal(c.quizAt, undefined);
  const q = applyAnswer(c, 'x', 'en', false, min(3));
  assert.equal(q.quizAt, min(3).toISOString()); assert.equal(q.cardAt, at.toISOString(), 'the card mark stays');
  const early = applyAnswer({ ...q, interval: 4, due: '2026-12-20' }, 'x', 'en', true, min(4), 'card');
  assert.equal(early.interval, 4); assert.equal(early.cardAt, min(4).toISOString()); assert.equal(early.quizAt, q.quizAt);
});

test('2.25: slower steps (more repetitions) and how well a word sits', () => {
  assert.deepEqual(STEPS, [1, 2, 4, 7, 12, 20, 35, 60, 100, 150, 180]);
  let i = 0; const path = [];
  for (let k = 0; k < 12; k++) { i = nextInterval(i, true); path.push(i); }
  assert.deepEqual(path, [1, 2, 4, 7, 12, 20, 35, 60, 100, 150, 180, 180]);
  assert.equal(path.indexOf(60) + 1, 8, 'Kalıcı after 8 right answers on their days');
  assert.equal(path.slice(0, 7).reduce((a, b) => a + b, 0), 81, 'about 3 months');
  // old intervals (before 2.25) go on to the next step
  assert.equal(nextInterval(3, true), 4); assert.equal(nextInterval(16, true), 20); assert.equal(nextInterval(36, true), 60); assert.equal(nextInterval(176, true), 180);
  assert.equal(stageOf(undefined), 'new'); assert.equal(stageOf({ interval: 0 }), 'learning'); assert.equal(stageOf({ interval: 7 }), 'learning');
  assert.equal(stageOf({ interval: 12 }), 'good'); assert.equal(stageOf({ interval: 35 }), 'good'); assert.equal(stageOf({ interval: 60 }), 'strong');
  const cards = [card('a'), card('b'), card('c'), card('d'), card('e', 0, { learned: true })];
  const reviews = new Map([['a', { interval: 2 }], ['b', { interval: 20 }], ['c', { interval: 100 }], ['e', { interval: 100 }]]);
  assert.deepEqual(stageCounts({ cards, reviews }), { new: 1, learning: 1, good: 1, strong: 1, learned: 1 });
});
