// 2.14 / 2.15: the app behaves like an app on iPhone (the harness is an iPhone): no zoom, no sideways sliding, and moving
// between screens adds no browser history (Safari's swipe left/right would otherwise walk through the screens).
import { start } from './harness.mjs';

export default async function () {
  const t = await start('iphone');
  await t.open('#/kartlar');
  t.check('büyütme kapalı (viewport), sayfa yana kaymaz',
    /maximum-scale=1, user-scalable=no/.test(await t.eval(`document.querySelector('meta[name=viewport]').content`))
    && (await t.eval(`getComputedStyle(document.body).overflowX`)) === 'clip'
    && (await t.eval(`getComputedStyle(document.querySelector('.tabbar')).touchAction`)) === 'pan-x pan-y');
  const h0 = await t.eval('history.length');
  for (const tab of ['kelimeler', 'hikayeler', 'profil']) { await t.click(`.tab[data-tab="${tab}"]`); await t.sleep(350); }
  // 2.21.1: LK_DEVICE=android runs this file as Android: there the history grows on purpose (the phone's own back button)
  const android = process.env.LK_DEVICE === 'android', same = async () => android || (await t.eval('history.length')) === h0;
  t.check(android ? 'Android: sekmeler arasında gezmek telefonun geri tuşu için kayıt ekler' : 'sekmeler arasında gezmek geçmiş kaydı eklemez', (await t.eval('location.hash')) === '#/profil' && (android ? (await t.eval('history.length')) > h0 : await same()), `${h0} → ${await t.eval('history.length')}`);
  await t.click('a[href="#/ayarlar"]'); await t.sleep(400);
  t.check(android ? 'Android: alt ekran açıldı' : 'alt ekrana geçiş de kayıt eklemez', (await t.eval('location.hash')) === '#/ayarlar' && await same());
  await t.click('.screen-head .back'); await t.sleep(400);
  t.check('‹ geri düğmesi önceki ekrana döner', (await t.eval('location.hash')) === '#/profil' && await same());
  if (android) { // the phone's own back button walks the history
    await t.click('a[href="#/ayarlar"]'); await t.sleep(400); await t.eval('history.back()'); await t.sleep(600);
    t.check('Android: telefonun geri tuşu önceki ekrana döner', (await t.eval('location.hash')) === '#/profil');
  }
  await t.click(`.tab[data-tab="profil"]`); await t.sleep(300);
  t.check('açık sekmeye yeniden dokunmak bir şey bozmaz', (await t.eval('location.hash')) === '#/profil' && await t.exists('#profile-share'));
  // the reader's × goes back to the library
  await t.go('#/hikayeler', 600);
  const book = await t.eval(`document.querySelector('a[href^="#/oku/"]')?.getAttribute('href') || null`);
  if (book) {
    await t.click(`a[href="${book}"]`); await t.sleep(1200);
    await t.click('#reader-close'); await t.sleep(500);
    t.check('okuyucudan × kitaplığa döner', (await t.eval('location.hash')) === '#/hikayeler');
  }
  return t.done();
}
