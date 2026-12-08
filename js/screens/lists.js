// Listeler: personal lists linked to the same card archive.
// Removing a card from a list never deletes the card.
import { h, icon, toast, sheet, confirmBox, menu, selection, selectionBar, fill } from '../ui.js';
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

// ---------- Add a word right in the list (2.22.5) ----------
// The user: "aklıma bir kelime geldi, o anda orada ekleyebilmeliyim". A word that already has a card goes into the list
// at once; a new word gets its card from the AI and goes into the list too. More words typed while one is being prepared
// wait in line. The job and the typed text live outside the screen: a redraw or leaving the screen loses neither.
const jobs = new Map(), drafts = new Map(); // list id -> { ctrl, queue, text } / typed text
const short = words => words.length > 3 ? `${words.slice(0, 3).join(', ')} +${words.length - 3}` : words.join(', ');

function paintJob(id) {
  const out = document.getElementById('list-add-progress');
  if (!out || out.dataset.list !== id) return;
  const job = jobs.get(id);
  out.replaceChildren(...(job ? [h('span', job.text + (job.queue.length ? ` · ${job.queue.length} kelime sırada` : '')),
    h('button.btn.small.ghost#list-add-stop', { type: 'button', onclick: () => job.ctrl.abort('cancel') }, 'Durdur')] : []));
}
const putBack = (id, words) => {
  const have = drafts.get(id) || '', text = [have.trim(), ...words].filter(Boolean).join(', ');
  drafts.set(id, text);
  const el = document.getElementById('list-add-input');
  if (el && el.dataset.list === id) el.value = text;
};

/** The words typed into the list's box: cards that exist join now, new words get a card (in line behind a running one). */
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
  if (!ai.hasKey()) { putBack(id, fresh); openKeyGuide({ back: 'liste/' + id }); return; } // the words wait in the box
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
        } else { putBack(id, rest); if (e.code === 'cancel') toast('Durduruldu; kelimeler kutuda duruyor.', 'info'); else aiErrorToast(e); }
      } finally { clearInterval(ticker); }
    }
  } finally { jobs.delete(id); paintJob(id); }
}

export function renderList(ctx) {
  const id = ctx.params.id, list = state.lists.find(l => l.id === id);
  if (!list) return h('section.screen', header('Liste bulunamadı', { backTo: '#/listeler' }), h('div.empty', h('p', 'Bu liste silinmiş ya da diğer dile ait.')));
  const cur = () => state.lists.find(l => l.id === id);
  const more = () => menu([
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
  const head = header(list.name, { backTo: '#/listeler', sub: ' ', right: h('button.icon-btn#list-menu', { type: 'button', 'aria-label': 'Liste işlemleri', onclick: more }, icon('more')) });

  // the add box is drawn once: a change in the list redraws only the words below, so typing (and the keyboard) is never cut off
  const input = h('input.input#list-add-input', { type: 'text', dataset: { list: id }, 'aria-label': 'Bu listeye kelime ekle',
    placeholder: state.lang === 'de' ? 'Kelime ekle (ör. der Bahnhof)' : 'Kelime ekle (ör. look forward to)',
    autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  input.value = drafts.get(id) || '';
  const submit = () => {
    const raw = input.value.trim();
    if (!raw) { input.focus(); return; }
    input.value = ''; drafts.delete(id);
    addToThisList(id, raw);
  };
  input.addEventListener('input', () => drafts.set(id, input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  const progress = h('div.hint.list-add-progress#list-add-progress', { 'aria-live': 'polite', dataset: { list: id } });
  const addBox = h('div.list-add#list-add', h('div.row.list-add-row', input, h('button.btn.primary#list-add-go', { type: 'button', onclick: submit }, icon('plus'), 'Ekle')), progress);

  const actions = h('div.list-part'), words = h('div.list-part');
  let shownName = list.name;
  const draw = () => {
    const l = cur(), cards = cardsOfList(l);
    fill(head.querySelector('.sub'), `${cards.length} kart`, newCount(cards));
    fill(actions, cards.length ? h('div.row',
      h('a.btn.primary#list-study', { href: `#/calis?src=list:${id}` }, icon('book'), 'Kart çalış'),
      h('a.btn.ghost#list-quiz', { href: `#/quiz?pool=list:${id}` }, icon('quiz'), 'Quiz')) : null);
    fill(words, cards.length
      ? h('div.word-list#list-words', cards.map(c => h('div.word-row.with-action', { dataset: { id: c.id } },
          h('a.wr-main', { href: '#/kelime/' + c.id }, h('span.wr-word', displayWord(c), isRecent(c) ? newDot() : null), h('span.wr-tr', c.meanings.map(m => m.tr).filter(Boolean).slice(0, 2).join('; '))),
          h('button.icon-btn.small', { type: 'button', 'aria-label': displayWord(c) + ' listeden çıkar', onclick: async () => {
            await saveList({ ...cur(), cardIds: cur().cardIds.filter(x => x !== c.id) }); toast(`“${displayWord(c)}” listeden çıkarıldı (kart arşivde).`);
          } }, icon('close')))))
      : h('div.empty#list-empty', h('p', 'Bu liste boş.'),
          h('p.muted', 'Yukarıdaki kutuya bir kelime yaz: kartı varsa hemen eklenir, yoksa yapay zekâ hazırlar. Var olan kartlarını Kelimeler ekranında “Seç” ile de ekleyebilirsin.')));
  };
  draw();
  ctx.onChange(what => {
    const l = cur();
    if (!l || l.name !== shownName || what === 'lang') { shownName = l?.name; return ctx.rerender(); } // renamed or gone: the whole screen
    draw();
  });
  const screen = h('section.screen.list-detail', head, actions, addBox, words);
  setTimeout(() => paintJob(id), 0); // a word still being prepared (after leaving and coming back)
  return screen;
}
