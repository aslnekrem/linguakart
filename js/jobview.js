// 2.26: how the word job (addjob.js) is shown. On Kelime ekle: a box at the top with the progress, the cards as they
// are saved and, at the end, the result — it stays until × is pressed (the user: "eklendi diye popup kaybolmasın").
// On the other screens with tabs: a small bar above the tabs (tap it: Kelime ekle). Errors are written there in full,
// not in a toast that disappears. 2.27: in the reader (full screen, no tab bar) a small button at the bottom shows the
// job; a tap opens the same box in a window.
import { h, icon, toast, sheet } from './ui.js';
import { state } from './state.js';
import * as ai from './ai.js';
import { displayWord } from './model.js';
import { currentJob, liveInfo, onJob, jobActive, doneCount, stopJob, retryJob, dismissJob, undoJob } from './addjob.js';
import { allTasks, onTasks, openTask, dismissTask, onScreen } from './tasks.js';

const span = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? `${s} sn` : `${Math.floor(s / 60)} dk ${String(s % 60).padStart(2, '0')} sn`; };
const listNames = J => [...new Set([...J.lists, ...J.left.map(x => x.l).filter(Boolean)])].map(id => state.lists.find(l => l.id === id)?.name).filter(Boolean);
const waiting = J => J.left.length + J.missing.length;
const quoted = names => names.map(n => `“${n}”`).join(', ');
// the native replaceChildren would write a null as the word "null"
const put = (el, ...kids) => el.replaceChildren(...kids.filter(k => k !== null && k !== undefined && k !== false));

/** The words of the job in one short status: {kind, title, count, sub}. */
export function jobStatus(J, live = liveInfo()) {
  const count = `${doneCount(J)} / ${J.total}`;
  if (J.status === 'running') {
    const wait = live && live.waitUntil > Date.now();
    return { kind: 'run', title: 'Kartlar hazırlanıyor', count,
      sub: wait ? `Yapay zekâ şu an yoğun; ${Math.ceil((live.waitUntil - Date.now()) / 1000)} sn sonra yeniden deniyor…`
        : live ? `${ai.modelLabel(live.model) || ai.provider()?.short || 'Yapay zekâ'} hazırlıyor · ${span(Date.now() - live.startedAt)}` : 'Sıradaki kelimeler bekliyor…' };
  }
  if (J.status === 'waiting') return { kind: 'wait', title: 'Bağlantı bekleniyor', count,
    sub: `${J.error?.message || ''} ${Math.max(0, Math.ceil((J.retryAt - Date.now()) / 1000))} sn sonra kendiliğinden yeniden denenecek.`.trim() };
  if (J.status === 'stopped') return { kind: 'stop', title: 'Durduruldu', count, sub: `${J.saved.length} kart eklendi. Kalan ${waiting(J)} kelime bekliyor.` };
  if (J.status === 'error') return { kind: 'err', title: 'Ekleme durdu', count, sub: J.error?.message || '' };
  const k = J.saved.length;
  if (!k && J.quota.length) return { kind: 'ok', title: 'Günlük sınır doldu', count, sub: `${J.quota.length} kelime yarın kendiliğinden hazırlanır.` };
  return { kind: 'ok', title: k ? `${k} kart eklendi` : 'Yeni kart eklenmedi', count,
    sub: J.missing.length ? `${J.missing.length} kelime hazırlanamadı.` : J.quota.length ? `${J.quota.length} kelime yarına kaldı.` : 'Ekle’de ayrıntıları gör.' };
}

/** The box on Kelime ekle. onEnd(): the screen redraws its own parts (the waiting words, the list counts).
 *  inSheet (2.27): shown in a window — the window has its own ×, so the result is closed with "Tamam". */
