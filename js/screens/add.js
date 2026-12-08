// Kelime ekle: type words, press "Ekle"; the connected AI prepares the cards and they are added (undo available).
// Without a connection the same button opens the free key guide; the typed words wait in the box (draft).
// 2.20: up to 500 words at once (a whole list from a game or a series), saved round by round, and "Listeye de ekle":
// the new cards and the words that already had a card go straight into the chosen list.
import { h, icon, toast, sheet, fill } from '../ui.js';
import { state, importCards, createList, saveList, removePending, pendingContext } from '../state.js';
import { header, switchLang, go } from '../main.js';
import { LANGS, parseCardPack, displayWord, cardKey } from '../model.js';
import { parseWordInput, looksLikeSentence, MAX_ENTRIES } from '../input.js';
import { cardPrompt } from '../prompts.js';
import * as ai from '../ai.js';
import { autoAddWords, remainingWords, resultSheet, aiErrorToast, queueForTomorrow, prepareWaiting, waitingForQuota, cardFinder } from '../quickadd.js';
import { openKeyGuide } from './keyguide.js';
import { cardView } from '../cardview.js';
import { pkey, focus } from '../profiles.js';

const draftKey = () => pkey('lk2.addDraft.' + state.lang);
const readDraft = () => { try { return localStorage.getItem(draftKey()) || ''; } catch (_) { return ''; } };
const writeDraft = v => { try { v ? localStorage.setItem(draftKey(), v) : localStorage.removeItem(draftKey()); } catch (_) {} };
// 2.23 "ör.": without it a new person took the grey words for words already typed in
const PLACEHOLDER = { en: 'ör. look forward to\nresilient\nrun out of', de: 'ör. auf jeden Fall\nder See\nsich freuen' };
const ROUND = 40;     // words saved together: a long list keeps what is done when it stops halfway
const SHOW_CHIPS = 60; // a long list shows its first words and "+N"
// the list chosen under the box (per person and language), so the next round of a long list goes there too
const listKey = () => pkey('lk2.addList.' + state.lang);
const readList = () => { try { const id = localStorage.getItem(listKey()) || ''; return state.lists.some(l => l.id === id) ? id : ''; } catch (_) { return ''; } };
const writeList = id => { try { id ? localStorage.setItem(listKey(), id) : localStorage.removeItem(listKey()); } catch (_) {} };
// tests: the instruction the AI would get for the words in the box, those words, and how the box is emptied after saving
let lastPrompt = '', boxWords = [], clearBox = () => {}, boxList = '';
/** The model at work, in plain words (2.21: shown while cards are prepared). */
export const prettyModel = m => ai.modelLabel(m);

/** "Yeni liste": a small sheet with the name (iPhone home-screen apps handle prompt() poorly). */
export function newListSheet(onCreated) {
  sheet(close => {
    const input = h('input.input#new-list-name', { placeholder: 'Ör. Dizi: Dark', maxlength: 60, autocomplete: 'off' });
    const create = async () => {
      try { const l = await createList(input.value); close(); toast(`“${l.name}” listesi oluşturuldu.`); onCreated(l); }
      catch (e) { toast(e.message, 'error'); }
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); create(); } });
    setTimeout(() => input.focus({ preventScroll: true }), 60);
    return h('div.col', input, h('button.btn.primary.full#new-list-create', { type: 'button', onclick: create }, 'Oluştur'));
  }, { title: 'Yeni liste' });
}

async function addToList(listId, ids) {
  const list = state.lists.find(l => l.id === listId);
  if (list && ids.length) await saveList({ ...list, cardIds: [...new Set([...list.cardIds, ...ids])] });
}

