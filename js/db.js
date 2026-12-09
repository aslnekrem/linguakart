// LinguaKart 2 — IndexedDB data layer. One database, every record carries `lang`.
// Stores: cards, lists, reviews (key = cardId), books, images (key = bookId:chapter),
// reading (key = bookId), quizzes (finished quiz sessions), meta (key/value).
import { dbName } from './profiles.js';
const DB_NAME = dbName(); // one database per profile (first profile: 'linguakart2')
const DB_VERSION = 1;
let dbPromise = null;

export function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const byLang = (name, keyPath) => {
        const s = db.createObjectStore(name, { keyPath });
        s.createIndex('lang', 'lang', { unique: false });
      };
      byLang('cards', 'id');
      byLang('lists', 'id');
      byLang('reviews', 'cardId');
      byLang('books', 'id');
      byLang('reading', 'bookId');
      byLang('quizzes', 'id');
      db.createObjectStore('images', { keyPath: 'key' });
      db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => {
      const db = req.result;
      // Another tab opened a newer version: close so it can upgrade.
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
    req.onerror = () => reject(req.error || new Error('Veritabanı açılamadı.'));
    req.onblocked = () => reject(new Error('Veritabanı başka bir sekmede açık. O sekmeyi kapatıp yeniden dene.'));
  });
  return dbPromise;
}

function done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Kayıt yapılamadı.'));
    tx.onabort = () => reject(tx.error || new Error('Kayıt iptal edildi (depolama dolu olabilir).'));
  });
}
const wrap = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

export async function get(store, key) {
  const db = await open();
  return wrap(db.transaction(store).objectStore(store).get(key));
}

export async function all(store, lang) {
  const db = await open();
  const s = db.transaction(store).objectStore(store);
  return wrap(lang ? s.index('lang').getAll(lang) : s.getAll());
}

/** Atomic multi-store write. `ops` = [{store, put: obj} | {store, del: key}] */
export async function write(ops) {
  if (!ops.length) return;
  const db = await open();
  const stores = [...new Set(ops.map(o => o.store))];
  const tx = db.transaction(stores, 'readwrite');
  const finished = done(tx);
  for (const op of ops) {
    const s = tx.objectStore(op.store);
    if ('put' in op) s.put(op.put); else s.delete(op.del);
  }
  await finished;
  // meta-only writes of bookkeeping keys (e.g. last PC backup time) are not "data changes"
  if (!ops.every(o => o.store === 'meta' && /^(pc|lang$|lastBackup$)/.test(o.put?.key ?? o.del))) writeListeners.forEach(fn => { try { fn(stores); } catch (_) {} });
}
const writeListeners = new Set();
/** Called after every committed data write (used by the automatic PC backup). */
export const onWrite = fn => (writeListeners.add(fn), () => writeListeners.delete(fn));

export const put = (store, obj) => write([{ store, put: obj }]);
export const del = (store, key) => write([{ store, del: key }]);

export async function getMeta(key, fallback = null) {
  const row = await get('meta', key);
  return row ? row.value : fallback;
}
export const setMeta = (key, value) => put('meta', { key, value });

/** Keep today's distinct study cards in this profile. One transaction also covers two open tabs.
 *  2.28: also how many cards each day (studyDays: { day: count }, the last 60 days) for the week circles on Bugün. */
export async function recordStudy(lang, day, id) {
  const db = await open();
  const tx = db.transaction('meta', 'readwrite');
  const finished = done(tx);
  const store = tx.objectStore('meta');
  const key = 'studyDay:' + lang;
  const req = store.get(key);
  req.onsuccess = () => {
    const value = req.result?.value;
    const ids = value?.day === day ? value.ids : [];
    if (ids.includes(id)) return;
    store.put({ key, value: { day, ids: [...ids, id] } });
    const daysKey = 'studyDays:' + lang, dreq = store.get(daysKey);
    dreq.onsuccess = () => {
      const map = { ...(dreq.result?.value || {}), [day]: ids.length + 1 };
      store.put({ key: daysKey, value: Object.fromEntries(Object.keys(map).sort().slice(-60).map(k => [k, map[k]])) });
    };
  };
  return finished;
}

/** Remove every record of one language from the given stores (used by full restore). */
export async function clearLang(stores, lang) {
  const db = await open();
  const tx = db.transaction(stores, 'readwrite');
  const finished = done(tx);
  for (const name of stores) {
    const s = tx.objectStore(name);
    if (name === 'images') continue;
    const req = s.index('lang').openCursor(IDBKeyRange.only(lang));
    req.onsuccess = () => { const c = req.result; if (c) { c.delete(); c.continue(); } };
  }
  return finished;
}

/** Ask the browser not to evict our data (important for Safari). */
export async function persist() {
  try { if (navigator.storage?.persist) return await navigator.storage.persist(); } catch (_) {}
  return false;
}
