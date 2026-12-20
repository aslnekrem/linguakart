// Listeler: personal lists linked to the same card archive.
// Removing a card from a list never deletes the card.
import { h, icon, toast, sheet, confirmBox, menu, selection, selectionBar, fill, doneFlash } from '../ui.js';
import { state, createList, saveList, deleteList, deleteLists, deleteCards, cardsOfList, pendingContext } from '../state.js';
import { header, go, switchLang } from '../main.js';
import { displayWord, cardSearch } from '../model.js';
import { parseWordInput } from '../input.js';
import * as ai from '../ai.js';
import { beginTask, onScreen } from '../tasks.js';
import { cardFinder, queueForTomorrow, aiErrorToast } from '../quickadd.js';
import { archiveEntry } from '../archive.js';
import { startJob } from '../addjob.js';
import { previewCards } from './add.js';
import { wordText, toneClass } from '../cardview.js';
import { openKeyGuide } from './keyguide.js';
import { segmented, isRecent, newDot, newCount, rowSide } from './words.js';

function nameSheet(title, initial, onSave) {
  sheet(close => {
    const input = h('input.input#list-name', { value: initial || '', maxlength: 60, placeholder: 'Ör. İş, Kurs, Seyahat', autofocus: true });
    let busy = false; // 2.29: Enter again while the button shows ✓ must not save twice
    const submit = async () => {
      if (busy) return; busy = true;
      try { await onSave(input.value); await doneFlash(input.closest('.sheet')?.querySelector('#list-name-save'), 'Kaydedildi', { ms: 600 }); close(); }
      catch (e) { busy = false; toast(e.message, 'error'); }
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
    return h('div', input, h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'), h('button.btn.primary#list-name-save', { type: 'button', onclick: submit }, 'Kaydet')));
  }, { title });
}

/** Asks how to delete lists: only the lists (default) or also the cards in them. Resolves {ok, withCards}. */
function deleteListsSheet(lists) {
  const cardIds = [...new Set(lists.flatMap(l => cardsOfList(l).map(c => c.id)))];
  return new Promise(resolve => {
    let answer = { ok: false, withCards: false };
    sheet(close => {
      const box = h('input', { type: 'checkbox', id: 'lists-del-cards' });
      return h('div.confirm',
        h('p', lists.length === 1 ? `“${lists[0].name}” listesi silinsin mi?` : `${lists.length} liste silinsin mi?`),
        cardIds.length ? h('label.check.panel', box, h('span', h('strong', `İçindeki ${cardIds.length} kartı da sil`), h('br'),
          h('small.muted', 'İşaretlemezsen kartlar Kelimeler’de kalır; yalnız listeler silinir.'))) : null,
        h('div.row-end',
          h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
          h('button.btn.danger#lists-del-ok', { type: 'button', onclick: () => { answer = { ok: true, withCards: box.checked, cardIds }; close(); } }, 'Sil')));
    }, { title: 'Listeleri sil', onClose: () => resolve(answer) });
  });
}

export function renderLists(ctx) {
  const bar = h('div.action-bar#lists-actions', { hidden: true });
  const selectBtn = state.lists.length ? h('button.btn.small.ghost#lists-select', { type: 'button', onclick: () => (sel.on ? sel.stop() : sel.start()) }, 'Seç') : null;
  const newBtn = h('button.btn.primary.full#lists-new', { type: 'button', onclick: () => nameSheet('Yeni liste', '', async n => { const l = await createList(n); toast(`“${l.name}” oluşturuldu.`); }) }, icon('plus'), 'Yeni liste');
  const play = l => h('span.list-play', { role: 'button', tabindex: 0, 'aria-label': `“${l.name}” listesini kartlarla çalış`, dataset: { play: l.id },
    onclick: e => { e.preventDefault(); e.stopPropagation(); go(`#/calis?src=list:${l.id}`); } }, icon('play'));
  const box = h('div.card-list#lists-box', state.lists.map(l => { const n = cardsOfList(l).length;
    return h('a.list-row', { href: '#/liste/' + l.id, dataset: { id: l.id } }, h('div', h('strong', l.name), h('small', `${n} kart`)), n ? play(l) : null, icon('chevron')); }));
  const screen = h('section.screen.lists',
    header('Kelimeler', { right: selectBtn }),
    segmented('lists'),
    newBtn,
    state.lists.length ? box : h('div.empty', h('p', 'Kelimelerini konuya göre gruplamak için liste oluştur. Bir kart birden fazla listede olabilir.')),
    bar);
  const sel = selection(box, '.list-row[data-id]', () => {
    if (selectBtn) selectBtn.textContent = sel.on ? 'Vazgeç' : 'Seç';
    newBtn.hidden = sel.on; bar.hidden = !sel.on; screen.classList.toggle('has-bar', sel.on);
    if (!sel.on) return;
    bar.replaceChildren(...selectionBar(sel, { noun: 'liste', allIds: () => state.lists.map(l => l.id), actions: [
      { id: 'lists-sel-delete', icon: 'trash', label: 'Sil', danger: true, onclick: async () => {
        const lists = state.lists.filter(l => sel.ids.has(l.id));
        const r = await deleteListsSheet(lists);
        if (!r.ok) return;
        sel.stop();
        if (r.withCards && r.cardIds.length) await deleteCards(r.cardIds);
        await deleteLists(lists.map(l => l.id));
        toast(r.withCards && r.cardIds.length ? `${lists.length} liste ve ${r.cardIds.length} kart silindi.` : `${lists.length} liste silindi. Kartlar Kelimeler’de duruyor.`);
      } },
    ] }));
  });
  ctx.onChange(() => { if (!sel.on) ctx.rerender(); });
  return screen;
}

// ---------- Adding words to a list ----------
// 2.22.5: a word typed in the list goes in at once when it has a card; a new word gets its card from the AI and goes in
// too. 2.23 (the user: "oluşturulan kelimelerden eklemeyi kastetmiştim … üç nokta içinde olabilir"): both ways are in
// the ⋯ menu — "Kartlarımdan ekle" (tick my cards) and "Yeni kelime ekle" (type) — and the screen keeps only the words.
// More words typed while one is being prepared wait in line. The job and the typed text live outside the screen.
const jobs = new Map(), drafts = new Map(); // list id -> { ctrl, queue, text } / typed text waiting in "Yeni kelime ekle"
let waitingForKey = '';                     // a list whose words wait for the AI connection (they go in on return)
const short = words => words.length > 3 ? `${words.slice(0, 3).join(', ')} +${words.length - 3}` : words.join(', ');
const firstMeaning = c => c.meanings.map(m => m.tr).filter(Boolean).slice(0, 2).join('; ');

function paintJob(id) {
  const out = document.getElementById('list-add-progress');
  if (!out || out.dataset.list !== id) return;
  const job = jobs.get(id);
  out.replaceChildren(...(job ? [h('span', job.text + (job.queue.length ? ` · ${job.queue.length} kelime sırada` : '')),
    h('button.btn.small.ghost#list-add-stop', { type: 'button', onclick: () => job.ctrl.abort('cancel') }, 'Durdur')] : []));
}
const putBack = (id, words) => {
  const have = drafts.get(id) || '';
  drafts.set(id, [have.trim(), ...words].filter(Boolean).join('\n'));
};

/** Typed words: cards that exist join now, new words get a card (in line behind a running one). */
async function addToThisList(id, raw) {
  const words = parseWordInput(raw, state.lang).entries.slice(0, 40);
  if (!words.length) return;
  const cardOf = cardFinder(), known = [], fresh = [];
  for (const w of words) { const c = cardOf(w); if (c) known.push(c); else fresh.push(w); }
  const list = () => state.lists.find(l => l.id === id);
  if (known.length && list()) {
    const had = new Set(list().cardIds), add = [...new Set(known.filter(c => !had.has(c.id)))];
    if (add.length) await saveList({ ...list(), cardIds: [...list().cardIds, ...add.map(c => c.id)] });
    if (!fresh.length) {
      toast(!add.length ? (known.length === 1 ? `“${displayWord(known[0])}” zaten bu listede.` : 'Bu kelimeler zaten bu listede.')
        : add.length === 1 ? `“${displayWord(add[0])}” listeye eklendi.` : `${add.length} kelime listeye eklendi.`, add.length ? 'ok' : 'info');
      return;
    }
  }
  if (!ai.hasKey()) {
    const context = pendingContext(fresh);
    const ready = fresh.filter(w => archiveEntry(state.lang, w, context[w]));
    if (ready.length) await startJob(ready.map(w => ({ w, l: id })));
    const rest = fresh.filter(w => !ready.includes(w));
    if (rest.length) { putBack(id, rest); waitingForKey = id; openKeyGuide({ back: 'liste/' + id }); }
    return;
  }
  // 2.26: the cards are made by the word job (addjob.js): it goes on when the person leaves the list, each card goes
  // into the list as soon as it is ready, and the bar above the tabs shows how far it is
  if (!ai.reviewFirst()) {
    await startJob(fresh.map(w => ({ w, l: id })));
    toast(fresh.length === 1 ? `“${fresh[0]}” hazırlanıyor; hazır olunca bu listeye girer.` : `${fresh.length} kelime hazırlanıyor; hazır oldukça bu listeye girer.`, 'info', 4500);
    return;
  }
  // "Eklemeden önce göster": the same preview as Kelime ekle, already set to this list
  let job = jobs.get(id);
  if (job) { job.queue.push(...fresh.filter(w => !job.queue.includes(w))); paintJob(id); return; }
  job = { ctrl: new AbortController(), queue: [...fresh], text: '' };
  jobs.set(id, job);
  const lang = state.lang;
  // 2.30: also in the bar above the tabs while the person is elsewhere (tasks.js); cards made then wait there
  // ("… kartı hazır · dokun") instead of a window opening on another screen
  const name = () => state.lists.find(l => l.id === id)?.name || 'Liste';
  const T = beginTask('list:' + id, { title: `“${name()}” için kartlar hazırlanıyor`, href: '#/liste/' + id, clock: false });
  try {
    while (job.queue.length) {
      const batch = job.queue.splice(0, 40), started = Date.now(), p = { model: '', waitUntil: 0 };
      const paint = () => {
        const secs = Math.round((Date.now() - started) / 1000);
        job.text = p.waitUntil > Date.now() ? `Yapay zekâ yoğun; ${Math.ceil((p.waitUntil - Date.now()) / 1000)} sn sonra yeniden deniyor… (${short(batch)})`
          : `“${short(batch)}” hazırlanıyor… ${ai.modelLabel(p.model) || ai.provider().short} · ${secs} sn`;
        paintJob(id); T.set({ sub: job.text });
      };
      const onProgress = (i, n, phase, x) => { if (phase === 'ask') p.model = x; else if (phase === 'wait') p.waitUntil = Date.now() + x * 1000; paint(); };
      const ticker = setInterval(paint, 1000); paint();
      try {
        const text = await ai.prepareCards(lang, batch, { signal: job.ctrl.signal, onProgress, context: pendingContext(batch) });
        if (state.lang === lang && onScreen('#/liste/' + id)) previewCards(text, batch, id);
        else beginTask('list-ready:' + id, { title: '', href: '#/liste/' + id }).ready({
          title: batch.length === 1 ? `“${batch[0]}” kartı hazır` : `“${name()}”: ${batch.length} kelimenin kartı hazır`,
          sub: 'Kaydetmeden önce bakmak için dokun',
          open: async () => { if (state.lang !== lang) await switchLang(lang); previewCards(text, batch, id); } });
      } catch (e) {
        const rest = [...batch, ...job.queue.splice(0)];
        if (e.code === 'quota-day') {
          await queueForTomorrow(rest, {}, id);
          toast(`Gemini’nin bugünkü ücretsiz sınırı doldu. ${short(rest)} bekleme listesine alındı; yarın uygulamayı açınca kendiliğinden hazırlanır ve bu listeye girer.`, 'info', 9000);
        } else { putBack(id, rest); if (e.code === 'cancel') toast('Durduruldu. Kelimeler “Yeni kelime ekle” kutusunda bekliyor.', 'info', 4500); else aiErrorToast(e); }
      } finally { clearInterval(ticker); }
    }
  } finally { jobs.delete(id); paintJob(id); T.end(); }
}

/** "Yeni kelime ekle": a box for several words, one per line (2.26, the user: "en azından aklıma gelen beş taneyi
 *  ekleyebilmeliyim"; before: one line). "Ekle" closes it; the words are prepared while the person goes on. */
function newWordSheet(id) {
  let input;
  sheet(close => {
    // autofocus: the sheet focuses it again a frame later (otherwise it moves the focus to × and the iPhone keyboard closes)
    input = h('textarea.input.word-input#list-add-input', { rows: 5, dataset: { list: id }, 'aria-label': 'Bu listeye kelimeler ekle', autofocus: true,
      placeholder: state.lang === 'de' ? 'Her satıra bir kelime\nder Bahnhof\nsich freuen' : 'Her satıra bir kelime\nlook forward to\nresilient',
      autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'enter' });
    input.value = drafts.get(id) || '';
    const addBtn = h('button.btn.primary#list-add-go', { type: 'button' });
    const count = () => parseWordInput(input.value, state.lang).entries.length;
    const paint = () => { const n = count(); addBtn.replaceChildren(icon('plus'), n > 1 ? `${Math.min(n, 40)} kelimeyi ekle` : 'Ekle'); };
    let sent = false;
    const submit = () => {
      const raw = input.value.trim();
      if (!raw) { input.focus(); return; }
      if (sent) return;
      sent = true; drafts.delete(id);
      // without a key the key guide opens: close first. Otherwise the work starts now (a word typed right after joins the
      // running job) and only the closing waits for the short check mark.
      if (!ai.hasKey()) { close(); addToThisList(id, raw); return; }
      addToThisList(id, raw);
      doneFlash(addBtn, 'Alındı', { ms: 450 }).then(close);
    };
    addBtn.addEventListener('click', submit);
    input.addEventListener('input', () => { drafts.set(id, input.value); paint(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); } });
    paint();
    return h('div.col', input,
      h('p.hint', 'Her satıra bir kelime (en fazla 40). Kartı olan hemen bu listeye girer; yenilerinin kartını yapay zekâ hazırlar.'),
      h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'), addBtn));
  }, { title: 'Yeni kelimeler ekle' });
  input.focus(); // in the tap itself: the iPhone keyboard opens at once
}

/** "Kartlarımdan ekle": my cards that are not in the list yet (alphabetical, with search); tick and "Ekle". */
function pickCardsSheet(id) {
  const list = () => state.lists.find(l => l.id === id);
  const have = new Set(list()?.cardIds || []), pool = state.cards.filter(c => !have.has(c.id)), chosen = new Set();
  sheet(close => {
    const search = h('input.input#list-pick-search', { type: 'search', placeholder: 'Kelime veya Türkçe ara', 'aria-label': 'Kartlarında ara', autocomplete: 'off', autocapitalize: 'off' });
    const box = h('div.check-list.pick-words#list-pick-list');
    const addBtn = h('button.btn.primary#list-pick-add', { type: 'button', onclick: async () => {
      const l = list(); if (!l || !chosen.size) return;
      const ids = [...chosen];
      await saveList({ ...l, cardIds: [...new Set([...l.cardIds, ...ids])] });
      await doneFlash(addBtn, 'Eklendi');
      close(); toast(ids.length === 1 ? `“${displayWord(state.byId.get(ids[0]))}” listeye eklendi.` : `${ids.length} kelime listeye eklendi.`);
    } });
    const paint = () => { addBtn.textContent = chosen.size ? `${chosen.size} kelimeyi ekle` : 'Ekle'; addBtn.disabled = !chosen.size; };
    const draw = () => {
      const typed = search.value.trim();
      const rows = pool.filter(cardSearch(typed));
      // A partial match in the list (Hausaufgabe) must not prevent adding a different word (Haus).
      const inList = typed && !rows.length ? cardsOfList(list()).filter(cardSearch(typed, { exactWord: true })) : [];
      fill(box, rows.slice(0, 300).map(c => h('label.check', { dataset: { id: c.id } },
        h('input', { type: 'checkbox', checked: chosen.has(c.id), onchange: e => { e.target.checked ? chosen.add(c.id) : chosen.delete(c.id); paint(); } }),
        h('span', displayWord(c), isRecent(c) ? newDot() : null), h('small.muted', firstMeaning(c)))),
      rows.length ? null
        : inList.length ? h('p.muted#list-pick-none', inList.length === 1 ? `“${displayWord(inList[0])}” zaten bu listede.` : `Eşleşen ${inList.length} kart zaten bu listede.`)
        : typed && typed.length <= 60 ? h('div.quick-add#list-pick-new', h('p', `“${typed}” kartlarında yok.`),
            h('button.btn.primary', { type: 'button', onclick: () => { close(); addToThisList(id, typed); } }, icon('plus'), `“${typed}” için kart yap ve ekle`))
        : h('p.muted#list-pick-none', typed ? 'Kartlarında eşleşme bulunamadı.' : state.cards.length ? 'Bütün kartların zaten bu listede.' : 'Henüz hiç kartın yok.'));
      paint();
    };
    search.addEventListener('input', draw);
    draw();
    return h('div.col', search, box, h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'), addBtn));
  }, { title: 'Kartlarımdan ekle', wide: true });
}

/** "Kopyala" / "Taşı" (2.26, the user: "bir kelimeyi bir listeden başka bir listeye aktarmak istiyorum … kolay bir yolu
 *  olmalı"): the other lists as rows, one tap and it is done; or a new list by name. Copy: the words stay here too.
 *  Move: they leave this list. The cards themselves never change. */
export function copyMoveSheet(fromId, ids, move, done = () => {}) {
  const others = state.lists.filter(l => l.id !== fromId);
  sheet(close => {
    let busy = false; // 2.29: the sheet stays open while the row shows ✓: a second tap must not copy/move again
    const put = async (target, el) => {
      if (busy) return; busy = true;
      const to = state.lists.find(l => l.id === target.id), from = state.lists.find(l => l.id === fromId), out = new Set(ids);
      await saveList({ ...to, cardIds: [...new Set([...to.cardIds, ...ids])] });
      if (move && from) await saveList({ ...state.lists.find(l => l.id === fromId), cardIds: from.cardIds.filter(x => !out.has(x)) });
      await doneFlash(el, move ? 'Taşındı' : 'Kopyalandı');
      close();
      toast(move ? `${ids.length} kelime “${to.name}” listesine taşındı.` : `${ids.length} kelime “${to.name}” listesine kopyalandı; bu listede de duruyor.`, 'ok', 3500);
      done();
    };
    const nameIn = h('input.input#list-target-name', { placeholder: 'Yeni listenin adı', maxlength: 60, autocomplete: 'off' });
    const create = async () => { if (busy) return; try { await put(await createList(nameIn.value), document.getElementById('list-target-create')); } catch (e) { busy = false; toast(e.message, 'error'); } };
    nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); create(); } });
    return h('div.col',
      h('p.muted', move ? `${ids.length} kelime dokunduğun listeye geçer, bu listeden çıkar.` : `${ids.length} kelime dokunduğun listeye de eklenir, bu listede de kalır.`),
      others.length ? h('div.card-list.target-lists#list-targets', others.map(l => h('button.list-row', { type: 'button', dataset: { target: l.id }, onclick: e => put(l, e.currentTarget) },
        h('div', h('strong', l.name), h('small', `${cardsOfList(l).length} kart`)), icon('chevron')))) : null,
      h('p.target-new-label', others.length ? 'ya da yeni bir liste:' : 'Yeni bir liste:'),
      h('div.target-new', nameIn, h('button.btn.primary#list-target-create', { type: 'button', onclick: create }, 'Oluştur')));
  }, { title: move ? 'Hangi listeye taşınsın?' : 'Hangi listeye kopyalansın?' });
}

