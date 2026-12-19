// Kelimeler: searchable alphabetical archive, card detail, card edit.
import { h, icon, toast, sheet, menu, confirmBox, todayKey, selection, selectionBar, fill, doneFlash } from '../ui.js';
import { state, deleteCard, deleteCards, setLearned, updateCard, listsOf, setCardLists, createList, saveList } from '../state.js';
import { header, back, go } from '../main.js';
import { LANGS, LEVELS, EXAMPLE_LEVELS, displayWord, fromExternal, cardSearch } from '../model.js';
import { currentJob } from '../addjob.js';
import { cardWithToggle, LABELS, stageMark, wordText, toneClass } from '../cardview.js';
import { stageOf, STAGE_NAME } from '../srs.js';

// Keep the three usual filters in place. A group opened from Bugün or Ekle can be dismissed beside the count.
const FILTERS = [['due', 'Tekrar zamanı'], ['new', 'Sorulmamış'], ['learned', 'Öğrenilen']];
const views = new Map();

function wordView(ctx) {
  const { durum, yeni, eklenen, tumu } = ctx.query;
  let group = 'all';
  if (eklenen) group = 'batch';
  else if (yeni) group = 'recent';
  else if (durum === 'learned' || durum === 'new') group = durum;
  else if (Object.hasOwn(STAGE_NAME, durum)) group = 'st:' + durum;
  const key = state.lang + ':' + (tumu ? 'archive' : group);
  const saved = views.get(key);
  if (saved && saved.job === eklenen && (ctx.restoring || (group === 'all' && !tumu))) return saved;
  // Keep the set when returning from a card. Never substitute a later job or the last three days.
  const job = eklenen && currentJob();
  const ids = job && String(job.startedAt) === eklenen ? new Set(job.saved) : null;
  const view = { job: eklenen, ids, filter: eklenen && !ids ? 'all' : group, search: '' };
  views.set(key, view);
  return view;
}

export function segmented(active) {
  return h('div.segmented', { role: 'tablist' },
    h('a', { href: '#/kelimeler', class: active === 'words' ? 'on' : '', role: 'tab', 'aria-selected': String(active === 'words') }, 'Kelimeler'),
    h('a', { href: '#/listeler', class: active === 'lists' ? 'on' : '', role: 'tab', 'aria-selected': String(active === 'lists') }, 'Listeler'));
}

/** 2.22.6: a word added in the last 3 days gets a small dot next to it (the user: "kelimenin yanında ufak bir işaret";
 *  the same 3 days as the "Son eklenenler" filter). `newCount` writes "· ● 3 son eklenen" after a count. */
export const isRecent = c => Date.now() - (c.createdAt || 0) < 3 * 864e5;
export const newDot = () => h('span.new-dot', { role: 'img', 'aria-label': 'son 3 günde eklendi', title: 'Son 3 günde eklendi' });
export const newCount = cards => { const n = cards.filter(isRecent).length; return n ? [' · ', newDot(), `${n} son eklenen`] : null; }; // the dot's margin is the space
/** The right side of a word row (Kelimeler, a list): 2.25 how well the word sits (three bars), or ✓ when marked learned; the level. */
export const rowSide = c => h('div.wr-side', c.learned ? h('span.chip.ok', '✓') : stageMark(stageOf(state.reviews.get(c.id))), c.level ? h('span.chip', c.level) : null);

function matches(card, f, today, ids) {
  const r = state.reviews.get(card.id);
  if (f === 'due') return !card.learned && r && r.due <= today;
  if (f === 'new') return !card.learned && !r;
  if (f === 'learned') return card.learned;
  if (f === 'batch') return ids.has(card.id);
  if (f === 'recent') return isRecent(card);
  if (f.startsWith('st:')) return !card.learned && stageOf(r) === f.slice(3); // 2.25: from Bugün's "Kelimelerin"
  return true;
}
const firstMeaning = c => c.meanings.map(m => m.tr).filter(Boolean).slice(0, 2).join('; ');

