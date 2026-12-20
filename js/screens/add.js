// Kelime ekle: type words, press "Ekle"; the connected AI prepares the cards and they are added (undo available).
// Without a connection the same button opens the free key guide; the typed words wait in the box (draft).
// 2.20: up to 500 words at once (a whole list from a game or a series), saved round by round, and "Listeye de ekle":
// the new cards and the words that already had a card go straight into the chosen list.
import { h, icon, toast, sheet, fill, doneFlash, confirmBox } from '../ui.js';
import { beginTask, getTask, onTasks, running as taskRunning, onScreen } from '../tasks.js';
import { state, importCards, createList, saveList, removePending, pendingContext } from '../state.js';
import { header, switchLang, go } from '../main.js';
import { LANGS, parseCardPack, displayWord, cardKey } from '../model.js';
import { parseWordInput, looksLikeSentence, MAX_ENTRIES } from '../input.js';
import { cardPrompt } from '../prompts.js';
import * as ai from '../ai.js';
import { remainingWords, aiErrorToast, queueForTomorrow, waitingForQuota, cardFinder } from '../quickadd.js';
import { archiveEntry } from '../archive.js';
import { startJob, currentJob, jobActive } from '../addjob.js';
import { jobPanel } from '../jobview.js';
import { openKeyGuide } from './keyguide.js';
import { cardView, wordText, toneClass } from '../cardview.js';
import { pkey, focus } from '../profiles.js';

