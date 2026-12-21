// LinguaKart 2 — app shell and router.
// The bottom tab bar is shown or hidden in ONE place: the `fullscreen` flag of the current route.
import { h, icon, clearToasts, closeAllSheets, toast, installTapGuard } from './ui.js';
import { state, loadLang, storedLang, onChange } from './state.js';
import { LANGS } from './model.js';
import * as db from './db.js';
import { stop as stopSpeech } from './speech.js';
import { maybeOfferMigration } from './migrate.js';
import * as pcsync from './pcsync.js';
import { isDefault } from './profiles.js';
import { maybeShowGuide } from './screens/guide.js';
import * as home from './screens/home.js';
import * as words from './screens/words.js';
import * as add from './screens/add.js';
import * as lists from './screens/lists.js';
import * as study from './screens/study.js';
import { renderDesk } from './screens/desk.js';
import * as quiz from './screens/quiz.js';
import * as stories from './screens/stories.js';
import * as reader from './screens/reader.js';
import * as profile from './screens/profile.js';
import * as stats from './screens/stats.js';
import * as backup from './screens/backup.js';
import * as aiScreen from './screens/ai.js';
import * as prefs from './screens/prefs.js';
import * as welcome from './screens/welcome.js';
import * as keyguide from './screens/keyguide.js';
import { applyTheme } from './settings.js';
import { startBadge } from './badge.js';
import { initUpdates } from './updates.js';
import { renewOldCards } from './quickadd.js';
import { platform, isStandalone } from './screens/install.js';
import { mountJobBar, jobBarRoute } from './jobview.js';
import { resumeJob } from './addjob.js';

export const VERSION = '2.38.0';

// path pattern -> {screen, tab, fullscreen}. tab:null = keep the tab the user came from.
const ROUTES = [
  ['kartlar', home.render, { tab: 'kartlar' }],
  ['kelimeler', words.renderList, { tab: 'kelimeler' }],
  ['kelime/:id', words.renderDetail, { tab: null, param: true }],
  ['duzenle/:id', words.renderEdit, { tab: null, param: true }],
  ['ekle', add.render, { tab: 'ekle' }],
  ['listeler', lists.renderLists, { tab: 'kelimeler' }],
  ['liste/:id', lists.renderList, { tab: null, param: true }],
  ['calis', study.render, { tab: null, fullscreen: true }],
  ['quiz', quiz.renderSetup, { tab: null }],
  ['resimli-oyun', renderDesk, { tab: null, fullscreen: true }],
  ['quiz-oyna', quiz.renderPlay, { tab: null, fullscreen: true }],
  ['hikayeler', stories.renderLibrary, { tab: 'hikayeler' }],
  ['hikaye-yeni', stories.renderCreate, { tab: 'hikayeler' }],
  ['oku/:id', reader.render, { tab: 'hikayeler', fullscreen: true, param: true }],
  ['profil', profile.render, { tab: 'profil' }],
  ['istatistik', stats.render, { tab: 'profil' }],
  ['yedek', backup.render, { tab: 'profil' }],
  ['ai', aiScreen.render, { tab: 'profil' }],
  ['ayarlar', prefs.render, { tab: 'profil' }],
  ['hosgeldin', welcome.render, { tab: null, fullscreen: true }],
  ['anahtar', keyguide.render, { tab: null, fullscreen: true }],
];

const view = () => document.getElementById('view');
let current = null, cleanups = [], activeTab = 'kartlar', renderSeq = 0, rerenderQueued = false;
const stack = [];               // in-app navigation history (hashes) of the open tab
// Instagram-like tabs (2.21, the user's wish): every tab keeps its own screens. Coming back to a tab opens the screen
// last seen there (a word card stays open while you look at Profil); tapping the open tab goes to its first screen,
// and to the top of it when it is already there.
const TAB_ROOT = { kartlar: '#/kartlar', kelimeler: '#/kelimeler', ekle: '#/ekle', hikayeler: '#/hikayeler', profil: '#/profil' };
const tabStacks = {};           // tab -> its saved stack while another tab is open
let restartTab = false, tabTapped = null, litTab = null; // tabTapped: the tab whose button was pressed (its last screen may belong to no tab, e.g. a word card)
const scrollMemory = new Map(); // hash -> scrollY, so lists reopen where you left them