export function render(ctx) {
  const L = LANGS[state.lang], auto = ai.hasKey(), prov = ai.provider();
  const ta = h('textarea.input.word-input#add-words', { rows: 4, placeholder: PLACEHOLDER[state.lang], 'aria-label': 'Kelimeler', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'enter' });
  ta.value = readDraft();
  const entriesOf = () => parseWordInput(ta.value, state.lang).entries;
  const addLines = words => {
    const have = new Set(entriesOf().map(w => w.toLocaleLowerCase()));
    const extra = words.filter(w => w && !have.has(w.toLocaleLowerCase()));
    if (extra.length) ta.value = [ta.value.trim(), ...extra].filter(Boolean).join('\n');
  };
  if (ctx.query.kelime) addLines([ctx.query.kelime.trim()]);
  if (ctx.query.hazirla && state.pending.length) addLines(state.pending.map(p => p.word));
  const chips = h('div.word-chips#add-chips', { 'aria-live': 'polite' });
  const info = h('p.hint#add-info');
  let freshWords = [], knownCards = [], retryWords = [];
  const dropFromBox = words => { const gone = new Set(words); ta.value = entriesOf().filter(w => !gone.has(w)).join('\n'); };

  // ----- "Listeye de ekle" -----
  let listId = readList();
  const listSel = h('select.input#add-list', { 'aria-label': 'Listeye de ekle' });
  const drawListSel = () => listSel.replaceChildren(h('option', { value: '' }, 'Listeye ekleme'),
    ...state.lists.map(l => h('option', { value: l.id, selected: l.id === listId }, `${l.name} (${l.cardIds.length})`)),
    h('option', { value: '__new' }, '+ Yeni liste…'));
  drawListSel();
  listSel.addEventListener('change', () => {
    if (listSel.value !== '__new') { listId = listSel.value; writeList(listId); update(); return; }
    listSel.value = listId;
    newListSheet(l => { listId = l.id; writeList(listId); drawListSel(); update(); });
  });
  const listName = () => state.lists.find(l => l.id === listId)?.name || '';

  // ----- connected: one button -----
  const progress = h('p.hint#add-progress', { 'aria-live': 'polite' });
  let running = null;
  const autoBtn = h('button.btn.primary.big.full#add-auto', { type: 'button', onclick: async () => {
    if (!ai.hasKey()) { openKeyGuide({ back: 'ekle' }); return; }
    if (running) { running.abort('cancel'); return; }
    // words that already have a card go into the chosen list at once (no AI needed)
    if (listId && knownCards.length) {
      const n = knownCards.length;
      await addToList(listId, knownCards.map(c => c.id));
      dropFromBox(entriesOf().filter(w => knownCards.some(c => sameWord(c, w))));
      update();
      if (!freshWords.length) { toast(`${n} kelime “${listName()}” listesine eklendi.`); drawListSel(); return; }
    }
    if (!freshWords.length) { ta.focus(); return; }
    running = new AbortController();
    autoBtn.classList.add('busy'); autoBtn.replaceChildren('Durdur');
    const words = [...freshWords], chosen = listId || null;
    // progress: which model, how many, how many seconds (2.21)
    const p = { started: Date.now(), done: 0, model: '', waitUntil: 0 };
    const paint = () => {
      const secs = Math.round((Date.now() - p.started) / 1000);
      progress.textContent = p.waitUntil > Date.now() ? `Yapay zekâ şu an yoğun; ${Math.ceil((p.waitUntil - Date.now()) / 1000)} sn sonra yeniden deniyor… (${p.done}/${words.length} · ${secs} sn)`
        : `${prettyModel(p.model) || prov.short} hazırlıyor… ${p.done}/${words.length} · ${secs} sn`;
    };
    const ticker = setInterval(() => { if (running && progress.textContent) paint(); }, 1000); // stops once the line is cleared
    const progressFrom = offset => (i, n, phase, x) => {
      if (phase === 'ask') p.model = x; else if (phase === 'wait') p.waitUntil = Date.now() + x * 1000; else p.done = Math.min(words.length, offset + i * ai.CHUNK);
      paint();
    };
    paint();
    try {
      if (ai.reviewFirst()) {
        const onProgress = progressFrom(0);
        const text = await ai.prepareCards(L.code, words, { signal: running.signal, onProgress, context: pendingContext(words) });
        if (state.lang !== L.code || !ta.isConnected) return;
        progress.textContent = '';
        openPreview(text, words, remaining => { retryWords = remaining; dropFromBox(words.filter(w => !remaining.includes(w))); update(); }, () => autoBtn.click(), chosen || '');
        return;
      }
      const total = { saved: [], existing: [], invalid: [], missing: [] };
      let stop = null;
      for (let k = 0; k < words.length; k += ROUND) {
        const round = words.slice(k, k + ROUND);
        const onProgress = progressFrom(k);
        try {
          const r = await autoAddWords(round, { signal: running.signal, onProgress, listId: chosen });
          for (const key of Object.keys(total)) total[key].push(...r[key]);
          dropFromBox(round.filter(w => !r.missing.includes(w))); update(); // the box shrinks round by round
        } catch (e) { stop = { e, rest: words.slice(k) }; break; }
      }
      progress.textContent = '';
      retryWords = total.missing; update(); drawRecent(); drawListSel();
      const result = { ...total, listName: chosen ? listName() : '' };
      if (stop?.e.code === 'quota-day') {
        // the words are not lost: they wait (with their list) and are prepared automatically on a later day
        await queueForTomorrow(stop.rest, {}, chosen);
        dropFromBox(stop.rest); update();
        toast(`Gemini’nin bugünkü ücretsiz sınırı doldu.${total.saved.length ? ` ${total.saved.length} kart eklendi.` : ''} ${stop.rest.length} kelime bekleme listesine alındı; yarın uygulamayı açınca kendiliğinden hazırlanır${chosen ? ` ve “${listName()}” listesine girer` : ''}.`, 'info', 9000);
        return;
      }
      if (stop?.e.code === 'cancel') { toast(total.saved.length ? `Durduruldu. ${total.saved.length} kart eklendi; kalan kelimeler kutuda.` : 'Durduruldu. Hiçbir şey eklenmedi.', 'info', 5000); return; }
      if (stop) { if (total.saved.length) resultSheet(result); aiErrorToast(stop.e); return; }
      if (total.saved.length && !total.missing.length && !total.invalid.length && total.saved.length <= 3 && !chosen) toast(`Eklendi: ${total.saved.map(displayWord).join(', ')}`);
      else resultSheet(result, { onRetry: () => autoBtn.click() });
    } catch (e) {
      progress.textContent = '';
      if (state.lang !== L.code) return;
      if (e.code === 'quota-day') {
        await queueForTomorrow(words, {}, chosen);
        dropFromBox(words); update();
        toast(`Gemini’nin bugünkü ücretsiz sınırı doldu. ${words.length} kelime bekleme listesine alındı; yarın uygulamayı açınca kendiliğinden hazırlanır.`, 'info', 9000);
      } else aiErrorToast(e);
    }
    finally { clearInterval(ticker); running = null; autoBtn.classList.remove('busy'); drawAutoBtn(); }
  } });
  const drawAutoBtn = () => {
    if (running) return;
    if (!auto) { autoBtn.replaceChildren(icon('spark'), 'Yapay zekâyı bağla (ücretsiz)'); autoBtn.disabled = false; return; }
    if (freshWords.length && freshWords.every(w => retryWords.includes(w))) {
      autoBtn.replaceChildren(icon('repeat'), `Kalan ${freshWords.length} kelimeyi yeniden dene`);
      autoBtn.disabled = false;
      return;
    }
    if (!freshWords.length && listId && knownCards.length) { autoBtn.replaceChildren(icon('list'), `${knownCards.length} kelimeyi listeye ekle`); autoBtn.disabled = false; return; }
    autoBtn.replaceChildren(icon('plus'), freshWords.length > 1 ? `${freshWords.length} kelimeyi ekle` : 'Ekle'); autoBtn.disabled = !freshWords.length;
  };
  const recent = h('div#add-recent');
  function drawRecent() {
    const last = [...state.cards].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
    recent.replaceChildren(...(last.length ? [h('div.section-head', h('h2', 'Son eklenenler'), h('a.link', { href: '#/kelimeler' }, 'Tümü')),
      h('div.card-list.compact', last.map(c => h('a.word-row', { href: '#/kelime/' + c.id },
        h('div.wr-main', h('span.wr-word', displayWord(c)), h('span.wr-tr', c.meanings.find(m => m.tr)?.tr || '')), c.level ? h('span.chip', c.level) : null)))] : []));
  }

  // "verspäten" when "sich verspäten" exists (2.20), German nouns with their article
  const sameWord = (c, w) => { const x = w.toLowerCase(); return displayWord(c).toLowerCase() === x || c.word.toLowerCase() === x || c.word.toLowerCase() === 'sich ' + x; };
  function update() {
    writeDraft(ta.value);
    const { entries, overflow } = parseWordInput(ta.value, state.lang);
    const cardOf = cardFinder();
    const found = entries.map(w => [w, cardOf(w)]);
    fill(chips, ...found.slice(0, SHOW_CHIPS).map(([w, card]) => h('span.wchip', { class: card ? 'exists' : looksLikeSentence(w) ? 'warn' : '' },
      card ? h('a', { href: '#/kelime/' + card.id, title: 'Bu kelimenin kartı var' }, w, h('small', ' · var')) : h('span', w),
      h('button', { type: 'button', 'aria-label': w + ' kelimesini çıkar', onclick: () => { dropFromBox([w]); update(); } }, '×'))),
      entries.length > SHOW_CHIPS ? h('span.wchip.more#add-chips-more', `+${entries.length - SHOW_CHIPS} kelime`) : null);
    freshWords = found.filter(([, c]) => !c).map(([w]) => w);
    knownCards = [...new Set(found.map(([, c]) => c).filter(Boolean))];
    const known = entries.length - freshWords.length;
    info.textContent = !entries.length ? `Her satıra bir kelime veya ifade. Virgülle de ayırabilirsin (en fazla ${MAX_ENTRIES}).`
      : [`${entries.length} kelime`, known ? `${known} tanesi zaten var${listId ? ', listeye eklenir' : ''}` : '', overflow ? `${overflow} tanesi sınırı aştı` : '', entries.some(looksLikeSentence) ? 'sarı olanlar cümle gibi' : ''].filter(Boolean).join(' · ');
    lastPrompt = freshWords.length ? cardPrompt(state.lang, freshWords.slice(0, ai.CHUNK), { focus: focus() }) : ''; boxWords = entries; boxList = listId;
    drawAutoBtn();
  }
  ta.addEventListener('input', update);
  ta.addEventListener('keydown', e => { if (auto && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); autoBtn.click(); } });

  clearBox = remaining => { retryWords = remaining; dropFromBox(boxWords.filter(w => !remaining.includes(w))); update(); };
  update(); drawRecent();
  // 2.22: words waiting for a card (from books, or for the daily limit) are shown here, where words are added (was on Bugün)
  const pendingLink = state.pending.length && !ctx.query.hazirla ? waitingBanner(() => { addLines(state.pending.map(p => p.word)); update(); ctx.rerender(); }, () => ctx.rerender()) : null;
  const head = header('Kelime ekle', { backTo: '#/kartlar', sub: `${L.name} koleksiyonuna` });

  return h(auto ? 'section.screen.add.add-auto' : 'section.screen.add',
    head,
    h('div.step.add-box#add-step1', ta, chips, info, pendingLink,
      auto ? h('label.field.add-list-row', h('span', 'Listeye de ekle'), listSel) : null,
      autoBtn, progress,
      h('p.hint.center#add-hint', auto ? `Anlamları, biçimleri, kalıpları, örnek cümleleri ve çevirileri ${prov.short} hazırlar. Uzun bir listeyi de yapıştırabilirsin.`
        : 'Kartları yapay zekâ hazırlar. Bir kez bağlaman yeter: ücretsiz, 2 dakika. Yazdığın kelimeler burada bekler.')),
    recent);
}

