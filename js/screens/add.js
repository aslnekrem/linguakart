// Kelime ekle. Connected AI: type words, press "Ekle", cards are added directly (undo available).
// Without a connection: words -> instruction to any AI chat -> paste the answer -> preview -> save.
import { h, icon, toast, sheet } from '../ui.js';
import { state, importCards, createList, removePending } from '../state.js';
import { header, switchLang, go } from '../main.js';
import { LANGS, parseCardPack, displayWord, cardKey } from '../model.js';
import { parseWordInput, looksLikeSentence, MAX_ENTRIES } from '../input.js';
import { cardPrompt } from '../prompts.js';
import * as ai from '../ai.js';
import { autoAddWords, resultSheet, aiErrorToast, queueForTomorrow } from '../quickadd.js';
import { sendBox, pasteBox } from '../bridge.js';
import { cardView } from '../cardview.js';
import { pkey, focus } from '../profiles.js';

const draftKey = () => pkey('lk2.addDraft.' + state.lang);
const readDraft = () => { try { return localStorage.getItem(draftKey()) || ''; } catch (_) { return ''; } };
const writeDraft = v => { try { v ? localStorage.setItem(draftKey(), v) : localStorage.removeItem(draftKey()); } catch (_) {} };
const PLACEHOLDER = { en: 'look forward to\nresilient\nrun out of', de: 'auf jeden Fall\nder See\nsich freuen' };

export function render(ctx) {
  const L = LANGS[state.lang], auto = ai.hasKey(), prov = ai.provider();
  const ta = h('textarea.input.word-input#add-words', { rows: auto ? 4 : 5, placeholder: PLACEHOLDER[state.lang], 'aria-label': 'Kelimeler', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'enter' });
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
  let freshWords = [];

  // ----- connected: one button -----
  const progress = h('p.hint#add-progress', { 'aria-live': 'polite' });
  let running = null;
  const autoBtn = h('button.btn.primary.big.full#add-auto', { type: 'button', onclick: async () => {
    if (running) { running.abort('cancel'); return; }
    if (!freshWords.length) { ta.focus(); return; }
    running = new AbortController();
    autoBtn.classList.add('busy'); autoBtn.replaceChildren('Durdur');
    const words = [...freshWords];
    try {
      const onProgress = (i, n, phase, secs) => { progress.textContent = phase === 'wait' ? `Yapay zekâ şu an yoğun; ${secs} saniye bekleyip devam ediyor… (${Math.min(words.length, i * ai.CHUNK)}/${words.length})` : i < n ? `Hazırlanıyor… ${Math.min(words.length, i * ai.CHUNK)}/${words.length}` : 'Kaydediliyor…'; };
      if (ai.reviewFirst()) { const text = await ai.prepareCards(state.lang, words, { signal: running.signal, onProgress }); progress.textContent = ''; openPreview(text); }
      else {
        const r = await autoAddWords(words, { signal: running.signal, onProgress });
        progress.textContent = '';
        ta.value = parseWordInput(ta.value, state.lang).entries.filter(w => !words.includes(w)).join('\n'); update();
        if (r.saved.length && !r.missing.length && !r.invalid.length && r.saved.length <= 3) toast(`Eklendi: ${r.saved.map(displayWord).join(', ')}`);
        else resultSheet(r);
        drawRecent();
      }
    } catch (e) {
      progress.textContent = '';
      if (e.code === 'quota-day') {
        // the words are not lost: they wait and are prepared automatically on a later day
        await queueForTomorrow(words);
        ta.value = parseWordInput(ta.value, state.lang).entries.filter(w => !words.includes(w)).join('\n'); update();
        toast(`Gemini’nin bugünkü ücretsiz sınırı doldu. ${words.length} kelime bekleme listesine alındı; yarın uygulamayı açınca kendiliğinden hazırlanır.`, 'info', 9000);
      } else aiErrorToast(e);
    }
    finally { running = null; autoBtn.classList.remove('busy'); drawAutoBtn(); }
  } });
  const drawAutoBtn = () => { if (!running) { autoBtn.replaceChildren(icon('plus'), freshWords.length > 1 ? `${freshWords.length} kelimeyi ekle` : 'Ekle'); autoBtn.disabled = !freshWords.length; } };
  const recent = h('div#add-recent');
  function drawRecent() {
    const last = [...state.cards].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
    recent.replaceChildren(...(last.length ? [h('div.section-head', h('h2', 'Son eklenenler'), h('a.link', { href: '#/kelimeler' }, 'Tümü')),
      h('div.card-list.compact', last.map(c => h('a.word-row', { href: '#/kelime/' + c.id },
        h('div.wr-main', h('span.wr-word', displayWord(c)), h('span.wr-tr', c.meanings.find(m => m.tr)?.tr || '')), c.level ? h('span.chip', c.level) : null)))] : []));
  }

  // ----- copy-paste bridge (any AI chat) -----
  const send = sendBox('add');
  const paste = pasteBox('add', text => openPreview(text));
  const stepNo = n => h('span.step-no', String(n));
  const sendStep = h('div.step#add-step2', { hidden: true }, h('h2.step-title', stepNo(2), 'Yapay zekâya gönder'), send.el);
  const pasteNo = stepNo(3);
  const pasteStep = h('div.step#add-step3', h('h2.step-title', pasteNo, 'Cevabı yapıştır'), paste.el);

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
    sendStep.hidden = !freshWords.length;
    pasteNo.textContent = sendStep.hidden ? '2' : '3';
    send.update(freshWords.length ? cardPrompt(state.lang, freshWords, { focus: focus() }) : '');
    drawAutoBtn();
  }
  ta.addEventListener('input', update);
  ta.addEventListener('keydown', e => { if (auto && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); autoBtn.click(); } });

  function openPreview(text) {
    let parsed;
    try { parsed = parseCardPack(text, state.lang, state.byKey); }
    catch (e) {
      if (e.wrongLang) {
        sheet(close => h('div', h('p', e.message), h('div.row-end',
          h('button.btn.ghost', { type: 'button', onclick: () => close() }, 'Vazgeç'),
          h('button.btn.primary', { type: 'button', onclick: async () => { close(); await switchLang(e.wrongLang); setTimeout(() => go('#/ekle'), 0); toast(`${LANGS[e.wrongLang].name}ya geçildi. Cevabı yeniden yapıştır.`, 'info', 4000); } },
            `${LANGS[e.wrongLang].name}ya geç`))), { title: 'Farklı dil' });
      } else toast(e.message, 'error');
      return;
    }
    const asked = parseWordInput(ta.value, state.lang).entries;
    previewSheet(parsed, asked, () => { ta.value = ''; paste.clear(); update(); });
  }
  update(); drawRecent();
  const pendingLink = state.pending.length && !ctx.query.hazirla
    ? h('a.link.small#add-pending', { href: '#/ekle?hazirla=1' }, `Hikâyelerden bekleyen ${state.pending.length} kelimeyi ekle`) : null;
  const head = header('Kelime ekle', { backTo: '#/kartlar', sub: `${L.name} koleksiyonuna` });

  if (auto) {
    return h('section.screen.add.add-auto',
      head,
      h('div.step.add-box#add-step1', ta, chips, info, pendingLink, autoBtn, progress,
        h('p.hint.center', `Anlam, kullanım sıklığı, 5 örnek cümle ve çevirileri ${prov.short} hazırlar.`)),
      h('details.more#add-manual', h('summary', 'Dosyadan ekle'), pasteStep),
      recent);
  }
  return h('section.screen.add',
    head,
    h('a.promo#add-ai-hint', { href: '#/ai' }, icon('spark'),
      h('span', h('strong', 'Daha kolayı: yaz ve ekle'), h('small', 'Bir yapay zekâyı bağla; kartlar kendiliğinden hazırlanıp eklensin. Gemini ile ücretsiz.')), icon('chevron')),
    h('div.step#add-step1', h('h2.step-title', stepNo(1), 'Kelimeleri yaz'), ta, info, chips, pendingLink),
    sendStep, pasteStep);
}

