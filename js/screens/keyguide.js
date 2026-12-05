// "Ücretsiz anahtar" — a full-screen walkthrough (#/anahtar) for getting a free Gemini key, with small drawings of
// what Google shows. Short steps that work whatever language Google shows the page in (new accounts may land on
// "Playground"). Pasting the key into the box connects at once: no paste button on iPhone, where Safari's own
// "Yapıştır" menu is the reliable way. The step is kept for an hour while the person is away in AI Studio (a Home
// Screen app may be closed by the phone meanwhile); leaving the screen inside the app forgets it.
import { h, icon, toast, canReadClipboard, readClipboard } from '../ui.js';
import { go, backTo } from '../main.js';
import * as ai from '../ai.js';

const URL_KEYS = 'https://aistudio.google.com/apikey';
const STEP_KEY = 'lk2.keyGuideStep';
const load = () => { try { const v = JSON.parse(localStorage.getItem(STEP_KEY) || 'null'); return v && Date.now() - v.at < 3600e3 ? v : null; } catch (_) { return null; } };
const save = v => { try { v ? localStorage.setItem(STEP_KEY, JSON.stringify({ ...v, at: Date.now() })) : localStorage.removeItem(STEP_KEY); } catch (_) {} };
export const guideInProgress = () => load() != null;

/** Opens the walkthrough screen. `back` = the screen to return to after connecting or closing (e.g. 'ai', 'hosgeldin'). */
export function openKeyGuide({ back = 'ai', start = null } = {}) {
  const was = load();
  save({ step: start ?? was?.step ?? 0, back });
  go(`#/anahtar?geri=${back}`);
}
export const keyGuideButton = ({ back = 'ai' } = {}) => h('button.btn.primary.full.big#ai-howto', { type: 'button', onclick: () => openKeyGuide({ back }) },
  icon('spark'), 'Ücretsiz anahtar al: adım adım');

// small drawings (not screenshots)
const browser = (url, ...body) => h('div.kg-shot', h('div.kg-bar', h('span.kg-dot'), h('span.kg-url', url)), h('div.kg-body', ...body));
const SHOTS = [
  () => browser('aistudio.google.com', h('div.kg-logo', 'Google AI Studio'), h('div.kg-field', 'ad.soyad@gmail.com')),
  () => browser('aistudio.google.com', h('div.kg-row', h('span.kg-menu.kg-pulse', '☰'), h('span.kg-title', 'Playground')),
    h('div.kg-list', h('span', 'Dashboard'), h('span', 'Documentation'), h('span.kg-hot', 'Get API key'))),
  () => browser('aistudio.google.com/apikey', h('div.kg-btn', '+ Create API key'), h('div.kg-key', h('span', 'AQ.Ab12Cd…'), h('span.kg-copy.kg-pulse', icon('copy')))),
];
const STEPS = [
  { title: 'AI Studio’yu aç', text: 'Google hesabınla (Gmail) gir. Ücretsizdir, kart bilgisi istemez. Bir onay ekranı çıkarsa kabul et.', open: true },
  { title: 'Anahtar sayfasını bul', text: '“Create API key” düğmesini görüyorsan sonraki adıma geç. “Playground” gibi başka bir sayfa açıldıysa sol üstteki ☰ menüsüne bas, “Get API key”i seç.' },
  { title: 'Anahtarı oluştur ve kopyala', text: '“Create API key”e bas (bir soru çıkarsa onayla). Sonra anahtarın yanındaki kopyala simgesine bas. Listede zaten bir anahtar varsa onu kopyalaman yeter.',
    note: 'Almanca sayfada: “API-Schlüssel erstellen” · Türkçe sayfada: “API anahtarı oluştur”' },
  { title: 'Buraya yapıştır', paste: true },
];

