// Listeler: personal lists linked to the same card archive.
// Removing a card from a list never deletes the card.
import { h, icon, toast, sheet, confirmBox, menu, selection, selectionBar, fill, trLower } from '../ui.js';
import { state, createList, saveList, deleteList, deleteLists, deleteCards, cardsOfList, pendingContext } from '../state.js';
import { header, go } from '../main.js';
import { displayWord } from '../model.js';
import { parseWordInput } from '../input.js';
import * as ai from '../ai.js';
import { autoAddWords, cardFinder, queueForTomorrow, aiErrorToast, resultSheet } from '../quickadd.js';
import { previewCards } from './add.js';
import { openKeyGuide } from './keyguide.js';
import { segmented, isRecent, newDot, newCount } from './words.js';

function nameSheet(title, initial, onSave) {
  sheet(close => {
    const input = h('input.input#list-name', { value: initial || '', maxlength: 60, placeholder: 'Ör. İş, Kurs, Seyahat', autofocus: true });
    const submit = async () => { try { await onSave(input.value); close(); } catch (e) { toast(e.message, 'error'); } };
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
  const box = h('div.card-list#lists-box', state.lists.map(l => h('a.list-row', { href: '#/liste/' + l.id, dataset: { id: l.id } }, h('div', h('strong', l.name), h('small', `${cardsOfList(l).length} kart`)), icon('chevron'))));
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
  drafts.set(id, [have.trim(), ...words].filter(Boolean).join(', '));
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
  if (!ai.hasKey()) { putBack(id, fresh); waitingForKey = id; openKeyGuide({ back: 'liste/' + id }); return; }
  let job = jobs.get(id);
  if (job) { job.queue.push(...fresh.filter(w => !job.queue.includes(w))); paintJob(id); return; }
  job = { ctrl: new AbortController(), queue: [...fresh], text: '' };
  jobs.set(id, job);
  const lang = state.lang;
  try {
    while (job.queue.length) {
      const batch = job.queue.splice(0, 40), started = Date.now(), p = { model: '', waitUntil: 0 };
      const paint = () => {
        const secs = Math.round((Date.now() - started) / 1000);
        job.text = p.waitUntil > Date.now() ? `Yapay zekâ yoğun; ${Math.ceil((p.waitUntil - Date.now()) / 1000)} sn sonra yeniden deniyor… (${short(batch)})`
          : `“${short(batch)}” hazırlanıyor… ${ai.modelLabel(p.model) || ai.provider().short} · ${secs} sn`;
        paintJob(id);
      };
      const onProgress = (i, n, phase, x) => { if (phase === 'ask') p.model = x; else if (phase === 'wait') p.waitUntil = Date.now() + x * 1000; paint(); };
      const ticker = setInterval(paint, 1000); paint();
      try {
        if (ai.reviewFirst()) { // "Eklemeden önce göster": the same preview as Kelime ekle, already set to this list
          const text = await ai.prepareCards(lang, batch, { signal: job.ctrl.signal, onProgress, context: pendingContext(batch) });
          if (state.lang === lang) previewCards(text, batch, id);
          continue;
        }
        const r = await autoAddWords(batch, { signal: job.ctrl.signal, onProgress, listId: id });
        if (r.saved.length && !r.missing.length && !r.invalid.length && r.saved.length <= 3) toast(`Listeye eklendi: ${r.saved.map(displayWord).join(', ')}`);
        else resultSheet({ ...r, listName: list()?.name || '' });
      } catch (e) {
        const rest = [...batch, ...job.queue.splice(0)];
        if (e.code === 'quota-day') {
          await queueForTomorrow(rest, {}, id);
          toast(`Gemini’nin bugünkü ücretsiz sınırı doldu. ${short(rest)} bekleme listesine alındı; yarın uygulamayı açınca kendiliğinden hazırlanır ve bu listeye girer.`, 'info', 9000);
        } else { putBack(id, rest); if (e.code === 'cancel') toast('Durduruldu. Kelimeler “Yeni kelime ekle” kutusunda bekliyor.', 'info', 4500); else aiErrorToast(e); }
      } finally { clearInterval(ticker); }
    }
  } finally { jobs.delete(id); paintJob(id); }
}

/** "Yeni kelime ekle": one box; Enter or "Ekle" closes it and the word is prepared on the list screen. */
function newWordSheet(id) {
  let input;
  sheet(close => {
    // autofocus: the sheet focuses it again a frame later (otherwise it moves the focus to × and the iPhone keyboard closes)
    input = h('input.input#list-add-input', { type: 'text', dataset: { list: id }, 'aria-label': 'Bu listeye kelime ekle', value: drafts.get(id) || '', autofocus: true,
      placeholder: state.lang === 'de' ? 'ör. der Bahnhof' : 'ör. look forward to',
      autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
    const submit = () => {
      const raw = input.value.trim();
      if (!raw) { input.focus(); return; }
      drafts.delete(id); close(); addToThisList(id, raw);
    };
    input.addEventListener('input', () => drafts.set(id, input.value));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    return h('div.col', input,
      h('p.hint', 'Kartı varsa hemen bu listeye girer; yoksa yapay zekâ kartını hazırlar. Virgülle birkaç kelime yazabilirsin.'),
      h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
        h('button.btn.primary#list-add-go', { type: 'button', onclick: submit }, icon('plus'), 'Ekle')));
  }, { title: 'Yeni kelime ekle' });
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
      close(); toast(ids.length === 1 ? `“${displayWord(state.byId.get(ids[0]))}” listeye eklendi.` : `${ids.length} kelime listeye eklendi.`);
    } });
    const paint = () => { addBtn.textContent = chosen.size ? `${chosen.size} kelimeyi ekle` : 'Ekle'; addBtn.disabled = !chosen.size; };
    const draw = () => {
      const typed = search.value.trim(), q = trLower(typed);
      const rows = pool.filter(c => !q || trLower(displayWord(c)).includes(q) || trLower(c.word).includes(q) || c.meanings.some(m => trLower(m.tr).includes(q)));
      const inList = typed && !rows.length ? cardFinder()(typed) : null;
      fill(box, rows.slice(0, 300).map(c => h('label.check', { dataset: { id: c.id } },
        h('input', { type: 'checkbox', checked: chosen.has(c.id), onchange: e => { e.target.checked ? chosen.add(c.id) : chosen.delete(c.id); paint(); } }),
        h('span', displayWord(c), isRecent(c) ? newDot() : null), h('small.muted', firstMeaning(c)))),
      rows.length ? null
        : inList ? h('p.muted#list-pick-none', `“${displayWord(inList)}” zaten bu listede.`)
        : typed && typed.length <= 60 ? h('div.quick-add#list-pick-new', h('p', `“${typed}” kartlarında yok.`),
            h('button.btn.primary', { type: 'button', onclick: () => { close(); addToThisList(id, typed); } }, icon('plus'), `“${typed}” için kart yap ve ekle`))
        : h('p.muted#list-pick-none', state.cards.length ? 'Bütün kartların zaten bu listede.' : 'Henüz hiç kartın yok.'));
      paint();
    };
    search.addEventListener('input', draw);
    draw();
    return h('div.col', search, box, h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'), addBtn));
  }, { title: 'Kartlarımdan ekle', wide: true });
}