export function renderList(ctx) {
  const id = ctx.params.id, list = state.lists.find(l => l.id === id);
  if (!list) return h('section.screen', header('Liste bulunamadı', { backTo: '#/listeler' }), h('div.empty', h('p', 'Bu liste silinmiş ya da diğer dile ait.')));
  const cur = () => state.lists.find(l => l.id === id);
  const more = () => menu([
    state.cards.length ? { label: 'Kartlarımdan ekle', icon: 'list', onclick: () => pickCardsSheet(id) } : null,
    { label: 'Yeni kelime ekle', icon: 'plus', onclick: () => newWordSheet(id) },
    cur().cardIds.length ? { label: 'Kelimeleri seç (kopyala, taşı, çıkar)', icon: 'check', onclick: () => sel.start() } : null,
    { label: 'Adını değiştir', icon: 'edit', onclick: () => nameSheet('Listenin adı', cur().name, async n => {
      n = String(n).trim(); if (!n) throw new Error('Liste adı boş olamaz.');
      if (state.lists.some(x => x.id !== id && x.name.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'))) throw new Error('Bu adda bir liste zaten var.');
      await saveList({ ...cur(), name: n.slice(0, 60) });
    }) },
    { label: 'Listeyi sil', icon: 'trash', danger: true, onclick: async () => {
      const r = await deleteListsSheet([cur()]);
      if (!r.ok) return;
      go('#/listeler', { replace: true });
      if (r.withCards && r.cardIds.length) await deleteCards(r.cardIds);
      await deleteList(id);
      toast(r.withCards && r.cardIds.length ? `Liste ve ${r.cardIds.length} kart silindi.` : 'Liste silindi. Kartlar Kelimeler’de duruyor.');
    } },
  ], cur().name);
  const menuBtn = h('button.icon-btn#list-menu', { type: 'button', 'aria-label': 'Liste işlemleri', onclick: more }, icon('more'));
  const doneBtn = h('button.btn.small.ghost#list-sel-done', { type: 'button', hidden: true, onclick: () => sel.stop() }, 'Vazgeç');
  // 2.26: "Seç" in sight (was only in ⋯): tick words, then Kopyala / Taşı / Çıkar / Sil
  const selBtn = h('button.btn.small.ghost#list-select', { type: 'button', onclick: () => sel.start() }, 'Seç');
  const head = header(list.name, { backTo: '#/listeler', sub: ' ', right: h('span.head-btns', selBtn, doneBtn, menuBtn) });
  const progress = h('div.hint.list-add-progress#list-add-progress', { 'aria-live': 'polite', dataset: { list: id } });
  const actions = h('div.list-part'), rowsEl = h('div.word-list#list-words'), empty = h('div.list-part');
  const bar = h('div.action-bar#list-sel-bar', { hidden: true });
  const screen = h('section.screen.list-detail', head, actions, progress, rowsEl, empty, bar);
  // 2.23: no × on every row any more; "Kelimeleri çıkar veya sil" in ⋯ (or a long press on a word) ticks words
  const sel = selection(rowsEl, '.word-row[data-id]', drawBar);
  function drawBar() {
    menuBtn.hidden = sel.on; doneBtn.hidden = !sel.on; selBtn.hidden = sel.on || !cur()?.cardIds.length;
    bar.hidden = !sel.on; screen.classList.toggle('has-bar', sel.on);
    if (!sel.on) return;
    const ids = () => [...sel.ids].filter(x => cur()?.cardIds.includes(x));
    bar.replaceChildren(...selectionBar(sel, { noun: 'kart', allIds: () => cardsOfList(cur()).map(c => c.id), actions: [
      { id: 'list-sel-copy', icon: 'copy', label: 'Kopyala', onclick: () => copyMoveSheet(id, ids(), false, () => sel.stop()) },
      { id: 'list-sel-move', icon: 'swap', label: 'Taşı', onclick: () => copyMoveSheet(id, ids(), true, () => sel.stop()) },
      { id: 'list-sel-remove', icon: 'close', label: 'Çıkar', onclick: async () => {
        const out = new Set(ids());
        await saveList({ ...cur(), cardIds: cur().cardIds.filter(x => !out.has(x)) });
        toast(out.size === 1 ? 'Kelime listeden çıkarıldı; kartı Kelimeler’de duruyor.' : `${out.size} kelime listeden çıkarıldı; kartları Kelimeler’de duruyor.`); sel.stop();
      } },
      { id: 'list-sel-delete', icon: 'trash', label: 'Sil', danger: true, onclick: async () => {
        const out = ids();
        if (!await confirmBox(`${out.length} kart kalıcı olarak silinsin mi? Bütün listelerden ve tekrar geçmişinden de çıkar. Geri alınamaz.`, { ok: `${out.length} kartı sil`, danger: true, title: 'Kartları sil' })) return;
        await deleteCards(out); toast(`${out.length} kart silindi.`); sel.stop();
      } },
    ] }));
  }
  let shownName = list.name;
  const draw = () => {
    const l = cur(), cards = cardsOfList(l);
    fill(head.querySelector('.sub'), `${cards.length} kart`, newCount(cards));
    fill(actions, cards.length ? h('div.list-actions',
      h('a.btn.primary#list-study', { href: `#/calis?src=list:${id}` }, icon('play'), h('span', 'Kart çalış')),
      h('a.btn.ghost#list-quiz', { href: `#/quiz?pool=list:${id}` }, icon('quiz'), h('span', 'Quiz')),
      h('a.btn.ghost#list-story', { href: `#/hikaye-yeni?liste=${id}` }, icon('spark'), h('span', 'Hikâye yaz'))) : null);
    fill(rowsEl, cards.map(c => h('a.word-row', { href: '#/kelime/' + c.id, class: toneClass(c), dataset: { id: c.id } },
      h('div.wr-main', h('span.wr-word', wordText(c), isRecent(c) ? newDot() : null), h('span.wr-tr', firstMeaning(c))),
      rowSide(c))));
    rowsEl.hidden = !cards.length;
    fill(empty, cards.length ? null : h('div.empty#list-empty', h('p', 'Bu liste boş.'),
      h('div.col.list-empty-actions',
        state.cards.length ? h('button.btn.primary#list-empty-pick', { type: 'button', onclick: () => pickCardsSheet(id) }, icon('list'), 'Kartlarımdan ekle') : null,
        h('button.btn#list-empty-new', { type: 'button', class: state.cards.length ? 'ghost' : 'primary', onclick: () => newWordSheet(id) }, icon('plus'), 'Yeni kelime ekle'))));
    for (const x of [...sel.ids]) if (!l.cardIds.includes(x)) sel.ids.delete(x);
    if (sel.on && !cards.length) sel.stop(); else { sel.paint(); drawBar(); }
  };
  draw();
  ctx.onChange(what => {
    const l = cur();
    if (!l || l.name !== shownName || what === 'lang') { shownName = l?.name; return ctx.rerender(); } // renamed or gone: the whole screen
    draw();
  });
  setTimeout(() => {
    paintJob(id); // a word still being prepared (after leaving and coming back)
    // back from connecting the AI: the words typed before go in now, no second tap
    if (waitingForKey === id && ai.hasKey() && drafts.get(id)) { const raw = drafts.get(id); waitingForKey = ''; drafts.delete(id); addToThisList(id, raw); }
  }, 0);
  return screen;
}
