// Quiz: setup + play. Five question types. Results are saved ONCE, only when the quiz is finished.
import { h, icon, toast, confirmBox, todayKey, shuffle, uid, fill } from '../ui.js';
import { state, cardsOfList, saveReviews } from '../state.js';
import { header, back, go } from '../main.js';
import { LANGS, displayWord } from '../model.js';
import { recordStudy } from '../db.js';
import { applyAnswer } from '../srs.js';
import { speakButton } from '../cardview.js';
import { speak, supported as speechSupported } from '../speech.js';
import { logActivity } from './stats.js';
import { TYPES, checkTyped, clozeOf, defaultCount, stepCount } from '../quizlogic.js';
import { scenes, pictureFor } from '../desk.js';
import { pkey } from '../profiles.js';

const DIRS = { 'to-tr': 'Kelime → Türkçe', 'from-tr': 'Türkçe → Kelime', mix: 'Karışık' };
const ARTS = ['der', 'die', 'das'];
export const firstTr = c => (c.meanings.find(m => m.tr)?.tr || '').split(/[;,]/)[0].trim();
const posGroup = p => {
  p = String(p || '').toLowerCase();
  if (/phrasal|idiom|expression|ausdruck|redewendung/.test(p)) return 'phrase';
  if (/noun|nomen|substantiv/.test(p)) return 'noun';
  if (/verb/.test(p)) return 'verb';
  if (/adj/.test(p)) return 'adj';
  if (/adv/.test(p)) return 'adv';
  return p || 'other';
};

export function poolCards(pool) {
  const today = todayKey(), active = state.cards.filter(c => !c.learned);
  if (pool.startsWith('list:')) { const l = state.lists.find(x => x.id === pool.slice(5)); return l ? cardsOfList(l) : []; }
  if (pool.startsWith('ids:')) return pool.slice(4).split(',').map(id => state.byId.get(id)).filter(Boolean);
  if (pool === 'due') return active.filter(c => { const r = state.reviews.get(c.id); return r && r.due <= today; });
  if (pool === 'new') return active.filter(c => !state.reviews.get(c.id));
  if (pool === 'wrong') return active.filter(c => state.reviews.get(c.id)?.lastWrong).sort((a, b) => state.reviews.get(b.id).lastWrong.localeCompare(state.reviews.get(a.id).lastWrong));
  return active.length ? active : state.cards;
}
const poolLabel = p => p.startsWith('list:') ? 'Liste: ' + (state.lists.find(l => l.id === p.slice(5))?.name || '?') : p.startsWith('ids:') ? 'Seçili kelimeler'
  : { all: 'Tüm kelimelerim', due: 'Tekrar zamanı gelenler', new: 'Henüz sorulmayanlar', wrong: 'Daha önce yanlış yaptıklarım' }[p] || p;

const typesFor = lang => Object.keys(TYPES).filter(t => (t !== 'article' || lang === 'de') && (t !== 'listen' || speechSupported()));

// 2.23: the choices of "Testi özelleştir" are kept for each group, so each list has its own number of questions
// (before, the big button always said "5 soruyla başla" whatever was chosen below it — the user's report).
const qkey = () => pkey('lk2.quiz.' + state.lang);
const savedQuiz = () => { try { return JSON.parse(localStorage.getItem(qkey()) || '{}') || {}; } catch (_) { return {}; } };
function saveQuiz(pool, s) {
  const all = savedQuiz();
  all._last = { dir: s.dir, types: s.types }; // a group never customised starts with the last kinds of questions
  if (!pool.startsWith('ids:')) all[pool] = s;
  try { localStorage.setItem(qkey(), JSON.stringify(all)); } catch (_) {}
}

function games(pool = 'all') {
  const matches = pool === 'all' ? null : new Set(poolCards(pool).map(pictureFor).filter(Boolean));
  const links = scenes.map(scene => {
    const n = matches ? scene.items.filter(item => matches.has(item)).length : scene.items.length;
    if (!n) return null;
    return h('a.scene-link', { id: scene.id === 'desk' ? 'quiz-picture' : 'quiz-' + scene.id,
      href: '#/resimli-oyun?scene=' + scene.id + '&pool=' + encodeURIComponent(pool) },
      h('img', { src: scene.image, alt: '' }), h('strong', scene.title), h('small', n + ' kelime'));
  }).filter(Boolean);
  return h('section.quiz-games', h('h2', 'Resimli Oyun'),
    links.length ? h('div.scene-links', links) : h('p.muted', 'Bu grupta resimli kelime yok.'));
}

