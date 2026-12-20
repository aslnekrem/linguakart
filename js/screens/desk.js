import { h, icon, shuffle, fill, sheet, uid, todayKey, toast } from '../ui.js';
import { header, back, go } from '../main.js';
import { state, saveReviews } from '../state.js';
import { cardWithToggle } from '../cardview.js';
import { speak } from '../speech.js';
import { scenes, labelOf, pictureFor, readyCard } from '../desk.js';
import { fromExternal } from '../model.js';
import { cardFinder } from '../quickadd.js';
import { startJob } from '../addjob.js';
import { poolCards } from './quiz.js';
import { applyAnswer } from '../srs.js';
import { logActivity } from './stats.js';

export function renderDesk(ctx) {
  const lang = state.lang, pool = ctx.query.pool || 'all';
  const scene = scenes.find(s => s.id === ctx.query.scene) || scenes.find(s => s.id === 'desk');
  const desk = scene.items;
  const label = item => labelOf(item, lang);
  const own = new Map();
  for (const card of pool === 'all' ? [] : poolCards(pool)) {
    const item = pictureFor(card);
    if (desk.includes(item)) own.set(item, card);
  }
  const items = pool === 'all' ? desk : [...own.keys()];
  const screen = h('section.screen.desk');
  const title = right => header(scene.title, { backTo: '#/quiz', right });
  if (!items.length) {
    return h('section.screen.desk', title(), h('div.empty', h('h2', 'Bu grupta bu sahneye uygun kelime yok.'),
      h('button.btn.primary', { type: 'button', onclick: () => go('#/resimli-oyun?scene=' + scene.id, { replace: true }) }, '10 hazır kelimeyle oyna')));
  }
  let drag, timer;
  function cancelDrag() {
    drag?.chip.classList.remove('moving');
    drag?.ghost?.remove();
    drag = null;
  }
  ctx.onLeave(() => { cancelDrag(); clearTimeout(timer); });
  function play(round) {
    if (round === items && pool === 'all') {
      own.clear();
      for (const card of state.cards) {
        const item = pictureFor(card);
        if (desk.includes(item)) own.set(item, card);
      }
    }
    const placed = new Set(), mistakes = new Set();
    const count = h('strong.desk-count', '0 / ' + round.length);
    const progress = h('div.desk-progress', h('i'));
    const feedback = h('span.desk-hint', { role: 'status' });
    const board = h('div.desk-board', h('img', { src: scene.image, alt: scene.title,
      draggable: 'false', onerror: () => {
        if (screen.contains(board)) fill(screen, title(), h('p.muted', 'Resim yüklenemedi.'),
          h('button.btn.primary', { type: 'button', onclick: () => play(round) }, 'Yeniden dene'));
      } }));
    const tray = h('div.desk-tray');
    const chips = new Map(), targets = new Map();
    let selected;
    function select(item) {
      selected = item;
      for (const [key, chip] of chips) chip.setAttribute('aria-pressed', String(key === item));
      feedback.classList.remove('miss');
      feedback.textContent = item ? label(item) : '';
    }
    function place(item, target) {
      if (!item || placed.has(item) || !target) return;
      const chip = chips.get(item);
      select(null);
      if (item !== target) {
        mistakes.add(item);
        feedback.textContent = 'Tekrar dene · ' + label(item);
        feedback.classList.add('miss');
        chip.classList.remove('shake');
        void chip.offsetWidth;
        chip.classList.add('shake');
        return;
      }
      placed.add(item);
      chip.disabled = true;
      chip.replaceChildren(icon('check'), h('span', item.tr));
      const spot = targets.get(item);
      spot.classList.add('placed');
      spot.setAttribute('aria-label', label(item));
      const [x, y, w, height] = item.box;
      const [cx, cy, maxWidth = 32] = item.tag || [Math.max(14, Math.min(86, x + w / 2)), y + height / 2];
      board.append(h('span.scene-tag', { 'aria-hidden': 'true',
        style: { left: cx + '%', top: cy + '%', maxWidth: maxWidth + '%' } }, label(item)));
      count.textContent = placed.size + ' / ' + round.length;
      progress.firstChild.style.width = (100 * placed.size / round.length) + '%';
      feedback.textContent = label(item) + ' · ' + item.tr;
      speak(label(item), lang);
      if (placed.size === round.length) {
        const saved = saveRound(round, mistakes).catch(() => false);
        timer = setTimeout(() => results(round, mistakes, saved), 850);
      }
    }
    for (const [index, item] of desk.entries()) {
      const [x, y, w, height] = item.box;
      const spot = h('button.desk-spot', { type: 'button', dataset: { object: item.id },
        'aria-label': 'Nesne ' + (index + 1) + ', ' + item.tr,
        style: { left: x + '%', top: y + '%', width: w + '%', height: height + '%' },
        onclick: () => {
          if (selected) place(selected, item);
          else if (placed.has(item)) speak(label(item), lang);
        } });
      // Some diagonal objects extend past their main target. Keep the extra hit area inside the same button.
      for (const [left, top, width, hgt] of item.extensions || []) {
        spot.append(h('span.hit-extension', { style: { left: 100 * (left - x) / w + '%', top: 100 * (top - y) / height + '%',
          width: 100 * width / w + '%', height: 100 * hgt / height + '%' } }));
      }
      board.append(spot);
      targets.set(item, spot);
    }
    function targetAt(e) {
      const element = document.elementFromPoint(e.clientX, e.clientY)?.closest('.desk-spot');
      return element && desk.find(item => targets.get(item) === element);
    }
    for (const item of shuffle(round)) {
      let blockClick = false;
      const chip = h('button.desk-chip', { type: 'button', dataset: { word: item.id }, 'aria-pressed': 'false',
        onclick: e => {
          if (blockClick && e.detail) return;
          select(selected === item ? null : item);
        },
        onpointerdown: e => {
          if (drag || !e.isPrimary || e.button !== 0) return;
          blockClick = false;
          chip.setPointerCapture(e.pointerId);
          drag = { id: e.pointerId, chip, x: e.clientX, y: e.clientY };
        },
        onpointermove: e => {
          if (drag?.id !== e.pointerId) return;
          if (!drag.ghost) {
            if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
            blockClick = true;
            select(item);
            drag.ghost = h('div.desk-ghost', { 'aria-hidden': 'true' }, label(item));
            screen.append(drag.ghost);
            chip.classList.add('moving');
          }
          drag.ghost.style.left = Math.max(75, Math.min(innerWidth - 75, e.clientX)) + 'px';
          drag.ghost.style.top = Math.max(47, e.clientY) + 'px';
        },
        onpointerup: e => {
          if (drag?.id !== e.pointerId) return;
          const moved = !!drag.ghost;
          cancelDrag();
          if (!moved) return;
          const target = targetAt(e);
          if (target) place(item, target);
          else select(null);
        },
        onlostpointercapture: e => { if (drag?.id === e.pointerId) cancelDrag(); },
      }, label(item));
      chips.set(item, chip);
      tray.append(chip);
    }
    const art = h('div.desk-art', { style: { '--art': 'url(' + scene.image + ')' } }, board, tray);
    fill(screen, title(count), progress, art, feedback);
    if (screen.isConnected) window.scrollTo(0, 0);
  }

  // A collection-free demo must not create cards or review history. A retry is practice only.
  async function saveRound(round, mistakes) {
    const cards = round.filter(item => own.has(item) && state.byId.has(own.get(item).id));
    if (round !== items || !cards.length) return 0;
    const at = new Date();
    const records = cards.map(item => {
      const { id } = own.get(item);
      return applyAnswer(state.reviews.get(id), id, lang, !mistakes.has(item), at);
    });
    const wrongIds = cards.filter(item => mistakes.has(item)).map(item => own.get(item).id);
    await saveReviews(records, { id: uid('q-'), lang, at: at.toISOString(), day: todayKey(at),
      total: cards.length, correct: cards.length - wrongIds.length, dir: 'to-tr', types: 'picture', pool, wrongIds });
    logActivity('quiz');
    return cards.length;
  }

  function results(round, mistakes, saved) {
    const status = h('p.hint', { 'aria-live': 'polite' });
    saved.then(n => { status.textContent = n === false ? 'Tekrar sonucu kaydedilemedi.' : n ? n + ' kartın tekrar takvimi güncellendi.' : ''; });
    const missing = () => {
      const find = cardFinder();
      return round.filter(item => !find(label(item)));
    };
    const available = missing().length;
    const add = h('button.btn.ghost.full#desk-add', { type: 'button', onclick: async () => {
      add.disabled = true;
      try {
        const words = missing();
        if (words.length) await startJob(words.map(item => ({ w: label(item) })));
        add.replaceWith(h('a.btn.ghost.full', { href: '#/kelimeler' }, 'Kelimelerime git'));
      } catch (e) { add.disabled = false; toast(e.message, 'error'); }
    } }, available + ' hazır kartı ekle');
    fill(screen, title(), h('div.desk-result#desk-result',
      h('strong', (round.length - mistakes.size) + ' / ' + round.length),
      h('p', mistakes.size ? 'İlk denemede doğru' : 'Hepsini ilk denemede buldun!'), status),
      h('button.btn.primary.full#desk-again', { type: 'button', onclick: () => play(mistakes.size ? [...mistakes] : items) },
        icon('repeat'), mistakes.size ? 'Yanlışları tekrar et' : 'Tekrar oyna'),
      available ? add : null,
      h('div.desk-answers', round.map(item => h('button', { type: 'button', class: mistakes.has(item) ? 'miss' : '',
        onclick: () => {
          const card = own.get(item) || fromExternal(readyCard(lang, label(item)), lang).card;
          sheet(cardWithToggle(card), { title: label(item), wide: true });
        } }, icon(mistakes.has(item) ? 'repeat' : 'check'), h('strong', label(item)), h('span', item.tr)))),
      h('button.btn.ghost.full', { type: 'button', onclick: () => back('#/quiz') }, 'Bitir'));
    window.scrollTo(0, 0);
  }
  play(items);
  return screen;
}
