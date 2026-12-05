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
  t.check('sekmeler arasında gezmek geçmiş kaydı eklemez', (await t.eval('location.hash')) === '#/profil' && (await t.eval('history.length')) === h0, `${h0} → ${await t.eval('history.length')}`);
  await t.click('a[href="#/ayarlar"]'); await t.sleep(400);
  t.check('alt ekrana geçiş de kayıt eklemez', (await t.eval('location.hash')) === '#/ayarlar' && (await t.eval('history.length')) === h0);
  await t.click('.screen-head .back'); await t.sleep(400);
  t.check('‹ geri düğmesi önceki ekrana döner', (await t.eval('location.hash')) === '#/profil' && (await t.eval('history.length')) === h0);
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