export function jobPanel(ctx, { onEnd = () => {}, inSheet = false } = {}) {
  const el = h('div.job#add-job', { 'aria-live': 'polite', hidden: true });
  let last = '';
  const paint = () => {
    const J = currentJob();
    el.hidden = !J;
    const kind = J ? J.status : '';
    if (last && last !== kind && !jobActive(J)) onEnd();
    last = kind;
    if (!J) { put(el); return; }
    const S = jobStatus(J);
    el.className = 'job job-' + S.kind;
    const close = h('button.icon-btn.job-x#add-result-close', { type: 'button', 'aria-label': 'Kapat', onclick: () => dismissJob() }, icon('close'));
    const lead = S.kind === 'run' || S.kind === 'wait' ? h('span.job-spin', { 'aria-hidden': 'true' }) : icon(S.kind === 'ok' ? 'check' : S.kind === 'err' ? 'warn' : 'stop');
    const head = h('div.job-head', lead, h('strong.job-title', S.title), jobActive(J) ? h('span.job-count#add-job-count', S.count) : inSheet ? null : close);
    const cards = J.saved.map(id => state.byId.get(id)).filter(Boolean);
    // 2.30 (the user: 48 words, the app closed and opened, "48 kelime hâlâ oradaydı"): at most 5 cards as rows; a longer
    // result shows the newest 3 and one button for this job's cards only.
    const shown = cards.length > 5 ? cards.slice(-3).reverse() : cards.slice().reverse();
    const links = shown.length ? h('ul.result-cards#add-job-cards', shown.map(c => h('li', h('a', { href: '#/kelime/' + c.id },
      h('strong', displayWord(c)), h('span', c.meanings.find(m => m.tr)?.tr || ''), icon('chevron'))))) : null;
    const more = cards.length > 5 ? h('a.btn.ghost.small#add-result-all', { href: '#/kelimeler?eklenen=' + J.startedAt }, `${cards.length} kartın hepsini gör`) : null;
    const newest = cards.slice(-3).reverse().map(displayWord).join(', ');
    const names = listNames(J);
    if (jobActive(J)) {
      put(el, head,
        h('div.job-bar', h('i', { style: `width:${Math.round(100 * doneCount(J) / Math.max(1, J.total))}%` })),
        h('p.job-sub#add-job-sub', S.sub),
        h('p.job-note', `${inSheet ? 'Pencereyi kapatıp okumaya devam edebilirsin' : 'Başka ekranlara geçebilirsin'}; hazır olan kartlar hemen kaydedilir${names.length ? ` ve ${quoted(names)} listesine girer` : ''}.`),
        cards.length ? h('p.job-done-label#add-job-newest', `Son eklenen: ${newest}${cards.length > 3 ? '…' : ''}`) : null,
        h('div.row-end',
          S.kind === 'wait' ? h('button.btn.primary.small#add-job-retry', { type: 'button', onclick: () => retryJob() }, 'Şimdi dene') : null,
          h('button.btn.ghost.small#add-job-stop', { type: 'button', onclick: () => stopJob() }, 'Durdur')));
      return;
    }
    if (S.kind === 'ok') {
      put(el, h('div#add-result', head,
        names.length && cards.length ? h('p.ok-text#add-result-list', names.length === 1 ? `Hepsi “${names[0]}” listesinde.` : `Listeleri: ${quoted(names)}.`) : null,
        links,
        J.existing.length ? h('p.muted', `Zaten vardı: ${[...new Set(J.existing)].join(', ')}`) : null,
        J.missing.length ? h('p.warn', `Hazırlanamadı: ${J.missing.map(x => x.w).join(', ')}. Yazımı kontrol edip yeniden dene.`) : null,
        J.invalid.length ? h('p.warn', `Hatalı geldi, eklenmedi: ${J.invalid.map(x => x.word).join(', ')}`) : null,
        J.quota.length ? h('p.warn#add-result-quota', `Gemini’nin bugünkü ücretsiz sınırı doldu. ${J.quota.length} kelime bekliyor; yarın uygulamayı açınca kendiliğinden hazırlanır.`) : null,
        h('div.row-end',
          more,
          cards.length ? h('button.btn.ghost.small#add-undo', { type: 'button', onclick: async () => {
            const n = await undoJob(); toast(`${n} kart geri alındı.`, 'info');
          } }, 'Geri al') : null,
          J.missing.length ? h('button.btn.primary.small#add-result-retry', { type: 'button', onclick: () => retryJob() }, `Kalan ${J.missing.length} kelimeyi yeniden dene`) : null,
          inSheet ? h(J.missing.length ? 'button.btn.ghost.small#job-ok' : 'button.btn.primary.small#job-ok', { type: 'button', onclick: () => dismissJob() }, 'Tamam') : null)));
      return;
    }
    // stopped or error: nothing is lost — the words wait (also on this screen, "N kelime kart bekliyor")
    put(el, head,
      S.kind === 'err' ? h('p.job-reason#add-job-reason', S.sub) : null,
      h('p', `${J.saved.length} kart eklendi. Kalan ${waiting(J)} kelime kaybolmadı, bekliyor.`),
      links,
      h('div.row-end',
        more,
        ['key', 'nokey', 'billing'].includes(J.error?.code) ? h('a.btn.ghost.small', { href: '#/ai' }, 'Yapay zekâ bağlantısı') : null,
        waiting(J) ? h('button.btn.primary.small#add-job-retry', { type: 'button', onclick: () => retryJob() }, S.kind === 'stop' ? 'Devam et' : 'Yeniden dene') : null));
  };
  const off = onJob(paint);
  const tick = setInterval(() => { if (jobActive(currentJob())) paint(); }, 1000);
  ctx.onLeave(() => { off(); clearInterval(tick); });
  paint();
  return el;
}