export function renderList(ctx) {
  const view = wordView(ctx);
  const L = LANGS[state.lang];
  const search = h('input.input.search#words-search', { type: 'search', placeholder: `${L.name} veya Türkçe ara`, value: view.search, 'aria-label': 'Kelime ara', autocapitalize: 'off', autocomplete: 'off' });
  const chip = ([k, label], removable = false) => h('button.fchip', { type: 'button', dataset: { f: k },
    'aria-label': removable ? label + ' filtresini kaldır' : label,
    onclick: () => { view.filter = view.filter === k ? 'all' : k; draw(); } }, label, removable ? icon('close') : null);
  const filters = FILTERS.map(pair => chip(pair));
  const listEl = h('div.word-list#words-list');
  const countEl = h('p.muted.count#words-count', { role: 'status' });
  const summary = h('div.word-summary', countEl);
  const filterBar = h('div#words-filters', h('div.filter-chips', filters), summary);
  const tip = h('p.hint.center.sel-tip', 'İpucu: bir kelimeye basılı tutarak da seçebilirsin (toplu silme, listeye ekleme).');
  const bar = h('div.action-bar#words-actions', { hidden: true });
  const tools = h('div.sticky-tools', h('div.word-search', icon('search'), search), filterBar);
  const selectBtn = h('button.btn.small.ghost#words-select', { type: 'button', onclick: () => (sel.on ? sel.stop() : sel.start()) }, 'Seç');
  let rows = [];
  const screen = h('section.screen.words');
  const sel = selection(listEl, '.word-row[data-id]', drawBar);

  // 2.24: A–Z strip on the right edge (the user's wish): only the letters that have words; tap one, or slide the finger
  // over the strip like in the iPhone's Contacts. The letter shows large in the middle while the finger is on it.
  const az = h('nav.az#words-az', { hidden: true, 'aria-label': 'Harfe git' });
  const bubble = h('div.az-bubble', { 'aria-hidden': 'true' });
  let heads = [], lit = null, fade = 0;
  function drawAz() {
    const show = heads.length >= 6 && !tools.hidden;
    az.hidden = !show; screen.classList.toggle('has-az', show);
    az.replaceChildren(...(show ? [h('div.az-in', heads.map(el => h('b', { role: 'button', 'aria-label': el.textContent + ' harfine git', dataset: { l: el.textContent } }, el.textContent)))] : []));
    azSoon();
  }
  // the strip starts where the list starts (not over the search box and the filters) and stays under them when scrolled
  let azRaf = 0;
  const azPlace = () => { azRaf = 0; if (!az.hidden) az.style.top = Math.round(Math.max(listEl.getBoundingClientRect().top, tools.getBoundingClientRect().bottom) + 4) + 'px'; };
  const azSoon = () => { if (!azRaf) azRaf = requestAnimationFrame(azPlace); };
  window.addEventListener('scroll', azSoon, { passive: true }); window.addEventListener('resize', azSoon);
  screen.addEventListener('animationend', azSoon); // the screen slides in 10 px: measure again when it stands still
  ctx.onLeave(() => { window.removeEventListener('scroll', azSoon); window.removeEventListener('resize', azSoon); });
  function letterAt(y) {
    const all = [...az.querySelectorAll('b')];
    for (const b of all) { const r = b.getBoundingClientRect(); if (y < r.bottom) return b; }
    return all[all.length - 1];
  }
  function jump(b) {
    const head = b && heads.find(x => x.textContent === b.dataset.l);
    if (!head) return;
    lit?.classList.remove('on'); lit = b; b.classList.add('on');
    bubble.textContent = b.dataset.l; bubble.classList.add('show'); clearTimeout(fade);
    const place = () => window.scrollTo(0, Math.max(0, head.getBoundingClientRect().top + window.scrollY - tools.offsetHeight));
    place(); requestAnimationFrame(() => { place(); requestAnimationFrame(place); }); // rows far away are drawn only when seen
  }
  const release = () => { fade = setTimeout(() => { bubble.classList.remove('show'); lit?.classList.remove('on'); lit = null; }, 450); };
  az.addEventListener('pointerdown', e => { e.preventDefault(); az.setPointerCapture?.(e.pointerId); jump(letterAt(e.clientY)); });
  az.addEventListener('pointermove', e => { if (az.hasPointerCapture?.(e.pointerId)) { const b = letterAt(e.clientY); if (b !== lit) jump(b); } });
  az.addEventListener('pointerup', release); az.addEventListener('pointercancel', release);
  az.addEventListener('click', e => { const b = e.target.closest('b'); if (b && e.detail === 0) { jump(b); release(); } }); // keyboard / screen reader

  function drawBar() {
    selectBtn.textContent = sel.on ? 'Vazgeç' : 'Seç';
    selectBtn.hidden = !state.cards.length; tools.hidden = !state.cards.length;
    bar.hidden = !sel.on; screen.classList.toggle('has-bar', sel.on);
    if (!sel.on) return;
    const ids = () => [...sel.ids].filter(id => state.byId.has(id)), n = sel.ids.size;
    bar.replaceChildren(...selectionBar(sel, { noun: 'kart', allIds: () => rows.map(r => r.id), actions: [
      { id: 'words-sel-list', icon: 'list', label: 'Listeye ekle', onclick: () => bulkList(ids(), () => sel.stop()) },
      { id: 'words-sel-learned', icon: 'check', label: ids().every(id => state.byId.get(id)?.learned) && n ? 'Öğrenilmedi' : 'Öğrenildi', onclick: async () => {
        const list = ids(), on = !list.every(id => state.byId.get(id)?.learned);
        for (const id of list) await setLearned(id, on);
        toast(on ? `${list.length} kart öğrenildi olarak işaretlendi.` : `${list.length} kartın işareti kaldırıldı.`); sel.stop();
      } },
      { id: 'words-sel-delete', icon: 'trash', label: 'Sil', danger: true, onclick: async () => {
        const list = ids();
        if (!await confirmBox(`${list.length} kart kalıcı olarak silinsin mi? Listelerden ve tekrar geçmişinden de çıkar. Geri alınamaz.`, { ok: `${list.length} kartı sil`, danger: true, title: 'Kartları sil' })) return;
        await deleteCards(list); toast(`${list.length} kart silindi.`); sel.stop();
      } },
    ] }));
  }

  function draw() {
    const q = search.value.trim(), today = todayKey(), f = view.filter;
    const label = f === 'recent' ? 'Son eklenenler' : f === 'batch' ? 'Son eklediklerin' : f.startsWith('st:') ? STAGE_NAME[f.slice(3)] : '';
    const extra = label ? chip([f, label], true) : null;
    summary.querySelector('.fchip')?.remove();
    if (extra) summary.prepend(extra);
    for (const btn of extra ? [...filters, extra] : filters) {
      const active = btn.dataset.f === f;
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    const found = q ? state.cards.filter(cardSearch(q, { definitions: true })) : state.cards;
    rows = f === 'all' ? found : found.filter(c => matches(c, f, today, view.ids));
    fill(countEl, `${rows.length} kelime` + (rows.length !== state.cards.length ? ` (toplam ${state.cards.length})` : ''), label || q ? null : newCount(rows));
    tip.hidden = rows.length < 2 || !!q;
    let letter = '';
    const frag = [];
    heads = [];
    for (const c of rows) {
      // 2.24: by the base letter, as in a dictionary (German Ä, Ö, Ü under A, O, U: before, "Ärger" opened its own Ä
      // between two A groups, because the list is sorted that way)
      const ch = (c.word[0] || '#').toLocaleUpperCase(state.lang).normalize('NFD')[0], first = /\p{L}/u.test(ch) ? ch : '#';
      if (first !== letter && !q) { letter = first; const head = h('h3.letter', letter); heads.push(head); frag.push(head); }
      frag.push(h('a.word-row', { href: '#/kelime/' + c.id, class: toneClass(c), dataset: { id: c.id } },
        h('div.wr-main', h('span.wr-word', wordText(c), isRecent(c) ? newDot() : null), h('span.wr-tr', firstMeaning(c))),
        rowSide(c)));
    }
    if (!rows.length) {
      if (!state.cards.length) frag.push(h('div.empty', h('p', 'Henüz kelime yok.'), h('a.btn.primary', { href: '#/ekle' }, 'Kelime ekle')));
      else if (found.length) frag.push(h('div.quick-add', h('p', q ? 'Bu filtrede eşleşme yok.' : 'Bu filtreye uyan kelime yok.'),
        h('button.btn.primary#words-unfilter', { type: 'button', onclick: () => { view.filter = 'all'; draw(); } },
          q ? `${found.length} sonucu göster` : 'Filtreyi kaldır')));
      else frag.push(h('div.quick-add#words-quick-add', h('p', 'Kartlarında eşleşme bulunamadı.'),
        q.length <= 60 ? h('a.btn.primary', { href: '#/ekle?kelime=' + encodeURIComponent(q) }, icon('plus'), `“${q}” kelimesini ekle`) : null));
    }
    listEl.replaceChildren(...frag);
    drawAz();
    for (const id of [...sel.ids]) if (!state.byId.has(id)) sel.ids.delete(id);
    sel.paint(); drawBar();
  }
  search.addEventListener('input', () => { view.search = search.value; draw(); });
  ctx.onChange(what => { if (what !== 'lang') draw(); });
  draw();
  screen.append(...[ // filter: append(null) writes "null" (seen with a single card)
    header('Kelimeler', { right: selectBtn }),
    segmented('words'),
    tools,
    listEl,
    tip,
    bar, az, bubble].filter(Boolean));
  return screen;
}

function bulkList(ids, done) {
  const lists = state.lists;
  let choice = lists[0]?.id || '__new';
  sheet(close => {
    const sel = h('select.input', { onchange: e => { choice = e.target.value; nameIn.hidden = choice !== '__new'; } },
      lists.map(l => h('option', { value: l.id }, l.name)), h('option', { value: '__new' }, '+ Yeni liste'));
    const nameIn = h('input.input', { placeholder: 'Yeni listenin adı', hidden: choice !== '__new' });
    return h('div', h('p', `${ids.length} kart seçilen listeye eklenecek. Kartlar arşivde kalır.`), sel, nameIn,
      h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
        h('button.btn.primary', { type: 'button', onclick: async e => {
          const btn = e.currentTarget; // null after an await
          try {
            const list = choice === '__new' ? await createList(nameIn.value) : state.lists.find(l => l.id === choice);
            await saveList({ ...list, cardIds: [...new Set([...list.cardIds, ...ids])] });
            await doneFlash(btn, 'Eklendi');
            close(); toast(`${ids.length} kart “${list.name}” listesine eklendi.`); done();
          } catch (e) { toast(e.message, 'error'); }
        } }, 'Kaydet')));
  }, { title: 'Listeye ekle' });
}

