// PWA: after one online visit the app opens and works offline (service worker cache).
// Service workers need HTTPS or localhost; on a LAN address (http://192.168.x.x) they do not run.
import { start, enPack } from './harness.mjs';

export default async function () {
  const t = await start('offline');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['offline', 'cache'])); await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(600);
  const ready = await t.waitFor(`navigator.serviceWorker.getRegistration().then(r=>r&&r.active?'ok':null)`, 25000);
  t.check('service worker etkin', ready === 'ok');
  await t.eval(`location.reload()`); await t.sleep(2500); // now controlled by the worker
  t.check('sayfa service worker kontrolünde', await t.eval(`!!navigator.serviceWorker.controller`));
  await t.b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await t.eval(`location.hash='#/kartlar'; location.reload()`); await t.sleep(3000);
  t.check('internetsiz açıldı', (await t.text('h1')) === 'Bugün');
  t.check('kartlar internetsiz görünüyor', /· 2 kart$/.test(await t.eval(`document.querySelector('#home-lang').title`)) && (await t.text('#home-study .badge')) === '2');
  await t.go('#/hikayeler', 1500); await t.click('.book-row .book-cover');
  t.check('örnek kitap internetsiz açılıyor (resimleriyle)', !!(await t.waitFor(`document.getElementById('reader')?.lkReader?.total > 1 && [...document.querySelectorAll('.rd-figure img')].some(i=>i.naturalWidth>0) ? 1 : null`, 5000)));
  await t.b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  // offline network failures are expected in this test, not app errors
  t.b.log.splice(0, t.b.log.length, ...t.b.log.filter(l => !/NETFAIL|ERR_INTERNET_DISCONNECTED/.test(l.kind + l.text)));
  return t.done();
}
