// Bugün (home): today's goal, one big "study" button, quick actions, continue reading. Top right: language chip + profile.
import { h, icon, todayKey, toast } from '../ui.js';
import { state, counts } from '../state.js';
import { switchLang, go } from '../main.js';
import { LANGS } from '../model.js';
import { streakOf } from './stats.js';
import { progressOf, dailyWords, dailyStoryId, writeDailyStory } from './stories.js';
import * as db from '../db.js';
import * as P from '../profiles.js';
import { settings } from '../settings.js';
import { shouldHintInstall, installBanner } from './install.js';
import { openGuide } from './guide.js';
import { sampleBook } from '../migrate.js';
import { avatar, profileSheet } from './people.js';
import { hasKey as aiConnected } from '../ai.js';
import { prepareWaiting, resultSheet, aiErrorToast, waitingForQuota, maybeRetryPending, queueForTomorrow } from '../quickadd.js';

/** Cards per day (Ayarlar › Günlük hedef). */
export const dailyGoal = () => settings().goal || 10;

/** Viewing and answering the same card count once. Review dates still come from quizzes. */
export async function answeredToday(today = todayKey()) {
  const study = await db.getMeta('studyDay:' + state.lang);
  const ids = new Set(study?.day === today ? study.ids : []);
  for (const r of state.reviews.values()) if (r.last && todayKey(new Date(r.last)) === today) ids.add(r.cardId);
  return ids.size;
}

async function otherCount(lang) {
  if (lang === state.lang) return state.cards.length;
  try { return (await db.all('cards', lang)).length; } catch (_) { return 0; }
}

export async function render(ctx) {
  ctx.onChange(() => ctx.rerender());
  maybeRetryPending(); // words that waited for Gemini's daily limit: prepared quietly on a later day
  const c = counts(), L = LANGS[state.lang];
  const [activity, reading, books, enN, deN] = await Promise.all([
    db.getMeta('activity:' + state.lang, {}), db.all('reading', state.lang), db.all('books', state.lang), otherCount('en'), otherCount('de')]);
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
    h('div.actions',
      ready ? action('#/oku/' + ready, 'book', 'Hikâye oku', 'Okumaya başla', 'home-story') : action('#/hikaye-yeni', 'spark', 'Hikâye oluştur', 'Yeni hikâye', 'home-story'),
      action('#/hikayeler', 'list', 'Kitaplık', 'Hazır kitaplar', 'home-library'),
      h('button.action#home-help', { type: 'button', onclick: openGuide }, icon('star'), h('span', 'Nasıl çalışır?', h('small', 'Adım adım rehber')))));
    if (state.pending.length) screen.append(pendingBanner());
    return screen;
  }

  const goal = dailyGoal(), done = await answeredToday(), pct = Math.min(100, Math.round(done / goal * 100)), streak = streakOf(activity);
  const studyHref = c.total < 4 ? '#/calis?src=all' : c.due ? '#/quiz-oyna?pool=due&n=10' : c.fresh ? '#/calis?src=new' : '#/quiz-oyna?pool=all&n=10';
  const title = c.due ? `${c.due} kart tekrar bekliyor` : c.fresh ? `${c.fresh} yeni kart seni bekliyor` : 'Bugünlük tekrar yok';
  const sub = c.total < 4 ? 'Kelimeyi dinle, örneği oku ve anlamını hatırla.' : c.due ? 'Kısa bir tekrar Quiz’i ile hafızanı tazele.' : c.fresh ? 'Kartlara göz at, sonra Quiz ile pekiştir.' : 'Yine de kısa bir Quiz iyi gelir.';
  screen.append(
    h('div.hero#home-hero',
      h('div.hero-row',
        h('a.ring#home-goal', { href: '#/ayarlar', style: { '--p': pct }, 'aria-label': `Günlük hedef: ${done} / ${goal}. Hedefi Ayarlar’dan değiştir.` },
          h('span', `${Math.min(done, 999)}/${goal}`, h('small', 'bugün'))),
        h('div', h('h2#home-title', title), h('p', sub))),
      h('div.hero-meta',
        h('span#home-streak', icon('flame'), streak ? `${streak} gün seri` : 'Seriyi bugün başlat'),
        h('span', icon('check'), `${c.learned} öğrenildi`)),
      h('a.btn.light.big#home-study', { href: studyHref }, icon(c.due ? 'repeat' : 'book'), c.total < 4 ? 'Kartları çalış' : c.due ? 'Tekrara başla' : c.fresh ? 'Yeni kartlara bak' : 'Quiz yap',
        h('span.badge', String(c.due || c.fresh || Math.min(10, c.total))))),
    h('div.actions',
      action('#/calis?src=all', 'book', 'Kart çalış', `${c.total - c.learned || c.total} kart`, 'home-cards'),
      action('#/quiz', 'quiz', 'Quiz', c.total < 4 ? '4 kartla açılır' : 'Kısa test', 'home-quiz'),
      action('#/hikaye-yeni', 'spark', 'Hikâye oluştur', 'Kelimelerinden', 'home-story')));

  if (aiConnected()) screen.append(await dailyCard(books, reading));
  const last = reading.filter(r => books.some(b => b.id === r.bookId)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const lastBook = last && books.find(b => b.id === last.bookId);
  if (lastBook) {
    const p = progressOf(lastBook, last);
    if (p < 100) screen.append(h('a.continue#home-continue', { href: '#/oku/' + lastBook.id },
      h('span.book-cover', h('span', lastBook.title.slice(0, 1))),
      h('div', h('small', 'Okumaya devam et'), h('strong', lastBook.title), h('small', `%${p} okundu`)), icon('chevron')));
  }
  if (state.pending.length) screen.append(pendingBanner());
  if (state.lists.length) {
    screen.append(h('div.section-head', h('h2', 'Listelerim'), h('a.link', { href: '#/listeler' }, 'Tümü')),
      h('div.list-chips', state.lists.slice(0, 12).map(l => h('a.list-chip', { href: '#/liste/' + l.id }, h('span', l.name), h('small', String(l.cardIds.length))))));
  }
  return screen;
}