/** Lists of one card, saved only on "Kaydet". */
export function cardListsSheet(card) {
  const chosen = new Set(listsOf(card.id).map(l => l.id));
  sheet(close => {
    const box = h('div.check-list');
    const draw = () => box.replaceChildren(...(state.lists.length ? state.lists.map(l => h('label.check',
      h('input', { type: 'checkbox', checked: chosen.has(l.id), onchange: e => e.target.checked ? chosen.add(l.id) : chosen.delete(l.id) }),
      h('span', l.name), h('small.muted', String(l.cardIds.length)))) : [h('p.muted', 'Henüz listen yok.')]));
    draw();
    const nameIn = h('input.input', { placeholder: 'Yeni liste adı' });
    return h('div', box,
      h('div.row', nameIn, h('button.btn.ghost', { type: 'button', onclick: async () => {
        try { const l = await createList(nameIn.value); chosen.add(l.id); nameIn.value = ''; draw(); } catch (e) { toast(e.message, 'error'); }
      } }, 'Oluştur')),
      h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
        h('button.btn.primary', { type: 'button', onclick: async e => { const btn = e.currentTarget; await setCardLists(card.id, [...chosen]); await doneFlash(btn, 'Kaydedildi'); close(); toast('Listeler kaydedildi.'); } }, 'Kaydet')));
  }, { title: `“${displayWord(card)}” listeleri` });
}

