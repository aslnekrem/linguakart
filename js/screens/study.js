// Kart çalış — full screen flash cards. Prev / Flip / Next at the bottom, swipe, keyboard.
import { h, icon, todayKey, toast } from '../ui.js';
import { state, cardsOfList } from '../state.js';
import { back, go } from '../main.js';
import { cardView, flipCard } from '../cardview.js';
import { recordStudy } from '../db.js';
import { cardMenu } from './words.js';
import { stop as stopSpeech, speak } from '../speech.js';
import { settings } from '../settings.js';
import { displayWord } from '../model.js';
import { logActivity } from './stats.js';

const positions = new Map(); // src -> index, so leaving to edit a card and coming back continues

export function buildDeck(src) {
  const today = todayKey();
  const rank = c => { const r = state.reviews.get(c.id); return r && r.due <= today ? 0 : !r ? 1 : 2; };
  const byRank = cards => [...cards].sort((a, b) => rank(a) - rank(b) || b.createdAt - a.createdAt);
  if (src.startsWith('card:')) { const c = state.byId.get(src.slice(5)); return c ? [c] : []; }
  if (src.startsWith('ids:')) return src.slice(4).split(',').map(id => state.byId.get(id)).filter(Boolean); // 2.24: today's new cards (Bugünkü çalışma)
  if (src.startsWith('list:')) { const l = state.lists.find(x => x.id === src.slice(5)); return l ? byRank(cardsOfList(l)) : []; }
  const active = state.cards.filter(c => !c.learned);
  if (src === 'due') return active.filter(c => { const r = state.reviews.get(c.id); return r && r.due <= today; });
  if (src === 'new') return active.filter(c => !state.reviews.get(c.id)).sort((a, b) => b.createdAt - a.createdAt);
  return byRank(active.length ? active : state.cards);
}
const srcLabel = src => src.startsWith('list:') ? (state.lists.find(l => l.id === src.slice(5))?.name || 'Liste') : src.startsWith('ids:') ? 'Bugünün yeni kartları'
  : { all: 'Tüm kartlar', due: 'Tekrar zamanı gelenler', new: 'Yeni kartlar' }[src] || 'Kart';