export function renderSetup(ctx) {
  const count = state.cards.length;
  if (count < 4) return h('section.screen.quiz-setup', header('Quiz', { backTo: '#/kartlar' }),
    h('div.practice-intro', icon('quiz'), h('h2', count ? `${count} kartın hazır` : 'İlk kelimeni ekle'),
      h('p.muted', count ? 'Dört kartın olduğunda test de çözebilirsin.' : 'Eklediğin kelimelerle burada test çözebilirsin.'),
      h('a.btn.primary.big.full', { href: count ? '#/calis?src=all' : '#/ekle' }, count ? 'Kartları çalış' : 'Kelime ekle')), games(ctx.query.pool));
  const pools = ['all', 'due', 'new', 'wrong', ...state.lists.map(l => 'list:' + l.id)];
  const pool = ctx.query.pool && (pools.includes(ctx.query.pool) || ctx.query.pool.startsWith('ids:')) ? ctx.query.pool : 'all';
  if (pool.startsWith('ids:') && !pools.includes(pool)) pools.unshift(pool);
  const available = typesFor(state.lang);
  const saved = savedQuiz(), mine = saved[pool] || {}, last = saved._last || {};
  let dir = DIRS[mine.dir] ? mine.dir : DIRS[last.dir] ? last.dir : 'mix';
  let types = new Set((mine.types || last.types || available).filter(t => available.includes(t)));
  if (!types.size) types = new Set(available);
  // nSet: the person chose the number; otherwise it follows the size of the group (a list that grows gets more questions)
  let nSet = Number.isInteger(mine.n) && mine.n > 0, n = nSet ? mine.n : 0;
  const askable = () => poolCards(pool).filter(c => firstTr(c) && fitsOf(c, [...types]).length).length;
  const qCount = () => { const k = askable(); return Math.min(k, nSet ? n : defaultCount(pool, k)); };
  const remember = () => saveQuiz(pool, { dir, types: [...types], ...(nSet ? { n } : {}) });
  const start = () => { remember(); go(`#/quiz-oyna?pool=${encodeURIComponent(pool)}&dir=${dir}&n=${qCount()}&types=${[...types].join(',')}`); };
  // the button at the top and the one under the settings are the same button: they always show the same number
  const quickBtn = h('button.btn.primary.big.full#quiz-quick', { type: 'button', onclick: start });
  const startBtn = h('button.btn.primary.big.full#quiz-start', { type: 'button', onclick: start });
  const summary = h('p.muted#quiz-summary');
  const setN = v => { n = v; nSet = true; remember(); refresh(); };
  const value = h('strong#quiz-count-value');
  const minus = h('button.step#quiz-count-minus', { type: 'button', 'aria-label': 'Daha az soru', onclick: () => setN(stepCount(qCount(), -1, askable())) }, '−');
  const plus = h('button.step#quiz-count-plus', { type: 'button', 'aria-label': 'Daha çok soru', onclick: () => setN(stepCount(qCount(), 1, askable())) }, '+');
  const allBtn = h('button.link.small#quiz-count-all', { type: 'button', onclick: () => setN(askable()) });
  const countNote = h('p.hint#quiz-avail');
  const seg = (items, cur, set, id) => h('div.segmented.wrap', { id }, items.map(([v, label]) => h('button', { type: 'button', class: v === cur() ? 'on' : '', 'aria-pressed': String(v === cur()), onclick: e => { set(v); [...e.currentTarget.parentElement.children].forEach(b => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); remember(); refresh(); } }, label)));
  // The group applies to both modes. Keep question settings open only if they were already open.
  const poolSel = h('select.input#quiz-pool', { 'aria-label': 'Kelime grubu', onchange: e => go('#/quiz?pool=' + encodeURIComponent(e.target.value) + (custom.open ? '&ozel=1' : ''), { replace: true }) }, pools.map(p => h('option', { value: p, selected: p === pool }, poolLabel(p))));
  const dirField = h('div.field#quiz-dir-field', h('span', 'Seçmeli soruların yönü'), seg(Object.entries(DIRS), () => dir, v => dir = v, 'quiz-dir'));
  const typeGrid = h('div.type-grid#quiz-types', available.map(t => {
    const box = h('input', { type: 'checkbox', checked: types.has(t), value: t, onchange: e => {
      if (e.target.checked) types.add(t); else if (types.size > 1) types.delete(t); else { e.target.checked = true; toast('En az bir soru türü seçili olmalı.', 'info'); }
      remember(); refresh();
    } });
    return h('label', box, h('span', TYPES[t][0], h('small', TYPES[t][1])));
  }));
  function refresh() {
    const k = askable(), q = qCount();
    summary.textContent = k ? `${k} kelimeden ${q} soru` : 'Bu grupta seçili soru türlerine uygun kart yok.';
    for (const b of [quickBtn, startBtn]) { b.textContent = k ? `${q} soruyla başla` : 'Başla'; b.disabled = !k; }
    value.textContent = String(q);
    minus.disabled = q <= 1; plus.disabled = q >= k;
    allBtn.textContent = `Hepsini sor (${k})`; allBtn.hidden = q >= k;
    countNote.textContent = !k ? '' : nSet ? (pool.startsWith('ids:') ? '' : 'Bu sayı bu grup için hatırlanır.')
      : pool.startsWith('list:') ? 'Kendiliğinden listenin yaklaşık beşte biri (en az 5). Değiştirirsen bu liste için hatırlanır.' : '';
    dirField.hidden = !types.has('choice');
  }
  refresh();
  const custom = h('details.quiz-custom', { open: !!ctx.query.ozel || (!askable() && poolCards(pool).length > 0) }, h('summary', 'Soru sayısı ve türleri'), h('div.quiz-fields',
    h('div.field.quiz-count-field', h('div.opt-row.count-row#quiz-count', h('span.opt-label', 'Soru sayısı'), h('span.stepper', minus, value, plus)), allBtn),
    h('div.field', h('span', 'Soru türleri (karışık sorulur)'), typeGrid),
    dirField,
    countNote, startBtn));
  return h('section.screen.quiz-setup', header('Quiz', { backTo: '#/kartlar' }), poolSel,
    h('section.practice-intro.quiz-classic', h('h2#quiz-title', 'Kelime testi'), summary, quickBtn, custom),
    games(pool));
}