function parse(hash) {
  const raw = decodeURIComponent((hash || '').replace(/^#\/?/, ''));
  const [path, query = ''] = raw.split('?');
  for (const [pattern, fn, opts] of ROUTES) {
    const pp = pattern.split('/'), hp = path.split('/');
    if (pp.length !== hp.length) continue;
    const params = {};
    if (pp.every((p, i) => (p.startsWith(':') ? (params[p.slice(1)] = hp[i], true) : p === hp[i]))) {
      return { pattern, fn, opts, params, query: Object.fromEntries(new URLSearchParams(query)), hash: '#/' + raw };
    }
  }
  return null;
}

// iPhone: Safari's swipe left/right walks back and forward through the browser history, i.e. through the app's
// screens (and out of the reader in the middle of a page turn). There the app keeps ONE history entry and goes back
// with its own list of screens (the ‹ buttons). Android keeps the history: its Back button should go back a screen.
const ownHistory = platform() === 'ios';
// 2.26: iPhone-only CSS (app.css: the bars hung from the screen's height, rows always drawn)
document.documentElement.classList.toggle('ios', ownHistory);
// 2.28.1: the home-screen app as a class (tests can set it; Chrome cannot pretend display-mode: standalone)
document.documentElement.classList.toggle('standalone', isStandalone());
// 2.28.1: the bars of the iPhone home-screen app hang from the screen height measured here (app.css --app-h). 2.26
// used 100lvh, which on the user's iPhone was taller than the screen: the tab bar was cut in half (the user's screenshot,
// 13.12.2026). The height only grows, or changes with the width (turning the phone): an open keyboard, or iOS still
// measuring as if it were open after it closed (2.22.4), never pulls the bars up into the middle of the screen.
let appW = 0, appH = 0;
function measureApp() {
  const w = window.innerWidth, hgt = window.innerHeight;
  if (!hgt || (w === appW && hgt <= appH)) return;
  appW = w; appH = hgt;
  document.documentElement.style.setProperty('--app-h', hgt + 'px');
}
measureApp();
window.addEventListener('resize', measureApp);
// 2.28.1: iPhone shows the pressed look of a button (:active, app.css) only when the page listens to touches
document.addEventListener('touchstart', () => {}, { passive: true });
// 2.22.4: iPhone sometimes keeps measuring the screen as if the keyboard were still open after it closed (or when the
// app comes back from the background): the tab bar then floats in the middle of the screen and the rows below it stay
// blank (the user's screenshot of Kelimeler, 08.12.2026). A one-pixel scroll and a nudge of the bar make Safari measure
// the screen again. Nothing happens while a text box has the focus (then the keyboard is really open).
function remeasure() {
  const a = document.activeElement;
  if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  const x = window.scrollX, y = window.scrollY;
  window.scrollTo(x, y > 0 ? y - 1 : y + 1); window.scrollTo(x, y);
  // 2.29: not in the home-screen app: there the bar hangs from --app-h (top), and bottom: 1px squeezed it for a frame
  // (measured in Chrome: 13 px instead of 75)
  const bar = document.getElementById('tabbar');
  if (bar && !document.documentElement.classList.contains('standalone')) { bar.style.bottom = '1px'; requestAnimationFrame(() => { bar.style.bottom = ''; }); }
}
if (ownHistory) {
  const soon = () => { setTimeout(remeasure, 100); setTimeout(remeasure, 500); };
  document.addEventListener('focusout', soon);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(); });
  window.addEventListener('pageshow', soon);
  // only when the visible area grows a lot (the keyboard went away), not while Safari's bars shrink during a scroll
  let lastH = window.visualViewport?.height || 0;
  window.visualViewport?.addEventListener('resize', () => { const vh = window.visualViewport.height; if (vh > lastH + 120) setTimeout(remeasure, 80); lastH = vh; });
}
let replacing = false; // go(…, {replace}): the new screen takes the place of the current one in the list for ‹ (2.22)
export function go(hash, { replace = false } = {}) {
  if (!hash.startsWith('#')) hash = '#/' + hash;
  if (ownHistory && !replace && decodeURIComponent(location.hash) === decodeURIComponent(hash)) return; // like a hash link to the same screen
  if (replace || ownHistory) { replacing = replace; history.replaceState(null, '', hash); route(); } else location.hash = hash;
}
/** Back to where the user came from, or to `fallback` when the app was opened on this screen. */
export function back(fallback = '#/kartlar') {
  // the open tab's own previous screen on every phone (2.21.1: on Android history.back() could land in another tab)
  if (stack.length > 1) go(stack[stack.length - 2], { replace: true });
  else go(fallback, { replace: true });
}
/** Always lands on `hash` (e.g. the reader's X → library), reusing the history entry when possible. */
export function backTo(hash) {
  go(hash, { replace: true });
}
// the tab bar (capture: before the link handler below)
document.addEventListener('click', e => {
  const a = e.target.closest?.('a.tab[data-tab]');
  if (!a || e.defaultPrevented) return;
  e.preventDefault();
  const tab = a.dataset.tab, root = TAB_ROOT[tab] || a.getAttribute('href');
  if (tab === activeTab) {
    if (current?.hash === root) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    restartTab = true; go(root, { replace: true }); return;
  }
  const saved = tabStacks[tab];
  tabTapped = tab;
  go(saved?.[saved.length - 1] || root);
}, true);
// links to app screens (tabs, cards) go through go() too, so they add no history entry on iPhone
if (ownHistory) document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#/"]');
  if (!a || e.defaultPrevented || a.target === '_blank') return;
  e.preventDefault(); go(a.getAttribute('href'));
});