const draftKey = () => pkey('lk2.addDraft.' + state.lang);
const readDraft = () => { try { return localStorage.getItem(draftKey()) || ''; } catch (_) { return ''; } };
const writeDraft = v => { try { v ? localStorage.setItem(draftKey(), v) : localStorage.removeItem(draftKey()); } catch (_) {} };
// 2.23 "ör.": without it a new person took the grey words for words already typed in
const PLACEHOLDER = { en: 'ör. look forward to\nresilient\nrun out of', de: 'ör. auf jeden Fall\nder See\nsich freuen' };
const SHOW_CHIPS = 24; // a long list shows its first words and "+N kelime daha" (2.26: was 60, a wall of chips)
// the list chosen under the box (per person and language), so the next round of a long list goes there too
const listKey = () => pkey('lk2.addList.' + state.lang);
const readList = () => { try { const id = localStorage.getItem(listKey()) || ''; return state.lists.some(l => l.id === id) ? id : ''; } catch (_) { return ''; } };
const writeList = id => { try { id ? localStorage.setItem(listKey(), id) : localStorage.removeItem(listKey()); } catch (_) {} };
// tests: the instruction the AI would get for the words in the box, those words, and how the box is emptied after saving
let lastPrompt = '', boxWords = [], clearBox = () => {}, boxList = '';
// 2.30: "Eklemeden önce göster" is a task (tasks.js): it goes on when Ekle is left, Ekle shows it again on return
const REVIEW = 'review-cards';
let live = null; // the open Ekle screen: its box, so cards saved from the bar take their words out of it
/** The cards of these words were saved (here or from the bar on another screen): the words leave that language's box. */
function keepInBox(lang, words, remaining) {
  const gone = new Set(words.filter(w => !remaining.includes(w)));
  if (live && live.lang === lang && live.ta.isConnected) { live.retry(remaining); live.drop([...gone]); live.update(); return; }
  const k = pkey('lk2.addDraft.' + lang);
  try {
    const rest = parseWordInput(localStorage.getItem(k) || '', lang).entries.filter(w => !gone.has(w)).join('\n');
    if (rest) localStorage.setItem(k, rest); else localStorage.removeItem(k);
  } catch (_) {}
}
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
    const have = new Set(entriesOf().map(w => w.toLowerCase()));
    const extra = words.filter(w => w && !have.has(w.toLowerCase()));
    if (extra.length) ta.value = [ta.value.trim(), ...extra].filter(Boolean).join('\n');
  };
  if (ctx.query.kelime) addLines([ctx.query.kelime.trim()]);
  if (ctx.query.hazirla && state.pending.length) addLines(state.pending.map(p => p.word));
  const chips = h('div.word-chips#add-chips', { 'aria-live': 'polite' });
  const info = h('p.hint#add-info');
  // 2.30 (the user: "onları topluca silecek bir x küçük butonu olsa"): the whole box at once
  const clearAll = h('button.link-btn#add-clear', { type: 'button', hidden: true, onclick: async () => {
    const n = entriesOf().length;
    if (n > 3 && !await confirmBox(`Kutudaki ${n} kelime silinsin mi? Kartların etkilenmez, yalnız bu kutu boşalır.`, { ok: 'Kutuyu boşalt' })) return;
    ta.value = ''; retryWords = []; allChips = false; update(); ta.focus({ preventScroll: true });
  } }, icon('close'), 'Hepsini sil');
  let freshWords = [], knownCards = [], retryWords = [];
  const dropFromBox = words => { const gone = new Set(words); ta.value = entriesOf().filter(w => !gone.has(w)).join('\n'); };

  // ----- "Listeye de ekle" -----
  let listId = readList();
  const listSel = h('select.input#add-list', { 'aria-label': 'Listeye de ekle' });
  const listRow = h('label.field.add-list-row', h('span', 'Listeye de ekle'), listSel);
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
  const progress = h('p.hint#add-progress', { 'aria-live': 'polite' }); // only for "Eklemeden önce göster"
  const availableHere = () => {
    const context = pendingContext(freshWords);
    return freshWords.filter(w => archiveEntry(state.lang, w, context[w]));
  };
  const autoBtn = h('button.btn.primary.big.full#add-auto', { type: 'button', onclick: async () => {
    if (!ai.hasKey() && !availableHere().length && !(listId && knownCards.length)) { openKeyGuide({ back: 'ekle' }); return; }
    if (taskRunning(REVIEW)) { getTask(REVIEW).stop(); return; }
    // words that already have a card go into the chosen list at once (no AI needed)
    if (listId && knownCards.length) {
      const n = knownCards.length;
      await addToList(listId, knownCards.map(c => c.id));
      dropFromBox(entriesOf().filter(w => knownCards.some(c => sameWord(c, w))));
      update();
      if (!freshWords.length || (!auto && !availableHere().length)) { toast(`${n} kelime “${listName()}” listesine eklendi.`); drawListSel(); doneFlash(autoBtn, 'Eklendi'); return; }
    }
    if (!freshWords.length) { ta.focus(); return; }
    // 2.26: the cards are made by the word job, outside this screen (addjob.js): the words leave the box at once and the
    // box at the top shows the progress; leaving the screen (or the app) does not stop it
    if (!auto || !ai.reviewFirst()) {
      const words = auto ? [...freshWords] : availableHere();
      await startJob(words.map(w => ({ w, l: listId || '' })));
      retryWords = []; dropFromBox(words); update(); drawWaiting();
      doneFlash(autoBtn, 'Alındı, hazırlanıyor', { ms: 1300 });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // "Eklemeden önce göster": the cards are shown before saving. 2.30: a task — leaving Ekle does not lose it (before,
    // the cards made meanwhile were thrown away and Ekle looked as if nothing had been asked); the bar shows it elsewhere
    const words = [...freshWords], chosen = listId || null, lang = L.code;
    const T = beginTask(REVIEW, { title: 'Kartlar hazırlanıyor', href: '#/ekle', clock: false });
    // progress: which model, how many, how many seconds (2.21)
    const p = { started: Date.now(), done: 0, model: '', waitUntil: 0 };
    const paint = () => {
      const secs = Math.round((Date.now() - p.started) / 1000);
      T.set({ sub: p.waitUntil > Date.now() ? `Yapay zekâ şu an yoğun; ${Math.ceil((p.waitUntil - Date.now()) / 1000)} sn sonra yeniden deniyor… (${p.done}/${words.length} · ${secs} sn)`
        : `${prettyModel(p.model) || prov.short} hazırlıyor… ${p.done}/${words.length} · ${secs} sn` });
    };
    const ticker = setInterval(paint, 1000);
    const onProgress = (i, n, phase, x) => {
      if (phase === 'ask') p.model = x; else if (phase === 'wait') p.waitUntil = Date.now() + x * 1000; else p.done = Math.min(words.length, i * ai.CHUNK);
      paint();
    };
    paint();
    try {
      const text = await ai.prepareCards(lang, words, { signal: T.signal, onProgress, context: pendingContext(words) });
      clearInterval(ticker);
      const again = () => { if (onScreen('#/ekle')) document.getElementById('add-auto')?.click(); else go('#/ekle'); };
      const open = async () => {
        if (state.lang !== lang) await switchLang(lang);
        // opened from the bar on another screen: saving keeps the person there (on Ekle it goes on to Kelimeler)
        openPreview(text, words, remaining => keepInBox(lang, words, remaining), again, chosen || '', !onScreen('#/ekle'));
      };
      if (state.lang === lang && onScreen('#/ekle')) { T.end(); open(); }
      else T.ready({ title: words.length === 1 ? `“${words[0]}” kartı hazır` : `${words.length} kelimenin kartı hazır`, sub: 'Kaydetmeden önce bakmak için dokun', open });
    } catch (e) {
      T.end();
      if (e.code === 'quota-day') {
        await queueForTomorrow(words, {}, chosen);
        keepInBox(lang, words, []);
        toast(`Gemini’nin bugünkü ücretsiz sınırı doldu. ${words.length} kelime bekleme listesine alındı; yarın uygulamayı açınca kendiliğinden hazırlanır.`, 'info', 9000);
      } else aiErrorToast(e);
    }
    finally { clearInterval(ticker); }
  } });
  // the task drawn on this screen (also when coming back to it)
  const paintTask = () => {
    const T = getTask(REVIEW), on = T?.status === 'run';
    progress.textContent = on ? T.sub : '';
    autoBtn.classList.toggle('busy', on);
    drawAutoBtn();
  };
  ctx.onLeave(onTasks(paintTask));
  const drawAutoBtn = () => {
    if (taskRunning(REVIEW)) { autoBtn.replaceChildren('Durdur'); autoBtn.disabled = false; return; }
    if (!auto && availableHere().length) {
      autoBtn.replaceChildren(icon('plus'), availableHere().length + ' hazır kartı ekle');
      autoBtn.disabled = false;
      return;
    }
    if ((!freshWords.length || !auto) && listId && knownCards.length) { autoBtn.replaceChildren(icon('list'), `${knownCards.length} kelimeyi listeye ekle`); autoBtn.disabled = false; return; }
    if (!auto) { autoBtn.replaceChildren(icon('spark'), 'Yapay zekâyı bağla (ücretsiz)'); autoBtn.disabled = false; return; }
    if (freshWords.length && freshWords.every(w => retryWords.includes(w))) {
      autoBtn.replaceChildren(icon('repeat'), `Kalan ${freshWords.length} kelimeyi yeniden dene`);
      autoBtn.disabled = false;
      return;
    }
    autoBtn.replaceChildren(icon('plus'), freshWords.length > 1 ? `${freshWords.length} kelimeyi ekle` : 'Ekle'); autoBtn.disabled = !freshWords.length;
  };
  const recent = h('div#add-recent');
  function drawRecent() {
    const last = [...state.cards].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
    recent.replaceChildren(...(last.length ? [h('div.section-head', h('h2', 'Son eklenenler'), h('a.link', { href: '#/kelimeler?tumu=1' }, 'Tümü')),
      h('div.card-list.compact', last.map(c => h('a.word-row', { href: '#/kelime/' + c.id, class: toneClass(c) },
        h('div.wr-main', h('span.wr-word', wordText(c)), h('span.wr-tr', c.meanings.find(m => m.tr)?.tr || '')), c.level ? h('span.chip', c.level) : null)))] : []));
  }

  // "verspäten" when "sich verspäten" exists (2.20), German nouns with their article
  const sameWord = (c, w) => { const x = w.toLowerCase(); return displayWord(c).toLowerCase() === x || c.word.toLowerCase() === x || c.word.toLowerCase() === 'sich ' + x; };
  let allChips = false;
  function update() {
    writeDraft(ta.value);
    const { entries, overflow } = parseWordInput(ta.value, state.lang);
    const cardOf = cardFinder();
    const found = entries.map(w => [w, cardOf(w)]);
    fill(chips, ...found.slice(0, allChips ? found.length : SHOW_CHIPS).map(([w, card]) => h('span.wchip', { class: card ? 'exists' : looksLikeSentence(w) ? 'warn' : '' },
      card ? h('a', { href: '#/kelime/' + card.id, title: 'Bu kelimenin kartı var' }, w, h('small', ' · var')) : h('span', w),
      h('button', { type: 'button', 'aria-label': w + ' kelimesini çıkar', onclick: () => { dropFromBox([w]); update(); } }, '×'))),
      entries.length > SHOW_CHIPS && !allChips ? h('button.wchip.more#add-chips-more', { type: 'button', onclick: () => { allChips = true; update(); } }, `+${entries.length - SHOW_CHIPS} kelime daha`) : null);
    freshWords = found.filter(([, c]) => !c).map(([w]) => w);
    knownCards = [...new Set(found.map(([, c]) => c).filter(Boolean))];
    const known = entries.length - freshWords.length;
    info.textContent = !entries.length ? `Her satıra bir kelime veya ifade. Virgülle de ayırabilirsin (en fazla ${MAX_ENTRIES}).`
      : [`${entries.length} kelime`, known ? `${known} tanesi zaten var${listId ? ', listeye eklenir' : ''}` : '', overflow ? `${overflow} tanesi sınırı aştı` : '', entries.some(looksLikeSentence) ? 'sarı olanlar cümle gibi' : ''].filter(Boolean).join(' · ');
    lastPrompt = freshWords.length ? cardPrompt(state.lang, freshWords.slice(0, ai.CHUNK), { focus: focus() }) : ''; boxWords = entries; boxList = listId;
    listRow.hidden = !auto && !listId && !known && !availableHere().length;
    clearAll.hidden = entries.length < 2;
    drawAutoBtn();
  }
  ta.addEventListener('input', update);
  ta.addEventListener('keydown', e => { if (auto && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); autoBtn.click(); } });

  clearBox = remaining => { retryWords = remaining; dropFromBox(boxWords.filter(w => !remaining.includes(w))); update(); };
  live = { lang: L.code, ta, drop: dropFromBox, update, retry: r => { retryWords = r; } };
  ctx.onLeave(() => { if (live?.ta === ta) live = null; });
  update(); drawRecent(); paintTask();
  // 2.22: words waiting for a card (from books, or for the daily limit) are shown here, where words are added (was on Bugün)
  const waitBox = h('div.add-waiting-box');
  const drawWaiting = () => fill(waitBox, state.pending.length && !ctx.query.hazirla && !jobActive(currentJob())
    ? waitingBanner(() => { addLines(state.pending.map(p => p.word)); update(); ctx.rerender(); }, () => drawWaiting()) : null);
  drawWaiting();
  const job = jobPanel(ctx, { onEnd: () => { drawRecent(); drawListSel(); drawWaiting(); update(); } });
  const head = header('Kelime ekle', { backTo: '#/kartlar', sub: `${L.name} koleksiyonuna` });

  return h(auto ? 'section.screen.add.add-auto' : 'section.screen.add',
    head, job,
    h('div.step.add-box#add-step1', ta, chips, h('div.add-info-row', info, clearAll), waitBox,
      listRow,
      autoBtn, progress,
      h('p.hint.center#add-hint', auto ? `Arşivde bulunmayan kelimeleri ${prov.short} hazırlar. Uzun bir listeyi de yapıştırabilirsin.`
        : 'Hazır kartlar bağlantısız eklenir. Diğer kelimeler için yapay zekâyı bir kez bağlaman yeter.')),
    recent);
}