function previewSheet(parsed, asked, onSaved) {
  const items = parsed.items;
  const n = s => items.filter(i => i.status === s).length;
  const got = new Set(items.filter(i => i.draft).flatMap(i => [i.draft.word.toLowerCase(), displayWord(i.draft).toLowerCase()]));
  const missing = asked.filter(w => !got.has(w.toLowerCase()) && !state.byKey.has(cardKey({ word: w, lang: state.lang })));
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
    const refresh = () => {
      const k = n('new') + (update.checked ? n('existing') : 0);
      saveBtn.textContent = k ? `${k} kartı kaydet` : 'Kaydedilecek kart yok';
      saveBtn.disabled = !k;
    };
    update.addEventListener('change', refresh); refresh();
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true;
      try {
        const saved = await importCards(items, { listId: listId || null, updateExisting: update.checked });
        await removePending(saved.map(c => c.word));
        close(); onSaved();
        toast(`${saved.length} kart kaydedildi.`);
        go('#/kelimeler?yeni=1');
      } catch (e) { saveBtn.disabled = false; toast('Kaydedilemedi, hiçbir şey değişmedi: ' + e.message, 'error'); }
    });
    return h('div.preview',
      h('div.stat-row', stat(items.length, 'Toplam'), stat(n('new'), 'Yeni'), stat(n('existing'), 'Zaten var'), stat(n('invalid'), 'Hatalı', n('invalid') ? 'bad' : '')),
      missing.length ? h('p.warn#pv-missing', `Yapay zekâ bu kelimeler için kart vermemiş: ${missing.join(', ')}. Talimatı yeniden gönderebilirsin.`) : null,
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
      h('div.row-end.sticky-actions', h('button.btn.ghost#pv-cancel', { type: 'button', onclick: () => close() }, 'İptal'), saveBtn));
  }, { title: 'Kaydetmeden önce kontrol et', wide: true });
}
const stat = (v, label, cls = '') => h('div.stat', { class: cls }, h('strong', String(v)), h('span', label));