/** "N kelime kart bekliyor": without a connection the words go into the box; connected, one button prepares them
 *  (each into the list it was meant for). */
function waitingBanner(toBox, done) {
  const n = state.pending.length, words = state.pending.slice(0, 4).map(p => p.word).join(', ') + (n > 4 ? '…' : '');
  if (!ai.hasKey()) return h('button.banner#add-waiting', { type: 'button', onclick: toBox }, h('div', h('strong', `${n} kelime kart bekliyor`), h('p', words)), icon('plus'));
  const quota = waitingForQuota().length, label = quota ? 'Şimdi dene' : 'Kartlarını yap';
  const btn = h('button.btn.primary.small#add-waiting-make', { type: 'button', onclick: async () => {
    btn.disabled = true; btn.classList.add('busy'); btn.textContent = 'Hazırlanıyor…';
    try { resultSheet(await prepareWaiting(state.pending.slice(0, 80))); done(); }
    catch (e) {
      btn.disabled = false; btn.classList.remove('busy'); btn.textContent = label;
      if (e.code === 'quota-day') { await queueForTomorrow(state.pending.map(p => p.word)); toast('Gemini’nin bugünkü ücretsiz sınırı doldu; kelimeler bekliyor, yarın uygulamayı açınca kendiliğinden hazırlanır.', 'info', 7000); }
      else aiErrorToast(e);
    }
  } }, label);
  return h('div.banner#add-waiting', h('div', h('strong', `${n} kelime kart bekliyor`),
    h('p', quota ? `Gemini’nin günlük ücretsiz sınırı dolmuştu; ertesi gün uygulamayı açınca kendiliğinden hazırlanır. (${words})` : words)), btn);
}

