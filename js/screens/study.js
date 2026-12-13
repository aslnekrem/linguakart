// Kart çalış — full screen flash cards. 2.25 (the user's wish, like the word apps): one card at a time; tap it to turn
// it over; slide it right = "Biliyorum", left = "Bilmiyorum" (or the two buttons; keyboard → / ←, space turns).
// Every answer goes into the review schedule like a Quiz answer (srs.applyAnswer, via 'card'). The cards not known come
// back at the end of the round ("Bilmediklerini tekrar et") until every card is known. "Geri al" takes back the last
// answer (also its record). Before 2.25: ‹ Önceki / Çevir / Sonraki ›, and looking at a card changed no schedule.
import { h, icon, todayKey, toast, doneFlash } from '../ui.js';
import { state, cardsOfList, setReview, createList, saveList } from '../state.js';
import { back, go } from '../main.js';
import { cardView, flipCard } from '../cardview.js';
import { recordStudy } from '../db.js';
import { cardMenu } from './words.js';
import { stop as stopSpeech, speak } from '../speech.js';
import { settings } from '../settings.js';
import { displayWord } from '../model.js';
import { logActivity } from './stats.js';
import { applyAnswer, stageOf } from '../srs.js';
import { dueCards } from '../plan.js';

// one session per deck and day: leaving to edit a card (or closing) and coming back goes on where it was
const sessions = new Map();
const HINT_KEY = 'lk2.swipeHint';
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 2.28 (the user's wish): a second of confetti when a round ends; nothing with "Hareketi azalt" (reduced motion).
 *  The layer starts below the top bar (iOS tints the status bar from fixed things at the top) and takes no touches. */
export function confetti(n = 36) {
  if (still() || typeof document === 'undefined' || !document.body.animate) return null;
  document.getElementById('confetti')?.remove();
  const box = h('div.confetti#confetti', { 'aria-hidden': 'true' });
  document.body.append(box);
  const W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight;
  const colors = ['#6366f1', '#f59e0b', '#ef4444', '#10b981', '#3b82f6', '#ec4899', '#14b8a6'];
  for (let i = 0; i < n; i++) {
    const p = h('i', { class: i % 3 ? '' : 'round', style: { background: colors[i % colors.length], left: W / 2 + 'px', top: H * 0.28 + 'px' } });
    box.append(p);
    const a = -Math.PI / 2 + (Math.random() * 2 - 1) * Math.PI * 0.42, v = 0.45 + Math.random() * 0.55;
    const dx = Math.cos(a) * W * 0.55 * v, up = Math.sin(a) * H * 0.24 * v, fall = H * (0.3 + Math.random() * 0.35);
    const spin = (Math.random() * 2 - 1) * 720;
    p.animate([
      { transform: 'translate(0, 0) rotate(0deg) scale(.5)', opacity: 1 },
      { transform: `translate(${dx * 0.75}px, ${up}px) rotate(${spin * 0.4}deg) scale(1)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${dx * 0.95}px, ${up + fall * 0.8}px) rotate(${spin * 0.85}deg) scale(.95)`, opacity: 1, offset: 0.78 },
      { transform: `translate(${dx}px, ${up + fall}px) rotate(${spin}deg) scale(.9)`, opacity: 0 },
    ], { duration: 1000 + Math.random() * 300, delay: Math.random() * 120, easing: 'cubic-bezier(.2, .65, .35, 1)', fill: 'both' });
  }
  setTimeout(() => box.remove(), 1600);
  return box;
}

export function buildDeck(src) {
  const today = todayKey();
  const rank = c => { const r = state.reviews.get(c.id); return r && r.due <= today ? 0 : !r ? 1 : 2; };
  const byRank = cards => [...cards].sort((a, b) => rank(a) - rank(b) || b.createdAt - a.createdAt);
  if (src.startsWith('card:')) { const c = state.byId.get(src.slice(5)); return c ? [c] : []; }
  if (src.startsWith('ids:')) return src.slice(4).split(',').map(id => state.byId.get(id)).filter(Boolean); // 2.24: today's new cards (Bugünkü çalışma)
  // 2.26 (the user: "listede … bütün listeyi, kartlar karışık gelsin"): a list comes shuffled, all of its cards
  if (src.startsWith('list:')) { const l = state.lists.find(x => x.id === src.slice(5)); return l ? shuffle(cardsOfList(l)) : []; }
  const active = state.cards.filter(c => !c.learned);
  if (src === 'due') return dueCards({ cards: state.cards, reviews: state.reviews, today }); // 2.25: as Bugün's review step
  if (src === 'new') return active.filter(c => !state.reviews.get(c.id)).sort((a, b) => b.createdAt - a.createdAt);
  return byRank(active.length ? active : state.cards);
}
export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// 2.27 (the user: "yap bakalım"): the cards not known at the end of a round go into ONE list with a tap — "Zor
// kelimeler" — and that list's play button (Listeler) then shows only them. The list is marked (hard: true), so a new
// name keeps it; a list the person made with that name is taken over.
export const HARD_NAME = 'Zor kelimeler';
export const hardList = () => state.lists.find(l => l.hard) || state.lists.find(l => l.name.toLocaleLowerCase('tr') === HARD_NAME.toLocaleLowerCase('tr')) || null;
/** Puts the cards into the "Zor kelimeler" list (made when missing). Returns {list, added}. */
export async function saveHard(ids) {
  const list = hardList() || await createList(HARD_NAME);
  const fresh = [...new Set(ids)].filter(id => !list.cardIds.includes(id) && state.byId.has(id));
  const saved = { ...list, hard: true, cardIds: [...list.cardIds, ...fresh] };
  await saveList(saved);
  return { list: saved, added: fresh.length };
}

const srcLabel = src => src.startsWith('list:') ? (state.lists.find(l => l.id === src.slice(5))?.name || 'Liste') : src.startsWith('ids:') ? 'Bugünün yeni kartları'
  : { all: 'Tüm kartlar', due: 'Tekrar zamanı gelenler', new: 'Yeni kartlar' }[src] || 'Kart';

const newSession = deck => ({ day: todayKey(), size: deck.length, queue: deck.map(c => c.id), pos: 0, round: 1, yes: 0, no: [], undo: [] });
const snapshot = S => ({ queue: [...S.queue], pos: S.pos, round: S.round, yes: S.yes, no: [...S.no] });

export function render(ctx) {
  const src = ctx.query.src || 'all';
  const fallback = src.startsWith('list:') ? '#/liste/' + src.slice(5) : src.startsWith('card:') ? '#/kelime/' + src.slice(5) : '#/kartlar';
  const key = state.lang + '|' + src + '|' + (ctx.query.quiz || '');
  const close = () => back(fallback);
  let S = sessions.get(key);
  if (S && S.day === todayKey()) prune(); else S = null;
  if (!S || !S.queue.length) { const deck = buildDeck(src); S = deck.length ? newSession(deck) : null; }
  if (!S) {
    sessions.delete(key);
    return h('section.study.fs', h('div.fs-top', h('button.icon-btn#study-close', { type: 'button', 'aria-label': 'Kapat', onclick: close }, icon('close'))),
      h('div.empty', h('h2', 'Çalışılacak kart yok'), h('p', src === 'due' ? 'Bugün tekrar zamanı gelen kart kalmadı.' : 'Bu bölümde kart yok.'), h('button.btn.primary', { type: 'button', onclick: close }, 'Geri dön')));
  }
  sessions.set(key, S);
  logActivity('study');

  const progress = h('span.progress-text#study-progress');
  const bar = h('div.progress', h('i'));
  const stage = h('div.study-stage#study-stage');
  const noBtn = h('button.btn.no#study-no', { type: 'button', onclick: () => answer(false) }, 'Bilmiyorum');
  const flipBtn = h('button.btn.ghost#study-flip', { type: 'button', 'aria-pressed': 'false', onclick: () => flip() }, icon('flip'), h('span', 'Çevir'));
  const yesBtn = h('button.btn.yes#study-yes', { type: 'button', onclick: () => answer(true) }, 'Biliyorum');
  const undoBtn = h('button.icon-btn#study-undo', { type: 'button', 'aria-label': 'Son cevabı geri al', title: 'Geri al', onclick: () => undo() }, icon('undo'));
  const menuBtn = h('button.icon-btn#study-menu', { type: 'button', 'aria-label': 'Kart işlemleri', onclick: () => { const c = cur(); if (c) cardMenu(c, { inStudy: true, onDeleted: () => { prune(); draw(); } }); } }, icon('more'));
  const noCount = h('b'), yesCount = h('b'), hint = h('span.tally-hint#study-hint');
  const tally = h('div.tally#study-tally', h('span.t-no', { 'aria-label': 'Bilmiyorum sayısı' }, noCount), hint, h('span.t-yes', { 'aria-label': 'Biliyorum sayısı' }, yesCount));
  const controls = h('div.fs-bottom.controls3.answer', noBtn, flipBtn, yesBtn);
  let wrap = null, flipped = false, busy = false;

  /** Cards deleted (or no longer there) meanwhile leave the session. */
  function prune() {
    const gone = id => !state.byId.has(id);
    const before = S.queue.slice(0, S.pos).filter(gone).length;
    S.queue = S.queue.filter(id => !gone(id)); S.no = S.no.filter(id => !gone(id)); S.pos = Math.max(0, S.pos - before);
    S.undo = S.undo.filter(u => !gone(u.id));
  }
  const cur = () => (S.pos < S.queue.length ? state.byId.get(S.queue[S.pos]) : null);
  const hintCount = () => { try { return Number(localStorage.getItem(HINT_KEY)) || 0; } catch (_) { return 9; } };
  const hintUsed = () => { try { localStorage.setItem(HINT_KEY, String(hintCount() + 1)); } catch (_) {} };

  function paintTally() {
    noCount.textContent = String(S.no.length); yesCount.textContent = String(S.yes);
    hint.textContent = hintCount() < 3 ? 'Biliyorsan sağa, bilmiyorsan sola kaydır' : S.round > 1 ? `${S.round}. tur: bilmediklerin` : '';
  }
  function draw(enter = 0) {
    stopSpeech();
    undoBtn.disabled = !S.undo.length;
    if (S.pos >= S.queue.length) return roundEnd(enter);
    const card = cur();
    if (!card) { prune(); return draw(enter); } // deleted meanwhile (also a card an undo went back to)
    controls.hidden = false; tally.hidden = false; menuBtn.disabled = false;
    recordStudy(card.lang, todayKey(), card.id).catch(() => toast('Günlük hedef kaydedilemedi.', 'error'));
    flipped = false; flipBtn.setAttribute('aria-pressed', 'false');
    const view = cardView(card, { stage: stageOf(state.reviews.get(card.id)) });
    wrap = h('div.swipe-card', view, h('span.swipe-tag.yes', { 'aria-hidden': 'true' }, 'Biliyorum'), h('span.swipe-tag.no', { 'aria-hidden': 'true' }, 'Bilmiyorum'));
    // a slide may start on a "Dinle" button of an example (right side of the card): after a slide no button fires
    wrap.addEventListener('click', e => { if (dragged) { dragged = false; e.stopPropagation(); e.preventDefault(); } }, true);
    wrap.addEventListener('click', e => { if (!e.target.closest('button, a')) flip(); });
    // 2.28 (the user's wish): a deck. The cards still to come in this round peek out above this one (two at most)
    const after = S.queue.length - S.pos - 1;
    stage.replaceChildren(h('div.deck#study-deck', { class: after >= 2 ? 'd2' : after === 1 ? 'd1' : '' }, wrap)); stage.scrollTop = 0;
    if (enter && wrap.animate && !still()) wrap.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'ease-out' });
    progress.textContent = `${S.pos + 1} / ${S.queue.length}`;
    bar.firstChild.style.width = (S.pos / S.queue.length * 100) + '%';
    paintTally();
    if (settings().autoSpeak) speak(displayWord(card), card.lang);
  }
  function flip() {
    if (!wrap || busy) return;
    flipped = !flipped; flipCard(wrap.firstElementChild, flipped); flipBtn.setAttribute('aria-pressed', String(flipped));
  }

  function answer(knows, from = 0) {
    const card = cur();
    if (busy || !card) return;
    busy = true;
    const old = state.reviews.get(card.id) || null;
    S.undo.push({ id: card.id, old, snap: snapshot(S) });
    if (S.undo.length > 200) S.undo.shift();
    setReview(card.id, applyAnswer(old, card.id, state.lang, knows, new Date(), 'card')).catch(e => toast('Cevap kaydedilemedi: ' + e.message, 'error'));
    if (knows) S.yes++; else S.no.push(card.id);
    S.pos++;
    fly(knows ? 1 : -1, from).then(() => { busy = false; draw(1); });
  }
  function undo() {
    if (busy || !S.undo.length) return;
    const u = S.undo.pop();
    setReview(u.id, u.old).catch(e => toast('Geri alınamadı: ' + e.message, 'error'));
    Object.assign(S, u.snap); prune();
    draw(1);
  }
  function nextRound() {
    S.queue = S.no; S.no = []; S.yes = 0; S.pos = 0; S.round++;
    draw(1);
  }
  function restart() {
    const deck = buildDeck(src);
    if (!deck.length) return close();
    S = newSession(deck); sessions.set(key, S); draw(1);
  }

  // the card follows the finger; far enough (or a quick flick) and it flies off to that side
  const tags = () => (wrap ? [wrap.querySelector('.swipe-tag.yes'), wrap.querySelector('.swipe-tag.no')] : []);
  function paint(dx) {
    if (!wrap) return;
    wrap.style.transform = dx ? `translateX(${dx}px) rotate(${dx / 22}deg)` : '';
    const [yes, no] = tags();
    if (yes) { yes.style.opacity = String(Math.min(1, Math.max(0, dx) / 90)); no.style.opacity = String(Math.min(1, Math.max(0, -dx) / 90)); }
  }
  function settle(dx) {
    const el = wrap;
    paint(0);
    if (el?.animate && dx && !still()) el.animate([{ transform: `translateX(${dx}px) rotate(${dx / 22}deg)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
  }
  function fly(dir, from) {
    const el = wrap;
    if (!el) return Promise.resolve();
    const [yes, no] = tags();
    (dir > 0 ? yes : no).style.opacity = '1';
    el.style.transform = '';
    if (!el.animate || still()) return Promise.resolve();
    const w = (stage.clientWidth || 400) * 1.15;
    const a = el.animate([{ transform: `translateX(${from}px) rotate(${from / 22}deg)`, opacity: 1 }, { transform: `translateX(${dir * w}px) rotate(${dir * 16}deg)`, opacity: 0.2 }],
      { duration: from ? 190 : 240, easing: 'ease-in', fill: 'forwards' });
    return a.finished.catch(() => {});
  }
  let drag = null, dragged = false;
  stage.addEventListener('pointerdown', e => {
    dragged = false;
    if (busy || !wrap || (e.pointerType === 'mouse' && e.button !== 0) || !wrap.contains(e.target) || e.target.closest('input, textarea, select')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false, lx: e.clientX, lt: e.timeStamp, v: 0 };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
      if (Math.abs(dy) >= Math.abs(dx)) { drag = null; return; } // up or down: the card scrolls
      drag.on = dragged = true; wrap.classList.add('dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    }
    const dt = e.timeStamp - drag.lt;
    if (dt > 0) drag.v = (e.clientX - drag.lx) / dt;
    drag.lx = e.clientX; drag.lt = e.timeStamp; drag.dx = dx;
    paint(dx);
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.on) return;
    wrap?.classList.remove('dragging');
    const far = Math.abs(d.dx) > Math.min(110, stage.clientWidth * 0.28);
    const flick = Math.abs(d.dx) > 40 && Math.abs(d.v) > 0.45 && Math.sign(d.v) === Math.sign(d.dx);
    if (e.type === 'pointerup' && (far || flick)) { hintUsed(); answer(d.dx > 0, d.dx); } else settle(d.dx);
  };
  stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release);

  // 2.24: the Quiz takes the place of this screen, so closing the Quiz goes back to where the cards were opened (Bugün,
  // the list), not to the first card again. Bugünkü çalışma passes its new cards: quiz=ids:… (the Quiz on them at once).
  function quizHref() {
    const q = ctx.query.quiz;
    if (q && q.startsWith('ids:')) return `#/quiz-oyna?pool=${encodeURIComponent(q)}&n=${q.slice(4).split(',').length}&from=new&ad=yeni`;
    return src.startsWith('list:') ? `#/quiz?pool=${src}` : '#/quiz';
  }
  function roundEnd(celebrate = 0) {
    wrap = null; controls.hidden = true; tally.hidden = true; menuBtn.disabled = true;
    if (celebrate) confetti(S.no.length ? 28 : 48); // only right after the last answer, not when the screen is opened again
    progress.textContent = ''; bar.firstChild.style.width = '100%';
    const quiz = primary => h(primary ? 'button.btn.primary#study-quiz' : 'button.btn.ghost#study-quiz', { type: 'button', onclick: () => go(quizHref(), { replace: true }) }, icon('quiz'), 'Şimdi Quiz yap');
    const left = S.no.length;
    const onHard = src === 'list:' + (hardList()?.id || '-');
    const saveBtn = left && !onHard ? h('button.btn.ghost#study-save-hard', { type: 'button', onclick: async () => {
      saveBtn.disabled = true;
      try {
        const { list, added } = await saveHard(S.no);
        doneFlash(saveBtn, `“${list.name}” listesinde`, { stay: true });
        toast(added ? `${added} kelime “${list.name}” listesine eklendi. Listeler’de oynat düğmesiyle yalnız onları çalışabilirsin.` : `Bu kelimeler zaten “${list.name}” listesinde.`, 'ok', 6000);
      } catch (e) { saveBtn.disabled = false; toast('Listeye eklenemedi: ' + e.message, 'error'); }
    } }, icon('list'), `Zor kelimeler listesine kaydet (${left})`) : null;
    if (left) {
      stage.replaceChildren(h('div.empty.finish#study-round',
        h('h2', S.round === 1 ? 'Tur bitti' : `${S.round}. tur bitti`),
        h('div.round-score', h('span.t-no', h('b', String(left)), 'bilmiyorum'), h('span.t-yes', h('b', String(S.yes)), 'biliyorum')),
        h('button.btn.primary#study-again', { type: 'button', onclick: nextRound }, icon('repeat'), `Bilmediklerini tekrar et (${left})`),
        saveBtn,
        state.cards.length >= 4 ? quiz(false) : null,
        h('button.btn.ghost', { type: 'button', onclick: close }, 'Kapat')));
    } else {
      stage.replaceChildren(h('div.empty.finish#study-done',
        h('h2', 'Tebrikler!'), h('p', S.size === 1 ? 'Kart tamam.' : `${S.size} kartın hepsi tamam.`),
        h('p.muted', 'Cevapların tekrar takvimine yazıldı.'),
        state.cards.length >= 4 ? quiz(true) : h('a.btn.primary', { href: '#/ekle' }, 'Kelime ekle'),
        h('button.btn.ghost#study-restart', { type: 'button', onclick: restart }, 'Baştan çalış'),
        h('button.btn.ghost', { type: 'button', onclick: close }, 'Kapat')));
    }
  }

  const onKey = e => {
    if (e.target.closest?.('input,textarea,select,summary') || document.body.classList.contains('has-sheet')) return;
    const onButton = !!e.target.closest?.('button,a');
    if (e.key === 'ArrowRight') answer(true); else if (e.key === 'ArrowLeft') answer(false);
    else if ((e.key === ' ' || e.key === 'Enter') && !onButton) { e.preventDefault(); flip(); }
    else if (e.key === 'Backspace' || (e.key === 'z' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); undo(); }
    else if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  ctx.onLeave(() => { document.removeEventListener('keydown', onKey); if (S.pos >= S.queue.length && !S.no.length) sessions.delete(key); });
  ctx.onChange(what => { if (what === 'cards') { prune(); if (!S.queue.length) close(); else if (S.pos < S.queue.length) draw(); } });
  draw();
  return h('section.study.fs',
    h('div.fs-top', h('button.icon-btn#study-close', { type: 'button', 'aria-label': 'Kapat', onclick: close }, icon('close')),
      h('div.fs-title', h('span', srcLabel(src)), progress), undoBtn, menuBtn),
    bar, stage, tally, controls);
}