/** "Bugünün hikâyesi": one tap writes a short story with today's words; once written it opens that story. */
async function dailyCard(books, reading) {
  const id = await dailyStoryId(), book = id && books.find(b => b.id === id);
  if (book) {
    const p = progressOf(book, reading.find(r => r.bookId === book.id));
    return h('a.daily#home-daily', { href: '#/oku/' + book.id }, icon('book'),
      h('span', h('strong', p >= 100 ? 'Bugünün hikâyesini okudun' : 'Bugünün hikâyesi hazır'), h('small', book.title + (p && p < 100 ? ` · %${p} okundu` : ''))), icon('chevron'));
  }
  const { cards, due } = dailyWords();
  const sub = h('small', due ? `${Math.min(due, cards.length)} tekrar kelimenle kısa bir hikâye` : 'Kelimelerinle kısa bir hikâye');
  const btn = h('button.daily#home-daily', { type: 'button', onclick: async () => {
    if (btn.disabled) return;
    btn.disabled = true; btn.classList.add('busy'); sub.textContent = 'Yazılıyor… (genelde 15–30 saniye)';
    try { const bookId = await writeDailyStory(); toast('Bugünün hikâyesi hazır, iyi okumalar.'); go('#/oku/' + bookId); }
    catch (e) { btn.disabled = false; btn.classList.remove('busy'); sub.textContent = 'Yeniden dene'; aiErrorToast(e); }
  } }, icon('spark'), h('span', h('strong', 'Bugünün hikâyesi'), sub), icon('chevron'));
  return btn;
}

const action = (href, ico, title, sub, id) => h('a.action', { href, id }, icon(ico), h('span', title, h('small', sub)));

function pendingBanner() {
  const n = state.pending.length, words = state.pending.slice(0, 4).map(p => p.word).join(', ') + (n > 4 ? '…' : '');
  if (!aiConnected()) return h('a.banner', { href: '#/ekle?hazirla=1', id: 'home-pending' },
    h('div', h('strong', `${n} kelime kart bekliyor`), h('p', words)), icon('chevron'));
  const quota = waitingForQuota().length, label = quota ? 'Şimdi dene' : 'Kartlarını yap';
  const btn = h('button.btn.primary.small#home-pending-make', { type: 'button', onclick: async () => {
    btn.disabled = true; btn.classList.add('busy'); btn.textContent = 'Hazırlanıyor…';
    try { resultSheet(await prepareWaiting(state.pending.slice(0, 80))); } // each word into the list it was meant for (2.20)
    catch (e) {
      btn.disabled = false; btn.classList.remove('busy'); btn.textContent = label;
      if (e.code === 'quota-day') { await queueForTomorrow(state.pending.map(p => p.word)); toast('Gemini’nin bugünkü ücretsiz sınırı doldu; kelimeler bekliyor, yarın uygulamayı açınca kendiliğinden hazırlanır.', 'info', 7000); }
      else aiErrorToast(e);
    }
  } }, label);
  return h('div.banner#home-pending', h('div', h('strong', `${n} kelime kart bekliyor`),
    h('p', quota ? `Gemini’nin günlük ücretsiz sınırı dolmuştu; ertesi gün uygulamayı açınca kendiliğinden hazırlanır. (${words})` : words)), btn);
}
