// "Ana ekrana ekle": the app opened in Safari / Chrome can be added to the Home Screen and then opens like an app
// (full screen, works offline, can show a number on its icon). iPhone never suggests it by itself, so the steps are
// shown with small drawings. Android Chrome may offer its own install prompt: then a real "Yükle" button appears.
import { h, icon, sheet } from '../ui.js';

export const isStandalone = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
export function platform() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'other';
}

let deferred = null; // Android Chrome's own install prompt, when it offers one
if (typeof window !== 'undefined') window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
export const canPromptInstall = () => !!deferred;
export async function promptInstall() {
  if (!deferred) return false;
  const e = deferred; deferred = null;
  e.prompt();
  const r = await e.userChoice.catch(() => null);
  return r?.outcome === 'accepted';
}

const SHARE = '<svg viewBox="0 0 24 24"><path d="M12 15V3.5M8 7l4-4 4 4M7 10H5.5v10.5h13V10H17"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
const svg = s => { const span = h('span.ico'); span.innerHTML = s; return span; };
const phone = (...body) => h('div.ih-shot', ...body);
// iOS 26 Safari: ⋯ next to the address bar › Paylaş › (scroll) Ana Ekrana Ekle › Ekle. Older iOS: the Share icon in the bar.
const IOS = [
  ['Safari’de adres çubuğunun yanındaki ⋯ düğmesine, sonra “Paylaş”a bas.',
    () => phone(h('div.ih-menu', h('div.ih-row.ih-hot', h('span', 'Paylaş'), svg(SHARE)), h('div.ih-row', 'Yer İmi Ekle')),
      h('div.ih-bar', h('span', '‹'), h('span.ih-url', 'aslnekrem.github.io'), h('span.ih-hot', '⋯'))),
    'Eski iPhone’larda: alttaki Paylaş simgesine bas.'],
  ['Listeyi aşağı kaydır, “Ana Ekrana Ekle”yi seç.',
    () => phone(h('div.ih-list', h('div.ih-row', 'Kopyala'), h('div.ih-row', 'Yer İmi Ekle'), h('div.ih-row.ih-hot', h('span', 'Ana Ekrana Ekle'), svg(PLUS))))],
  ['Sağ üstte “Ekle”ye bas. Simge ana ekranında belirir; bundan sonra oradan aç.',
    () => phone(h('div.ih-head', h('span', 'Vazgeç'), h('strong', 'Ana Ekrana Ekle'), h('span.ih-hot', 'Ekle')), h('div.ih-app', h('span.ih-icon', 'L'), h('span', 'LinguaKart')),
      h('div.ih-row.ih-toggle', h('span', 'Web uygulaması olarak aç'), h('span.ih-switch')))],
];
const ANDROID = [
  ['Chrome’da sağ üstteki ⋮ (üç nokta) menüsüne bas.', () => phone(h('div.ih-bar.ih-top', h('span.ih-url', 'linguakart'), h('span.ih-hot', '⋮')), h('div.ih-page', 'LinguaKart'))],
  ['“Uygulamayı yükle” ya da “Ana ekrana ekle”yi seç.', () => phone(h('div.ih-list', h('div.ih-row', 'Yeni sekme'), h('div.ih-row.ih-hot', 'Uygulamayı yükle'), h('div.ih-row', 'Ayarlar')))],
  ['“Yükle”ye bas. LinguaKart simgesi ana ekranında belirir; bundan sonra oradan aç.', () => phone(h('div.ih-head', h('strong', 'Uygulama yüklensin mi?'), h('span.ih-hot', 'Yükle')), h('div.ih-app', h('span.ih-icon', 'L'), h('span', 'LinguaKart')))],
];

/** The steps for this phone (with drawings). On a computer: open it on the phone. */
export function installSteps() {
  const p = platform();
  if (p === 'other') return h('div.ih', h('p', 'Bu sayfayı telefonunda aç (iPhone’da Safari, Android’de Chrome). Adımlar orada görünür.'));
  const steps = p === 'ios' ? IOS : ANDROID;
  return h('div.ih#install-steps',
    p === 'android' && canPromptInstall() ? h('button.btn.primary.full#install-now', { type: 'button', onclick: async e => { e.currentTarget.disabled = true; await promptInstall(); } }, icon('plus'), 'Uygulamayı yükle') : null,
    steps.map(([text, draw, alt], i) => h('div.ih-step', h('span.step-no', String(i + 1)), h('div', h('p', text), draw(), alt ? h('p.ih-alt', alt) : null))));
}
export const openInstallSteps = () => sheet(() => installSteps(), { title: 'Ana ekrana ekle' });

// ---------- the small banner on Bugün ----------
const HINT_KEY = 'lk2.installHintAt';
/** Shown on a phone, in the browser (not yet on the Home Screen), on the internet address; hidden for 14 days after "×". */
export function shouldHintInstall() {
  if (isStandalone() || platform() === 'other') return false;
  let debug = false, at = 0;
  try { debug = !!localStorage.getItem('lk2.debugInstall'); at = Number(localStorage.getItem(HINT_KEY)) || 0; } catch (_) {}
  if (location.protocol !== 'https:' && !debug) return false; // the home Wi-Fi address is only for trying things out
  return Date.now() - at > 14 * 864e5;
}
export function installBanner(onHide) {
  return h('div.banner.install-hint#install-hint', icon('plus'),
    h('div', h('strong', 'Uygulama gibi kullan'), h('p', 'Ana ekrana ekle: 3 adım. Tam ekran açılır, internetsiz çalışır.')),
    h('button.btn.small.primary#install-how', { type: 'button', onclick: () => openInstallSteps() }, 'Nasıl?'),
    h('button.icon-btn.small#install-hide', { type: 'button', 'aria-label': 'Gizle', onclick: () => { try { localStorage.setItem(HINT_KEY, String(Date.now())); } catch (_) {} onHide?.(); } }, icon('close')));
}
