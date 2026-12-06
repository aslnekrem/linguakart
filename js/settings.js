// Personal settings. Card display and learning settings belong to the open profile; the theme belongs to the device.
import { pkey } from './profiles.js';

export const EX_LEVELS = ['A1', 'A2', 'A2+', 'B1', 'B2'];
const DEFAULTS = {
  ipa: true,          // pronunciation line (/…/) under the word
  freq: true,         // "how common" dots
  exLevels: EX_LEVELS, // which example sentences are shown
  trMode: 'replace',  // "Çevir": 'replace' = only Turkish, 'below' = Turkish under the original
  // 2.19: card sections (the user's paper cards), each can be switched off in Ayarlar › Kart görünümü
  cardSize: 'm',      // card text size: 's' | 'm' | 'l'
  forms: true,        // front: Formen (bricht ab · brach ab · hat abgebrochen)
  usage: true,        // front: Verwendung (etwas abbrechen + Akk.)
  colloc: true,       // front: Typische Verbindungen
  family: true,       // front: Wortfamilie (2.20: noun / adjective forms of the same root)
  defs: false,        // front: short explanations in the learned language (not on the paper cards)
  note: true,         // both sides: Hinweis
  translations: true, // back: Çeviriler (Turkish of the examples)
  synonyms: true,     // back: Synonyme
  antonyms: true,     // back: Gegenteile
  goal: 10,           // cards per day on Bugün
  autoSpeak: false,   // read the word aloud when a card opens in study
  badge: false,       // number of cards to review on the app icon (js/badge.js)
};
const KEY = 'lk2.settings', THEME = 'lk2.theme';
let cache = null, cacheKey = '';

export function settings() {
  const k = pkey(KEY);
  if (!cache || cacheKey !== k) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (_) {}
    cache = { ...DEFAULTS, ...saved }; cacheKey = k;
    if (!Array.isArray(cache.exLevels)) cache.exLevels = EX_LEVELS;
  }
  return cache;
}
export function setSetting(name, value) {
  const next = { ...settings(), [name]: value };
  const changed = Object.fromEntries(Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(DEFAULTS[k])));
  try { Object.keys(changed).length ? localStorage.setItem(pkey(KEY), JSON.stringify(changed)) : localStorage.removeItem(pkey(KEY)); } catch (_) {}
  cache = next;
}
export function resetSettings() { try { localStorage.removeItem(pkey(KEY)); } catch (_) {} cache = null; }

// ---------- theme: 'auto' follows the phone, or always light / dark ----------
export const theme = () => { try { const t = localStorage.getItem(THEME); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (_) { return 'auto'; } };
export function setTheme(t) {
  try { t === 'light' || t === 'dark' ? localStorage.setItem(THEME, t) : localStorage.removeItem(THEME); } catch (_) {}
  applyTheme();
}
export function applyTheme() {
  const t = theme(), root = document.documentElement;
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  // browser bar colour
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
    const dark = /dark/.test(m.media);
    m.content = t === 'auto' ? (dark ? '#0e111b' : '#f4f5fa') : t === 'dark' ? '#0e111b' : '#f4f5fa';
  }
}
