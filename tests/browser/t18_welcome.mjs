// 2.11: welcome steps for a new person (as an iPhone), the "add to Home Screen" banner, "Uygulamayı paylaş".
import { start } from './harness.mjs';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

export default async function () {
  const t = await start('welcome');
  await t.b.send('Emulation.setUserAgentOverride', { userAgent: IPHONE, platform: 'iPhone' });
  await t.open('#/kartlar', { skipFirstRun: false });
  const shown = await t.waitFor(`document.querySelector('#welcome') ? 1 : null`, 5000);
  t.check('ilk açılışta hoş geldin: 7 adım (merhaba, ad, dil, örnek kart, ana ekran, anahtar, hazır)', !!shown && (await t.eval(`document.querySelectorAll('.wl-dots span').length`)) === 7 && /hoş geldin/.test(await t.text('#welcome') || ''));
  t.check('alt menü gizli, “Geç” var', !(await t.navVisible()) && await t.exists('#wl-skip'));
  await t.shot('1_merhaba');
  await t.click('#wl-next'); await t.sleep(150);
  await t.type('#wl-name', 'Ayşe'); await t.click('#wl-next'); await t.sleep(150);
  t.check('dil adımı: İngilizce / Almanca', (await t.eval(`[...document.querySelectorAll('.wl-lang')].map(b => b.dataset.lang).join(',')`)) === 'en,de');
  await t.click('.wl-lang[data-lang="de"]'); await t.sleep(400);
  t.check('seçilen dilde örnek kart açıldı', (await t.text('.sample-card h2')) === 'der Schlüssel');
  await t.click('#wl-reveal');
  t.check('örnek anlamı ve cümlesi açıldı', /anahtar/.test(await t.text('.sample-answer') || '') && await t.exists('#wl-own'));
  await t.shot('ornek_kart');
  await t.click('#wl-own'); await t.type('#wl-word', 'morgen'); await t.click('#wl-next');
  t.check('iPhone’da ana ekrana ekleme adımı (iOS 26): ⋯ › Paylaş › Ana Ekrana Ekle › Ekle; eski iOS notu', (await t.eval(`document.querySelectorAll('#install-steps .ih-step').length`)) === 3 && /⋯ düğmesine, sonra “Paylaş”/.test(await t.text('#install-steps') || '') && /Ana Ekrana Ekle/.test(await t.text('#install-steps') || '') && await t.exists('#install-steps .ih-alt') && (await t.eval('document.documentElement.dataset.lang')) === 'de');
  await t.shot('4_ana_ekran');
  await t.click('#wl-next'); await t.sleep(150);
  t.check('yapay zekâ adımı: “Adım adım göster” + “Sonra bağlarım”', await t.exists('#wl-key') && await t.exists('#wl-later'));
  await t.click('#wl-key'); await t.sleep(400);
  t.check('anahtar rehberi ayrı ekranda açılır', await t.exists('#key-guide') && (await t.eval('location.hash')).startsWith('#/anahtar'));
  await t.click('#kg-next'); await t.sleep(120);
  // a trip to AI Studio: the page is reloaded at the same step (and no tour pops up over it)
  await t.eval(`location.reload()`); await t.sleep(2200);
  t.check('geri dönünce rehber aynı adımda, üstünde başka pencere yok', /2 \/ 4/.test(await t.text('.kg-step') || '') && !(await t.exists('.sheet')));
  await t.click('#kg-close'); await t.sleep(400);
  t.check('× hoş geldin adımına döner', (await t.eval('location.hash')) === '#/hosgeldin' && await t.exists('#wl-key'));
  await t.click('#wl-later'); await t.sleep(150);
  t.check('son adım: “Hazırsın, Ayşe!” ve Almanca', /Hazırsın, Ayşe!/.test(await t.text('#welcome') || '') && /Almanca öğreniyorsun/.test(await t.text('#welcome') || ''));
  await t.shot('6_hazir');
  await t.click('#wl-add'); await t.sleep(700);
  const name = await t.eval(`import('./js/profiles.js').then(m => m.current().name)`);
  t.check('“İlk kelimeni ekle” Ekle ekranını açar; ad kaydedildi', (await t.eval('location.hash')) === '#/ekle' && name === 'Ayşe' && await t.navVisible() && (await t.eval("document.querySelector('#add-words').value")) === 'morgen', name);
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
