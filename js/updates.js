// New versions arrive by themselves (2.17): the service worker downloads them in the background and the app switches
// to the new version quietly at a moment the person does not notice — when the app goes to the background or comes
// back to the front — never during an AI task, a study round, a quiz or while a book is open. Afterwards "Yenilikler"
// shows once what is new. No band and no question (the user's wish: the phone applies an update anyway once the app
// is fully closed, so asking only cost time). A first install shows nothing.
import { h, sheet } from './ui.js';
import { NOTES } from './whatsnew.js';

const SEEN = 'lk2.seenVersion';
let busyCount = 0, applying = false, firstInstall = true;

/** Long tasks (AI requests, pictures, background card renewal) hold the switch back until they are done. */
export async function busy(task) { busyCount++; try { return await task(); } finally { busyCount--; } }
export const isBusy = () => busyCount > 0;

// a study round, a quiz or a book is open: switching would end it
export const IN_USE = /^#\/(calis|quiz-oyna|resimli-oyun|oku\/|duzenle\/)/;
const safe = () => !busyCount && !IN_USE.test(location.hash);

/** Switches to a downloaded (waiting) version when it is safe. Returns true when it started. */
async function applyIfReady() {
  if (applying || firstInstall || !safe() || !navigator.serviceWorker) return false;
  const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
  if (!reg?.waiting || applying || !safe()) return false;
  applying = true;
  reg.waiting.postMessage({ type: 'lk-skip' });
  setTimeout(() => location.reload(), 4000); // controllerchange normally reloads sooner
  return true;
}

if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
  firstInstall = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (applying) location.reload(); });
}

/** -1, 0, 1 for dotted versions ("2.10.0" > "2.9.0"). Exported for tests. */
export function compareVersions(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}

/** Once after an update: what is new since the version this device last opened. Not on a first start. */
export function showWhatsNew(version) {
  let seen = null;
  try { seen = localStorage.getItem(SEEN); localStorage.setItem(SEEN, version); } catch (_) { return false; }
  if (!seen || compareVersions(seen, version) >= 0) return false;
  const news = NOTES.filter(n => compareVersions(n.version, seen) > 0 && compareVersions(n.version, version) <= 0);
  if (!news.length) return false;
  setTimeout(() => sheet(close => h('div.whatsnew#whatsnew',
    h('p.muted', `LinguaKart güncellendi (${version}).`),
    news.map(n => h('section', h('h3', n.title, h('small', ` · ${n.version}`)), h('ul', n.items.map(i => h('li', i))))),
    h('button.btn.primary.full#whatsnew-ok', { type: 'button', onclick: () => close() }, 'Tamam')), { title: 'Yenilikler' }), 700);
  return true;
}

let lastCheck = 0;
/** Starts it all (called once at boot with the running version). */
export function initUpdates(version) {
  showWhatsNew(version);
  if (!('serviceWorker' in navigator)) return;
  const check = () => {
    if (Date.now() - lastCheck < 30 * 60e3) return;
    lastCheck = Date.now();
    navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {});
  };
  document.addEventListener('visibilitychange', () => {
    applyIfReady(); // hidden: switch while nobody looks · visible: switch before the person starts doing something
    if (document.visibilityState === 'visible') check();
  });
  applyIfReady(); // downloaded in an earlier session and the app was not closed: switch now, before anything starts
  setTimeout(check, 5000);
}
export const _test = { applyIfReady, setFirstInstall: v => { firstInstall = v; }, get busyCount() { return busyCount; } };