/** activeTab owns the screen stack; the lit tab is the screen's own tab when it has one (2.22: Ekle opened from Bugün
 *  lights Ekle, but ‹ still goes back to Bugün). */
function setTab(opts, lit = null) {
  if (opts.tab) activeTab = opts.tab;
  for (const a of document.querySelectorAll('.tab')) {
    const on = a.dataset.tab === (lit || activeTab);
    a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  }
  document.body.classList.toggle('fullscreen', !!opts.fullscreen);
}

async function route() {
  const target = parse(location.hash) || parse('#/kartlar');
  if (!parse(location.hash)) history.replaceState(null, '', '#/kartlar');
  // another tab: put this tab's screens aside and take that tab's own (tab:null screens stay in the open tab)
  // 2.22 (the user's report: a book opened from Bugün went back to Hikâyeler): links inside the app stay in the open
  // tab, so ‹ and × return where the person came from; only the tab bar changes tabs. The very first screen takes its own tab.
  const fresh = !!tabTapped || restartTab || !stack.length;
  const targetTab = tabTapped || (stack.length ? activeTab : target.opts.tab || activeTab); tabTapped = null;
  // the lit tab: the screen's own, otherwise the one lit before it (a word card opened from Kelimeler keeps Kelimeler lit)
  const lit = target.opts.tab || (fresh ? targetTab : litTab || targetTab); litTab = lit;
  const restoring = route.rerendering || (targetTab !== activeTab
    ? tabStacks[targetTab]?.at(-1) === target.hash : stack.at(-2) === target.hash);
  const wasReplace = replacing; replacing = false;
  if (restartTab) { restartTab = false; stack.length = 0; }
  else if (wasReplace && stack.length) stack.pop(); // e.g. a story just written: its reader replaces the "Yeni hikâye" form
  else if (targetTab !== activeTab) { tabStacks[activeTab] = stack.splice(0); stack.push(...(tabStacks[targetTab] || [])); }
  // history bookkeeping: going back to the previous entry pops, anything else pushes
  if (stack.length > 1 && stack[stack.length - 2] === target.hash) stack.pop();
  else if (stack[stack.length - 1] !== target.hash) stack.push(target.hash);
  if (stack.length > 60) stack.splice(0, stack.length - 60);

  if (current) scrollMemory.set(current.hash, window.scrollY);
  cleanups.forEach(fn => { try { fn(); } catch (_) {} }); cleanups = [];
  stopSpeech(); closeAllSheets(); clearToasts();
  current = target;
  setTab({ ...target.opts, tab: targetTab }, lit);
  const seq = ++renderSeq;
  const ctx = {
    params: target.params, query: target.query, hash: target.hash, restoring,
    onLeave: fn => cleanups.push(fn),
    onChange: fn => cleanups.push(onChange(fn)),
    // Coalesced and deferred: many changes in one tick cause a single re-render.
    rerender: () => {
      if (seq !== renderSeq || rerenderQueued) return;
      rerenderQueued = true;
      setTimeout(() => { rerenderQueued = false; if (seq === renderSeq) route.rerender(); }, 0);
    },
  };
  const isRerender = route.rerendering; route.rerendering = false;
  let node;
  try { node = await target.fn(ctx); }
  catch (e) { console.error(e); node = h('section.screen', h('div.empty', h('h2', 'Bu ekran açılamadı'), h('p', e.message), h('a.btn.primary', { href: '#/kartlar' }, 'Kartlara dön'))); }
  if (seq !== renderSeq) return; // user navigated meanwhile
  if (!isRerender && !target.opts.fullscreen && node?.classList?.contains('screen')) node.classList.add('enter');
  view().replaceChildren(node);
  jobBarRoute(target.pattern);
  window.scrollTo(0, scrollMemory.get(target.hash) || 0);
}
route.rerender = async () => {
  if (!current) return;
  const y = window.scrollY;
  scrollMemory.set(current.hash, y);
  const t = current; current = null; stack.pop(); // route() pushes it again
  history.replaceState(null, '', t.hash);
  route.rerendering = true;
  await route();
};
export const rerender = () => route.rerender();

