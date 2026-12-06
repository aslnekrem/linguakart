// Kelime ekle: type words, press "Ekle"; the connected AI prepares the cards and they are added (undo available).
// Without a connection the same button opens the free key guide; the typed words wait in the box (draft).
import { h, icon, toast, sheet } from '../ui.js';
import { state, importCards, createList, removePending, pendingContext } from '../state.js';
import { header, switchLang, go } from '../main.js';
import { LANGS, parseCardPack, displayWord, cardKey } from '../model.js';
import { parseWordInput, looksLikeSentence, MAX_ENTRIES } from '../input.js';
import { cardPrompt } from '../prompts.js';
import * as ai from '../ai.js';
import { autoAddWords, remainingWords, resultSheet, aiErrorToast, queueForTomorrow } from '../quickadd.js';
import { openKeyGuide } from './keyguide.js';
import { cardView } from '../cardview.js';
import { pkey, focus } from '../profiles.js';

const draftKey = () => pkey('lk2.addDraft.' + state.lang);
const readDraft = () => { try { return localStorage.getItem(draftKey()) || ''; } catch (_) { return ''; } };
const writeDraft = v => { try { v ? localStorage.setItem(draftKey(), v) : localStorage.removeItem(draftKey()); } catch (_) {} };
const PLACEHOLDER = { en: 'look forward to\nresilient\nrun out of', de: 'auf jeden Fall\nder See\nsich freuen' };
// tests: the instruction the AI would get for the words in the box, those words, and how the box is emptied after saving
let lastPrompt = '', boxWords = [], clearBox = () => {};

export function render(ctx) {
  const L = LANGS[state.lang], auto = ai.hasKey(), prov = ai.provider();
  const ta = h('textarea.input.word-input#add-words', { rows: 4, placeholder: PLACEHOLDER[state.lang], 'aria-label': 'Kelimeler', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'enter' });
  ta.value = readDraft();
  const addLines = words => {
    const have = new Set(parseWordInput(ta.value, state.lang).entries.map(w => w.toLocaleLowerCase()));
    const extra = words.filter(w => w && !have.has(w.toLocaleLowerCase()));
    if (extra.length) ta.value = [ta.value.trim(), ...extra].filter(Boolean).join('\n');
  };
  if (ctx.query.kelime) addLines([ctx.query.kelime.trim()]);
  if (ctx.query.hazirla && state.pending.length) addLines(state.pending.map(p => p.word));
  const chips = h('div.word-chips#add-chips', { 'aria-live': 'polite' });
  const info = h('p.hint#add-info');
  let freshWords = [], retryWords = [];
  function keepUnfinished(sent, remaining) {
    retryWords = remaining;
    ta.value = parseWordInput(ta.value, L.code).entries.filter(w => !sent.includes(w) || remaining.includes(w)).join('\n');
    update();
  }

  // ----- connected: one button -----
  const progress = h('p.hint#add-progress', { 'aria-live': 'polite' });
  let running = null;
  const autoBtn = h('button.btn.primary.big.full#add-auto', { type: 'button', onclick: async () => {
    if (!ai.hasKey()) { openKeyGuide({ back: 'ekle' }); return; }
    if (running) { running.abort('cancel'); return; }
    if (!freshWords.length) { ta.focus(); return; }
    running = new AbortController();
    autoBtn.classList.add('busy'); autoBtn.replaceChildren('Durdur');
    const words = [...freshWords];
    try {
      const onProgress = (i, n, phase, secs) => { progress.textContent = phase === 'wait' ? `Yapay zekâ şu an yoğun; ${secs} saniye bekleyip devam ediyor… (${Math.min(words.length, i * ai.CHUNK)}/${words.length})` : i < n ? `Hazırlanıyor… ${Math.min(words.length, i * ai.CHUNK)}/${words.length}` : 'Kaydediliyor…'; };
      if (ai.reviewFirst()) {
        const text = await ai.prepareCards(L.code, words, { signal: running.signal, onProgress, context: pendingContext(words) });
        if (state.lang !== L.code || !ta.isConnected) return;
        progress.textContent = '';
        openPreview(text, words, remaining => keepUnfinished(words, remaining), () => autoBtn.click());
      }
      else {
        const r = await autoAddWords(words, { signal: running.signal, onProgress });
        progress.textContent = '';
        keepUnfinished(words, r.missing);
        if (r.saved.length && !r.missing.length && !r.invalid.length && r.saved.length <= 3) toast(`Eklendi: ${r.saved.map(displayWord).join(', ')}`);
        else resultSheet(r, { onRetry: () => autoBtn.click() });
        drawRecent();
      }
    } catch (e) {
      progress.textContent = '';
      if (state.lang !== L.code) return;
      if (e.code === 'quota-day') {
        // the words are not lost: they wait and are prepared automatically on a later day
        await queueForTomorrow(words);
        ta.value = parseWordInput(ta.value, state.lang).entries.filter(w => !words.includes(w)).join('\n'); update();
        toast(`Gemini’nin bugünkü ücretsiz sınırı doldu. ${words.length} kelime bekleme listesine alındı; yarın uygulamayı açınca kendiliğinden hazırlanır.`, 'info', 9000);
      } else aiErrorToast(e);
    }
    finally { running = null; autoBtn.classList.remove('busy'); drawAutoBtn(); }
  } });
  const drawAutoBtn = () => {
    if (running) return;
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
    recent.replaceChildren(...(last.length ? [h('div.section-head', h('h2', 'Son eklenenler'), h('a.link', { href: '#/kelimeler' }, 'Tümü')),
      h('div.card-list.compact', last.map(c => h('a.word-row', { href: '#/kelime/' + c.id },
        h('div.wr-main', h('span.wr-word', displayWord(c)), h('span.wr-tr', c.meanings.find(m => m.tr)?.tr || '')), c.level ? h('span.chip', c.level) : null)))] : []));
  }

  function update() {
    writeDraft(ta.value);
    const { entries, overflow } = parseWordInput(ta.value, state.lang);
    chips.replaceChildren(...entries.map(w => {
      const card = state.byKey.get(cardKey({ word: w, lang: state.lang })) || state.cards.find(c => displayWord(c).toLowerCase() === w.toLowerCase());
      return h('span.wchip', { class: card ? 'exists' : looksLikeSentence(w) ? 'warn' : '' },
        card ? h('a', { href: '#/kelime/' + card.id, title: 'Bu kelimenin kartı var' }, w, h('small', ' · var')) : h('span', w),
        h('button', { type: 'button', 'aria-label': w + ' kelimesini çıkar', onclick: () => {
          ta.value = parseWordInput(ta.value, state.lang).entries.filter(x => x !== w).join('\n'); update();
        } }, '×'));
    }));
    freshWords = entries.filter(w => !state.byKey.has(cardKey({ word: w, lang: state.lang })) && !state.cards.some(c => displayWord(c).toLowerCase() === w.toLowerCase()));
    const known = entries.length - freshWords.length;
    info.textContent = !entries.length ? `Her satıra bir kelime veya ifade. Virgülle de ayırabilirsin (en fazla ${MAX_ENTRIES}).`
      : [`${entries.length} kelime`, known ? `${known} tanesi zaten var` : '', overflow ? `${overflow} tanesi sınırı aştı` : '', entries.some(looksLikeSentence) ? 'sarı olanlar cümle gibi' : ''].filter(Boolean).join(' · ');
    lastPrompt = freshWords.length ? cardPrompt(state.lang, freshWords, { focus: focus() }) : ''; boxWords = entries;
    drawAutoBtn();
  }
  ta.addEventListener('input', update);
  ta.addEventListener('keydown', e => { if (auto && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); autoBtn.click(); } });

  clearBox = remaining => keepUnfinished([...boxWords], remaining);
  update(); drawRecent();
  const pendingLink = state.pending.length && !ctx.query.hazirla
    ? h('a.link.small#add-pending', { href: '#/ekle?hazirla=1' }, `Hikâyelerden bekleyen ${state.pending.length} kelimeyi ekle`) : null;
  const head = header('Kelime ekle', { backTo: '#/kartlar', sub: `${L.name} koleksiyonuna` });

  return h(auto ? 'section.screen.add.add-auto' : 'section.screen.add',
    head,
    h('div.step.add-box#add-step1', ta, chips, info, pendingLink, autoBtn, progress,
      h('p.hint.center#add-hint', auto ? `Anlamları, kullanım sıklığı, 5 örnek cümle ve çevirileri ${prov.short} hazırlar.`
        : 'Kartları yapay zekâ hazırlar. Bir kez bağlaman yeter: ücretsiz, 2 dakika. Yazdığın kelimeler burada bekler.')),
    recent);
}

