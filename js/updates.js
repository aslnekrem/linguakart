// New versions: a small band shows the download ("Yeni sürüm indiriliyor… %80"), then "hazır · Yenile"; after the
// update the highlights are shown once ("Yenilikler"). No server and no notifications: the app looks for a new version
// when it opens and when it comes back to the foreground. A first install (no app yet) shows nothing.
import { h, icon, sheet, fill } from './ui.js';
import { NOTES } from './whatsnew.js';

const SEEN = 'lk2.seenVersion';
let band = null, firstInstall = true;
// Listen from the first moment (module load), not at the end of start-up: on a cold start the browser fetches the new
// version in the first second, and messages sent before a listener exists are lost (no band, no "hazır").
if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
  firstInstall = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('message', e => handleMessage(e.data));
  try { navigator.serviceWorker.startMessages(); } catch (_) {}
}

/** -1, 0, 1 for dotted versions ("2.10.0" > "2.9.0"). Exported for tests. */
export function compareVersions(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}

function show(text, frac, readyVersion = null) {
  if (!band) { band = h('div.update-band#update-band', { role: 'status', 'aria-live': 'polite' }); document.body.append(band); }
  const pct = Math.round(frac * 100);
  fill(band, // fill, not replaceChildren: that would write the empty parts as "null"
    h('div.ub-text', h('strong', text), readyVersion ? h('small', 'Yenilikleri görmek için yenile. Yenilemezsen ana sekmeye geçince kendisi uygulanır.') : null),
    readyVersion ? h('button.btn.small.light#update-reload', { type: 'button', onclick: () => location.reload() }, 'Yenile') : null,
    readyVersion ? h('button.icon-btn.small#update-later', { type: 'button', 'aria-label': 'Sonra', onclick: () => { band?.remove(); band = null; } }, icon('close')) : null,
    h('div.ub-bar', h('i', { style: { width: pct + '%' } })));
}

/** Messages from the service worker while a new version downloads. Exported for tests. */
export function handleMessage(msg) {
  if (!msg || msg.type !== 'lk-update' || firstInstall) return;
  if (msg.phase === 'progress' && msg.total) show(`Yeni sürüm indiriliyor… %${Math.round(msg.done / msg.total * 100)}`, msg.done / msg.total);
  if (msg.phase === 'ready') show(`LinguaKart ${msg.version} hazır`, 1, msg.version);
}

/** Once after an update: what is new since the version this device last opened. Not on a first start. */
export function showWhatsNew(version) {
  let seen = null;
  try { seen = localStorage.getItem(SEEN); localStorage.setItem(SEEN, version); } catch (_) { return false; }
  if (!seen || compareVersions(seen, version) >= 0) return false;
  const news = NOTES.filter(n => compareVersions(n.version, seen) > 0 && compareVersions(n.version, version) <= 0);
  if (!news.length) return false;
  setTimeout(() => sheet(close => h('div.whatsnew#whatsnew',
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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  setTimeout(check, 5000);
}
export const _test = { setFirstInstall: v => { firstInstall = v; } };
