// Number on the app icon (Home Screen web app): cards to review today and tomorrow, both languages.
// iPhone shows it only after the notification permission is granted (no notification is ever sent) and lets a web app
// change it only while it is open, so it is written when the app goes to the background: the next time the person looks
// at the icon it shows what is waiting.
import { settings, setSetting } from './settings.js';
import * as db from './db.js';
import { todayKey, addDays } from './ui.js';

export const badgeSupported = () => typeof navigator !== 'undefined' && 'setAppBadge' in navigator;

/** Cards (not learned) whose review is due today or tomorrow, in both languages of the open profile. */
export async function dueSoon(at = new Date()) {
  const until = addDays(todayKey(at), 1);
  let n = 0;
  for (const lang of ['en', 'de']) {
    const [cards, reviews] = await Promise.all([db.all('cards', lang), db.all('reviews', lang)]);
    const byCard = new Map(reviews.map(r => [r.cardId, r]));
    for (const c of cards) { const r = byCard.get(c.id); if (!c.learned && r && r.due <= until) n++; }
  }
  return n;
}

export async function updateBadge() {
  if (!badgeSupported()) return;
  try {
    if (!settings().badge) { await navigator.clearAppBadge?.(); return; }
    const n = await dueSoon();
    if (n) await navigator.setAppBadge(n); else await navigator.clearAppBadge?.();
  } catch (_) { /* not installed / not allowed: nothing to show */ }
}

/** Turns the number on or off. Asks for the notification permission first (needed on iPhone). Returns false if refused. */
export async function enableBadge(on) {
  if (on && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
    let answer = 'denied';
    try { answer = await Notification.requestPermission(); } catch (_) {}
    if (answer !== 'granted') return false;
  }
  setSetting('badge', !!on);
  await updateBadge();
  return true;
}

let started = false;
export function startBadge() {
  if (started || !badgeSupported()) return;
  started = true;
  updateBadge();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') updateBadge(); });
}
