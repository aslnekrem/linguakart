// 2.5: select many (the "Seç" button or a long press) and act on them — words, lists, books;
// reading progress keeps the furthest point (a finished book stays "Okundu" after going back).
import { start, enPack } from './harness.mjs';

const key = k => `document.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true }))`;

export default async function () {
  const t = await start('bulk');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['apple', 'bridge', 'candle', 'desk', 'engine']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(700);
  // two lists: "Ev" (apple, candle), "Yol" (bridge, engine)
  await t.eval(`(async()=>{ const s = await import('./js/state.js'); const id = w => s.state.cards.find(c => c.word === w).id;
    const a = await s.createList('Ev'); await s.saveList({ ...a, cardIds: [id('apple'), id('candle')] });
    const b = await s.createList('Yol'); await s.saveList({ ...b, cardIds: [id('bridge'), id('engine')] }); })()`);

  // ---------- words: "Seç", tap rows, Tümü, mark learned, delete ----------
  await t.go('#/kelimeler', 700);
  t.check('Kelimeler başlığında “Seç”', (await t.text('#words-select')) === 'Seç');
  await t.click('#words-select');
  t.check('seçim modu: alt çubuk açık, satırlar seçilebilir', await t.exists('#words-actions') && await t.eval(`document.querySelector('#words-list').classList.contains('selecting')`));
  await t.click('.word-row[data-id]:nth-of-type(1)'); await t.sleep(150);
  const rowsSel = await t.eval(`[...document.querySelectorAll('.word-row.sel')].length`);
  t.check('satıra dokununca seçilir, açılmaz', rowsSel === 1 && (await t.eval('location.hash')) === '#/kelimeler' && /1 kart seçili/.test(await t.text('#words-actions .sel-count')));
  await t.click('#words-actions .sel-all'); await t.sleep(150);
  t.check('“Tümü” hepsini seçer', /5 kart seçili/.test(await t.text('#words-actions .sel-count')) && (await t.text('#words-actions .sel-all')) === 'Hiçbiri');
  await t.click('#words-actions .sel-all'); await t.sleep(150);
  // select apple + bridge by tapping them (real touch)
  for (const w of ['apple', 'bridge']) {
    await t.eval(`[...document.querySelectorAll('.word-row')].find(r => r.querySelector('.wr-word').textContent === '${w}').id = 'row-${w}'`);
    await t.tapEl('#row-' + w); await t.sleep(450);
  }
  t.check('dokunarak 2 kart seçildi', /2 kart seçili/.test(await t.text('#words-actions .sel-count')), await t.text('#words-actions .sel-count'));
  await t.click('#words-sel-learned'); await t.sleep(500);
  const learned = (await t.db('cards', 'en')).filter(c => c.learned).map(c => c.word).sort().join(',');
  t.check('toplu “Öğrenildi”', learned === 'apple,bridge' && !(await t.eval(`document.querySelector('#words-list').classList.contains('selecting')`)), learned);
  // long press starts the select mode with that word selected
  await t.eval(`[...document.querySelectorAll('.word-row')].find(r => r.querySelector('.wr-word').textContent === 'candle').id = 'row-candle'`);
  const r = await t.eval(`(()=>{ const b = document.querySelector('#row-candle').getBoundingClientRect(); return { x: b.left + 40, y: b.top + b.height / 2 }; })()`);
  await t.b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [r] }); await t.sleep(750);
  await t.b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t.sleep(600);
  t.check('uzun basınca seçim başlar, o kelime seçili, sayfa açılmaz', (await t.eval('location.hash')) === '#/kelimeler' && /1 kart seçili/.test(await t.text('#words-actions .sel-count') || '') && await t.eval(`document.querySelector('#row-candle').classList.contains('sel')`));
  await t.shot('kelime_secim');
  await t.eval(`[...document.querySelectorAll('.word-row')].find(r => r.querySelector('.wr-word').textContent === 'apple').id = 'row-apple'`); // the list was redrawn
  await t.tapEl('#row-apple'); await t.sleep(450);
  await t.click('#words-sel-delete'); await t.sleep(300);
  t.check('silmeden önce onay sorulur', /2 kart kalıcı olarak silinsin mi/.test(await t.text('.sheet') || ''));
  await t.click('.sheet .btn.danger'); await t.sleep(700);
  const left = (await t.db('cards', 'en')).map(c => c.word).sort().join(',');
  const lists = await t.db('lists');
  t.check('2 kart silindi, listelerden de çıktı', left === 'bridge,desk,engine' && lists.find(l => l.name === 'Ev').cardIds.length === 0 && lists.find(l => l.name === 'Yol').cardIds.length === 2, left);

  // ---------- lists: select, delete with their cards ----------
  await t.go('#/listeler', 700);
  await t.click('#lists-select');
  await t.click('#lists-actions .sel-all'); await t.sleep(150);
  t.check('2 liste seçili', /2 liste seçili/.test(await t.text('#lists-actions .sel-count')));
  await t.click('#lists-sel-delete'); await t.sleep(300);
  t.check('liste silerken “kartları da sil” seçeneği (2 kart)', /İçindeki 2 kartı da sil/.test(await t.text('.sheet') || ''));
  await t.click('#lists-del-cards'); await t.click('#lists-del-ok'); await t.sleep(800);
  const left2 = (await t.db('cards', 'en')).map(c => c.word).sort().join(',');
  t.check('listeler ve içindeki kartlar silindi, diğer kart kaldı', (await t.db('lists')).length === 0 && left2 === 'desk', left2);

  // ---------- reading progress: finished stays finished ----------
  await t.go('#/hikayeler', 1200);
  await t.click('.book-row .book-cover'); await t.waitFor(`document.getElementById('reader')?.lkReader?.total > 2 ? 1 : null`, 6000); await t.sleep(600);
  const total = await t.eval(`document.getElementById('reader').lkReader.total`);
  for (let i = 0; i < total + 2; i++) { await t.eval(key('ArrowRight')); await t.sleep(60); }
  await t.sleep(700);
  for (let i = 0; i < total - 3; i++) { await t.eval(key('ArrowLeft')); await t.sleep(60); }
  await t.sleep(900);
  t.check('kitap bitip başa dönüldü', (await t.eval(`document.getElementById('reader').lkReader.page`)) <= 2, String(total));
  await t.click('#reader-close'); await t.sleep(900);
  t.check('bitmiş kitap geri dönülse de “Okundu” görünür', /Okundu/.test(await t.text('.book-row .book-info') || ''), await t.text('.book-row .book-info'));
  // 2.23: "Baştan oku" (library) and "Baştan başla" (reader) start the progress again from 0 %
  await t.click('.book-row .icon-btn'); await t.menuItem('/Baştan oku/'); await t.waitFor(`document.getElementById('reader')?.lkReader?.total > 2 ? 1 : null`, 6000); await t.sleep(700);
  t.check('“Baştan oku”: kitap ilk sayfada açılır', (await t.eval(`document.getElementById('reader').lkReader.page`)) === 0);
  await t.click('#reader-close'); await t.sleep(900);
  const again = await t.text('.book-row .book-info small.muted');
  t.check('“Baştan oku”dan sonra artık “Okundu” değil, yüzde baştan', /^%\d+ okundu$/.test(again || '') && parseInt(again.slice(1)) < 50, again);
  const rec1 = (await t.db('reading', 'en'))[0];
  t.check('bitirme sayısı saklanır (reads: 1), işaretler kalır', rec1?.reads === 1 && rec1.finished === false && Array.isArray(rec1.marks), JSON.stringify({ reads: rec1?.reads, finished: rec1?.finished }));
  await t.click('.book-row .book-cover'); await t.waitFor(`document.getElementById('reader')?.lkReader?.total > 2 ? 1 : null`, 6000); await t.sleep(600);
  for (let i = 0; i < total + 2; i++) { await t.eval(key('ArrowRight')); await t.sleep(60); }
  await t.sleep(700);
  await t.click('#reader-menu'); await t.sleep(300); await t.click('#reader-restart'); await t.sleep(900);
  await t.click('#reader-close'); await t.sleep(900);
  const again2 = await t.text('.book-row .book-info small.muted');
  t.check('okuyucudaki “Baştan başla” da yüzdeyi sıfırlar', /^%\d+ okundu$/.test(again2 || '') && parseInt(again2.slice(1)) < 50 && (await t.db('reading', 'en'))[0]?.reads === 2, again2);

  // ---------- books: select and delete ----------
  t.check('Hikâyeler başlığında “Seç”', await t.exists('#stories-select'));
  await t.click('#stories-select');
  await t.click('.book-row[data-id] .book-info'); await t.sleep(200);
  t.check('kitaba dokununca seçilir, açılmaz', (await t.eval('location.hash')) === '#/hikayeler' && /1 kitap seçili/.test(await t.text('#stories-actions .sel-count')));
  await t.click('#stories-sel-delete'); await t.sleep(300); await t.click('.sheet .btn.danger'); await t.sleep(900);
  t.check('kitap silindi', (await t.db('books', 'en')).length === 0 && /Henüz İngilizce kitabın yok/.test(await t.text('#stories-library') || ''));
  t.check('ekran yatay taşmıyor', !(await t.overflowX()));
  return t.done();
}