export function render(ctx) {
  const src = ctx.query.src || 'all';
  const fallback = src.startsWith('list:') ? '#/liste/' + src.slice(5) : src.startsWith('card:') ? '#/kelime/' + src.slice(5) : '#/kartlar';
  let deck = buildDeck(src);
  let i = Math.min(positions.get(src) || 0, Math.max(0, deck.length - 1));
  let flipped = false;
  const close = () => back(fallback);
  if (!deck.length) {
    return h('section.study.fs', h('div.fs-top', h('button.icon-btn#study-close', { type: 'button', 'aria-label': 'Kapat', onclick: close }, icon('close'))),
      h('div.empty', h('h2', 'Çalışılacak kart yok'), h('p', src === 'due' ? 'Bugün tekrar zamanı gelen kart kalmadı.' : 'Bu bölümde kart yok.'), h('button.btn.primary', { type: 'button', onclick: close }, 'Geri dön')));
  }
  logActivity('study');
  const progress = h('span.progress-text#study-progress');
  const bar = h('div.progress', h('i'));
  const stage = h('div.study-stage#study-stage');
  const prevBtn = h('button.btn.ghost#study-prev', { type: 'button', onclick: () => move(-1) }, '‹ Önceki');
  const flipBtn = h('button.btn.primary#study-flip', { type: 'button', onclick: () => flip() }, icon('flip'), 'Çevir');
  const nextBtn = h('button.btn.ghost#study-next', { type: 'button', onclick: () => move(1) }, 'Sonraki ›');
  const menuBtn = h('button.icon-btn#study-menu', { type: 'button', 'aria-label': 'Kart işlemleri', onclick: () => cardMenu(deck[i], { inStudy: true, onDeleted: () => { deck = buildDeck(src); if (!deck.length) close(); else { i = Math.min(i, deck.length - 1); draw(); } } }) }, icon('more'));
  let done = false;

  function draw(direction = 0) {
    stopSpeech();
    if (done) return;
    const card = state.byId.get(deck[i].id) || deck[i]; deck[i] = card;
    recordStudy(card.lang, todayKey(), card.id).catch(() => toast('Günlük hedef kaydedilemedi.', 'error'));
    const view = cardView(card, { flipped });
    stage.replaceChildren(view);
    stage.scrollTop = 0;
    if (direction) view.animate?.([{ opacity: 0.4, transform: `translateX(${direction * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
    progress.textContent = `${i + 1} / ${deck.length}`;
    bar.firstChild.style.width = ((i + 1) / deck.length * 100) + '%';
    prevBtn.disabled = i === 0;
    nextBtn.textContent = i === deck.length - 1 ? 'Bitir ›' : 'Sonraki ›';
    flipBtn.setAttribute('aria-pressed', String(flipped));
    positions.set(src, i);
    if (settings().autoSpeak) speak(displayWord(card), card.lang);
  }
  function flip() { flipped = !flipped; const v = stage.firstElementChild; if (v) flipCard(v, flipped); flipBtn.setAttribute('aria-pressed', String(flipped)); }
  function move(d) {
    if (done) return;
    if (d > 0 && i === deck.length - 1) return finish();
    const n = i + d; if (n < 0 || n >= deck.length) return;
    i = n; flipped = false; draw(d);
  }
  // 2.24: the Quiz takes the place of this screen, so closing the Quiz goes back to where the cards were opened (Bugün,
  // the list), not to the first card again. Bugünkü çalışma passes its new cards: quiz=ids:… (the Quiz on them at once).
  function quizHref() {
    const q = ctx.query.quiz;
    if (q && q.startsWith('ids:')) return `#/quiz-oyna?pool=${encodeURIComponent(q)}&n=${q.slice(4).split(',').length}&from=new&ad=yeni`;
    return src.startsWith('list:') ? `#/quiz?pool=${src}` : '#/quiz';
  }
  function finish() {
    done = true; positions.delete(src);
    stage.replaceChildren(h('div.empty.finish#study-done', h('h2', 'Tebrikler!'), h('p', `${deck.length} kartın hepsine baktın.`),
      state.cards.length >= 4 ? h('button.btn.primary#study-quiz', { type: 'button', onclick: () => go(quizHref(), { replace: true }) }, icon('quiz'), 'Şimdi Quiz yap') : h('a.btn.primary', { href: '#/ekle' }, 'Kelime ekle'),
      h('button.btn.ghost', { type: 'button', onclick: () => { done = false; controls.hidden = false; i = 0; flipped = false; draw(); } }, 'Baştan çalış'),
      h('button.btn.ghost', { type: 'button', onclick: close }, 'Kapat')));
    controls.hidden = true; progress.textContent = '';
  }
  // swipe on the card (horizontal only; vertical scroll stays native)
  let sx = 0, sy = 0, tracking = false;
  stage.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (!tracking) return; tracking = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.6 * Math.abs(dy)) move(dx < 0 ? 1 : -1);
  }, { passive: true });
  const onKey = e => {
    if (e.target.closest?.('input,textarea,select,summary,button') || document.body.classList.contains('has-sheet')) return;
    if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1);
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } else if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey); ctx.onLeave(() => document.removeEventListener('keydown', onKey));
  ctx.onChange(what => { if (what === 'cards' && !done) { deck = deck.map(c => state.byId.get(c.id)).filter(Boolean); if (!deck.length) close(); else { i = Math.min(i, deck.length - 1); draw(); } } });
  const controls = h('div.fs-bottom.controls3', prevBtn, flipBtn, nextBtn);
  draw();
  return h('section.study.fs',
    h('div.fs-top', h('button.icon-btn#study-close', { type: 'button', 'aria-label': 'Kapat', onclick: close }, icon('close')),
      h('div.fs-title', h('span', srcLabel(src)), progress), menuBtn),
    bar, stage, controls);
}
