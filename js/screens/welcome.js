// Hoş geldin: the first start of a new person (or a new profile) — name, language, Home Screen, free AI key,
// first word. Every step can be skipped; "Geç" ends it. The step is remembered (a trip to Safari for the key).
import { h, icon } from '../ui.js';
import { go } from '../main.js';
import { state, loadLang } from '../state.js';
import { LANGS } from '../model.js';
import * as P from '../profiles.js';
import * as db from '../db.js';
import { speakButton } from '../cardview.js';
import { hasKey } from '../ai.js';
import { openKeyGuide } from './keyguide.js';
import { isStandalone, platform, installSteps } from './install.js';

const SAMPLES = {
  en: [
    ['the key', 'anahtar', 'My key is in my bag.', 'Anahtarım çantamda.'],
    ['the window', 'pencere', 'Please open the window.', 'Lütfen pencereyi aç.'],
    ['to wait', 'beklemek', 'We wait for the bus.', 'Otobüsü bekliyoruz.'],
  ],
  de: [
    ['der Schlüssel', 'anahtar', 'Mein Schlüssel ist in der Tasche.', 'Anahtarım çantada.'],
    ['das Fenster', 'pencere', 'Das Fenster ist offen.', 'Pencere açık.'],
    ['warten', 'beklemek', 'Wir warten auf den Bus.', 'Otobüsü bekliyoruz.'],
  ],
};
const STEP_KEY = 'lk2.welcomeStep';
const remember = id => { try { id ? localStorage.setItem(STEP_KEY, id) : localStorage.removeItem(STEP_KEY); } catch (_) {} };

/** A new person: welcome not finished yet and no cards in either language. */
export async function needsWelcome() {
  if (await db.getMeta('welcomeDone')) return false;
  const [en, de] = await Promise.all([db.all('cards', 'en'), db.all('cards', 'de')]);
  return !en.length && !de.length;
}
async function finish(to) {
  await db.setMeta('welcomeDone', true);
  await db.setMeta('guideSeen', true); // the tours stay under Profil › Nasıl kullanılır?
  remember(null);
  go(to, { replace: true });
}

