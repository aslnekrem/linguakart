// Profil: who is learning (with three numbers, like a social profile), settings, AI connection, statistics, backup, guide, version.
import { h, icon, toast, copyText } from '../ui.js';
import { state, counts } from '../state.js';
import { header, VERSION } from '../main.js';
import { LANGS } from '../model.js';
import { maybeOfferMigration } from '../migrate.js';
import { openGuide } from './guide.js';
import * as db from '../db.js';
import { provider as aiProvider } from '../ai.js';
import * as P from '../profiles.js';
import { avatar, profileSheet } from './people.js';
import { streakOf } from './stats.js';

const row = (attrs, ico, title, sub) => h(attrs.href ? 'a.menu-row' : 'button.menu-row', { type: attrs.href ? null : 'button', ...attrs },
  icon(ico), h('span', h('strong', title), sub ? h('small', sub) : null), icon('chevron'));
/** Sends the app's address with one line on how to start (only the address — never the AI key). */
async function shareApp() {
  const url = location.origin + location.pathname;
  const text = 'LinguaKart: İngilizce ve Almanca kelime öğrenme uygulaması (ücretsiz). Linki iPhone’da Safari, Android’de Chrome ile aç; uygulama ilk açılışta adım adım yol gösterir.';
  if (/^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname))
    toast('Bu adres yalnız evdeki Wi-Fi’da çalışır. Uygulama internete yüklenince paylaşman daha iyi olur.', 'info', 6000);
  if (navigator.share) { try { await navigator.share({ title: 'LinguaKart', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  (await copyText(`${text}\n${url}`)) ? toast('Link ve açıklama kopyalandı; WhatsApp’a yapıştırıp gönderebilirsin.', 'ok', 5000) : toast('Kopyalanamadı.', 'error');
}

const stat = (href, n, label) => h('a.pstat', { href }, h('strong', String(n)), h('span', label));

export async function render(ctx) {
  ctx.onChange(() => ctx.rerender());
  const c = counts(), me = P.current();
  const [lastBackup, activity] = await Promise.all([db.getMeta('lastBackup'), db.getMeta('activity:' + state.lang, {})]);
  const days = lastBackup ? Math.floor((Date.now() - lastBackup) / 864e5) : null;
  let storage = '';
  try { const e = await navigator.storage?.estimate?.(); if (e?.usage) storage = `${(e.usage / 1048576).toFixed(1)} MB kullanılıyor`; } catch (_) {}
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  const ai = aiProvider();
  return h('section.screen.profile',
    header('Profil'),
    h('div.pcard#profile-me',
      h('div.pcard-top',
        h('button.pcard-avatar', { type: 'button', 'aria-label': 'Kişi değiştir', onclick: () => profileSheet() }, avatar(me.name, true)),
        h('div.pstats',
          stat('#/kelimeler', c.total, 'kart'),
          stat('#/istatistik', c.learned, 'öğrenildi'),
          stat('#/istatistik', streakOf(activity), 'gün seri'))),
      h('strong.pcard-name', me.name),
      h('small.pcard-sub', `${LANGS[state.lang].name} öğreniyor`),
      h('div.pcard-actions',
        h('button.btn.small.soft#profile-people', { type: 'button', onclick: () => profileSheet() }, P.profiles().length > 1 ? 'Kişi değiştir' : 'Kişi ekle'),
        h('a.btn.small.soft#profile-settings', { href: '#/ayarlar' }, icon('sliders'), 'Ayarlar'))),
    h('div.menu-list',
      row({ href: '#/ai', id: 'profile-ai' }, 'spark', 'Yapay zekâ bağlantısı', ai ? `Bağlı: ${ai.short} · kelimeler doğrudan eklenir` : 'Bağlı değil · Gemini ile ücretsiz bağlanır'),
      row({ href: '#/istatistik', id: 'profile-stats' }, 'quiz', 'İstatistikler', `${c.learned} öğrenildi · ${c.due} tekrar zamanı`),
      row({ href: '#/yedek', id: 'profile-backup' }, 'file', 'Yedekleme', days === null ? 'Henüz yedek alınmadı' : days === 0 ? 'Son yedek bugün' : `Son yedek ${days} gün önce`),
      row({ id: 'profile-guide', onclick: () => openGuide() }, 'star', 'Nasıl kullanılır?', 'Adım adım rehber'),
      row({ id: 'profile-share', onclick: () => shareApp() }, 'external', 'Uygulamayı paylaş', 'Linki WhatsApp veya mesajla gönder'),
      P.isDefault() ? row({ id: 'profile-migrate', onclick: () => maybeOfferMigration({ force: true }) }, 'repeat', 'Eski uygulamadan aktar', 'LinguaKart 1.x verilerini kopyala (eski veriler silinmez)') : null),
    days === null || days > 14 ? h('p.warn', 'Veriler yalnızca bu cihazda duruyor. Ara sıra yedek almayı unutma.') : null,
    h('div.panel.about',
      h('p', h('strong', 'LinguaKart ' + VERSION)),
      h('p.muted', [storage, persisted ? 'kalıcı depolama açık' : 'tarayıcı yer açmak için verileri silebilir; ana ekrana eklemek bunu önler'].filter(Boolean).join(' · ')),
      h('button.btn.small.ghost#profile-update', { type: 'button', onclick: async () => {
        try {
          const reg = await navigator.serviceWorker?.getRegistration();
          if (!reg) { toast('Güncelleme denetimi bu bağlantıda kullanılamıyor.', 'info'); return; }
          await reg.update();
          if (reg.waiting) { reg.waiting.postMessage('activate'); toast('Yeni sürüm yükleniyor…', 'info'); setTimeout(() => location.reload(), 800); }
          else toast('En güncel sürümü kullanıyorsun.');
        } catch (e) { toast('Denetlenemedi: ' + e.message, 'error'); }
      } }, 'Güncellemeleri kontrol et')));
}