/** "N kelime kart bekliyor": without a connection the words go into the box; connected, one button prepares them
 *  (each into the list it was meant for). */
function waitingBanner(toBox, done) {
  const n = state.pending.length, words = state.pending.slice(0, 4).map(p => p.word).join(', ') + (n > 4 ? '…' : '');
  if (!ai.hasKey()) return h('button.banner#add-waiting', { type: 'button', onclick: toBox }, h('div', h('strong', `${n} kelime kart bekliyor`), h('p', words)), icon('plus'));
  const quota = waitingForQuota().length, label = quota ? 'Şimdi dene' : 'Kartlarını yap';
  const btn = h('button.btn.primary.small#add-waiting-make', { type: 'button', onclick: async () => {
    btn.disabled = true;
    await startJob(state.pending.map(p => ({ w: p.word, l: p.listId && state.lists.some(l => l.id === p.listId) ? p.listId : '' })));
    done(); window.scrollTo({ top: 0, behavior: 'smooth' });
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
        const here = location.hash;
        await doneFlash(saveBtn, 'Kaydedildi');
        close(); onSaved(missing);
        toast(`${saved.length} kart kaydedildi.`);
        // 2.29: not when the person went to another screen while the button showed ✓
        if (!missing.length && !stay && location.hash === here) go('#/kelimeler?yeni=1');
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