/** The prepared cards before saving ("Eklemeden önce göster"). asked = the words that were sent. */
function openPreview(text, asked = [], onSaved = () => {}, onRetry = null) {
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
  previewSheet(parsed, asked, onSaved, onRetry);
}
/** Tests: the preview for a ready card pack, and the instruction for the words in the box. */
export const _test = { preview: text => openPreview(text, boxWords, clearBox), get prompt() { return lastPrompt; } };

function previewSheet(parsed, asked, onSaved, onRetry) {
  const items = parsed.items;
  const n = s => items.filter(i => i.status === s).length;
  const missing = remainingWords(asked, items);
  let listId = '';
  sheet(close => {
    const update = h('input', { type: 'checkbox', id: 'pv-update' });
    const listSel = h('select.input#pv-list', { 'aria-label': 'Listeye ekle' },
      h('option', { value: '' }, 'Listeye ekleme'), state.lists.map(l => h('option', { value: l.id }, l.name)), h('option', { value: '__new' }, '+ Yeni liste…'));
    listSel.addEventListener('change', async () => {
      if (listSel.value !== '__new') { listId = listSel.value; return; }
      const name = prompt('Yeni listenin adı:');
      try { if (name) { const l = await createList(name); listSel.insertBefore(h('option', { value: l.id }, l.name), listSel.lastElementChild); listSel.value = l.id; listId = l.id; } else listSel.value = listId; }
      catch (e) { toast(e.message, 'error'); listSel.value = listId; }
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
        if (!missing.length) go('#/kelimeler?yeni=1');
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
      state.lists.length || true ? h('label.field', h('span', 'İstersen bir listeye de ekle'), listSel) : null,
      h('div.row-end.sticky-actions', h('button.btn.ghost#pv-cancel', { type: 'button', onclick: () => close() }, 'İptal'), saveBtn, retryBtn));
  }, { title: 'Kaydetmeden önce kontrol et', wide: true });
}
const stat = (v, label, cls = '') => h('div.stat', { class: cls }, h('strong', String(v)), h('span', label));
