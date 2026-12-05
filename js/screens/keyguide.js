// "Ücretsiz anahtar: adım adım" — a very simple walkthrough for getting a free Gemini key, with small drawings of
// the screens the person will see. Everyone gets their own key with their own Google account, so everyone has their
// own free daily limit. The last step connects at once. The step is remembered while the person is away in Safari.
import { h, icon, toast, sheet, fill, canReadClipboard, readClipboard } from '../ui.js';
import * as ai from '../ai.js';

const URL_KEYS = 'https://aistudio.google.com/apikey';
const STEP_KEY = 'lk2.keyGuideStep';
// kept for an hour in localStorage: a Home Screen app may be closed by the phone while the person is in Safari
const remember = n => { try { n == null ? localStorage.removeItem(STEP_KEY) : localStorage.setItem(STEP_KEY, JSON.stringify({ step: n, at: Date.now() })); } catch (_) {} };
const remembered = () => { try { const v = JSON.parse(localStorage.getItem(STEP_KEY) || 'null'); return v && Date.now() - v.at < 3600e3 ? v.step : null; } catch (_) { return null; } };
export const guideInProgress = () => remembered() != null;

// small drawings (not screenshots): they look alike in every language Google shows the page in
const browser = (url, ...body) => h('div.kg-shot', h('div.kg-bar', h('span.kg-dot'), h('span.kg-url', url)), h('div.kg-body', ...body));
const SHOTS = [
  () => browser('aistudio.google.com/apikey', h('div.kg-logo', 'Google AI Studio'), h('p.kg-mute', 'Gemini API')),
  () => browser('accounts.google.com', h('div.kg-logo', 'Google'), h('p', 'Oturum açın'), h('div.kg-field', 'ad.soyad@gmail.com'), h('div.kg-btn.kg-right', 'İleri')),
  () => browser('aistudio.google.com/apikey', h('p.kg-title', 'API Keys'), h('div.kg-btn.kg-pulse', '+ Create API key'), h('p.kg-mute', 'API anahtarı oluştur · API-Schlüssel erstellen')),
  () => browser('aistudio.google.com/apikey', h('p.kg-title', 'API key'), h('div.kg-key', h('span', 'AQ.Ab12Cd…'), h('span.kg-copy.kg-pulse', icon('copy')))),
];

const STEPS = [
  { title: 'Google AI Studio’yu aç', text: 'Aşağıdaki düğmeye bas. Google’ın ücretsiz anahtar sayfası açılır.', action: true },
  { title: 'Google hesabınla gir', text: 'Gmail hesabın yeterli. Kredi kartı istenmez, ücretsizdir. İlk girişte kullanım koşullarını onaylaman istenebilir: kutuyu işaretleyip devam et.' },
  { title: '“Create API key”e bas', text: 'Sayfa Türkçe açılırsa “API anahtarı oluştur”, Almanca açılırsa “API-Schlüssel erstellen” yazar. Proje sorulursa önerileni seç ve onayla.' },
  { title: 'Anahtarı kopyala', text: 'Anahtar “AQ.” ya da “AIza” ile başlar. Yanındaki kopyala simgesine bas. Sonra LinguaKart’a geri dön.' },
  { title: 'Buraya yapıştır ve bağla', text: 'Anahtar yalnız bu telefonda saklanır. Kimseyle paylaşma: herkes kendi anahtarını alırsa herkesin ücretsiz günlük sınırı ayrı olur.', connect: true },
];

/** Opens the walkthrough (at the remembered step after a trip to Safari). onConnected runs after a successful connection. */
export function openKeyGuide({ start = null, onConnected = null } = {}) {
  let step = Math.min(STEPS.length - 1, start ?? remembered() ?? 0);
  sheet(close => {
    const box = h('div.kg#key-guide');
    const draw = () => {
      remember(step);
      const s = STEPS[step];
      const dots = h('div.kg-dots', STEPS.map((_, i) => h('span', { class: i === step ? 'on' : i < step ? 'done' : '' })));
      let body = null;
      if (s.action) body = h('a.btn.primary.full#kg-open', { href: URL_KEYS, target: '_blank', rel: 'noopener', onclick: () => { step = 1; remember(1); setTimeout(draw, 300); } }, icon('external'), 'AI Studio’yu aç');
      if (s.connect) {
        const input = h('input.input.mono#kg-key', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Anahtarı buraya yapıştır (uzun bas › Yapıştır)' });
        const status = h('p.hint#kg-status', { 'aria-live': 'polite' });
        const paste = canReadClipboard() ? h('button.btn.ghost#kg-paste', { type: 'button', onclick: async () => {
          const t = await readClipboard(); if (t) input.value = t.trim(); else toast('Panoda metin yok. Önce anahtarı kopyala.', 'info');
        } }, icon('paste'), 'Yapıştır') : null;
        const go = h('button.btn.primary.full#kg-connect', { type: 'button', onclick: async () => {
          if (!input.value.trim()) { input.focus(); toast('Önce anahtarı yapıştır.', 'info'); return; }
          go.disabled = true; status.textContent = 'Bağlanılıyor… (birkaç saniye sürebilir)';
          try {
            const r = await ai.connect(input.value);
            remember(null); close();
            toast(`Bağlandı: ${ai.PROVIDERS[r.provider].name}. Artık kelimeyi yazıp “Ekle”ye basman yeter.`, 'ok', 5000);
            onConnected?.();
          } catch (e) { go.disabled = false; status.textContent = e.message; }
        } }, icon('check'), 'Bağla');
        body = h('div.col', h('div.row', input, paste), go, status);
      }
      fill(box,
        dots,
        h('p.kg-step', `Adım ${step + 1} / ${STEPS.length}`),
        h('h3.kg-h', s.title),
        SHOTS[step] ? SHOTS[step]() : null,
        h('p', s.text),
        body,
        h('div.row-between.kg-nav',
          step > 0 ? h('button.btn.ghost#kg-back', { type: 'button', onclick: () => { step--; draw(); } }, '‹ Geri') : h('span'),
          step < STEPS.length - 1 ? h('button.btn.primary#kg-next', { type: 'button', onclick: () => { step++; draw(); } }, 'İleri ›') : null));
    };
    draw();
    return box;
  }, { title: 'Ücretsiz anahtar: adım adım', onClose: () => {} });
}

/** Big entry point used on the AI screen and elsewhere. */
export const keyGuideButton = (opts = {}) => h('button.btn.primary.full.big#ai-howto', { type: 'button', onclick: () => openKeyGuide({ start: guideInProgress() ? null : 0, ...opts }) },
  icon('spark'), 'Adım adım göster: ücretsiz anahtar al (2 dakika)');
