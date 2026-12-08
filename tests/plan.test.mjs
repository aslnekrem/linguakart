// 2.24 "Bugünkü çalışma": the order of today's steps (js/plan.js) and the first-answer day (js/srs.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { todayPlan, nextReview, firstDay } from '../js/plan.js';
import { applyAnswer } from '../js/srs.js';

const today = '2026-12-08', at = new Date(2026, 11, 8, 10), yesterday = new Date(2026, 11, 7, 10).toISOString();
const card = (id, createdAt = 0, extra = {}) => ({ id, word: id, createdAt, ...extra });
const rev = (cardId, due, extra = {}) => [cardId, { cardId, due, interval: 3, count: 3, last: yesterday, ...extra }];

test('order: reviews first, then new cards (look, then Quiz), then nothing left', () => {
  const cards = [card('a'), card('b'), card('c'), card('d'), card('n1', 5), card('n2', 9)];
  const reviews = new Map([rev('a', '2026-12-08'), rev('b', '2026-12-01'), rev('c', '2026-12-20'), rev('d', '2026-12-08')]);
  let p = todayPlan({ cards, reviews, today });
  assert.equal(p.step, 'review');
  assert.deepEqual(p.review.ids, ['b', 'a', 'd'], 'most overdue first');
  assert.equal(p.fresh.left, 2); assert.deepEqual(p.fresh.ids, ['n2', 'n1'], 'newest new card first');

  // the review Quiz: a, b right, d wrong — a wrong card is done for today too (it comes back tomorrow)
  for (const [id, ok] of [['a', true], ['b', true], ['d', false]]) reviews.set(id, applyAnswer(reviews.get(id), id, 'en', ok, at));
  p = todayPlan({ cards, reviews, today });
  assert.equal(p.step, 'look'); assert.equal(p.review.left, 0); assert.equal(p.review.did, 3);
  assert.deepEqual(p.fresh.look, ['n2', 'n1']);

  p = todayPlan({ cards, reviews, seen: ['n2'], today });
  assert.deepEqual(p.fresh.look, ['n1'], 'only the cards not looked at yet');
  p = todayPlan({ cards, reviews, seen: ['n2', 'n1'], today });
  assert.equal(p.step, 'quiz'); assert.deepEqual(p.fresh.ids, ['n2', 'n1']);

  for (const id of ['n1', 'n2']) reviews.set(id, applyAnswer(undefined, id, 'en', id === 'n1', at));
  p = todayPlan({ cards, reviews, seen: ['n2', 'n1'], today });
  assert.equal(p.step, null, 'cards done for today'); assert.equal(p.fresh.did, 2);
  assert.deepEqual(nextReview({ cards, reviews, today }), { days: 1, count: 3 }, 'tomorrow: n1 (right) and d, n2 (wrong today); a, b: 3 days → 7');
  assert.equal(reviews.get('a').due, '2026-12-15');
});

test('new cards a day = the daily goal; reviews 20 at a time; learned cards never', () => {
  const cards = Array.from({ length: 30 }, (_, i) => card('n' + i, i)).concat(card('L', 99, { learned: true }));
  const reviews = new Map(Array.from({ length: 25 }, (_, i) => rev('n' + i, '2026-12-0' + (1 + (i % 8)))));
  let p = todayPlan({ cards, reviews, newPerDay: 3, today });
  assert.equal(p.review.left, 25); assert.equal(p.review.ids.length, 20);
  assert.equal(p.fresh.left, 3); assert.equal(p.waiting, 2); assert.ok(!p.fresh.ids.includes('L'));
  // three new cards were asked today: no more new ones, unless "Biraz daha çalış" raised the number
  const r2 = new Map([...reviews].map(([k, v]) => [k, { ...v, last: at.toISOString() }]));
  for (const id of ['n29', 'n28', 'n27']) r2.set(id, applyAnswer(undefined, id, 'en', true, at));
  p = todayPlan({ cards, reviews: r2, newPerDay: 3, today });
  assert.equal(p.step, null); assert.equal(p.fresh.did, 3);
  p = todayPlan({ cards, reviews: r2, newPerDay: 6, today });
  assert.equal(p.step, 'look'); assert.deepEqual(p.fresh.ids, ['n26', 'n25']);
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