/** The ⋯ menu of a card (2.19: "Bu kartı çalış" and the lists live here, the card screen stays clean). */
export function cardMenu(card, { onDeleted, inStudy = false } = {}) {
  menu([
    inStudy ? null : { label: 'Bu kartı çalış', icon: 'book', onclick: () => go('#/calis?src=card:' + card.id) },
    { label: 'Düzenle', icon: 'edit', onclick: () => go('#/duzenle/' + card.id) },
    { label: 'Listelere ekle / çıkar', icon: 'list', onclick: () => cardListsSheet(card) },
    { label: card.learned ? 'Öğrenildi işaretini kaldır' : 'Öğrenildi olarak işaretle', icon: 'check', onclick: async () => { await setLearned(card.id, !card.learned); toast(card.learned ? 'İşaret kaldırıldı.' : 'Öğrenildi olarak işaretlendi.'); } },
    { label: 'Kartı sil', icon: 'trash', danger: true, onclick: async () => {
      if (!await confirmBox(`“${displayWord(card)}” kartı kalıcı olarak silinsin mi? Listelerden ve tekrar geçmişinden de çıkar.`, { ok: 'Sil', danger: true })) return;
      await deleteCard(card.id); toast('Kart silindi.'); onDeleted ? onDeleted() : go('#/kelimeler', { replace: true });
    } },
  ], displayWord(card));
}