/** The prepared cards before saving ("Eklemeden önce göster"). asked = the words that were sent. */
function openPreview(text, asked = [], onSaved = () => {}, onRetry = null, listId = '', stay = false) {
  let parsed;
  try { parsed = parseCardPack(text, state.lang, state.byKey); }
  catch (e) {
    if (e.wrongLang) {
      sheet(close => h('div', h('p', e.message), h('div.row-end',
        h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
        h('button.btn.primary', { type: 'button', onclick: async () => { close(); await switchLang(e.wrongLang); setTimeout(() => go('#/ekle'), 0); toast(`${LANGS[e.wrongLang].name}ya geçildi. Yeniden dene.`, 'info', 4000); } },
          `${LANGS[e.wrongLang].name}ya geç`))), { title: 'Farklı dil' });
    } else toast(e.message, 'error');
    return;
  }
  previewSheet(parsed, asked, onSaved, onRetry, listId, stay);
}
/** 2.22.5: the same preview ("Eklemeden önce göster") from a list's add box; saving stays on the list. */
export const previewCards = (text, asked, listId) => openPreview(text, asked, () => {}, null, listId, true);
/** Tests: the preview for a ready card pack, and the instruction for the words in the box. */
export const _test = { preview: text => openPreview(text, boxWords, clearBox, null, boxList), get prompt() { return lastPrompt; } };