/** "Başka listeye": the chosen words leave this list and go into another (or a new) one. */
function moveSheet(fromId, ids, done) {
  const others = state.lists.filter(l => l.id !== fromId);
  let choice = others[0]?.id || '__new';
  sheet(close => {
    const nameIn = h('input.input#list-move-name', { placeholder: 'Yeni listenin adı', maxlength: 60, hidden: choice !== '__new' });
    const select = h('select.input#list-move-to', { onchange: e => { choice = e.target.value; nameIn.hidden = choice !== '__new'; if (!nameIn.hidden) nameIn.focus(); } },
      others.map(l => h('option', { value: l.id }, l.name)), h('option', { value: '__new', selected: choice === '__new' }, '+ Yeni liste'));
    return h('div.col', h('p', `${ids.length} kelime seçtiğin listeye taşınır. Kartların kendisi değişmez.`), select, nameIn,
      h('div.row-end', h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
        h('button.btn.primary#list-move-ok', { type: 'button', onclick: async () => {
          try {
            const made = choice === '__new' ? await createList(nameIn.value) : null;
            const to = state.lists.find(l => l.id === (made?.id || choice)), from = state.lists.find(l => l.id === fromId), out = new Set(ids);
            await saveList({ ...to, cardIds: [...new Set([...to.cardIds, ...ids])] });
            if (from) await saveList({ ...from, cardIds: from.cardIds.filter(x => !out.has(x)) });
            close(); toast(`${ids.length} kelime “${to.name}” listesine taşındı.`); done();
          } catch (e) { toast(e.message, 'error'); }
        } }, 'Taşı')));
  }, { title: 'Başka listeye taşı' });
}

