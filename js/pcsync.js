// Automatic backup to the home PC when the app is opened through Baslat_Windows.bat (server.py).
// Only active when the page comes from server.py (header X-LinguaKart-Server); on Netlify or any static host it stays silent.
// Writes only to the PC; never changes data on the device by itself.
import * as db from './db.js';
import { h, toast, sheet } from './ui.js';
import { LANGS } from './model.js';
import { isDefault, current } from './profiles.js';

let available = null;           // Promise<boolean>
let timer = null, lastPush = 0, pushing = false, again = false;
const MIN_GAP = 30_000, DEBOUNCE = 4_000;

export function deviceName() {
  let id = null;
  try { id = localStorage.getItem('lk2.deviceId'); } catch (_) {}
  if (!id) {
    const ua = navigator.userAgent || '';
    const kind = /iPad/.test(ua) ? 'iPad' : /iPhone|iPod/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android'
      : /Macintosh/.test(ua) ? (navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac') : /Windows/.test(ua) ? 'PC' : 'Cihaz';
    const standalone = matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
    id = `${kind}${standalone ? '-App' : ''}-${Math.random().toString(36).slice(2, 6)}`;
    try { localStorage.setItem('lk2.deviceId', id); } catch (_) {}
  }
  if (!isDefault()) id += '-' + (current().name.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '').slice(0, 10) || 'Profil');
  return id;
}

export function isAvailable() {
  if (available) return available;
  available = (async () => {
    if (!/^https?:$/.test(location.protocol)) return false;
    try {
      // The home server marks every file it serves; other hosts answer without the mark (and without 404 noise).
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 2500);
      const r = await fetch('./version.json', { method: 'HEAD', cache: 'no-store', signal: ctrl.signal }); clearTimeout(t);
      return r.ok && r.headers.get('x-linguakart-server') === '1';
    } catch (_) { return false; }
  })();
  return available;
}

function hash(str) { // FNV-1a, enough to notice "nothing changed"
  let x = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 0x01000193); }
  return (x >>> 0).toString(36) + ':' + str.length;
}

/** Sends a full backup to the PC if anything changed since the last one. */
export async function pushNow({ force = false } = {}) {
  if (!await isAvailable()) return { ok: false, reason: 'unavailable' };
  if (pushing) { again = true; return { ok: false, reason: 'busy' }; }
  pushing = true;
  try {
    const { buildBackup } = await import('./screens/backup.js');
    const data = await buildBackup();
    const total = Object.values(data.languages).reduce((n, d) => n + d.cards.length + d.books.length, 0);
    if (!total) return { ok: false, reason: 'empty' };      // never overwrite PC backups with an empty device
    // the "same as last time?" check ignores the time of export (it differs every time; with it nothing was ever "same")
    const { exportedAt, ...content } = data;
    const text = JSON.stringify(data), sig = hash(JSON.stringify(content));
    if (!force && sig === await db.getMeta('pcBackupHash')) return { ok: true, same: true };
    const r = await fetch('/api/backups?device=' + encodeURIComponent(deviceName()), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: text });
    if (!r.ok) throw new Error('Sunucu ' + r.status);
    await db.write([{ store: 'meta', put: { key: 'pcBackupHash', value: sig } }, { store: 'meta', put: { key: 'pcBackupAt', value: Date.now() } }]);
    lastPush = Date.now();
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e.message };
  } finally {
    pushing = false;
    if (again) { again = false; schedule(); }
  }
}

function schedule() {
  clearTimeout(timer);
  const wait = Math.max(DEBOUNCE, MIN_GAP - (Date.now() - lastPush));
  timer = setTimeout(() => pushNow(), wait);
}

export async function listBackups() {
  if (!await isAvailable()) return [];
  try { const r = await fetch('/api/backups', { cache: 'no-store' }); return r.ok ? (await r.json()).backups || [] : []; } catch (_) { return []; }
}
export async function fetchBackup(name) {
  const r = await fetch('/api/backups/' + encodeURIComponent(name), { cache: 'no-store' });
  if (!r.ok) throw new Error('Yedek alınamadı (' + r.status + ').');
  return r.text();
}

export const describeBackup = b => `${new Date(b.time).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })} · ${b.device.replace(/-[a-z0-9]{4}$/, '')} · ${LANGS.en.name} ${b.en}, ${LANGS.de.name} ${b.de} kart`;

/** Starts automatic backups and, on an empty device, offers the newest PC backup. */
export async function start() {
  if (!await isAvailable()) return false;
  db.onWrite(() => schedule());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) { clearTimeout(timer); pushNow(); } });
  schedule();
  return true;
}

/** On a device without any cards: offer to restore the newest PC backup. Returns true when a sheet was shown. */
export async function maybeOfferRestore() {
  if (!await isAvailable() || !isDefault()) return false; // a new profile starts empty on purpose
  const [en, de] = await Promise.all([db.all('cards', 'en'), db.all('cards', 'de')]);
  if (en.length || de.length || await db.getMeta('pcRestoreOffered')) return false;
  const list = (await listBackups()).filter(b => b.en + b.de > 0);
  if (!list.length) return false;
  await db.setMeta('pcRestoreOffered', Date.now());
  const b = list[0];
  return new Promise(resolve => sheet(close => h('div',
    h('p', 'Bu cihazda henüz kart yok, ama bilgisayarda bir yedeğin var:'),
    h('p', h('strong', describeBackup(b))),
    h('p.muted', 'Telefonun adresi değiştiyse veya ana ekran simgesinden açtıysan veriler başka yerde kalmış olabilir. Yedekten geri yüklersen hiçbir şey silinmez.'),
    h('button.btn.primary.full#pc-restore-yes', { type: 'button', onclick: async e => {
      const btn = e.currentTarget; btn.disabled = true;
      try { const text = await fetchBackup(b.name); close(); const { restoreFlow } = await import('./screens/backup.js'); restoreFlow(text); }
      catch (err) { btn.disabled = false; toast(err.message, 'error'); }
    } }, 'Yedeği göster ve geri yükle'),
    h('button.btn.ghost.full', { type: 'button', onclick: () => close() }, 'Şimdi değil (Profil › Yedekleme’den sonra yapabilirim)')),
  { title: 'Bilgisayarda yedeğin var', onClose: () => resolve(true) }));
}