function previewSheet(parsed, asked, onSaved, onRetry, defaultList = '', stay = false) {
  const items = parsed.items;
  const n = s => items.filter(i => i.status === s).length;
  const missing = remainingWords(asked, items);
  let listId = state.lists.some(l => l.id === defaultList) ? defaultList : '';
  sheet(close => {
    const update = h('input', { type: 'checkbox', id: 'pv-update' });
    const listSel = h('select.input#pv-list', { 'aria-label': 'Listeye ekle' },
      h('option', { value: '' }, 'Listeye ekleme'), state.lists.map(l => h('option', { value: l.id, selected: l.id === listId }, l.name)), h('option', { value: '__new' }, '+ Yeni liste…'));
    listSel.addEventListener('change', () => {
      if (listSel.value !== '__new') { listId = listSel.value; return; }
      listSel.value = listId;
      newListSheet(l => { listSel.insertBefore(h('option', { value: l.id }, l.name), listSel.lastElementChild); listSel.value = l.id; listId = l.id; });
    });
    const saveBtn = h('button.btn.primary#pv-save', { type: 'button' });
    const retryBtn = missing.length && onRetry ? h('button.btn.primary', { type: 'button', onclick: () => { close(); onSaved(missing); onRetry(); } },
      'Kalan ' + missing.length + ' kelimeyi yeniden dene') : null;
    const refresh = () => {
      const k = n('new') + (update.checked ? n('existing') : 0);
      saveBtn.textContent = k ? `${k} kartı kaydet` : 'Kaydedilecek kart yok';
      saveBtn.disabled = !k;
      if (retryBtn) { retryBtn.hidden = !!k; saveBtn.hidden = !k; }
    };
    update.addEventListener('change', refresh); refresh();
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true;
      try {
        const saved = await importCards(items, { listId: listId || null, updateExisting: update.checked });
        await removePending([...asked.filter(w => !missing.includes(w)), ...saved.map(c => c.word)]);
        close(); onSaved(missing);
        toast(`${saved.length} kart kaydedildi.`);
        if (!missing.length && !stay) go('#/kelimeler?yeni=1');
      } catch (e) { saveBtn.disabled = false; toast('Kaydedilemedi, hiçbir şey değişmedi: ' + e.message, 'error'); }
    });
    return h('div.preview',
      h('div.stat-row', stat(items.length, 'Toplam'), stat(n('new'), 'Yeni'), stat(n('existing'), 'Zaten var'), stat(n('invalid'), 'Hatalı', n('invalid') ? 'bad' : '')),
      missing.length ? h('p.warn#pv-missing', `Yapay zekâ bu kelimeler için kart vermemiş: ${missing.join(', ')}. Yeniden deneyebilirsin.`) : null,
      h('ul.pv-items', items.map((it, i) => {
        const c = it.card || it.draft;
        const badge = { new: ['Yeni', 'ok'], existing: ['Zaten var', 'soft'], invalid: ['Hatalı', 'bad'] }[it.status];
        return h('li.pv-item', { class: 'st-' + it.status },
          h('details',
            h('summary', h('span.pv-word', `${i + 1}. ${c?.word ? displayWord(c) : '(kelime yok)'}`), h('span.chip', { class: badge[1] }, badge[0])),
            it.errors.length ? h('ul.errors', it.errors.map(e => h('li', e))) : null,
            it.warnings.length ? h('ul.warnings', it.warnings.map(e => h('li', e))) : null,
            c?.word && it.status !== 'invalid' ? cardView(c, { both: true }) : null));
      })),
      n('existing') ? h('label.check', update, h('span', `Zaten var olan ${n('existing')} kartı bu yeni içerikle güncelle (geçmişi ve listeleri korunur)`)) : null,
      h('label.field', h('span', 'İstersen bir listeye de ekle'), listSel),
      h('div.row-end.sticky-actions', h('button.btn.ghost#pv-cancel', { type: 'button', onclick: () => close() }, 'İptal'), saveBtn, retryBtn));
  }, { title: 'Kaydetmeden önce kontrol et', wide: true });
}
const stat = (v, label, cls = '') => h('div.stat', { class: cls }, h('strong', String(v)), h('span', label));