export function renderList(ctx) {
  const id = ctx.params.id, list = state.lists.find(l => l.id === id);
  if (!list) return h('section.screen', header('Liste bulunamadı', { backTo: '#/listeler' }), h('div.empty', h('p', 'Bu liste silinmiş ya da diğer dile ait.')));
  const cur = () => state.lists.find(l => l.id === id);
  const more = () => menu([
    state.cards.length ? { label: 'Kartlarımdan ekle', icon: 'list', onclick: () => pickCardsSheet(id) } : null,
    { label: 'Yeni kelime ekle', icon: 'plus', onclick: () => newWordSheet(id) },
    cur().cardIds.length ? { label: 'Kelimeleri çıkar veya sil', icon: 'check', onclick: () => sel.start() } : null,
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
  const head = header(list.name, { backTo: '#/listeler', sub: ' ', right: h('span.head-btns', doneBtn, menuBtn) });
  const progress = h('div.hint.list-add-progress#list-add-progress', { 'aria-live': 'polite', dataset: { list: id } });
  const actions = h('div.list-part'), rowsEl = h('div.word-list#list-words'), empty = h('div.list-part');
  const bar = h('div.action-bar#list-sel-bar', { hidden: true });
  const screen = h('section.screen.list-detail', head, actions, progress, rowsEl, empty, bar);
  // 2.23: no × on every row any more; "Kelimeleri çıkar veya sil" in ⋯ (or a long press on a word) ticks words
  const sel = selection(rowsEl, '.word-row[data-id]', drawBar);
  function drawBar() {
    menuBtn.hidden = sel.on; doneBtn.hidden = !sel.on;
    bar.hidden = !sel.on; screen.classList.toggle('has-bar', sel.on);
    if (!sel.on) return;
    const ids = () => [...sel.ids].filter(x => cur()?.cardIds.includes(x));
    bar.replaceChildren(...selectionBar(sel, { noun: 'kart', allIds: () => cardsOfList(cur()).map(c => c.id), actions: [
      { id: 'list-sel-move', icon: 'list', label: 'Başka listeye', onclick: () => moveSheet(id, ids(), () => sel.stop()) },
      { id: 'list-sel-remove', icon: 'close', label: 'Listeden çıkar', onclick: async () => {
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
      h('a.btn.primary#list-study', { href: `#/calis?src=list:${id}` }, icon('book'), h('span', 'Kart çalış')),
      h('a.btn.ghost#list-quiz', { href: `#/quiz?pool=list:${id}` }, icon('quiz'), h('span', 'Quiz')),
      h('a.btn.ghost#list-story', { href: `#/hikaye-yeni?liste=${id}` }, icon('spark'), h('span', 'Hikâye yaz'))) : null);
    fill(rowsEl, cards.map(c => h('a.word-row', { href: '#/kelime/' + c.id, dataset: { id: c.id } },
      h('div.wr-main', h('span.wr-word', displayWord(c), isRecent(c) ? newDot() : null), h('span.wr-tr', firstMeaning(c))),
      h('div.wr-side', c.learned ? h('span.chip.ok', '✓') : null, c.level ? h('span.chip', c.level) : null))));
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
