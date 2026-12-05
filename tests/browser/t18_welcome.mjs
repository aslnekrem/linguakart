// 2.11: welcome steps for a new person (as an iPhone), the "add to Home Screen" banner, "Uygulamayı paylaş".
import { start } from './harness.mjs';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

export default async function () {
  const t = await start('welcome');
  await t.b.send('Emulation.setUserAgentOverride', { userAgent: IPHONE, platform: 'iPhone' });
  await t.open('#/kartlar', { skipFirstRun: false });
  const shown = await t.waitFor(`document.querySelector('#welcome') ? 1 : null`, 5000);
  t.check('ilk açılışta hoş geldin: 6 adım (merhaba, ad, dil, ana ekran, anahtar, hazır)', !!shown && (await t.eval(`document.querySelectorAll('.wl-dots span').length`)) === 6 && /hoş geldin/.test(await t.text('#welcome') || ''));
  t.check('alt menü gizli, “Geç” var', !(await t.navVisible()) && await t.exists('#wl-skip'));
  await t.shot('1_merhaba');
  await t.click('#wl-next'); await t.sleep(150);
  await t.type('#wl-name', 'Ayşe'); await t.click('#wl-next'); await t.sleep(150);
  t.check('dil adımı: İngilizce / Almanca', (await t.eval(`[...document.querySelectorAll('.wl-lang')].map(b => b.dataset.lang).join(',')`)) === 'en,de');
  await t.click('.wl-lang[data-lang="de"]'); await t.sleep(400);
  t.check('iPhone’da ana ekrana ekleme adımı: 3 resimli adım, “Ana Ekrana Ekle”', (await t.eval(`document.querySelectorAll('#install-steps .ih-step').length`)) === 3 && /Ana Ekrana Ekle/.test(await t.text('#install-steps') || '') && (await t.eval('document.documentElement.dataset.lang')) === 'de');
  await t.shot('4_ana_ekran');
  await t.click('#wl-next'); await t.sleep(150);
  t.check('yapay zekâ adımı: “Adım adım göster” + “Sonra bağlarım”', await t.exists('#wl-key') && await t.exists('#wl-later'));
  await t.click('#wl-key'); await t.sleep(300);
  t.check('anahtar rehberi açılır', await t.exists('#key-guide'));
  // a trip to Safari: the app is reopened at the same step and the key guide opens again
  await t.eval(`location.reload()`); await t.sleep(2200);
  t.check('geri dönünce aynı adım ve rehber yeniden açık', (await t.eval('location.hash')) === '#/hosgeldin' && await t.exists('#wl-key') && !!(await t.waitFor(`document.querySelector('#key-guide') ? 1 : null`, 2000)));
  await t.click('.sheet-close'); await t.sleep(200);
  await t.click('#wl-later'); await t.sleep(150);
  t.check('son adım: “Hazırsın, Ayşe!” ve Almanca', /Hazırsın, Ayşe!/.test(await t.text('#welcome') || '') && /Almanca öğreniyorsun/.test(await t.text('#welcome') || ''));
  await t.shot('6_hazir');
  await t.click('#wl-add'); await t.sleep(700);
  const name = await t.eval(`import('./js/profiles.js').then(m => m.current().name)`);
  t.check('“İlk kelimeni ekle” Ekle ekranını açar; ad kaydedildi', (await t.eval('location.hash')) === '#/ekle' && name === 'Ayşe' && await t.navVisible(), name);
  await t.eval(`location.hash = '#/kartlar'; location.reload()`); await t.sleep(2200);
  t.check('bir daha açılmaz (kart eklemeden de)', (await t.eval('location.hash')) === '#/kartlar' && !(await t.exists('#welcome')));

  // ---------- "add to Home Screen" banner (iPhone, in Safari; shown on the internet address — forced here) ----------
  await t.eval(`localStorage.setItem('lk2.debugInstall', '1')`);
  await t.go('#/kelimeler', 300); await t.go('#/kartlar', 700);
  t.check('Bugün: “Uygulama gibi kullan” bandı', /Uygulama gibi kullan/.test(await t.text('#install-hint') || ''));
  await t.click('#install-how'); await t.sleep(300);
  t.check('“Nasıl?” resimli adımları açar', (await t.eval(`document.querySelectorAll('.sheet #install-steps .ih-step').length`)) === 3);
  await t.click('.sheet-close'); await t.sleep(200);
  await t.click('#install-hide'); await t.sleep(500);
  t.check('“×” ile gizlenir (14 gün)', !(await t.exists('#install-hint')));

  // ---------- share the app ----------
  await t.go('#/profil', 700);
  await t.eval(`window.__shared = null; navigator.share = d => { window.__shared = d; return Promise.resolve(); }`);
  await t.click('#profile-share'); await t.sleep(300);
  const shared = await t.eval('window.__shared');
  const here = await t.eval('location.origin + location.pathname');
  t.check('“Uygulamayı paylaş”: adres + nasıl başlanacağı (anahtar yok)', shared?.url === here && /Safari/.test(shared.text) && !/AIza|AQ\./.test(JSON.stringify(shared)), JSON.stringify(shared).slice(0, 120));
  return t.done();
}
