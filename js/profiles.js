// Profiles: several people on one device, each with their own words, progress and statistics.
// Every profile has its own IndexedDB database; the first profile keeps the original name
// ("linguakart2"), so existing data simply becomes the first profile. Switching reloads the app.
// No DOM imports here: db.js and state.js use it at start-up.

const LIST = 'lk2.profiles', CURRENT = 'lk2.profile';
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} },
};

export function profiles() {
  let list = [];
  try { list = JSON.parse(ls.get(LIST) || '[]'); } catch (_) {}
  if (!Array.isArray(list) || !list.some(p => p.id === 'default')) list = [{ id: 'default', name: 'Ben', createdAt: 0 }, ...(Array.isArray(list) ? list : [])];
  return list.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string');
}
const saveList = list => ls.set(LIST, JSON.stringify(list));
export const currentId = () => { const id = ls.get(CURRENT); return id && profiles().some(p => p.id === id) ? id : 'default'; };
export const current = () => profiles().find(p => p.id === currentId());
export const isDefault = () => currentId() === 'default';

/** Database name of a profile (the first profile keeps the pre-profile name). */
export const dbName = (id = currentId()) => (id === 'default' ? 'linguakart2' : 'linguakart2-' + id);
/** Per-profile localStorage key (the first profile keeps the old keys, so nothing moves). */
export const pkey = (key, id = currentId()) => (id === 'default' ? key : `${key}@${id}`);

export function addProfile(name) {
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!name) throw new Error('Bir ad yaz.');
  const list = profiles();
  if (list.some(p => p.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) throw new Error('Bu adda bir profil zaten var.');
  const p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, createdAt: Date.now() };
  saveList([...list, p]);
  return p;
}
export function renameProfile(id, name) {
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!name) throw new Error('Bir ad yaz.');
  const list = profiles();
  if (list.some(p => p.id !== id && p.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) throw new Error('Bu adda bir profil zaten var.');
  saveList(list.map(p => (p.id === id ? { ...p, name } : p)));
}
/** Opens another profile (full reload so every screen and the database start clean). */
export function switchTo(id) {
  if (!profiles().some(p => p.id === id)) return;
  ls.set(CURRENT, id === 'default' ? null : id);
  history.replaceState(null, '', '#/kartlar');
  location.reload();
}
/** Deletes a profile and ALL its data. The first profile and the open profile cannot be deleted. */
export function deleteProfile(id) {
  if (id === 'default' || id === currentId()) throw new Error('Açık profil veya ilk profil silinemez.');
  saveList(profiles().filter(p => p.id !== id));
  for (const k of Object.keys(localStorage)) if (k.endsWith('@' + id)) ls.set(k, null);
  return new Promise(resolve => { const r = indexedDB.deleteDatabase(dbName(id)); r.onsuccess = r.onerror = r.onblocked = () => resolve(); });
}

/** Learning focus of the open profile: 'daily' (everyday life), 'work' (workplace) or 'mixed' (both; default).
 *  Shapes example sentences and the suggested story genre. */
export const focus = () => { const f = ls.get(pkey('lk2.focus')); return f === 'work' || f === 'daily' ? f : 'mixed'; };
export const setFocus = f => ls.set(pkey('lk2.focus'), f === 'work' || f === 'daily' ? f : null);

/** Initials for the round profile badge. */
export const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toLocaleUpperCase('tr');
