// Backup: export in profile A, restore (merge, then full return) in an empty profile B.
import { start, enPack, dePack } from './harness.mjs';

const setFile = (t, sel, text, name = 'yedek.json') => t.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); const dt=new DataTransfer(); dt.items.add(new File([${JSON.stringify(text)}], ${JSON.stringify(name)}, {type:'application/json'})); el.files=dt.files; el.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`);

export default async function () {
  const a = await start('backup_a');
  await a.open('#/ekle');
  await a.paste('#add-json', enPack(['apple', 'pear', 'plum', 'grape'])); await a.waitFor(`document.querySelector('#pv-save')`, 3000); await a.click('#pv-save'); await a.sleep(600);
  await a.go('#/listeler'); await a.click('#lists-new'); await a.type('#list-name', 'Meyve'); await a.click('#list-name-save'); await a.sleep(300);
  const ids = (await a.db('cards', 'en')).map(c => c.id);
  await a.eval(`(async()=>{const s=await import('./js/state.js'); const l=s.state.lists[0]; await s.saveList({...l, cardIds:${JSON.stringify(ids.slice(0, 2))}});})()`);
  await a.go('#/quiz'); await a.click('.quiz-custom summary'); await a.eval(`document.querySelectorAll('#quiz-types input').forEach(i=>{ if(i.value!=='choice' && i.checked) i.click(); })`); await a.click('#quiz-len button:nth-child(1)'); await a.click('#quiz-start'); await a.sleep(600);
  for (let i = 0; i < 4; i++) { await a.click('#quiz-options .option'); await a.sleep(150); await a.click('#quiz-next'); await a.sleep(200); }
  await a.waitFor(`/kaydedildi/.test(document.querySelector('#quiz-save')?.textContent||'')`, 3000);
  // German: card + illustrated book with a picture
  await a.go('#/kartlar'); await a.setLang('de'); await a.sleep(600);
  await a.go('#/ekle'); await a.paste('#add-json', dePack([['See', 'der'], ['Straße', 'die']])); await a.waitFor(`document.querySelector('#pv-save')`, 3000); await a.click('#pv-save'); await a.sleep(600);
  const png = 'data:image/png;base64,' + 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  await a.go('#/hikayeler'); 
  await a.paste('#story-json', JSON.stringify({ format: 'linguakart-illustrated-book-v1', language: 'de', story: { language: 'de', title: 'Bild Buch', level: 'A1', chapters: [{ chapter: 'Eins', blocks: ['Hallo.'] }] }, images: [{ chapter: 1, data: png }] }));
  await a.waitFor(`document.querySelector('#story-save')`, 3000); await a.click('#story-save'); await a.sleep(1500);
  await a.go('#/yedek'); await a.click('#backup-export'); await a.sleep(800);
  t_check(a, 'yedek düğmesi hatasız, son yedek tarihi yazıldı', /Son yedek|hazırlandı/.test((await a.text('#toasts')) + ' ' + (await a.eval(`document.body.textContent`))));
  const backup = await a.eval(`import('./js/screens/backup.js').then(m=>m.buildBackup()).then(d=>JSON.stringify(d))`);
  const parsed = JSON.parse(backup);
  a.check('yedekte iki dil, resim dahil', parsed.languages.en.cards.length === 4 && parsed.languages.de.cards.length === 2 && parsed.languages.de.images.length === 1 && parsed.languages.en.quizzes.length === 1);
  const ra = await a.done();

  const b = await start('backup_b');
  await b.open('#/yedek');
  await b.waitFor(`document.querySelector('#backup-file') ? 1 : null`, 5000);
  await setFile(b, '#backup-file', backup);
  b.check('geri yükleme önizlemesi açıldı', !!(await b.waitFor(`document.querySelector('#restore-merge')`, 8000)), String(await b.eval(`document.querySelector('#toasts').textContent + ' | ' + location.hash + ' | ' + !!document.querySelector('#backup-file')`)));
  const plan = (await b.eval(`document.querySelector('.sheet')?.textContent || ''`)) || '';
  b.check('önizleme ne ekleneceğini söylüyor', /4 kart eklenir/.test(plan) && /2 kart eklenir/.test(plan), plan.slice(0, 200));
  await b.click('.sheet .btn.ghost.full'); // Vazgeç
  b.check('Vazgeç: hiçbir şey yazılmadı', (await b.db('cards')).length === 0);
  await setFile(b, '#backup-file', backup); await b.waitFor(`document.querySelector('#restore-merge')`, 8000);
  await b.click('#restore-merge'); await b.sleep(1500);
  const cardsB = await b.db('cards');
  b.check('birleştirme: 6 kart, kimlikler aynı', cardsB.length === 6 && ids.every(id => cardsB.some(c => c.id === id)));
  b.check('liste, tekrar ve quiz geçmişi geldi', (await b.db('lists', 'en'))[0]?.cardIds.length === 2 && (await b.db('reviews', 'en')).length === 4 && (await b.db('quizzes', 'en')).length === 1);
  const imgs = await b.db('images');
  b.check('kitap ve resmi geldi', (await b.db('books', 'de')).some(book => book.title === 'Bild Buch') && (await b.db('books', 'de')).some(book => book.id === 'der-verlorene-schluessel-v1') && imgs.length === 1 && await b.eval(`(async()=>{const db=await new Promise(r=>{const q=indexedDB.open('linguakart2',1);q.onsuccess=()=>r(q.result);}); const all=await new Promise(r=>{const q=db.transaction('images').objectStore('images').getAll();q.onsuccess=()=>r(q.result);}); db.close(); return all[0].blob instanceof Blob && all[0].blob.size>50;})()`));
  const bookIds = (await b.db('books')).map(book => book.id).sort();
  // merging the same backup again changes nothing
  await setFile(b, '#backup-file', backup); await b.waitFor(`document.querySelector('#restore-merge')`, 8000);
  b.check('ikinci birleştirme: eklenecek kart yok', /0 kart eklenir/.test(await b.eval(`document.querySelector('.sheet').textContent`)));
  await b.click('#restore-merge'); await b.sleep(1000);
  b.check('ikinci birleştirmede çift kayıt yok', (await b.db('cards')).length === 6 && JSON.stringify((await b.db('books')).map(book => book.id).sort()) === JSON.stringify(bookIds));
  // add a card after the backup, then return fully to the backup
  await b.go('#/ekle'); await b.paste('#add-json', enPack(['kiwi'])); await b.waitFor(`document.querySelector('#pv-save')`, 3000); await b.click('#pv-save'); await b.sleep(600);
  b.check('yedekten sonra 1 kart eklendi', (await b.db('cards', 'en')).length === 5);
  await b.go('#/yedek'); await setFile(b, '#backup-file', backup); await b.waitFor(`document.querySelector('#restore-replace')`, 3000);
  await b.click('#restore-replace'); await b.sleep(400);
  b.check('tamamen dönüş için ayrıca onay soruluyor', /TAMAMI silinip/.test(await b.eval(`[...document.querySelectorAll('.sheet')].pop().textContent`)));
  await b.eval(`[...document.querySelectorAll('.sheet .btn.danger')].pop().click()`); await b.sleep(1500);
  const after = await b.db('cards', 'en');
  b.check('tamamen dönüş: yeni kart gitti, yedek geri geldi', after.length === 4 && !after.some(c => c.word === 'kiwi'));
  b.check('tamamen dönüş: Almanca ve resim yerinde', (await b.db('cards', 'de')).length === 2 && (await b.db('images')).length === 1);
  const rb = await b.done();
  return { name: 'backup', passes: ra.passes + rb.passes, fails: ra.fails + rb.fails };
}
function t_check(t, label, ok) { return t.check(label, ok); }
