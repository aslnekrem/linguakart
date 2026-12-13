// 2.30: work that takes a while belongs to the app, not to the screen that started it. The user (13.12.2026): "o ekranda
// bir şey yapmışsak, kart oluşturma gibi, arka planda veya o ekranda çalıştığını bilelim; başka bir ekrana geçip tekrar
// döndüğümüzde sanki o işlem hiç yapılmamış gibi oluyordu". So a task:
// - goes on when its screen is left, and its screen shows it again (button "Durdur", the progress line) on return;
// - is shown on the other screens in the bar above the tabs (jobview.js; tap: back to its screen);
// - never moves the person to another screen when it ends somewhere else: the bar then says it is ready
//   ("Hikâye hazır · Okumak için dokun") until it is tapped or closed with ×.
// Stories, today's story, cards to check before saving ("Eklemeden önce göster"), a book's questions. The word job
// (addjob.js, 2.26) is older and has its own row in the same bar.
const tasks = new Map(); // key -> task
const subs = new Set();

/** Calls fn after every change of a task. Returns the unsubscribe function. */
export const onTasks = fn => (subs.add(fn), () => subs.delete(fn));
const emit = () => [...subs].forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

/** The task with this key, or null. status: run | ready */
export const getTask = key => tasks.get(key) || null;
export const running = key => tasks.get(key)?.status === 'run';
export const allTasks = () => [...tasks.values()];

/** Starts a task (or returns the one with this key that is still running). info: title, href (its screen), sub,
 *  clock (false: the sub already counts the seconds; otherwise the bar adds them).
 *  The task: signal (for the AI request), set({ sub, title, phase }), ready({ title, sub, open }), end(), stop(). */
export function beginTask(key, { title, href, sub = '', clock = true }) {
  const old = tasks.get(key);
  if (old && old.status === 'run') return old;
  // a ready one with the same key (cards made, not looked at yet) keeps its row under another key
  if (old) { tasks.delete(key); old.key = key + '@' + old.started; tasks.set(old.key, old); }
  const ctrl = new AbortController();
  const T = { key, title, href, sub, clock, status: 'run', started: Date.now(), phase: '', signal: ctrl.signal };
  T.set = patch => { if (tasks.get(T.key) === T) { Object.assign(T, patch); emit(); } };
  T.end = () => { if (tasks.get(T.key) === T) { tasks.delete(T.key); emit(); } };
  T.stop = () => ctrl.abort('cancel');
  T.ready = ({ title: t, sub: s = 'Görmek için dokun', open }) => {
    if (tasks.get(T.key) !== T) return;
    Object.assign(T, { status: 'ready', title: t, sub: s, open, started: Date.now() });
    emit();
  };
  tasks.set(key, T);
  emit();
  return T;
}
/** A ready task tapped: it closes and does its "open" (go to the book, show the cards). */
export function openTask(key) {
  const T = tasks.get(key);
  if (!T || T.status !== 'ready') return;
  T.end();
  T.open?.();
}
export const dismissTask = key => tasks.get(key)?.end();

/** Is the person on this screen now? (Bugün is also the empty hash.) */
export function onScreen(href) {
  let now = (location.hash || '#/kartlar').split('?')[0];
  if (now === '#/' || now === '#') now = '#/kartlar';
  return now === href.split('?')[0];
}

/** Tests. */
export const _test = { reset() { tasks.clear(); emit(); } };