export function render(ctx) {
  const was = load();
  const back = '#/' + (ctx.query.geri || was?.back || 'ai');
  let step = Math.min(STEPS.length - 1, was?.step ?? 0), done = false;
  const root = h('section.keyguide.fs#key-guide');
  const leave = () => { save(null); backTo(back); };
  ctx.onLeave(() => { if (!done) save(null); }); // left inside the app (not a trip to AI Studio): start fresh next time

  function pasteStep() {
    const status = h('p.kg-status#kg-status', { 'aria-live': 'polite' });
    const input = h('textarea.input.mono#kg-key', { rows: 2, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Anahtar', placeholder: 'Buraya basılı tut › Yapıştır' });
    let busy = false;
    const connect = async () => {
      const k = input.value.trim();
      if (!k) { input.focus(); status.textContent = 'Önce kutuya basılı tutup “Yapıştır”ı seç.'; return; }
      if (!ai.detectProvider(k)) { status.textContent = 'Bu bir anahtara benzemiyor. Anahtarın tamamını kopyaladığından emin ol (AQ. ya da AIza ile başlar).'; return; }
      if (busy) return;
      busy = true; status.textContent = 'Bağlanılıyor…';
      try {
        const r = await ai.connect(k);
        done = true; save(null);
        toast(`Bağlandı: ${ai.PROVIDERS[r.provider].name}. Artık kelimeyi yazıp “Ekle”ye basman yeter.`, 'ok', 5000);
        backTo(back);
      } catch (e) { status.textContent = e.message; busy = false; }
    };
    input.addEventListener('input', () => { const v = input.value.trim(); if (v.length >= 30 && ai.detectProvider(v)) connect(); }); // a pasted key connects by itself
    return h('div.col.kg-paste',
      h('p.kg-text', 'Kutuya parmağını basılı tut, çıkan ', h('strong', '“Yapıştır”'), 'a bas. Anahtar tanınınca kendiliğinden bağlanır.'),
      input,
      canReadClipboard() ? h('button.btn.ghost.full#kg-paste', { type: 'button', onclick: async () => {
        const t = await readClipboard();
        if (t) { input.value = t.trim(); input.dispatchEvent(new Event('input')); } else { input.focus(); status.textContent = 'Kutuya basılı tutup “Yapıştır”ı seç.'; }
      } }, icon('paste'), 'Panodan yapıştır') : null,
      h('button.btn.primary.full#kg-connect', { type: 'button', onclick: connect }, icon('check'), 'Bağla'),
      status,
      h('p.kg-note', 'Anahtar yalnız bu telefonda saklanır.'));
  }

  function draw() {
    save({ step, back: back.slice(2) });
    const s = STEPS[step];
    root.replaceChildren(
      h('div.kg-top',
        h('button.icon-btn#kg-close', { type: 'button', 'aria-label': 'Kapat', onclick: leave }, icon('close')),
        h('div.kg-dots', STEPS.map((_, i) => h('span', { class: i === step ? 'on' : i < step ? 'done' : '' }))),
        h('span.kg-step', `${step + 1} / ${STEPS.length}`)),
      h('div.kg-main',
        h('h1.kg-h', s.title),
        SHOTS[step] ? SHOTS[step]() : null,
        s.note ? h('p.kg-note', s.note) : null,
        s.text ? h('p.kg-text', s.text) : null,
        s.open ? h('a.btn.primary.full.big#kg-open', { href: URL_KEYS, target: '_blank', rel: 'noopener',
          onclick: () => setTimeout(() => { step = 1; draw(); }, 400) }, icon('external'), 'AI Studio’yu aç') : null,
        s.open ? h('p.kg-note', 'Ayrı bir pencerede açılır. Bu adımlar burada seni bekler; dönünce kaldığın yerden devam edersin.') : null,
        s.paste ? pasteStep() : null),
      h('div.kg-nav',
        step > 0 ? h('button.btn.ghost#kg-back', { type: 'button', onclick: () => { step--; draw(); } }, '‹ Geri') : h('span'),
        step < STEPS.length - 1 ? h('button.btn.primary#kg-next', { type: 'button', onclick: () => { step++; draw(); } }, 'İleri ›') : h('span')));
    root.scrollTop = 0;
  }
  draw();
  return root;
}
