// Listeler: personal lists linked to the same card archive.
// Removing a card from a list never deletes the card.
import { h, icon, toast, sheet, confirmBox, menu, selection, selectionBar } from '../ui.js';
import { state, createList, saveList, deleteList, deleteLists, deleteCards, cardsOfList } from '../state.js';
import { header, go } from '../main.js';
import { displayWord } from '../model.js';
import { segmented } from './words.js';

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

export function renderList(ctx) {
  const list = state.lists.find(l => l.id === ctx.params.id);
  if (!list) return h('section.screen', header('Liste bulunamadı', { backTo: '#/listeler' }), h('div.empty', h('p', 'Bu liste silinmiş ya da diğer dile ait.')));
  ctx.onChange(() => ctx.rerender());
  const cards = cardsOfList(list);
  const more = () => menu([
    { label: 'Adını değiştir', icon: 'edit', onclick: () => nameSheet('Listenin adı', list.name, async n => {
      n = String(n).trim(); if (!n) throw new Error('Liste adı boş olamaz.');
      if (state.lists.some(x => x.id !== list.id && x.name.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'))) throw new Error('Bu adda bir liste zaten var.');
      await saveList({ ...list, name: n.slice(0, 60) });
    }) },
    { label: 'Listeyi sil', icon: 'trash', danger: true, onclick: async () => {
      const r = await deleteListsSheet([list]);
      if (!r.ok) return;
      go('#/listeler', { replace: true });
      if (r.withCards && r.cardIds.length) await deleteCards(r.cardIds);
      await deleteList(list.id);
      toast(r.withCards && r.cardIds.length ? `Liste ve ${r.cardIds.length} kart silindi.` : 'Liste silindi. Kartlar Kelimeler’de duruyor.');
    } },
  ], list.name);
  return h('section.screen.list-detail',
    header(list.name, { backTo: '#/listeler', sub: `${cards.length} kart`, right: h('button.icon-btn#list-menu', { type: 'button', 'aria-label': 'Liste işlemleri', onclick: more }, icon('more')) }),
    cards.length ? h('div.row',
      h('a.btn.primary#list-study', { href: `#/calis?src=list:${list.id}` }, icon('book'), 'Kart çalış'),
      h('a.btn.ghost#list-quiz', { href: `#/quiz?pool=list:${list.id}` }, icon('quiz'), 'Quiz')) : null,
    cards.length
      ? h('div.word-list', cards.map(c => h('div.word-row.with-action',
          h('a.wr-main', { href: '#/kelime/' + c.id }, h('span.wr-word', displayWord(c)), h('span.wr-tr', c.meanings.map(m => m.tr).filter(Boolean).slice(0, 2).join('; '))),
          h('button.icon-btn.small', { type: 'button', 'aria-label': displayWord(c) + ' listeden çıkar', onclick: async () => {
            await saveList({ ...list, cardIds: list.cardIds.filter(id => id !== c.id) }); toast(`“${displayWord(c)}” listeden çıkarıldı (kart arşivde).`);
          } }, icon('close')))))
      : h('div.empty', h('p', 'Bu liste boş.'), h('p.muted', 'Kelimeler ekranında “Seç” ile ya da bir kartın “Listeler” düğmesiyle kart ekleyebilirsin.'), h('a.btn.ghost', { href: '#/kelimeler' }, 'Kelimelere git')));
}