/** Question types (of the chosen ones) a card can be asked with. */
export const fitsOf = (card, types) => types.filter(t => t === 'choice' || t === 'type' || (t === 'listen' && speechSupported())
  || (t === 'article' && card.lang === 'de' && ARTS.includes(card.grammar?.article))
  || (t === 'cloze' && !!clozeOf(card)));

/** Builds questions. Distractors: real cards, same part of speech first; never invented.
 *  Cards that fit none of the chosen types (e.g. no article when only "Artikel" is chosen) are left out. */
export function buildQuestions(cards, dir, count, types = ['choice']) {
  const all = state.cards.filter(c => firstTr(c));
  const allowed = types.filter(t => TYPES[t]);
  // 2.19: cards whose day has come first, then never asked ones, then the rest (random within each group)
  const today = todayKey(), rank = c => { const r = state.reviews.get(c.id); return !r ? 1 : r.due <= today ? 0 : 2; };
  const picked = shuffle(shuffle(cards.filter(c => firstTr(c) && fitsOf(c, allowed).length)).sort((a, b) => rank(a) - rank(b)).slice(0, count));
  const distract = (card, answerOf, k = 3) => {
    const correct = answerOf(card), seen = new Set([correct.toLocaleLowerCase()]), out = [];
    const others = all.filter(c => c.id !== card.id);
    for (const c of [...shuffle(others.filter(c => posGroup(c.pos) === posGroup(card.pos))), ...shuffle(others.filter(c => c.level === card.level)), ...shuffle(others)]) {
      if (out.length === k) break;
      const a = answerOf(c), key = a.toLocaleLowerCase();
      if (!a || seen.has(key)) continue; seen.add(key); out.push(a);
    }
    return out;
  };
  let lastType = null;
  return picked.map(card => {
    const fits = fitsOf(card, allowed);
    const pool = fits.length > 1 ? fits.filter(t => t !== lastType) : fits;
    let type = pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'choice';
    let q = null;
    if (type === 'cloze') {
      const cz = clozeOf(card), opts = distract(card, c => c.word);
      if (cz && opts.length >= 2) q = { type, card, cloze: cz, correct: card.word, options: shuffle([card.word, ...opts]) };
      else type = 'choice';
    }
    if (type === 'article') q = { type, card, correct: card.grammar.article, options: ARTS, prompt: card.word };
    if (type === 'type') q = { type, card, prompt: firstTr(card), correct: displayWord(card) };
    if (type === 'listen') {
      const opts = distract(card, firstTr);
      if (opts.length >= 2) q = { type, card, correct: firstTr(card), options: shuffle([firstTr(card), ...opts]) }; else type = 'choice';
    }
    if (!q) {
      const d = dir === 'mix' ? (Math.random() < 0.5 ? 'to-tr' : 'from-tr') : dir;
      const answerOf = c => (d === 'to-tr' ? firstTr(c) : displayWord(c));
      q = { type: 'choice', dir: d, card, prompt: d === 'to-tr' ? displayWord(card) : firstTr(card), correct: answerOf(card), options: shuffle([answerOf(card), ...distract(card, answerOf)]) };
    }
    lastType = q.type;
    return q;
  }).filter(q => !q.options || q.options.length >= 2);
}

