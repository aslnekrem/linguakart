// Small DOM helpers shared by every screen.

/** h('div.card#x', {onclick, hidden, 'aria-label': ..}, child, [children], 'text') */
// iPhone Safari ignores user-scalable=no: its own pinch gesture is stopped here (the app has no zoomable content)
if (typeof document !== 'undefined') for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });

export function h(tag, attrs, ...children) {
  const m = /^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i.exec(tag) || [];
  const el = document.createElement(m[1] || 'div');
  for (const part of (m[2] || '').match(/[.#][\w-]+/g) || []) {
    if (part[0] === '.') el.classList.add(part.slice(1)); else el.id = part.slice(1);
  }
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { children.unshift(attrs); attrs = null; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = [el.className, v].filter(Boolean).join(' ');
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) { if (p.startsWith('--')) el.style.setProperty(p, String(x)); else el.style[p] = x; } // 2.28: --p (rings) needs setProperty
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  append(el, children);
  return el;
}
function append(el, kids) {
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export const icon = name => {
  const paths = {
    speaker: '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    play: '<path d="M8.5 5.8v12.4a.8.8 0 0 0 1.2.7l9.4-6.2a.8.8 0 0 0 0-1.4L9.7 5.1a.8.8 0 0 0-1.2.7z"/>',
    warn: '<path d="M10.3 4.6 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.6a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.2M12 17h.01"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    undo: '<path d="M9 13.5 4.5 9 9 4.5"/><path d="M4.5 9H14a5.5 5.5 0 0 1 0 11h-3.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    chevron: '<path d="m9.5 6 6 6-6 6"/>',
    flip: '<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5V5a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 5v8A1.5 1.5 0 0 0 6 14.5h.5"/>',
    paste: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3.5h6v1M9 11h6M9 15h4"/>',
    book: '<path d="M3.5 5.5c3-1.2 5.7-1.1 8.5.3v13.4c-2.8-1.4-5.5-1.5-8.5-.3zM20.5 5.5c-3-1.2-5.7-1.1-8.5.3v13.4c2.8-1.4 5.5-1.5 8.5-.3z"/>',
    quiz: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',
    repeat: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19.5 4.5V8H16"/>',
    star: '<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
    trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>',
    edit: '<path d="M5 19h3.5L19 8.5 15.5 5 5 15.5z"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/>',
    file: '<path d="M7 3.5h7l4.5 4.5V20a.5.5 0 0 1-.5.5H7A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4.5"/>',
    external: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M17 14v5.5H4.5V7H10"/>',
    spark: '<path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5z"/><path d="M18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5z"/>',
    home: '<path d="M4 10.5 12 4l8 6.5V20a.5.5 0 0 1-.5.5H15v-6H9v6H4.5A.5.5 0 0 1 4 20z"/>',
    flame: '<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 2.6-5.2 3.6-8.4 2.4 1.4 3 3.6 2.8 5.2 1-.6 1.8-1.8 2-3.2 2 1.6 3.6 3.8 3.6 6.4 0 3.2-2.4 5.6-6 5.6z"/>',
    keyboard: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10h.01M10.5 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
    monitor: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>',
    shuffle: '<path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.6 0 2.6-1.2 3.4-2.8M14.6 9.8C15.4 8.2 16.4 7 18 7h2"/><path d="m17.5 4.5 2.5 2.5-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>',
    swap: '<path d="M6 8.5h12.5M15.5 5.5l3 3-3 3M18 15.5H5.5M8.5 12.5l-3 3 3 3"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.6"/><path d="M10 9.5a2 2 0 0 1 4 0"/>',
  };
  const span = document.createElement('span');
  span.className = 'ico ico-' + name;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 24 24">${paths[name] || ''}</svg>`;
  return span;
};

// ---------- Toasts ----------
// 2.26: above the tab bar (was at the top). On iPhone (iOS 26) a coloured bar near the top of the screen paints the
// status bar in its colour, and the colour stayed after the toast had gone: the red strip of the user's screenshot.
// With a sheet open the toast is shown at the top of the sheet (the sheet sits above the keyboard, see fitLayer).
let toastTimer = null, toastAt = 0;
const toastBoxes = () => [document.getElementById('toasts'), ...document.querySelectorAll('.sheet-toasts')].filter(Boolean);
export function toast(message, kind = 'ok', ms = 2600) {
  const top = openSheets[openSheets.length - 1];
  const box = top ? (top.el.querySelector('.sheet-toasts') || top.el.appendChild(h('div.sheet-toasts', { 'aria-live': 'polite' }))) : document.getElementById('toasts');
  toastAt = performance.now();
  toastBoxes().forEach(b => b.replaceChildren());
  const node = h('div.toast', { class: 'toast-' + kind, role: kind === 'error' ? 'alert' : 'status' }, message);
  box.replaceChildren(node);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.remove(), kind === 'error' ? Math.max(ms, 6000) : ms);
}
/** 2.29 (the user's wish: "the button shows the result itself"): the button (or row) that did the work turns green
 *  with ✓ and a short word for a moment; the promise resolves after it, then a sheet may close or a screen change.
 *  stay: it keeps the ✓ and the word (a button whose work cannot be done twice). The toast with the details stays. */
export function doneFlash(el, text, { ms = 800, stay = false } = {}) {
  if (!el?.isConnected) return Promise.resolve();
  const kids = [...el.childNodes], wasDisabled = el.disabled, width = Math.round(el.getBoundingClientRect().width);
  el.classList.remove('busy'); el.classList.add('done');
  if (!stay && width) el.style.minWidth = width + 'px'; // the button keeps its size while the word is shorter
  const mark = icon('check');
  el.replaceChildren(mark, h('span', text));
  if ('disabled' in el) el.disabled = true;
  if (stay) return Promise.resolve();
  // somebody drew the button anew meanwhile (Ekle relabels itself while words are typed): its own label stays and
  // the green goes at once
  const plain = () => { el.classList.remove('done'); el.style.minWidth = ''; };
  const watch = new MutationObserver(() => { if (!el.contains(mark)) { plain(); watch.disconnect(); } });
  watch.observe(el, { childList: true });
  return new Promise(res => setTimeout(() => {
    watch.disconnect();
    if (el.contains(mark)) { plain(); el.replaceChildren(...kids); if ('disabled' in el) el.disabled = wasDisabled; }
    res();
  }, ms));
}
/** A sheet that closes hands its toast on (e.g. "“İş” oluşturuldu" shown just before the name sheet closes). */
function handOnToast(panel) {
  const t = panel.querySelector('.sheet-toasts > .toast');
  if (!t) return;
  const top = openSheets[openSheets.length - 1];
  const box = top ? (top.el.querySelector('.sheet-toasts') || top.el.appendChild(h('div.sheet-toasts', { 'aria-live': 'polite' }))) : document.getElementById('toasts');
  box?.replaceChildren(t);
}
/** On navigation: clears old toasts. A toast shown just before the navigation (e.g. "Hikâye hazır" and then the
 *  reader opens) belongs to the new screen and stays. */
export function clearToasts() {
  if (performance.now() - toastAt < 800) return;
  clearTimeout(toastTimer); toastBoxes().forEach(b => b.replaceChildren());
}
export const toastShowing = () => toastBoxes().some(b => b.childElementCount);

// ---------- Bottom sheet / dialog ----------
const openSheets = [];
// 2.26: iPhone keeps the page its full height when the keyboard opens, so a sheet (at the bottom) stayed behind the
// keyboard (the user's screenshot of "Yeni kelime ekle"). While a text box in a sheet has the focus, the sheets' layer
// takes the size and place of the part of the screen that is visible (visualViewport): the sheet sits on the keyboard.
const typingIn = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA)$/.test(el.tagName)) && !!el.closest('.sheet');
export function fitLayer() {
  const layer = document.getElementById('layer'), vv = window.visualViewport;
  if (!layer) return;
  if (!vv || !openSheets.length || !typingIn(document.activeElement)) { layer.style.removeProperty('--vvh'); layer.style.removeProperty('--vvtop'); return; }
  layer.style.setProperty('--vvh', Math.round(vv.height) + 'px');
  layer.style.setProperty('--vvtop', Math.round(vv.offsetTop) + 'px');
}
if (typeof window !== 'undefined') {
  window.visualViewport?.addEventListener('resize', fitLayer);
  window.visualViewport?.addEventListener('scroll', fitLayer);
  document.addEventListener('focusin', fitLayer);
  document.addEventListener('focusout', () => setTimeout(fitLayer, 50));
}
/** Opens a sheet. Returns {el, close}. content: Node or (close)=>Node */
export function sheet(content, { title, onClose, wide = false, label } = {}) {
  const layer = document.getElementById('layer');
  const previous = document.activeElement;
  let closed = false;
  const close = (result) => {
    if (closed) return; closed = true;
    backdrop.remove();
    openSheets.splice(openSheets.indexOf(api), 1);
    handOnToast(panel);
    document.body.classList.toggle('has-sheet', openSheets.length > 0);
    document.removeEventListener('keydown', onKey);
    fitLayer();
    if (previous?.isConnected) previous.focus?.({ preventScroll: true });
    onClose?.(result);
  };
  const onKey = e => { if (e.key === 'Escape' && openSheets[openSheets.length - 1] === api) close(); };
  const body = typeof content === 'function' ? content(close) : content;
  const panel = h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': label || title || 'Pencere', class: wide ? 'sheet-wide' : '' },
    h('div.sheet-head',
      title ? h('h2.sheet-title', title) : h('span'),
      h('button.icon-btn.sheet-close', { type: 'button', 'aria-label': 'Kapat', onclick: () => close() }, icon('close'))),
    h('div.sheet-body', body));
  const backdrop = h('div.backdrop', { onclick: e => { if (e.target === backdrop) close(); } }, panel);
  layer.append(backdrop);
  const api = { el: panel, body: panel.querySelector('.sheet-body'), close };
  openSheets.push(api);
  document.body.classList.add('has-sheet');
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(() => { (panel.querySelector('[autofocus]') || panel.querySelector('.sheet-close')).focus({ preventScroll: true }); fitLayer(); });
  return api;
}
export function closeAllSheets() { for (const s of [...openSheets]) s.close(); }