export function render(ctx) {
  // fixed order; each step decides whether it is needed (the name step is decided once: renaming must not move the steps)
  const ALL = ['hello', 'name', 'lang', 'sample', 'install', 'ai', 'done'];
  const needName = P.current().name === 'Ben';
  const wanted = s => (s === 'name' ? needName : s === 'install' ? !isStandalone() && platform() !== 'other' : s === 'ai' ? !hasKey() : true);
  const after = s => ALL.slice(ALL.indexOf(s) + 1).find(wanted) || 'done';
  let id = (() => { try { return localStorage.getItem(STEP_KEY); } catch (_) { return null; } })();
  if (!ALL.includes(id)) id = 'hello';
  if (!wanted(id)) id = after(id);
  const steps = () => ALL.filter(s => wanted(s) || s === id);
  const root = h('section.welcome.fs#welcome');
  const next = () => { id = after(id); draw(); };

  let sampleIndex = 0, revealed = false, enteringWord = false;
  function page() {
    const L = LANGS[state.lang];
    switch (id) {
      case 'hello': return [
        h('div.wl-logo', 'L'),
        h('h1', 'LinguaKart’a hoş geldin'),
        h('ul.wl-list',
          h('li', icon('plus'), h('span', 'Kelime ekle: anlamı ve örnekleri kendiliğinden gelir.')),
          h('li', icon('repeat'), h('span', 'Kart ve Quiz ile tekrar et.')),
          h('li', icon('book'), h('span', 'Kendi kelimelerinle hikâye oku, dinle.'))),
        h('button.btn.primary.big.full#wl-next', { type: 'button', onclick: next }, 'Başlayalım')];
      case 'name': {
        const input = h('input.input#wl-name', { placeholder: 'Adın (ör. Ayşe)', maxlength: 30, autocomplete: 'given-name' });
        const err = h('p.hint#wl-name-err', { 'aria-live': 'polite' });
        const save = () => {
          if (input.value.trim()) { try { P.renameProfile(P.currentId(), input.value); } catch (e) { err.textContent = e.message; return; } }
          next();
        };
        input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
        return [h('h1', 'Adın ne?'), input, err,
          h('button.btn.primary.big.full#wl-next', { type: 'button', onclick: save }, 'Devam')];
      }
      case 'lang': return [
        h('h1', 'Hangi dili öğreniyorsun?'),
        h('div.wl-langs#wl-langs', Object.values(LANGS).map(x => h('button.wl-lang', { type: 'button', class: x.code === state.lang ? 'on' : '', dataset: { lang: x.code },
          onclick: async () => { await loadLang(x.code); document.documentElement.dataset.lang = x.code; next(); } },
          h('strong', x.short), h('span', x.name)))),
        h('p.hint', 'Sonra Bugün ekranındaki EN/DE düğmesiyle değiştirebilirsin.')];
      case 'sample': {
        const samples = SAMPLES[state.lang];
        const [word, meaning, example, translation] = samples[sampleIndex];
        if (enteringWord) {
          const key = P.pkey('lk2.addDraft.' + L.code);
          const input = h('input.input#wl-word', { placeholder: L.name + ' kelimen', 'aria-label': 'Kendi kelimen', autocapitalize: 'off' });
          try { input.value = localStorage.getItem(key) || ''; } catch (_) {}
          input.addEventListener('input', () => { try { localStorage.setItem(key, input.value); } catch (_) {} });
          input.addEventListener('keydown', e => { if (e.key === 'Enter') next(); });
          return [h('h1', 'Kendi kelimeni ekle'), input, h('p.hint', 'Kelimen kurulum bitince Ekle ekranında seni bekleyecek.'),
            h('button.btn.primary.big.full#wl-next', { type: 'button', onclick: next }, 'Kuruluma devam et')];
        }
        return [
          h('h1', 'İlk kartını dene'),
          h('article.sample-card', h('div.cv-head', h('h2.cv-word', word), speakButton(word, state.lang)),
            revealed ? h('div.sample-answer', h('strong', meaning), h('p', example), h('p.muted', translation)) :
              h('button.btn.soft#wl-reveal', { type: 'button', onclick: () => { revealed = true; draw(); } }, 'Anlamını gör')),
          revealed ? h('button.btn.primary.big.full#wl-own', { type: 'button', onclick: () => { enteringWord = true; draw(); root.querySelector('#wl-word')?.focus(); } }, 'Kendi kelimeni ekle') : null,
          revealed ? h('button.link', { type: 'button', onclick: () => { sampleIndex = (sampleIndex + 1) % samples.length; revealed = false; draw(); } }, 'Başka örnek gör') : null,
          h('button.btn.ghost.full#wl-next', { type: 'button', onclick: next }, 'Kuruluma devam et')];
      }
      case 'install': return [
        h('h1', 'Telefonuna uygulama gibi ekle'),
        h('p.muted', 'Tam ekran açılır, internetsiz de çalışır.'),
        installSteps(),
        h('button.btn.primary.big.full#wl-next', { type: 'button', onclick: next }, 'Tamam, devam'),
        h('button.btn.ghost.full#wl-later', { type: 'button', onclick: next }, 'Şimdi değil')];
      case 'ai': return [
        h('h1', 'Yapay zekâyı bağla'),
        h('p', 'Kelimeyi yazarsın, kart kendiliğinden hazırlanır. Hikâyeler de tek dokunuşla yazılır.'),
        h('p.muted', 'Ücretsiz. Google hesabınla 2 dakikada kendi anahtarını alırsın.'),
        h('button.btn.primary.big.full#wl-key', { type: 'button', onclick: () => openKeyGuide({ back: 'hosgeldin', start: 0 }) }, icon('spark'), 'Adım adım göster'),
        h('button.btn.ghost.full#wl-later', { type: 'button', onclick: next }, 'Sonra bağlarım')];
      default: return [
        h('div.wl-logo.ok', icon('check')),
        h('h1', `Hazırsın${P.current().name !== 'Ben' ? ', ' + P.current().name : ''}!`),
        h('p.muted', `${L.name} öğreniyorsun.${hasKey() ? ' Yapay zekâ bağlı.' : ' Yapay zekâyı sonra Profil’den bağlayabilirsin.'}`),
        h('button.btn.primary.big.full#wl-add', { type: 'button', onclick: () => finish('#/ekle') }, icon('plus'), 'İlk kelimeni ekle'),
        h('button.btn.ghost.full#wl-home', { type: 'button', onclick: () => finish('#/kartlar') }, 'Önce etrafa bakayım')];
    }
  }
  function draw() {
    remember(id);
    const list = steps(), at = Math.max(0, list.indexOf(id));
    root.replaceChildren(
      h('div.wl-top', h('div.wl-dots', list.map((_, i) => h('span', { class: i === at ? 'on' : i < at ? 'done' : '' }))),
        id !== 'done' ? h('button.btn.small.ghost#wl-skip', { type: 'button', onclick: () => finish('#/kartlar') }, 'Geç') : h('span')),
      h('div.wl-body', ...page().filter(Boolean)));
  }
  draw();
  return root;
}