export function renderPlay(ctx) {
  const pool = ctx.query.pool || 'all', dir = DIRS[ctx.query.dir] ? ctx.query.dir : 'mix', n = Math.max(1, Math.min(500, parseInt(ctx.query.n, 10) || 10));
  const home = ctx.query.from || pool; // "Yeni Quiz" returns to this group (2.23: before, always to "Tüm kelimelerim")
  // 2.24: the cards of "Bugünkü çalışma" come as ids: — their own name instead of "Seçili kelimeler"
  const title = { tekrar: 'Tekrar zamanı gelenler', yeni: 'Bugünün yeni kartları' }[ctx.query.ad] || poolLabel(pool);
  const types = (ctx.query.types ? ctx.query.types.split(',') : typesFor(state.lang)).filter(t => typesFor(state.lang).includes(t));
  const typesParam = (types.length ? types : ['choice']).join(',');
  const L = LANGS[state.lang];
  const questions = state.cards.length >= 4 ? buildQuestions(poolCards(pool), dir, n, types.length ? types : ['choice']) : [];
  const leave = () => back('#/quiz?pool=' + encodeURIComponent(home));
  if (!questions.length) {
    return h('section.quiz.fs', h('div.fs-top', h('button.icon-btn#quiz-close', { type: 'button', 'aria-label': 'Kapat', onclick: leave }, icon('close'))),
      h('div.empty', h('h2', 'Soru hazırlanamadı'), h('p', state.cards.length < 4 ? 'Quiz için en az 4 kartın olmalı.' : `“${poolLabel(pool)}” grubunda soru sorulacak kart yok.`),
        h('a.btn.primary', { href: '#/quiz?pool=' + encodeURIComponent(home) }, 'Quiz ayarları')));
  }
  const answers = []; // {card, correct, given}
  let qi = 0, answered = false, saved = false, finished = false;
  const progressText = h('span.progress-text#quiz-progress');
  const bar = h('div.progress', h('i'));
  const body = h('div.quiz-body#quiz-body');
  const nextBtn = h('button.btn.primary.big#quiz-next', { type: 'button', hidden: true, onclick: () => next() }, 'Sonraki ›');
  const bottom = h('div.fs-bottom', nextBtn);
  const closeBtn = h('button.icon-btn#quiz-close', { type: 'button', 'aria-label': 'Quizi kapat', onclick: async () => {
    if (!finished && answers.length && !await confirmBox('Quiz yarıda bırakılsın mı? Bu oturumun sonucu kaydedilmez.', { ok: 'Bırak', cancel: 'Devam et' })) return;
    leave();
  } }, icon('close'));

  const optionButtons = (q, extraClass = '') => h('div.options#quiz-options', { class: extraClass }, q.options.map(o => h('button.option', { type: 'button', dataset: q.type === 'article' ? { art: o } : {}, onclick: e => choose(o, e.currentTarget) }, o)));
  function drawQuestion() {
    const q = questions[qi]; answered = false;
    progressText.textContent = `${qi + 1} / ${questions.length}`;
    bar.firstChild.style.width = (qi / questions.length * 100) + '%';
    nextBtn.hidden = true;
    const meta = q.card.level || q.card.pos ? h('p.muted.q-meta', [q.card.level, q.card.pos].filter(Boolean).join(' · ')) : null;
    const feedback = h('div.q-feedback#quiz-feedback', { 'aria-live': 'polite' });
    const typeChip = h('span.chip.soft.q-type#quiz-type', TYPES[q.type][0]);
    if (q.type === 'choice') {
      fill(body, typeChip, h('p.q-label', q.dir === 'to-tr' ? 'Türkçesi hangisi?' : `${L.name}si hangisi?`),
        h('div.q-prompt', h('h2#quiz-prompt', q.prompt), q.dir === 'to-tr' ? speakButton(q.prompt, state.lang, 'Kelimeyi dinle') : null), meta, optionButtons(q), feedback);
    } else if (q.type === 'listen') {
      const play = h('button.icon-btn.speak.listen-big#quiz-listen', { type: 'button', 'aria-label': 'Yeniden dinle', onclick: () => speak(displayWord(q.card), state.lang, play) }, icon('speaker'));
      fill(body, typeChip, h('p.q-label', 'Duyduğun kelimenin Türkçesi hangisi?'), play, optionButtons(q), feedback);
      setTimeout(() => speak(displayWord(q.card), state.lang, play), 150);
    } else if (q.type === 'article') {
      fill(body, typeChip, h('p.q-label', 'Artikeli hangisi?'), h('div.q-prompt', h('h2#quiz-prompt', q.prompt)), h('p.muted', firstTr(q.card)), optionButtons(q, 'art-options'), feedback);
    } else if (q.type === 'cloze') {
      fill(body, typeChip, h('p.q-label', 'Boşluğa hangi kelime gelir?'),
        h('p.cloze#quiz-prompt', q.cloze.before, h('span.blank', ' '), q.cloze.after), q.cloze.tr ? h('p.cloze-tr', q.cloze.tr) : null,
        optionButtons(q), feedback);
    } else if (q.type === 'type') {
      const input = h('input.input#quiz-input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: `${L.name} karşılığını yaz`, 'aria-label': 'Cevabın' });
      const ok = h('button.btn.primary#quiz-check', { type: 'button', onclick: () => submitTyped(input) }, 'Kontrol et');
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); answered ? next() : submitTyped(input); } });
      fill(body, typeChip, h('p.q-label', `${L.name}si nedir?`), h('div.q-prompt', h('h2#quiz-prompt', q.prompt)), meta,
        h('div.type-answer', input, ok),
        h('button.link.small#quiz-giveup', { type: 'button', onclick: () => { if (!answered) submitTyped(input, true); } }, 'Bilmiyorum, göster'), feedback);
      setTimeout(() => input.focus({ preventScroll: true }), 60);
    }
  }
  function showFeedback(ok, text, extra = null) {
    const card = questions[qi].card;
    recordStudy(card.lang, todayKey(), card.id).catch(() => toast('Günlük hedef kaydedilemedi.', 'error'));
    const ex = card.examples[0];
    fill(body.querySelector('.q-feedback'), h('p', { class: ok ? 'fb-ok' : 'fb-bad' }, text), extra,
      ex && questions[qi].type !== 'cloze' ? h('div.fb-example', h('p.t', ex.t), ex.tr ? h('p.tr', ex.tr) : null) : null);
    nextBtn.hidden = false; nextBtn.textContent = qi === questions.length - 1 ? 'Sonucu gör ›' : 'Sonraki ›';
    if (questions[qi].type !== 'type') nextBtn.focus({ preventScroll: true });
  }
  function choose(option, btn) {
    if (answered) return; answered = true;
    const q = questions[qi], ok = option === q.correct;
    answers.push({ card: q.card, correct: ok, given: option });
    for (const b of body.querySelectorAll('.option')) {
      b.disabled = true;
      if (b.textContent === q.correct) b.classList.add('right');
      else if (b === btn) b.classList.add('wrong');
    }
    if (q.type === 'cloze') body.querySelector('.blank').textContent = q.cloze.form;
    const answerText = q.type === 'listen' ? `${displayWord(q.card)} = ${q.correct}` : q.type === 'article' ? `${q.correct} ${q.card.word}` : q.correct;
    showFeedback(ok, ok ? (q.type === 'listen' || q.type === 'article' ? 'Doğru! ' + answerText : 'Doğru!') : `Doğru cevap: ${answerText}`);
  }
  function submitTyped(input, giveUp = false) {
    if (answered) return;
    const q = questions[qi], given = input.value;
    if (!giveUp && !given.trim()) { input.focus(); return; }
    answered = true;
    const verdict = giveUp ? 'wrong' : checkTyped(given, q.card, state.cards), ok = verdict === 'right' || verdict === 'near';
    answers.push({ card: q.card, correct: ok, given: given.trim() || '(boş)' });
    input.readOnly = true; input.classList.add(ok ? 'right' : 'wrong');
    body.querySelector('#quiz-check').disabled = true; body.querySelector('#quiz-giveup').hidden = true;
    const text = verdict === 'right' ? 'Doğru!' : verdict === 'near' ? 'Doğru sayıldı, küçük bir yazım farkı var.' : verdict === 'wrong-article' ? 'Kelime doğru, artikel yanlış.' : verdict === 'wrong-sich' ? 'Kelime doğru, ama dönüşlü: başına “sich” gelir.' : 'Doğru cevap:';
    showFeedback(ok, text, verdict === 'right' ? null : h('p.fb-answer', h('strong', displayWord(q.card)), ' ', speakButton(displayWord(q.card), state.lang, 'Dinle')));
    setTimeout(() => nextBtn.focus({ preventScroll: true }), 0);
  }
  function next() { if (!answered) return; if (qi === questions.length - 1) return finish(); qi++; drawQuestion(); }

  async function persist() {
    const at = new Date();
    const records = answers.map(a => applyAnswer(state.reviews.get(a.card.id), a.card.id, state.lang, a.correct, at));
    const quizRecord = { id: uid('q-'), lang: state.lang, at: at.toISOString(), day: todayKey(at), total: answers.length, correct: answers.filter(a => a.correct).length,
      dir, pool, types: typesParam, wrongIds: answers.filter(a => !a.correct).map(a => a.card.id) };
    await saveReviews(records, quizRecord);
    logActivity('quiz');
  }
  async function finish() {
    finished = true; bar.firstChild.style.width = '100%'; nextBtn.hidden = true; bottom.hidden = true;
    const right = answers.filter(a => a.correct).length, wrong = answers.filter(a => !a.correct);
    const status = h('p.save-status#quiz-save', 'Sonuç kaydediliyor…');
    const retrySave = h('button.btn.ghost', { type: 'button', hidden: true, onclick: () => trySave() }, 'Kaydetmeyi tekrar dene');
    async function trySave() {
      if (saved) return;
      retrySave.hidden = true; status.className = 'save-status'; status.textContent = 'Sonuç kaydediliyor…';
      try { await persist(); saved = true; status.textContent = 'Sonuç kaydedildi; tekrar takvimi güncellendi.'; }
      catch (e) { status.className = 'save-status bad'; status.textContent = 'Sonuç KAYDEDİLEMEDİ: ' + e.message; retrySave.hidden = false; }
    }
    const pct = Math.round(right / answers.length * 100);
    body.replaceChildren(h('div.result#quiz-result',
      h('div.score', h('strong', `${right} / ${answers.length}`), h('span', right === answers.length ? 'Hepsi doğru!' : pct >= 70 ? `Çok iyi · ${wrong.length} yanlış` : `${wrong.length} yanlış · tekrar etmeye değer`)),
      status, retrySave,
      wrong.length ? h('div.wrong-list', h('h3', 'Yanlış yaptıkların'), wrong.map(a => h('a.wrong-row', { href: '#/kelime/' + a.card.id },
        h('strong', displayWord(a.card)), h('span', firstTr(a.card)), h('small', 'Senin cevabın: ' + a.given)))) : null,
      h('div.col',
        wrong.length ? h('a.btn.primary#quiz-retry', { href: `#/quiz-oyna?pool=${encodeURIComponent('ids:' + wrong.map(a => a.card.id).join(','))}&dir=${dir}&n=${wrong.length}&types=${typesParam}&from=${encodeURIComponent(home)}` }, icon('repeat'), 'Yanlışları tekrar et') : null,
        h('a.btn.ghost#quiz-again', { href: '#/quiz?pool=' + encodeURIComponent(home) }, 'Yeni Quiz'),
        h('button.btn.ghost', { type: 'button', onclick: () => go('#/kartlar') }, 'Bugün ekranına dön'))));
    await trySave();
  }
  const onKey = e => {
    if (document.body.classList.contains('has-sheet') || e.target?.tagName === 'INPUT') return;
    const k = Number(e.key);
    if (!answered && k >= 1 && k <= 4) body.querySelectorAll('.option')[k - 1]?.click();
    else if (answered && (e.key === 'Enter' || e.key === 'ArrowRight')) next();
  };
  document.addEventListener('keydown', onKey); ctx.onLeave(() => document.removeEventListener('keydown', onKey));
  drawQuestion();
  return h('section.quiz.fs',
    h('div.fs-top', closeBtn, h('div.fs-title', h('span', title), progressText), h('span.spacer')),
    bar, body, bottom);
}