/** Promise<boolean>. danger=true colours the confirm button red. */
export function confirmBox(message, { ok = 'Tamam', cancel = 'Vazgeç', danger = false, title = 'Emin misin?' } = {}) {
  return new Promise(resolve => {
    let answered = false;
    sheet(close => h('div.confirm',
      h('p', message),
      h('div.row-end',
        h('button.btn.ghost', { type: 'button', onclick: () => close(false) }, cancel),
        h('button.btn', { type: 'button', class: danger ? 'danger' : 'primary', autofocus: true, onclick: () => { answered = true; close(true); } }, ok))),
    { title, onClose: r => resolve(answered ? true : !!r && r === true) });
  });
}

/** Simple menu sheet: items = [{label, icon, onclick, danger}] */
export function menu(items, title) {
  const s = sheet(close => h('div.menu', items.filter(Boolean).map(it =>
    h('button.menu-item', { type: 'button', class: it.danger ? 'danger' : '', onclick: () => { close(); it.onclick(); } },
      it.icon ? icon(it.icon) : null, h('span', it.label)))), { title });
  return s;
}

// ---------- Formatting ----------
export const dots = (n, max = 5, label = 'Kullanım sıklığı') =>
  h('span.dots', { role: 'img', 'aria-label': `${label}: ${n} / ${max}` },
    Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' })));

export function todayKey(d = new Date()) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
export function addDays(dayKey, n) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n, 12);
  return todayKey(dt);
}
export const uid = (p = '') => p + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const trLower = s => String(s || '').toLocaleLowerCase('tr');
export const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Copy text; returns true only when the browser confirms it. */
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
  try {
    const ta = h('textarea', { style: { position: 'fixed', top: '-1000px', opacity: '0' } });
    ta.value = text; document.body.append(ta); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (_) { return false; }
}
/** False on plain-HTTP pages (phone over the home network), browsers without clipboard reading, and iPhone/iPad: there
 * reading needs an extra system tap and often does nothing in a Home Screen app; the field's own "Yapıştır" menu works. */
