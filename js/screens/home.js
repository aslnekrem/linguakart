// Bugün (home): the daily goal ring and ONE "Bugünkü çalışma" button that walks through today's plan (js/plan.js:
// reviews → new cards → today's story), the week as seven circles, how well the words sit (2.25), two small tiles,
// continue reading, my lists. Top right: language chip + profile.
import { h, icon, todayKey, addDays, toast, sheet } from '../ui.js';
import { state, counts } from '../state.js';
import { switchLang, go } from '../main.js';
import { LANGS } from '../model.js';
import { streakOf } from './stats.js';
import { progressOf, dailyStoryId, writeDailyStory } from './stories.js';
import { beginTask, onTasks, running, onScreen } from '../tasks.js';
const DAILY = 'daily-story'; // the task key (tasks.js) of today's story being written
import * as db from '../db.js';
import * as P from '../profiles.js';
import { settings } from '../settings.js';
import { shouldHintInstall, installBanner } from './install.js';
import { openGuide } from './guide.js';
import { sampleBook } from '../migrate.js';
import { avatar, profileSheet } from './people.js';
import { hasKey as aiConnected } from '../ai.js';
import { aiErrorToast, maybeRetryPending } from '../quickadd.js';
import { todayPlan, nextReview, stageCounts } from '../plan.js';
import { STAGES, STAGE_NAME } from '../srs.js';
import { stageMark } from '../cardview.js';

/** Cards per day (Ayarlar › Günlük hedef). Also the number of new cards a day in "Bugünkü çalışma". */
export const dailyGoal = () => settings().goal || 10;

/** Cards looked at today in Kart çalış. */
async function seenToday(today = todayKey()) {
  const study = await db.getMeta('studyDay:' + state.lang);
  return study?.day === today && Array.isArray(study.ids) ? study.ids : [];
}
/** Viewing and answering the same card count once. Review dates still come from quizzes. */
const countToday = (seen, today) => {
  const ids = new Set(seen);
  for (const r of state.reviews.values()) if (r.last && todayKey(new Date(r.last)) === today) ids.add(r.cardId);
  return ids.size;
};
export async function answeredToday(today = todayKey()) { return countToday(await seenToday(today), today); }

// "Biraz daha çalış" after the plan is done: today's number of new cards grows by one more daily goal
const extraKey = () => 'planExtra:' + state.lang;
async function extraToday(today) { const e = await db.getMeta(extraKey(), null); return e?.day === today ? e.n || 0 : 0; }

async function otherCount(lang) {
  if (lang === state.lang) return state.cards.length;
  try { return (await db.all('cards', lang)).length; } catch (_) { return 0; }
}

