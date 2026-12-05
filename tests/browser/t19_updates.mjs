// 2.12: a new version — the band while it downloads (%), "hazır · Yenile", and "Yenilikler" once after the update.
import { start } from './harness.mjs';

export default async function () {
  const t = await start('updates');
  await t.open('#/kartlar');
  const sw = await t.eval(`fetch('./sw.js').then(r => r.text())`);
  t.check('service worker indirme ilerlemesini bildirir ve dosyaları sunucudan taze alır', /lk-update/.test(sw) && /phase: 'progress'/.test(sw) && /cache: 'reload'/.test(sw) && /lk-skip/.test(sw));
  t.check('ilk açılışta “Yenilikler” çıkmaz (karşılama adımları var)', !(await t.exists('#whatsnew')) && (await t.eval(`localStorage.getItem('lk2.seenVersion')`)) === (await t.eval(`import('./js/main.js').then(m => m.VERSION)`)));

  // the band (messages as the service worker sends them)
  await t.eval(`import('./js/updates.js').then(u => { u._test.setFirstInstall(false); u.handleMessage({ type: 'lk-update', phase: 'progress', done: 44, total: 55, version: '9.9.0' }); })`);
  await t.sleep(150);
  t.check('indirirken: “Yeni sürüm indiriliyor… %80” ve çubuk (“null” yazısı yok)', /Yeni sürüm indiriliyor… %80/.test(await t.text('#update-band') || '') && !/null/.test(await t.text('#update-band') || '') && (await t.eval(`document.querySelector('.ub-bar i').style.width`)) === '80%');
  await t.shot('indiriliyor');
  await t.eval(`import('./js/updates.js').then(u => u.handleMessage({ type: 'lk-update', phase: 'ready', version: '9.9.0' }))`);
  await t.sleep(150);
  t.check('bitince: “Yeni sürüm hazır (9.9.0)” + Güncelle + Sonra (kendiliğinden uygulanmaz)', /Yeni sürüm hazır \(9\.9\.0\)/.test(await t.text('#update-band') || '') && (await t.text('#update-reload')) === 'Güncelle' && (await t.text('#update-later')) === 'Sonra');
  await t.shot('hazir');
  await t.click('#update-later'); await t.sleep(150);
  t.check('“Sonra” ile kapanır', !(await t.exists('#update-band')));

  // after an update: what is new since the version this device had
  await t.eval(`localStorage.setItem('lk2.seenVersion', '2.10.0')`);
  await t.eval(`location.reload()`); await t.sleep(2600);
  const news = await t.text('#whatsnew') || '';
  t.check('güncellemeden sonra “Yenilikler”: 2.12 ve 2.11 (2.9 değil)', /2\.12\.0/.test(news) && /2\.11\.0/.test(news) && !/2\.9\.0/.test(news), news.slice(0, 90));
  await t.shot('yenilikler');
  await t.click('#whatsnew-ok'); await t.sleep(200);
  await t.eval(`location.reload()`); await t.sleep(2400);
  t.check('bir kez gösterilir', !(await t.exists('#whatsnew')));
  return t.done();
}