const appleTouch = () => /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canReadClipboard = () => !!(window.isSecureContext && navigator.clipboard?.readText) && !appleTouch();
export async function readClipboard() {
  try { return await navigator.clipboard.readText(); } catch (_) { return null; }
}
export function download(filename, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function readFileText(file) {
  return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(r.error); r.readAsText(file, 'utf-8'); });
}

// ---------- Tap guard ----------
// After fast swipes, mobile browsers may swallow the next tap: pointerdown/pointerup
// arrive on a button but no `click` follows (this made "X does nothing" bugs).
// If a touch starts and ends on the same button without moving and no click comes,
// we click it ourselves. A late native click after ours is ignored, so a tap always
// activates exactly once.
export function installTapGuard(doc = document) {
  let down = null;
  const synthetic = new WeakMap(); // element -> time we clicked it
  doc.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') { down = null; return; }
    const el = e.target.closest?.('button, a[href], summary, label, select');
    down = el ? { el, x: e.clientX, y: e.clientY } : null;
  }, true);
  doc.addEventListener('pointerup', e => {
    const d = down; down = null;
    if (!d || e.pointerType !== 'touch' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    let native = false;
    const mark = () => { native = true; };
    d.el.addEventListener('click', mark, { capture: true, once: true });
    setTimeout(() => {
      d.el.removeEventListener('click', mark, { capture: true });
      if (native || !d.el.isConnected || d.el.disabled) return;
      synthetic.set(d.el, performance.now());
      d.el.click();
    }, 320);
  }, true);
  doc.addEventListener('pointercancel', () => { down = null; }, true);
  doc.addEventListener('click', e => {
    const el = e.target.closest?.('button, a[href], summary, label, select');
    const at = el && synthetic.get(el);
    if (at && e.isTrusted && performance.now() - at < 800) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
}

/** replaceChildren that skips null/false (the native one would print the text "null"). */
export const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false));