// The learning language is switched in ONE place: the switch at the top of the Bugün screen.
export async function switchLang(lang) {
  if (lang === state.lang) return;
  await loadLang(lang);
  for (const k of Object.keys(tabStacks)) delete tabStacks[k]; // their screens belong to the other language
  toast(`${LANGS[lang].name} açıldı.`);
  // id-based screens belong to the other language: return to the tab root
  if (current?.opts.param || current?.opts.fullscreen) go('#/' + (activeTab || 'kartlar'), { replace: true }); else rerender();
}

/** Standard screen header: back button (optional), title, right-side content. */
export function header(title, { backTo = null, right = null, sub = null } = {}) {
  return h('header.screen-head',
    backTo ? h('button.icon-btn.back', { type: 'button', 'aria-label': 'Geri', onclick: () => back(backTo) }, icon('back')) : null,
    h('div.titles', h('h1', title), sub ? h('p.sub', sub) : null),
    h('div.head-right', right === undefined ? null : right));
}

const paintLang = () => { document.documentElement.dataset.lang = state.lang; };

async function boot() {
  applyTheme();
  installTapGuard();
  onChange(what => { if (what === 'lang') paintLang(); });
  try {
    await db.open();
    await loadLang(storedLang());
    paintLang();
  } catch (e) {
    view().replaceChildren(h('section.screen', h('div.empty', h('h2', 'Veriler açılamadı'), h('p', e.message),
      h('p.muted', 'Gizli sekmede veya depolaması kapalı bir tarayıcıda olabilirsin.'))));
    return;
  }
  window.addEventListener('hashchange', route);
  mountJobBar();
  await route();
  resumeJob(); // words being made when the app was closed: they go on
  db.persist();
  // first run helpers (each shows at most once)
  // old 1.x data belongs to the first profile only
  let offered = isDefault() ? await maybeOfferMigration().catch(e => { console.warn('Eski veri kontrolü:', e); return false; }) : false;
  if (!offered) offered = await pcsync.maybeOfferRestore().catch(() => false);
  if (!offered) {
    // a new person starts with the welcome steps (not when they opened a shared link, e.g. an AI connection link)
    const landing = !location.hash || location.hash === '#/kartlar';
    // back from AI Studio after the phone closed the app: the key steps continue where they were
    if (landing && keyguide.guideInProgress()) go('#/anahtar', { replace: true });
    else if (landing && await welcome.needsWelcome()) go('#/hosgeldin', { replace: true });
    else if (!/^#\/(hosgeldin|anahtar)/.test(location.hash)) maybeShowGuide(); // not over the first steps (reopened there)
  }
  pcsync.start().catch(() => {});
  startBadge();
  // older cards get the richer content in the background (a few a day), once the app has settled
  setTimeout(() => renewOldCards(), 20_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(() => renewOldCards(), 20_000); });
  initUpdates(VERSION);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
}
boot();
