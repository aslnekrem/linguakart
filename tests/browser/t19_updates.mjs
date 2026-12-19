// 2.12 / 2.17: new versions arrive quietly — no band, no question; the app switches when it goes to the background or
// comes back (never during an AI task), then "Yenilikler" shows once. A real update: sw.js is changed for a moment and
// always restored.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { start } from './harness.mjs';

const SW = fileURLToPath(new URL('../../sw.js', import.meta.url));
const flip = state => `(()=>{ Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => '${state}' }); document.dispatchEvent(new Event('visibilitychange')); return 1; })()`;
const waiting = `navigator.serviceWorker.getRegistration().then(r => !!r?.waiting)`;

export default async function () {
  const t = await start('updates');
  const original = fs.readFileSync(SW, 'utf8');
  try {
    await t.open('#/kartlar');
    const sw = await t.eval(`fetch('./sw.js').then(r => r.text())`);
    t.check('service worker: dosyaları sunucudan taze alır, sessiz geçiş mesajı var, sayfaya ilerleme mesajı yok',
      /cache: 'reload'/.test(sw) && /lk-skip/.test(sw) && !/lk-update/.test(sw));
    t.check('ilk açılışta “Yenilikler” çıkmaz', !(await t.exists('#whatsnew')) && (await t.eval(`localStorage.getItem('lk2.seenVersion')`)) === (await t.eval(`import('./js/main.js').then(m => m.VERSION)`)));
    await t.waitFor(`navigator.serviceWorker.controller ? 1 : null`, 8000);
    await t.eval(`location.reload()`); await t.sleep(2500); // an installed app, controlled from the start

    // a new version is published and downloaded while the app is open
    fs.writeFileSync(SW, original.replace(/const VERSION = '([^']+)';/, "const VERSION = '$1-next';"));
    await t.eval(`window.__same = 1; navigator.serviceWorker.getRegistration().then(r => r.update())`);
    const got = await t.waitFor(waiting, 20000);
    t.check('yeni sürüm arka planda indi; bant yok, soru yok', !!got && !(await t.exists('#update-band')) && !(await t.exists('#update-reload')));
    // Switching versions in the middle of a picture round would erase its progress.
    await t.go('#/resimli-oyun?pool=all');
    await t.click('[data-word=lamp]');
    await t.click('[data-object=lamp]');
    await t.eval(flip('hidden')); await t.sleep(900);
    await t.eval(flip('visible')); await t.sleep(900);
    t.check('Resimli Oyun açıkken güncelleme bekler ve yerleştirilen kelime kalır',
      (await t.eval('window.__same')) === 1 && await t.eval(waiting) && await t.exists('[data-object=lamp].placed'));
    await t.go('#/kartlar');

    // an AI task is running: going to the background does not switch
    await t.eval(`import('./js/updates.js').then(u => { u.busy(() => new Promise(r => { window.__release = r; })); return 1; })`);
    await t.eval(flip('hidden')); await t.sleep(1500);
    t.check('yapay zekâ işi sürerken geçiş yapılmaz', (await t.eval('window.__same')) === 1 && await t.eval(waiting));
    // the task ends; the app goes to the background again: it switches quietly
    await t.eval(`window.__release(); 1`); await t.sleep(200);
    await t.eval(flip('hidden')); await t.sleep(3500);
    const scriptOk = await t.eval(`fetch('./sw.js').then(r => r.text()).then(s => /-next/.test(s))`);
    t.check('iş bitince, arka plana geçerken sessizce yeni sürüme geçti (sayfa bir kez yenilendi)',
      (await t.eval('window.__same')) !== 1 && !(await t.eval(waiting)) && scriptOk);
  } finally { fs.writeFileSync(SW, original); }

  // after an update: what is new since the version this device had
  await t.eval(`localStorage.setItem('lk2.seenVersion', '2.15.0')`);
  await t.eval(`location.reload()`); await t.sleep(2600);
  const news = await t.text('#whatsnew') || '';
  t.check('güncellemeden sonra “Yenilikler”: “güncellendi”, 2.17 ve 2.16 (2.15 değil)', /güncellendi/.test(news) && /2\.17\.0/.test(news) && /2\.16\.0/.test(news) && !/· 2\.15\.0/.test(news), news.slice(0, 90));
  await t.shot('yenilikler');
  await t.click('#whatsnew-ok'); await t.sleep(200);
  await t.eval(`location.reload()`); await t.sleep(2400);
  t.check('bir kez gösterilir', !(await t.exists('#whatsnew')));
  return t.done();
}
