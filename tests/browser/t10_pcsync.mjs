// Home server (server.py) + automatic PC backup, in a temporary copy (never touches the real Yedekler folder).
// Device A (127.0.0.1) adds cards -> backup appears on the "PC"; device B (localhost = another address, empty)
// is offered the PC backup and restores it with the normal safe-merge flow.
import { start, enPack } from './harness.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = 18899;

export default async function () {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lk2-pcsync-'));
  fs.copyFileSync(path.join(app, '..', 'server.py'), path.join(tmp, 'server.py'));
  fs.cpSync(app, path.join(tmp, 'LinguaKart2'), { recursive: true, filter: src => !/[\\/]tests([\\/]|$)/.test(src) });
  const py = spawn(process.platform === 'win32' ? 'python' : 'python3', ['server.py', '--no-browser'], { cwd: tmp, env: { ...process.env, LK_PORT: String(PORT) }, stdio: 'ignore' });
  const t = await start('pcsync');
  try {
    await t.sleep(1200);
    const A = `http://127.0.0.1:${PORT}/LinguaKart2/`, B = `http://localhost:${PORT}/LinguaKart2/`;
    await t.b.goto(A + 'index.html', 1500);
    await t.eval(`(async()=>{ const db=await new Promise(r=>{const q=indexedDB.open('linguakart2',1);q.onsuccess=()=>r(q.result);});
      const tx=db.transaction('meta','readwrite'); tx.objectStore('meta').put({key:'guideSeen',value:true}); tx.objectStore('meta').put({key:'migration',value:{none:true}}); await new Promise(r=>tx.oncomplete=r); db.close(); })()`);
    await t.eval(`location.hash='#/ekle'; location.reload()`); await t.sleep(2200);
    t.check('ev sunucusu tanındı', await t.eval(`import('./js/pcsync.js').then(m=>m.isAvailable())`));
    t.check('yedek klasörü tarayıcıdan gezilemez', (await t.eval(`fetch('/Yedekler/').then(r=>r.status)`)) === 404);
    t.check('sahte dosya adı reddedilir', (await t.eval(`fetch('/api/backups/..%2Fserver.py').then(r=>r.status)`)) === 404);
    await t.paste('#add-json', enPack(['harbour', 'lantern', 'meadow']));
    await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save');
    const list = await t.waitFor(`fetch('/api/backups').then(r=>r.json()).then(j=>j.backups.find(b=>b.en===3)||null)`, 12000);
    t.check('kart eklenince bilgisayara otomatik yedek gitti', !!list, JSON.stringify(list));
    const files = fs.existsSync(path.join(tmp, 'Yedekler')) ? fs.readdirSync(path.join(tmp, 'Yedekler')).filter(f => f.endsWith('.json')) : [];
    t.check('Yedekler klasöründe dosya var', files.length >= 1 && /^LinguaKart_[A-Za-z0-9-]+_\d{4}-\d{2}-\d{2}_\d{6}_en3_de0\.json$/.test(files[0]), files.join(','));
    // under load the automatic first backup may land late: count only once the folder is quiet
    const count = () => fs.readdirSync(path.join(tmp, 'Yedekler')).filter(f => f.endsWith('.json')).length;
    let before = count();
    for (let i = 0; i < 10; i++) { await t.sleep(400); const n = count(); if (n === before) break; before = n; }
    await t.eval(`import('./js/pcsync.js').then(m=>m.pushNow())`); await t.sleep(400);
    t.check('değişiklik yoksa yeni yedek yazılmaz', fs.readdirSync(path.join(tmp, 'Yedekler')).filter(f => f.endsWith('.json')).length === before);
    await t.go('#/yedek', 900);
    t.check('Yedekleme ekranında bilgisayar yedekleri', await t.exists('#backup-pc') && /bu cihaz/.test(await t.text('#backup-pc') || ''));
    await t.shot('yedek_pc');
    // device B: other address, empty -> offered the PC backup
    await t.b.goto(B + 'index.html', 3500);
    const offer = await t.waitFor(`document.querySelector('#pc-restore-yes') ? 1 : null`, 5000);
    t.check('boş cihaza bilgisayardaki yedek önerildi', !!offer);
    await t.shot('pc_geri_yukle_oneri');
    await t.click('#pc-restore-yes');
    const merge = await t.waitFor(`document.querySelector('#restore-merge') ? 1 : null`, 5000);
    t.check('önce ne değişeceği gösterildi', !!merge && (await t.db('cards', 'en')).length === 0);
    await t.click('#restore-merge'); await t.sleep(1200);
    t.check('yedek geri yüklendi (3 kart)', (await t.db('cards', 'en')).length === 3);
    await t.eval(`location.reload()`); await t.sleep(2500);
    t.check('öneri ikinci kez çıkmaz', !(await t.exists('#pc-restore-yes')));
  } finally {
    py.kill();
  }
  // the two 404s above are deliberate probes, not app errors
  t.b.log.splice(0, t.b.log.length, ...t.b.log.filter(l => !/Yedekler\/|server\.py/.test((l.text || '') + (l.url || ''))));
  const r = await t.done();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  return r;
}