// ---------- Select mode (like Photos / Instagram): "Seç" button or a long press, tap rows, act on many ----------
let holdPending = false; // a long press just happened: the one click the browser may send after it is not a tap
/** Long press on a row (finger kept still ~0.45 s). The click that may follow is swallowed. */
export function onHold(container, rowSel, fn, ms = 450) {
  let timer = null, start = null;
  const cancel = () => { clearTimeout(timer); timer = null; };
  container.addEventListener('pointerdown', e => {
    const row = e.target.closest(rowSel);
    if (!row || !container.contains(row) || e.button > 0) return;
    start = { x: e.clientX, y: e.clientY }; cancel(); holdPending = false;
    timer = setTimeout(() => { timer = null; holdPending = true; navigator.vibrate?.(12); fn(row); }, ms);
  });
  container.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) container.addEventListener(ev, cancel);
  container.addEventListener('contextmenu', e => { if (e.target.closest(rowSel)) e.preventDefault(); });
  // no stopPropagation: the tap guard must still see the browser's own click, or it would click a second time
  container.addEventListener('click', e => { if (holdPending && e.target.closest(rowSel)) { holdPending = false; e.preventDefault(); } }, true);
}

/** Selection over rows that carry data-id. While on, a tap toggles a row instead of opening it.
 *  Returns {on, ids, start(id?), stop(), toggle(id), paint()}; onChange() runs after every change. */
export function selection(container, rowSel, onChange) {
  const sel = { on: false, ids: new Set() };
  const paint = () => {
    container.classList.toggle('selecting', sel.on);
    container.querySelectorAll(rowSel).forEach(r => { const on = sel.on && sel.ids.has(r.dataset.id); r.classList.toggle('sel', on); if (sel.on) r.setAttribute('aria-selected', String(on)); else r.removeAttribute('aria-selected'); });
  };
  Object.assign(sel, {
    paint,
    start(id) { sel.on = true; if (id) sel.ids.add(id); paint(); onChange(); },
    stop() { sel.on = false; sel.ids.clear(); paint(); onChange(); },
    toggle(id) { sel.ids.has(id) ? sel.ids.delete(id) : sel.ids.add(id); paint(); onChange(); },
    setAll(ids, on) { ids.forEach(id => on ? sel.ids.add(id) : sel.ids.delete(id)); paint(); onChange(); },
  });
  container.addEventListener('click', e => {
    if (!sel.on) return;
    const r = e.target.closest(rowSel); if (!r || !container.contains(r)) return;
    e.preventDefault();                                   // select instead of opening the row
    if (holdPending) { holdPending = false; return; }      // the click right after a long press
    sel.toggle(r.dataset.id);
  }, true);
  onHold(container, rowSel, row => sel.on ? sel.toggle(row.dataset.id) : sel.start(row.dataset.id));
  return sel;
}

/** Bottom bar of a select mode: count + "Tümü", then the actions. */
export function selectionBar(sel, { allIds, actions, noun }) {
  const n = sel.ids.size, all = allIds(), every = all.length > 0 && all.every(id => sel.ids.has(id));
  return [
    h('div.sel-info', h('strong.sel-count', n ? `${n} ${noun} seçili` : `Seçmek için ${noun === 'kart' ? 'kartlara' : noun === 'liste' ? 'listelere' : 'kitaplara'} dokun`),
      h('button.btn.small.ghost.sel-all', { type: 'button', onclick: () => sel.setAll(all, !every) }, every ? 'Hiçbiri' : 'Tümü')),
    h('div.sel-actions', actions.map(a => h('button.btn.small', { type: 'button', id: a.id, class: a.danger ? 'danger' : 'ghost', disabled: !n, onclick: a.onclick }, icon(a.icon), h('span', a.label)))),
  ];
}