// 2.29 (the user's wish): after studying, back on Bugün the goal ring and today's circle fill up from what they showed
// the last time (the number counts up) instead of jumping. Only when the count grew since Bugün was last drawn in this
// session (same day, language and goal); with "Reduce motion" they are drawn at once.
let lastShown = null; // { key, done }
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The number in the goal ring counts up with the fill (the timing of the CSS fill-up animation). */
function countUp(node, from, to, goal) {
  const start = performance.now() + 150, dur = 900;
  const step = now => {
    if (!node.isConnected) return;
    const k = Math.min(1, Math.max(0, (now - start) / dur)), e = 1 - (1 - k) ** 3;
    node.nodeValue = `${Math.round(from + (to - from) * e)}/${goal}`;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export async function render(ctx) {
  ctx.onChange(() => ctx.rerender());
  maybeRetryPending(); // words that waited for Gemini's daily limit: prepared quietly on a later day
  const c = counts(), L = LANGS[state.lang], today = todayKey();
  const [activity, studyDays, reading, books, enN, deN] = await Promise.all([
    db.getMeta('activity:' + state.lang, {}), db.getMeta('studyDays:' + state.lang, {}), db.all('reading', state.lang), db.all('books', state.lang), otherCount('en'), otherCount('de')]);
  const n = { en: enN, de: deN }, other = state.lang === 'en' ? 'de' : 'en';
  const date = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
  const screen = h('section.screen.home',
    h('div.home-top', h('div', h('p.date', date), h('h1', 'Bugün')),
      h('div.home-top-right',
        h('button.lang-chip#home-lang', { type: 'button', dataset: { lang: state.lang }, title: `${L.name} · ${n[state.lang]} kart`,
          'aria-label': `Öğrenme dili: ${L.name}. ${LANGS[other].name} diline geçmek için dokun (${n[other]} kart).`, onclick: () => switchLang(other) },
          h('strong', state.lang.toUpperCase()), icon('swap')),
        h('button.home-who#home-who', { type: 'button', 'aria-label': `Profil: ${P.current().name}. Değiştir`, onclick: () => profileSheet() }, avatar(P.current().name), P.profiles().length > 1 ? h('span', P.current().name) : null))));

  if (shouldHintInstall()) screen.append(installBanner(() => ctx.rerender()));
  if (!c.total) {
    const sample = sampleBook(state.lang);
    const hidden = await db.getMeta(sample.hiddenKey);
    const ready = hidden ? books[0]?.id : sample.id;
    screen.append(h('div.hero#home-hero',
      h('div', h('h2', `${L.name} koleksiyonun boş`), h('p', 'Duyduğun, okuduğun kelimeleri ekle. Her biri için anlam, kullanım sıklığı ve 5 örnek cümle hazırlanır.')),
      h('a.btn.light.big#home-add', { href: '#/ekle' }, icon('plus'), 'İlk kelimeni ekle')),
    h('div.actions.two',
      ready ? action('#/oku/' + ready, 'book', 'Hikâye oku', 'Okumaya başla', 'home-story') : action('#/hikaye-yeni', 'spark', 'Hikâye oluştur', 'Yeni hikâye', 'home-story'),
      action('#/quiz', 'quiz', 'Quiz', 'Resimli Oyun', 'home-demo'),
      action('#/hikayeler', 'list', 'Kitaplık', 'Hazır kitaplar', 'home-library'),
      h('button.action#home-help', { type: 'button', onclick: openGuide }, icon('star'), h('span', 'Nasıl çalışır?', h('small', 'Adım adım rehber')))));
    return screen;
  }

  const goal = dailyGoal(), [seen, extra] = await Promise.all([seenToday(today), extraToday(today)]);
  const plan = todayPlan({ cards: state.cards, reviews: state.reviews, seen, newPerDay: goal + extra, today });
  const done = countToday(seen, today), pct = Math.min(100, Math.round(done / goal * 100));
  const showKey = `${today}|${state.lang}|${goal}`;
  const from = lastShown?.key === showKey && lastShown.done < done && !calm() ? lastShown.done : null;
  lastShown = { key: showKey, done };

  // today's story: the last step, only with the AI connected (it writes the story)
  let story = null;
  if (aiConnected()) {
    const id = await dailyStoryId(), book = id && books.find(b => b.id === id);
    const p = book ? progressOf(book, reading.find(r => r.bookId === book.id)) : 0;
    story = { book, p, state: !book ? 'write' : p >= 100 ? 'done' : 'read' };
  }
  const step = plan.step || (story && story.state !== 'done' ? 'story' : null);

  // the three steps as small pills: done ones get a tick, the next one is lit
  const pills = [];
  if (plan.small) pills.push(['look', 'Kartlar', !plan.step, plan.fresh.left]);
  else pills.push(['review', 'Tekrar', !plan.review.left, plan.review.left], ['new', 'Yeni', !plan.fresh.left, plan.fresh.left]);
  if (story) pills.push(['story', 'Hikâye', story.state === 'done', 0]);
  const nowPill = step === 'look' && !plan.small ? 'new' : step === 'quiz' ? 'new' : step;
  const planEl = h('ol.plan#home-plan', { 'aria-label': 'Bugünkü çalışmanın adımları' }, pills.map(([key, label, ok, k], i) =>
    h('li', { class: ok ? 'done' : key === nowPill ? 'now' : '', dataset: { step: key } },
      h('span.plan-dot', ok ? icon('check') : String(i + 1)), h('span', label), !ok && k ? h('small', String(k)) : null)));

  const lookHref = () => `#/calis?src=${encodeURIComponent('ids:' + plan.fresh.look.join(','))}` + (plan.small ? '' : `&quiz=${encodeURIComponent('ids:' + plan.fresh.ids.join(','))}`);
  const quizHref = (ids, ad, from) => `#/quiz-oyna?pool=${encodeURIComponent('ids:' + ids.join(','))}&n=${ids.length}&from=${from}&ad=${ad}`;
  const left = plan.review.left, shortTitle = t => (t.length > 34 ? t.slice(0, 33) + '…' : t);
  const S = {
    review: { ico: 'repeat', label: 'Tekrara başla', badge: plan.review.ids.length, href: quizHref(plan.review.ids, 'tekrar', 'due'),
      sub: left > plan.review.ids.length ? `Önce tekrar: günü gelen ${left} kart, ${plan.review.ids.length}’şer soruluyor.` : `Önce tekrar: günü gelen ${left} kart.` },
    look: { ico: 'book', label: plan.small ? 'Kartlara bak' : 'Yeni kartlara bak', badge: plan.fresh.look.length, href: lookHref(),
      sub: plan.small ? 'Kelimeyi dinle, örneği oku ve anlamını hatırla.' : `Sırada ${plan.fresh.left} yeni kart: önce kartlar, sonra kısa bir Quiz.` },
    quiz: { ico: 'quiz', label: 'Quiz’e başla', badge: plan.fresh.quiz.length, href: quizHref(plan.fresh.quiz, 'yeni', 'new'),
      sub: `${plan.fresh.quiz.length} yeni karta baktın. Şimdi kısa bir Quiz.` },
    story: story?.state === 'read'
      ? { ico: 'book', label: 'Hikâyeyi oku', badge: story.p ? `%${story.p}` : '', href: '#/oku/' + story.book.id, sub: `Son adım: “${shortTitle(story.book.title)}”` }
      : { ico: 'spark', label: 'Hikâyeyi yaz', run: (btn, sub) => writeStory(btn, sub), sub: 'Son adım: bugünün kelimeleriyle kısa bir hikâye.' },
  };
  const next = nextReview({ cards: state.cards, reviews: state.reviews, today });
  const doneSub = plan.small ? 'Kelime ekledikçe çalışacak kartın artar.'
    : next ? (next.days === 1 ? `Yarın ${next.count} kartın tekrar günü.` : `Sıradaki tekrar ${next.days} gün sonra (${next.count} kart).`)
    : 'Yeni kelime ekledikçe burada çalışırsın.';
  const cur = step ? S[step] : plan.small
    ? { ico: 'plus', label: 'Kelime ekle', href: '#/ekle', sub: doneSub }
    : { ico: 'plus', label: 'Biraz daha çalış', run: () => more(), sub: doneSub };

  const sub = h('p#home-sub', cur.sub);
  const label = h('span', cur.label);
  const btn = h('button.btn.light.big#home-study', { type: 'button', dataset: { step: step || 'done' },
    onclick: () => (cur.run ? cur.run(btn, sub, label) : go(cur.href)) }, icon(cur.ico), label, cur.badge ? h('span.badge', String(cur.badge)) : null);

  // 2.30: today's story is a task (tasks.js): leaving Bugün does not lose it, back on Bugün the button still says it is
  // being written; ready while the person is elsewhere, the bar says so (the book does not open by itself there)
  const busy = () => { btn.disabled = true; btn.classList.add('busy'); label.textContent = 'Hikâye yazılıyor…'; sub.textContent = 'Genelde 15–30 saniye sürer.'; };
  async function writeStory() {
    if (btn.disabled || running(DAILY)) return;
    const T = beginTask(DAILY, { title: 'Bugünün hikâyesi yazılıyor', href: '#/kartlar' });
    busy();
    try {
      const bookId = await writeDailyStory({ signal: T.signal });
      // elsewhere the bar's "hazır" row says it; a toast saying the same again is only clutter
      if (onScreen('#/kartlar')) { T.end(); toast('Bugünün hikâyesi hazır, iyi okumalar.'); go('#/oku/' + bookId); }
      else T.ready({ title: 'Bugünün hikâyesi hazır', sub: 'Okumak için dokun', open: () => go('#/oku/' + bookId) });
    } catch (e) { T.end(); aiErrorToast(e); }
  }
  if (step === 'story' && cur.run && running(DAILY)) busy();
  ctx.onLeave(onTasks(() => { if (btn.classList.contains('busy') && !running(DAILY)) ctx.rerender(); }));
  // after today's plan: more new cards when some wait, otherwise a short Quiz over all cards
  async function more() {
    if (plan.waiting) {
      await db.setMeta(extraKey(), { day: today, n: extra + goal });
      const p = todayPlan({ cards: state.cards, reviews: state.reviews, seen, newPerDay: goal + extra + goal, today });
      if (p.step === 'look') return go(`#/calis?src=${encodeURIComponent('ids:' + p.fresh.look.join(','))}&quiz=${encodeURIComponent('ids:' + p.fresh.ids.join(','))}`);
      if (p.step === 'quiz') return go(quizHref(p.fresh.quiz, 'yeni', 'new'));
    }
    go('#/quiz-oyna?pool=all&n=10');
  }

  const ring = h('a.ring#home-goal', { href: '#/ayarlar', class: from != null ? 'grow' : null,
    style: from != null ? { '--p': pct, '--p0': Math.min(100, Math.round(from / goal * 100)) } : { '--p': pct },
    'aria-label': `Günlük hedef: ${done} / ${goal}. Hedefi Ayarlar’dan değiştir.` },
  h('span', `${Math.min(from ?? done, 999)}/${goal}`, h('small', 'bugün')));
  if (from != null) countUp(ring.querySelector('span').firstChild, from, Math.min(done, 999), goal);
  screen.append(
    h('div.hero#home-hero',
      h('div.hero-row',
        ring,
        h('div', h('h2#home-title', step ? 'Bugünkü çalışma' : 'Bugünlük tamam'), sub)),
      planEl, btn,
      // 2.25 (the user's wish): the same cards with "Biliyorum / Bilmiyorum", quicker than the Quiz
      step === 'review' ? h('a.hero-alt#home-swipe', { href: '#/calis?src=due' }, icon('swap'), 'Kartlarla hızlı tekrar') : null),
    weekCard(activity, today, { studyDays, goal, done, from }),
    ...(plan.small ? [] : [masteryCard()]));
  if (c.total < 4) screen.append(h('a.btn.ghost.full#home-demo', { href: '#/quiz' }, icon('quiz'), 'Quiz · Resimli Oyun'));
  if (c.total >= 4) screen.append(h('div.actions.two',
    action('#/calis?src=all', 'book', 'Kart çalış', `Bütün kartlar (${c.total - c.learned})`, 'home-cards'),
    action('#/quiz', 'quiz', 'Quiz', 'Kendin seç', 'home-quiz')));

  const last = reading.filter(r => books.some(b => b.id === r.bookId)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const lastBook = last && books.find(b => b.id === last.bookId);
  if (lastBook && !(step === 'story' && lastBook.id === story?.book?.id)) { // today's story is already the big button
    const p = progressOf(lastBook, last);
    if (p < 100) screen.append(h('a.continue#home-continue', { href: '#/oku/' + lastBook.id },
      h('span.book-cover', h('span', lastBook.title.slice(0, 1))),
      h('div', h('small', 'Okumaya devam et'), h('strong', lastBook.title), h('small', `%${p} okundu`)), icon('chevron')));
  }
  if (state.lists.length) {
    screen.append(h('div.section-head', h('h2', 'Listelerim'), h('a.link', { href: '#/listeler' }, 'Tümü')),
      h('div.list-chips', state.lists.slice(0, 12).map(l => h('a.list-chip', { href: '#/liste/' + l.id }, h('span', l.name), h('small', String(l.cardIds.length))))));
  }
  return screen;
}

const WEEKDAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pa'];
/** 2.24: this week (Monday to Sunday) as seven circles, filled on the days something was studied or read. */
/** 2.28 (the user's wish): each day's circle fills as far as that day's cards went toward the daily goal; a full circle
 *  with ✓ = goal reached. Cards per day come from studyDays (since 2.28); for older days the answers dated that day count.
 *  A day with only reading (or from before 2.28 without answers) shows a small arc: it still was a day of work. */
export function weekFill({ day, today, activity, studyDays, byAnswer, goal, done }) {
  if (day > today) return 0;
  const n = day === today ? done : Math.max(studyDays[day] || 0, byAnswer[day] || 0);
  const p = Math.min(100, Math.round(n / Math.max(1, goal) * 100));
  return p || (activity[day] ? 15 : 0);
}
function weekCard(activity, today, { studyDays = {}, goal = 10, done = 0, from = null } = {}) {
  const start = addDays(today, -((new Date().getDay() + 6) % 7)), streak = streakOf(activity);
  const days = WEEKDAYS.map((name, i) => ({ name, day: addDays(start, i) }));
  const byAnswer = {};
  for (const r of state.reviews.values()) if (r.last) { const k = todayKey(new Date(r.last)); if (k >= start) byAnswer[k] = (byAnswer[k] || 0) + 1; }
  for (const d of days) d.p = weekFill({ day: d.day, today, activity, studyDays, byAnswer, goal, done });
  // 2.29: today's circle fills up from what it showed before; a goal reached now turns full (✓) when the fill ends
  const t = days.find(d => d.day === today);
  if (t && from != null) { t.p0 = weekFill({ day: today, today, activity, studyDays, byAnswer, goal, done: from }); if (t.p0 >= t.p) t.p0 = null; }
  const late = t?.p0 != null && t.p >= 100;
  const doneDays = days.filter(d => d.p).length;
  return h('a.week#home-week', { href: '#/istatistik', 'aria-label': `Bu hafta ${doneDays} gün çalıştın. ${streak ? streak + ' gün seri.' : ''} İstatistikler` },
    h('div.week-head', h('strong', 'Bu hafta'),
      h('span#home-streak', icon('flame'), streak ? `${streak} gün seri` : 'Seriyi bugün başlat')),
    h('div.week-days', days.map(d => {
      const grow = d === t && d.p0 != null;
      const el = h('span.wd', { class: [d.p ? 'on' : '', d.p >= 100 && !(grow && late) ? 'full' : '', d.day === today ? 'today' : '', d.day > today ? 'later' : '', grow ? 'grow' : ''].filter(Boolean).join(' '),
        dataset: { day: d.day, p: String(d.p) }, style: grow ? { '--p': d.p, '--p0': d.p0 } : { '--p': d.p } },
        h('i', d.p >= 100 ? icon('check') : null), h('small', d.name));
      if (grow && late) { const full = () => el.classList.add('full'); el.addEventListener('animationend', full, { once: true }); setTimeout(full, 1400); }
      return el;
    })));
}

/** 2.25 (the user's wish: "34 kalıcı kelime gibi bir sayı"): how many words sit how well (srs.stageOf); each number opens
 *  those words in Kelimeler. "Neye göre?" tells when a word counts as learned. */
function masteryCard() {
  const n = stageCounts({ cards: state.cards, reviews: state.reviews }), order = ['strong', 'good', 'learning', 'new'];
  return h('div.mastery#home-mastery',
    h('div.week-head', h('strong', 'Kelimelerin'), h('button.link#home-why', { type: 'button', onclick: whySheet }, 'Neye göre?')),
    h('div.m-bar', { 'aria-hidden': 'true' }, order.map(s => (n[s] ? h('i', { dataset: { s }, style: { flexGrow: String(n[s]) } }) : null))),
    h('div.m-legend', order.map(s => h('a.m-item', { href: '#/kelimeler?durum=' + s, dataset: { s }, 'aria-label': `${n[s]} kelime: ${STAGE_NAME[s]}` },
      h('strong', stageMark(s), String(n[s])), h('small', STAGE_NAME[s])))));
}
export function whySheet() {
  sheet(h('div.why#why-sheet',
    h('p', 'Bir kelimeyi doğru bildikçe daha seyrek, bilmedikçe daha sık görürsün:'),
    h('ul.why-steps', STAGES.map(([k, name, desc]) => h('li', { dataset: { s: k } }, stageMark(k), h('div', h('strong', name), h('small', desc))))),
    h('p', 'Kalıcı olmak için kelimeyi, tekrar günü geldikçe 8 kez üst üste doğru bilmen gerekir; bu yaklaşık 3 ay sürer. Tek bir “Biliyorum” yetmez.'),
    h('p', 'Bilmezsen kelime ertesi gün yine gelir; sonra eski aralığın yarısından devam eder.'),
    h('p.muted', 'Quiz’deki cevaplar ve kart çalışırken “Biliyorum / Bilmiyorum” aynı sayılır. Günü gelmemiş kelimeyi bilmek takvimi değiştirmez.')),
  { title: 'Kelime ne zaman öğrenilmiş sayılır?' });
}

const action = (href, ico, title, sub, id) => h('a.action', { href, id }, icon(ico), h('span', title, h('small', sub)));
