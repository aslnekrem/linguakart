// İstatistikler — detailed numbers of the active language.
import { h, todayKey, addDays } from '../ui.js';
import { state, counts } from '../state.js';
import { header } from '../main.js';
import { LANGS, LEVELS } from '../model.js';
import * as db from '../db.js';
import { stageCounts } from '../plan.js';
import { wordText, toneClass } from '../cardview.js';

/** Remembers on which days the user studied or did a quiz (for the streak). */
export async function logActivity(kind) {
  try {
    const key = 'activity:' + state.lang, days = await db.getMeta(key, {});
    const t = todayKey(); days[t] = { ...(days[t] || {}), [kind]: ((days[t] || {})[kind] || 0) + 1 };
    const keys = Object.keys(days).sort(); for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete days[k];
    await db.setMeta(key, days);
  } catch (_) { /* statistics must never break studying */ }
}

export function streakOf(days) {
  let n = 0, d = todayKey();
  if (!days[d]) d = addDays(d, -1); // today not done yet: count up to yesterday
  while (days[d]) { n++; d = addDays(d, -1); }
  return n;
}
const pct = (a, b) => (b ? Math.round(a / b * 100) + '%' : '—');

function bars(items, { max } = {}) {
  const top = max || Math.max(1, ...items.map(i => i.value));
  return h('div.bars', items.map(i => h('div.bar', { title: `${i.label}: ${i.value}` },
    h('span.bar-fill', { style: { height: Math.round(i.value / top * 100) + '%' } }), h('span.bar-val', String(i.value)), h('span.bar-label', i.label))));
}

export async function render() {
  const L = LANGS[state.lang], c = counts();
  const [quizzes, activity] = await Promise.all([db.all('quizzes', state.lang), db.getMeta('activity:' + state.lang, {})]);
  const today = todayKey(), since = n => addDays(today, -n + 1);
  const inRange = n => quizzes.filter(q => q.day >= since(n));
  const sum = (qs, k) => qs.reduce((s, q) => s + (q[k] || 0), 0);
  const q7 = inRange(7), q30 = inRange(30);
  // words added per week (last 8 weeks)
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = Date.now() - i * 7 * 864e5, start = end - 7 * 864e5;
    return { label: i === 0 ? 'Bu hf' : `${i} hf`, value: state.cards.filter(x => x.createdAt > start && x.createdAt <= end).length };
  }).reverse();
  const levels = LEVELS.map(l => ({ label: l, value: state.cards.filter(x => x.level === l).length }));
  const missed = state.cards.map(x => ({ c: x, r: state.reviews.get(x.id) })).filter(x => x.r?.wrong).sort((a, b) => b.r.wrong - a.r.wrong || a.r.correct - b.r.correct).slice(0, 10);
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = addDays(today, -13 + i); return { d, on: !!activity[d] }; });
  const st = stageCounts({ cards: state.cards, reviews: state.reviews }); // 2.25
  return h('section.screen.stats',
    header('İstatistikler', { backTo: '#/profil', sub: L.name }),
    h('div.stat-grid',
      tile(c.total, 'kart'), tile(c.learned, 'öğrenildi'), tile(c.due, 'tekrar zamanı'), tile(c.fresh, 'hiç sorulmadı'),
      tile(streakOf(activity), 'günlük seri'), tile(state.lists.length, 'liste')),
    h('h2', 'Kelimelerin durumu'),
    h('div.stat-grid#stats-stages', tile(st.strong, 'kalıcı'), tile(st.good, 'iyi'), tile(st.learning, 'öğreniliyor'), tile(st.new, 'yeni')),
    h('h2', 'Quiz'),
    h('div.stat-grid',
      tile(q7.length, 'quiz (7 gün)'), tile(pct(sum(q7, 'correct'), sum(q7, 'total')), 'başarı (7 gün)'),
      tile(q30.length, 'quiz (30 gün)'), tile(pct(sum(q30, 'correct'), sum(q30, 'total')), 'başarı (30 gün)')),
    h('h2', 'Son 14 gün'),
    h('div.days', last14.map(x => h('span.day', { class: x.on ? 'on' : '', title: x.d }, x.d.slice(8)))),
    h('h2', 'Eklenen kelimeler (haftalık)'), bars(weeks),
    h('h2', 'Seviyelere göre'), bars(levels),
    h('h2', 'En çok zorlandıkların'),
    missed.length ? h('div.word-list', missed.map(({ c: x, r }) => h('a.word-row', { href: '#/kelime/' + x.id, class: toneClass(x) },
      h('div.wr-main', h('span.wr-word', wordText(x)), h('span.wr-tr', x.meanings[0]?.tr || '')),
      h('div.wr-side', h('span.chip.bad', `${r.wrong} yanlış`), h('span.chip.ok', `${r.correct} doğru`)))))
      : h('p.muted', 'Henüz Quiz’de yanlış yapılan kelime yok.'));
}
const tile = (v, label) => h('div.stat', h('strong', String(v)), h('span', label));