/** The box in a window (2.27, the reader). It closes by itself when the job is closed (Tamam or ×). */
export function jobSheet() {
  const leave = [];
  let s = null;
  const off = onJob(() => { if (!currentJob()) s?.close(); });
  s = sheet(jobPanel({ onLeave: fn => leave.push(fn) }, { inSheet: true }), { title: 'Kelime kartları', onClose: () => { off(); leave.forEach(fn => fn()); } });
  return s;
}

/** A small button for a full-screen page (2.27, the reader): "Kartlar hazırlanıyor · 2 / 5", at the end "3 kart
 *  eklendi" with × — it stays until × is pressed, as the bar above the tabs. A tap opens the box in a window. */
export function jobPill(ctx) {
  const el = h('div.job-pill#job-pill', { hidden: true });
  const paint = () => {
    const J = currentJob();
    el.hidden = !J;
    if (!J) { el.replaceChildren(); return; }
    const S = jobStatus(J), active = jobActive(J);
    el.className = 'job-pill jp-' + S.kind;
    put(el,
      h('button.jp-main#job-pill-open', { type: 'button', onclick: () => jobSheet() },
        active ? h('span.job-spin', { 'aria-hidden': 'true' }) : icon(S.kind === 'ok' ? 'check' : S.kind === 'err' ? 'warn' : 'stop'),
        h('span', active ? `${S.title} · ${S.count}` : S.title)),
      active ? null : h('button.icon-btn.jp-x#job-pill-close', { type: 'button', 'aria-label': 'Kapat', onclick: () => dismissJob() }, icon('close')));
  };
  const off = onJob(paint);
  const tick = setInterval(() => { if (jobActive(currentJob())) paint(); }, 1000);
  ctx.onLeave(() => { off(); clearInterval(tick); });
  paint();
  return el;
}

// ---------- the bar above the tabs ----------
// 2.30: a row for the word job and one for each task (tasks.js): a running task is not shown on its own screen (the
// screen shows it), a ready one everywhere until it is tapped or closed.
let bar = null, onEkle = false;
/** Called by the router after every screen: the bar is not shown on Kelime ekle (the box is there). */
export function jobBarRoute(pattern) { onEkle = pattern === 'ekle'; paintBar(); }
export function mountJobBar() {
  bar = h('div#jobbar', { hidden: true });
  document.getElementById('app').insertBefore(bar, document.getElementById('toasts'));
  onJob(paintBar); onTasks(paintBar);
  setInterval(() => { if (!bar.hidden && (jobActive(currentJob()) || allTasks().some(T => T.status === 'run'))) paintBar(); }, 1000);
  paintBar();
}
function paintBar() {
  if (!bar) return;
  const J = currentJob(), rows = [];
  if (J && !onEkle) rows.push(jobRow(J));
  for (const T of allTasks()) if (T.status === 'ready' || !onScreen(T.href)) rows.push(taskRow(T));
  const show = rows.length > 0 && !document.body.classList.contains('fullscreen');
  bar.hidden = !show;
  document.body.classList.toggle('has-jobbar', show);
  document.body.classList.toggle('jobbar-2', show && rows.length > 1);
  bar.replaceChildren(...(show ? rows : []));
}
function jobRow(J) {
  const S = jobStatus(J), active = jobActive(J);
  const lead = active ? h('span.job-spin', { 'aria-hidden': 'true' }) : icon(S.kind === 'ok' ? 'check' : S.kind === 'err' ? 'warn' : 'stop');
  return h('div.jb-row', { class: 'jb-' + S.kind },
    h('a.jb-main#jobbar-open', { href: '#/ekle' }, lead,
      h('span.jb-text', h('strong', active ? `${S.title} · ${S.count}` : S.title), h('small', S.sub)),
      active ? h('span.jb-line', h('i', { style: `width:${Math.round(100 * doneCount(J) / Math.max(1, J.total))}%` })) : null),
    active ? icon('chevron') : h('button.icon-btn.jb-x#jobbar-close', { type: 'button', 'aria-label': 'Kapat', onclick: () => dismissJob() }, icon('close')));
}
function taskRow(T) {
  const ready = T.status === 'ready';
  const lead = ready ? icon('check') : h('span.job-spin', { 'aria-hidden': 'true' });
  const text = h('span.jb-text', h('strong', T.title), h('small', ready || !T.clock ? T.sub : [T.sub, span(Date.now() - T.started)].filter(Boolean).join(' · ')));
  return h('div.jb-row.jb-task', { class: ready ? 'jb-ok' : 'jb-run', dataset: { task: T.key } },
    ready ? h('button.jb-main.jb-open', { type: 'button', onclick: () => openTask(T.key) }, lead, text) : h('a.jb-main', { href: T.href }, lead, text),
    ready ? h('button.icon-btn.jb-x', { type: 'button', 'aria-label': 'Kapat', onclick: () => dismissTask(T.key) }, icon('close')) : icon('chevron'));
}