export function renderDetail(ctx) {
  const card = state.byId.get(ctx.params.id);
  if (!card) return h('section.screen', header('Kart bulunamadı', { backTo: '#/kelimeler' }), h('div.empty', h('p', 'Bu kart silinmiş ya da diğer dile ait.')));
  ctx.onChange(what => { if (what === 'cards' || what === 'lists') ctx.rerender(); });
  // 2.19: only the card (the word is already big on it); study, lists, edit and delete are in the ⋯ menu.
  // 2.22: ‹ and ⋯ inside the card's top row, no header row above it (the user's wish: more room)
  const r = state.reviews.get(card.id);
  return h('section.screen.detail',
    cardWithToggle(card, {
      lead: h('button.icon-btn#detail-back', { type: 'button', 'aria-label': 'Geri', onclick: () => back('#/kelimeler') }, icon('back')),
      trail: h('button.icon-btn#detail-menu', { type: 'button', 'aria-label': `“${displayWord(card)}” kartının işlemleri`, onclick: () => cardMenu(card) }, icon('more')),
      stage: card.learned ? null : stageOf(r),
    }),
    card.learned ? null : h('p.next-review#detail-next', nextReviewText(r)));
}
/** 2.25: when the word comes again (under the card on the word screen). */
function nextReviewText(r) {
  if (!r) return 'Henüz hiç cevaplanmadı: Bugünkü çalışmada yeni kart olarak gelir.';
  const today = todayKey(), days = Math.round((Date.parse(r.due) - Date.parse(today)) / 864e5);
  const date = new Date(r.due + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  return days <= 0 ? 'Tekrar günü geldi.' : `Sonraki tekrar: ${date} (${days === 1 ? 'yarın' : days + ' gün sonra'}).`;
}

// ---------- Edit ----------
const GRAMMAR_FIELDS = {
  en: [['past', 'Past simple'], ['pastParticiple', 'Past participle'], ['thirdPerson', '3. tekil'], ['gerund', '-ing'], ['plural', 'Çoğul'], ['comparative', 'Karşılaştırma'], ['superlative', 'En üstünlük']],
  de: [['plural', 'Çoğul'], ['praesens', 'Präsens (er/sie/es)'], ['praeteritum', 'Präteritum'], ['perfekt', 'Perfekt'], ['infinitive', 'Infinitiv'], ['auxiliary', 'Yardımcı fiil'], ['comparative', 'Karşılaştırma'], ['superlative', 'En üstünlük']],
};
export function renderEdit(ctx) {
  const card = state.byId.get(ctx.params.id);
  if (!card) return h('section.screen', header('Kart bulunamadı', { backTo: '#/kelimeler' }));
  const L = card.lang;
  const field = (label, input) => h('label.field', h('span', label), input);
  const word = h('input.input#ed-word', { value: card.word, maxlength: 90 });
  const article = L === 'de' ? h('select.input#ed-article', h('option', { value: '' }, '(yok)'), ['der', 'die', 'das'].map(a => h('option', { value: a, selected: card.grammar?.article === a }, a))) : null;
  const pos = h('input.input', { value: card.pos || '', maxlength: 40 });
  const level = h('select.input', h('option', { value: '' }, '—'), LEVELS.map(l => h('option', { value: l, selected: card.level === l }, l)));
  const freq = h('select.input', h('option', { value: '' }, '—'), [1, 2, 3, 4, 5].map(n => h('option', { value: n, selected: card.frequency === n }, String(n))));
  const ipa = h('input.input', { value: card.ipa || '' });
  const meanings = h('div.ed-group');
  const addMeaning = m => meanings.append(h('div.ed-row.meaning',
    h('input.input', { placeholder: LANGS[L].name + ' açıklama', value: m?.t || '', dataset: { k: 't' } }),
    h('input.input', { placeholder: 'Türkçe', value: m?.tr || '', dataset: { k: 'tr' } }),
    h('select.input.narrow', { dataset: { k: 'frequency' }, 'aria-label': 'Sıklık' }, h('option', { value: '' }, '—'), [1, 2, 3, 4, 5].map(n => h('option', { value: n, selected: m?.frequency === n }, String(n)))),
    h('button.icon-btn', { type: 'button', 'aria-label': 'Anlamı sil', onclick: e => e.currentTarget.parentElement.remove() }, icon('close'))));
  card.meanings.forEach(addMeaning);
  const examples = h('div.ed-group');
  const exs = [...card.examples]; while (exs.length < 5) exs.push({ level: EXAMPLE_LEVELS[exs.length], t: '', tr: '' });
  exs.forEach(e => examples.append(h('div.ed-row.example',
    h('input.input.narrow', { value: e.level || '', dataset: { k: 'level' }, 'aria-label': 'Seviye' }),
    h('textarea.input', { rows: 2, placeholder: LANGS[L].name + ' cümle', dataset: { k: 't' } }, e.t),
    h('textarea.input', { rows: 2, placeholder: 'Türkçe çeviri', dataset: { k: 'tr' } }, e.tr))));
  // 2.19 sections of the paper cards
  const T = LABELS[L] || LABELS.en;
  const usage = h('input.input#ed-usage', { value: card.usage || '', maxlength: 200 });
  const colloc = h('textarea.input#ed-colloc', { rows: 3, placeholder: 'Her satıra bir kalıp' }, (card.collocations || []).join('\n'));
  const synonyms = h('input.input#ed-synonyms', { value: (card.synonyms || []).join(', '), placeholder: 'Virgülle ayır' });
  const antonyms = h('input.input#ed-antonyms', { value: (card.antonyms || []).join(', '), placeholder: 'Virgülle ayır' });
  const note = h('textarea.input#ed-note', { rows: 2, maxlength: 400 }, card.note || '');
  const family = h('input.input#ed-family', { value: (card.family || []).join(', '), placeholder: 'Virgülle ayır' });
  const gInputs = GRAMMAR_FIELDS[L].map(([k, label]) => [k, h('input.input', { value: typeof card.grammar?.[k] === 'string' ? card.grammar[k] : '', 'aria-label': label })]);
  const bool = (k, label) => [k, h('select.input', h('option', { value: '' }, '—'), h('option', { value: 'true', selected: card.grammar?.[k] === true }, 'Evet'), h('option', { value: 'false', selected: card.grammar?.[k] === false }, 'Hayır'))];
  const gBools = L === 'de' ? [bool('separable'), bool('reflexive')] : [];
  const save = async () => {
    const rows = sel => [...sel.querySelectorAll('.ed-row')].map(r => Object.fromEntries([...r.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.value.trim()])));
    const grammar = { ...card.grammar };
    for (const [k, inp] of gInputs) { if (inp.value.trim()) grammar[k] = inp.value.trim(); else delete grammar[k]; }
    for (const [k, inp] of gBools) { if (inp.value) grammar[k] = inp.value === 'true'; else delete grammar[k]; }
    if (article) { if (article.value) grammar.article = article.value; else delete grammar.article; }
    const raw = { id: card.id, word: word.value, pos: pos.value, level: level.value, frequency: freq.value ? Number(freq.value) : null, ipa: ipa.value, grammar, learned: card.learned,
      meanings: rows(meanings).filter(m => m.t || m.tr).map(m => ({ [L]: m.t, tr: m.tr, frequency: m.frequency ? Number(m.frequency) : undefined })),
      examples: rows(examples).filter(e => e.t).map(e => ({ level: e.level, [L]: e.t, tr: e.tr })),
      usage: usage.value, collocations: colloc.value, synonyms: synonyms.value, antonyms: antonyms.value, note: note.value, family: family.value,
      sourceSentence: card.sourceSentence, bookSentences: card.bookSentences, seen: card.seen }; // the sentence from a story stays (it was lost on edit before 2.19)
    const r = fromExternal(raw, L);
    if (!r.card) { toast(r.errors.join(' '), 'error'); return; }
    // 2.29: back only if the person is still here after the short check mark (they may have tapped ‹ meanwhile)
    const here = location.hash;
    try { await updateCard({ ...r.card, id: card.id, createdAt: card.createdAt, gen: card.gen, edited: true }); await doneFlash(document.getElementById('ed-save'), 'Kaydedildi', { ms: 600 }); toast('Kart kaydedildi.'); if (location.hash === here) back('#/kelime/' + card.id); }
    catch (e) { toast(e.message, 'error'); }
  };
  return h('section.screen.edit',
    header('Kartı düzenle', { backTo: '#/kelime/' + card.id }),
    h('p.hint', 'Yazımı veya anlamı düzeltmek kartın listelerini ve tekrar geçmişini değiştirmez.'),
    h('div.grid2', field('Kelime', word), article ? field('Artikel', article) : field('Telaffuz (IPA)', ipa)),
    h('div.grid3', field('Tür', pos), field('Seviye', level), field('Sıklık (1–5)', freq)),
    article ? field('Telaffuz (IPA)', ipa) : null,
    h('h3', 'Anlamlar'), meanings, h('button.btn.small.ghost', { type: 'button', onclick: () => meanings.children.length < 5 ? addMeaning() : toast('En fazla 5 anlam.', 'info') }, icon('plus'), 'Anlam ekle'),
    h('h3', 'Örnek cümleler'), examples,
    field(`Kullanım (${T.usage})`, usage),
    field(`Sık kalıplar (${T.colloc})`, colloc),
    field(`Kelime ailesi (${T.family})`, family),
    h('div.grid2', field(`Eş anlamlılar (${T.synonyms})`, synonyms), field(`Zıt anlamlılar (${T.antonyms})`, antonyms)),
    field(`Not (${T.note})`, note),
    h('details.ed-grammar', h('summary', 'Çekimler ve dilbilgisi'), h('div.grid2', [...gInputs, ...gBools].map(([k, inp]) => field((GRAMMAR_FIELDS[L].find(x => x[0] === k) || [k, { separable: 'Ayrılabilir', reflexive: 'Dönüşlü' }[k]])[1], inp)))),
    h('div.row-end.sticky-actions', h('button.btn.ghost', { type: 'button', onclick: () => back('#/kelime/' + card.id) }, 'Vazgeç'), h('button.btn.primary#ed-save', { type: 'button', onclick: save }, 'Kaydet')));
}
