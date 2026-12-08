// Adım adım rehber: a first-run task list + on-screen coach marks that point at real buttons.
import { h, icon, sheet } from '../ui.js';
import * as db from '../db.js';
import { go } from '../main.js';

const TOURS = {
  add: { title: 'Kelime ekle', icon: 'plus', desc: 'Kelimeyi yaz, kartı hazırlansın.', steps: [
    { route: '#/kartlar', sel: '#tab-add', text: 'Ortadaki büyük “Ekle” düğmesiyle her ekrandan kelime eklersin.' },
    { route: '#/ekle', sel: '#add-words', text: 'Her satıra bir kelime veya ifade yaz. “look forward to” gibi ifadeler bölünmez.' },
    { route: '#/ekle', sel: '#add-auto', text: 'Kelimeyi yaz ve “Ekle”ye bas: kart kendiliğinden hazırlanır ve eklenir. Yapay zekâ bağlı değilse bu düğme ücretsiz bağlama adımlarını açar.' },
    { route: '#/profil', sel: '#profile-ai', text: 'Bağlantıyı buradan kurarsın. Google Gemini ile ücretsiz; ücretsiz anahtarı nasıl alacağını adım adım gösteren bir rehber var.' },
  ] },
  study: { title: 'Kart çalış', icon: 'book', desc: 'Kartı çevir; biliyorsan sağa, bilmiyorsan sola kaydır.', steps: [
    { route: '#/kartlar', sel: '#home-hero', text: 'Bugünkü çalışman burada. Büyük düğme seni sıradaki adıma götürür: önce tekrar, sonra yeni kartlar, en son hikâye. Halka günlük hedefin.' },
    { route: '#/kartlar', sel: '#home-lang', text: 'İngilizce ile Almanca arasında buradan geçersin. Seçili dil burada yazar (EN veya DE); her dilin kartları ayrıdır.' },
    { route: '#/profil', sel: '#profile-settings', text: 'Kartların görünüşünü (okunuş, örnek cümle seviyeleri, çeviri), günlük hedefi ve temayı Ayarlar’dan değiştirirsin.' },
    { route: '#/kartlar', sel: '#home-study', text: 'Kartlarını bu düğmeyle çalışırsın. Önce anlamı hatırlamaya çalış, sonra karta dokunup çevir. Biliyorsan sağa, bilmiyorsan sola kaydır: bilmediklerin turun sonunda yine gelir.' },
    { route: '#/kelimeler', sel: '#words-search', text: 'Bütün kelimelerin burada, alfabetik ve aranabilir. Bulamadığın kelimeyi buradan da eklersin.' },
    { route: '#/kelimeler', sel: '#words-select', text: 'Birden çok kelimeyi topluca silmek, listeye eklemek ya da “öğrenildi” yapmak için “Seç”e bas veya bir kelimeye basılı tut.' },
  ] },
  quiz: { title: 'Quiz çöz', icon: 'quiz', desc: 'Kendini dene, tekrar takvimi güncellensin.', steps: [
    { route: '#/kartlar', sel: '#home-quiz, #home-hero', text: 'Dört kartın olduğunda kısa test çözebilirsin. Bugün baktığın ve testte cevapladığın kartlar hedefine birer kez sayılır.' },
    { route: '#/quiz', sel: '.practice-intro, .quiz-custom', text: 'Buradan kısa teste başlayabilirsin. Dörtten az kartın varsa uygulama bir sonraki adımı gösterir.' },
  ] },
  story: { title: 'Hikâye yaz ve oku', icon: 'book', desc: 'Kendi kelimelerinle hikâye yazdır ve oku.', steps: [
    { route: '#/hikayeler', sel: '#stories-new', text: 'Kartlarındaki kelimelerle, kendi yazdığın kelimelerle ya da kelimesiz bir hikâye yazdırabilirsin.' },
    { route: '#/hikaye-yeni', sel: '#story-mode', text: 'Kelimeler nereden gelsin: “Kartlarımdan” (bir liste de seçebilirsin), “Kendim yazayım” ya da “Kelimesiz”.' },
    { route: '#/hikaye-yeni', sel: '#story-level', text: 'Hikâyenin seviyesini seç (A1 en kolay). Uzunluk ve tür de seçebilirsin; en fazla üç türü birleştirebilirsin (ör. Polisiye + Gizem).' },
    { route: '#/hikayeler', sel: '#stories-library', text: 'Kitapların burada. Okurken bir kelimenin üstüne basılı tutunca anlamı açılır; sağ üstteki hoparlörle hikâyeyi sesli dinlersin; sağa-sola kaydırarak sayfa çevirirsin.' },
  ] },
};

export async function maybeShowGuide() {
  if (await db.getMeta('guideSeen')) return;
  openGuide();
}

export function openGuide() {
  db.setMeta('guideSeen', true);
  sheet(close => h('div.guide',
    h('p', 'Bir görev seç; ilgili düğmeleri ekranda göstereyim.'),
    h('div.guide-tasks', Object.entries(TOURS).map(([key, t]) => h('button.guide-task', { type: 'button', id: 'guide-' + key, onclick: () => { close(); startTour(key); } },
      icon(t.icon), h('span', h('strong', t.title), h('small', t.desc)), icon('chevron')))),
    h('p.muted', 'Rehbere Profil › “Nasıl kullanılır?” ile her zaman dönebilirsin.')), { title: 'Nasıl kullanılır?' });
}

let active = null;
export function startTour(key, index = 0) {
  endTour();
  const tour = TOURS[key]; if (!tour) return;
  const step = tour.steps[index];
  if (location.hash.split('?')[0] !== step.route) go(step.route);
  let tries = 0;
  const show = () => {
    const target = [...document.querySelectorAll(step.sel)].find(el => el.getBoundingClientRect().height > 0);
    if (!target && tries++ < 20) return setTimeout(show, 100);
    const layer = h('div.coach#coach', { role: 'dialog', 'aria-label': 'Rehber' });
    const hole = h('div.coach-hole');
    const last = index === tour.steps.length - 1;
    const bubble = h('div.coach-bubble',
      h('p.coach-step', `${tour.title} · ${index + 1}/${tour.steps.length}`),
      h('p', target ? step.text : step.text + ' (Bu düğme şu an ekranda yok.)'),
      h('div.row-end',
        h('button.btn.small.ghost', { type: 'button', onclick: endTour }, 'Kapat'),
        h('button.btn.small.primary', { type: 'button', autofocus: true, onclick: () => (last ? endTour() : startTour(key, index + 1)) }, last ? 'Bitti' : 'İleri')));
    layer.append(hole, bubble);
    document.body.append(layer);
    active = layer;
    const place = () => {
      if (!target) { hole.hidden = true; bubble.style.top = '30%'; return; }
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = target.getBoundingClientRect(), pad = 6;
      Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      const below = r.bottom + 14, bh = bubble.offsetHeight || 140;
      bubble.style.top = (below + bh < innerHeight - 20 ? below : Math.max(12, r.top - bh - 14)) + 'px';
    };
    requestAnimationFrame(place);
    window.addEventListener('resize', place);
    layer._cleanup = () => window.removeEventListener('resize', place);
    bubble.querySelector('[autofocus]')?.focus();
  };
  setTimeout(show, 250);
}
export function endTour() { if (active) { active._cleanup?.(); active.remove(); active = null; } }
window.addEventListener('hashchange', () => { if (active && !active.contains(document.activeElement)) { /* tour moves itself */ } });
