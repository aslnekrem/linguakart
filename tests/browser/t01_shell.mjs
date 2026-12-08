// Shell: every tab opens without errors, tab bar visibility, no horizontal overflow, first-run guide.
import { start } from './harness.mjs';

export default async function () {
  const t = await start('shell');
  await t.open('#/kartlar', { skipFirstRun: false });
  t.check('ilk açılışta hoş geldin adımları çıkıyor', !!(await t.waitFor(`document.querySelector('#welcome') ? true : null`, 3000)) && (await t.eval('location.hash')) === '#/hosgeldin');
  await t.shot('01_hosgeldin');
  await t.click('#wl-skip'); await t.sleep(500);
  t.check('“Geç” ile Bugün ekranı; rehber kendiliğinden açılmaz', (await t.eval('location.hash')) === '#/kartlar' && !(await t.exists('.sheet .guide')));
  for (const [hash, label] of [['#/kartlar', 'Bugün'],['#/kelimeler', 'Kelimeler'], ['#/listeler', 'Listeler'], ['#/hikayeler', 'Hikâyeler'], ['#/profil', 'Profil'], ['#/istatistik', 'İstatistikler'], ['#/yedek', 'Yedekleme'], ['#/ekle', 'Kelime ekle'], ['#/quiz', 'Quiz'], ['#/hikaye-yeni', 'Yeni hikâye']]) {
    await t.go(hash, 700);
    const h1 = await t.text('h1');
    t.check(`${hash} açılıyor`, h1 === label || (hash === '#/listeler' && h1 === 'Kelimeler'), `başlık: ${h1}`);
    t.check(`${hash} alt menü görünür`, await t.navVisible());
    t.check(`${hash} yatay taşma yok`, !(await t.overflowX()));
    await t.shot('02_' + hash.slice(2).replace('/', '_'));
  }
  await t.go('#/kelimeler', 600);
  t.check('kelime yokken Kelimeler’de arama ve filtreler gizli (2.23)', !(await t.exists('#words-search')) && !(await t.exists('#words-filters')) && /Henüz kelime yok/.test(await t.text('#words-list') || ''));
  await t.go('#/kartlar');
  t.check('Kartlar sekmesi seçili', (await t.eval(`document.querySelector('.tab.active')?.dataset.tab`)) === 'kartlar');
  await t.go('#/ekle');
  t.check('Kelime ekle’de ortadaki Ekle sekmesi seçili', (await t.eval(`document.querySelector('.tab.active')?.dataset.tab`)) === 'ekle');
  // language switch
  await t.go('#/kartlar');
  t.check('dil anahtarı yalnız Bugün ekranında', (await t.eval(`document.querySelectorAll('.lang-pill').length`)) === 0);
  await t.setLang('de');
  await t.sleep(600);
  t.check('dil Almancaya geçti', (await t.eval(`localStorage.getItem('lk2.lang')`)) === 'de');
  t.check('küçük dil düğmesi seçili dili gösterir (DE)', (await t.text('#home-lang')) === 'DE');
  await t.go('#/kartlar');
  t.check('Almanca boş koleksiyon mesajı', /Almanca koleksiyonun boş/.test(await t.text('.hero h2') || ''));
  await t.go('#/sacma-bir-adres');
  t.check('bilinmeyen adres Kartlar’a döner', (await t.eval('location.hash')) === '#/kartlar');
  return t.done();
}
