// 2.25 (the user's wishes): Kart çalış with "Biliyorum / Bilmiyorum" (slide right / left, or the buttons), the answers
// go into the review schedule, unknown cards come back at the end of the round, "Geri al"; quick review of the due cards
// on Bugün; how well a word sits (Yeni, Öğreniliyor, İyi, Kalıcı) in Kelimeler, on the card and on Bugün.
import { start, enPack } from './harness.mjs';

const rec = (t, word) => t.eval(`(async()=>{ const s = await import('./js/state.js'); const c = s.state.cards.find(x => x.word === ${JSON.stringify(word)}); return s.state.reviews.get(c.id) || null; })()`);
const dbRec = async (t, word) => { const cards = await t.db('cards', 'en'), c = cards.find(x => x.word === word); return (await t.db('reviews', 'en')).find(r => r.cardId === c.id) || null; };
const word = t => t.text('#study-stage .cv-word');

export default async function () {
  const t = await start('swipe225', { width: 375, height: 667 });
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['anchor', 'basket', 'candle', 'desert', 'engine', 'feather', 'glove', 'hammer', 'ink', 'jacket', 'kite', 'ladder']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  // 3 due (7 days), 2 "İyi" (20 days), 1 "Kalıcı" (80 days), 6 never answered
  await t.eval(`(async()=>{ const s = await import('./js/state.js'); const db = await import('./js/db.js'); const ui = await import('./js/ui.js');
    const today = ui.todayKey(), ago = new Date(Date.now() - 8 * 864e5).toISOString();
    const set = async (w, interval, due) => { const c = s.state.cards.find(x => x.word === w); const r = { cardId: c.id, lang: 'en', interval, due, last: ago, count: 4, correct: 4, wrong: 0 }; await db.put('reviews', r); s.state.reviews.set(c.id, r); };
    await set('anchor', 7, ui.addDays(today, -2)); await set('basket', 7, ui.addDays(today, -1)); await set('candle', 7, today);
    await set('desert', 20, ui.addDays(today, 9)); await set('engine', 20, ui.addDays(today, 12)); await set('feather', 80, ui.addDays(today, 70)); })()`);

  // ---------- how well the words sit ----------
  await t.go('#/kelimeler', 900);
  const marks = await t.eval(`Object.fromEntries(['new','learning','good','strong'].map(k => [k, document.querySelectorAll('#words-list .word-row .stage[data-s="' + k + '"]').length]))`);
  t.check('Kelimeler: her satırda durum çubukları (6 yeni, 3 öğreniliyor, 2 iyi, 1 kalıcı)', JSON.stringify(marks) === '{"new":6,"learning":3,"good":2,"strong":1}', JSON.stringify(marks));
  await t.shot('01_kelimeler');
  await t.go('#/kartlar', 900);
  const legend = await t.eval(`[...document.querySelectorAll('#home-mastery .m-item')].map(a => a.dataset.s + ':' + a.querySelector('strong').textContent).join(' ')`);
  t.check('Bugün: “Kelimelerin” 1 kalıcı, 2 iyi, 3 öğreniliyor, 6 yeni', legend === 'strong:1 good:2 learning:3 new:6', legend);
  t.check('çubuk: dört renk, sayılarla orantılı', await t.eval(`[...document.querySelectorAll('#home-mastery .m-bar i')].map(i => i.dataset.s).join() === 'strong,good,learning,new'`));
  t.check('tekrar adımında “Kartlarla hızlı tekrar”', (await t.eval(`document.querySelector('#home-study').dataset.step`)) === 'review' && /Kartlarla hızlı tekrar/.test(await t.text('#home-swipe') || ''));
  await t.shot('02_bugun');
  await t.click('#home-why'); await t.sleep(400);
  t.check('“Neye göre?”: dört durum ve aralıkları, 8 kez doğru', (await t.eval(`document.querySelectorAll('#why-sheet .why-steps li').length`)) === 4 && /12, 20, 35 gün/.test(await t.text('#why-sheet') || '') && /8 kez/.test(await t.text('#why-sheet') || ''));
  await t.shot('03_neye_gore');
  await t.click('.sheet-close'); await t.sleep(300);
  await t.click('#home-mastery .m-item[data-s="good"]'); await t.sleep(800);
  t.check('“iyi”e dokununca Kelimeler’de yalnız o 2 kelime, “İyi” çipi açık', (await t.eval(`document.querySelectorAll('#words-list .word-row').length`)) === 2 && (await t.text('#words-filters .fchip.on')) === 'İyi');
  await t.click('#words-filters .fchip.on'); await t.sleep(300);
  t.check('çipe tekrar dokununca bütün kelimeler, çip kalkar', (await t.eval(`document.querySelectorAll('#words-list .word-row').length`)) === 12 && !(await t.exists('#words-filters .fchip[data-f^="st:"]')));
  await t.click('#words-list .word-row'); await t.sleep(700);
  t.check('kelime ekranı: kartta durum adıyla, altında sonraki tekrar', /Öğreniliyor/.test(await t.text('.card-view .cv-meta .stage') || '') && /Tekrar günü geldi/.test(await t.text('#detail-next') || ''), await t.text('#detail-next'));

  // ---------- quick review of the due cards: slide right / left ----------
  await t.go('#/kartlar', 800);
  await t.click('#home-swipe'); await t.sleep(900);
  t.check('hızlı tekrar: “Tekrar zamanı gelenler”, en gecikmiş önce, 1 / 3', /Tekrar zamanı gelenler/.test(await t.text('.fs-title') || '') && (await t.text('#study-progress')) === '1 / 3' && (await word(t)) === 'anchor', await word(t));
  t.check('ilk seferde ipucu: “Biliyorsan sağa, bilmiyorsan sola kaydır”', /sağa/.test(await t.text('#study-hint') || ''));
  t.check('kartta durum: Öğreniliyor', (await t.text('#study-stage .cv-meta .stage-name')) === 'Öğreniliyor');
  const fits = await t.eval(`(()=>{ const b = ['#study-no','#study-flip','#study-yes'].map(s => document.querySelector(s).getBoundingClientRect()); return b.every(r => r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight) && b[0].right <= b[1].left && b[1].right <= b[2].left; })()`);
  t.check('Bilmiyorum · Çevir · Biliyorum ekrana sığar, üst üste binmez', fits);
  await t.shot('04_kart');
  const y = await t.eval(`(()=>{ const r = document.querySelector('#study-stage').getBoundingClientRect(); return Math.round(r.top + r.height / 2); })()`);
  // a short slide is not an answer: the card comes back
  await t.b.swipe(150, 205, y, 24); await t.sleep(400); // slow: a quick flick of the same length is an answer
  t.check('kısa kaydırma cevap sayılmaz (kart geri gelir)', (await t.text('#study-progress')) === '1 / 3' && !(await t.eval(`document.querySelector('.swipe-card').style.transform`)));
  // a tap turns the card
  await t.b.tap(190, y); await t.sleep(500);
  t.check('karta dokununca çevrilir', await t.eval(`document.querySelector('#study-stage .card-view').classList.contains('show-tr')`) && (await t.eval(`document.querySelector('#study-flip').getAttribute('aria-pressed')`)) === 'true');
  await t.b.swipe(60, 330, y); await t.sleep(600);
  const a = await rec(t, 'anchor');
  t.check('sağa kaydır = Biliyorum: 2 / 3, sayaç 1, takvim 7 → 12 gün', (await t.text('#study-progress')) === '2 / 3' && (await t.text('#study-tally .t-yes b')) === '1' && a?.interval === 12 && !!a.cardAt, JSON.stringify(a));
  t.check('sıradaki kart çevrilmemiş açılır', !(await t.eval(`document.querySelector('#study-stage .card-view').classList.contains('show-tr')`)) && (await word(t)) === 'basket');
  await t.b.swipe(330, 60, y); await t.sleep(600);
  const b = await rec(t, 'basket');
  t.check('sola kaydır = Bilmiyorum: bugüne döner, aralığın yarısı saklanır', (await t.text('#study-tally .t-no b')) === '1' && b?.interval === 0 && b.lapse === 3 && b.wrong === 1, JSON.stringify(b));
  await t.click('#study-yes'); await t.sleep(500);
  t.check('tur sonu: 2 biliyorum, 1 bilmiyorum, “Bilmediklerini tekrar et (1)”', await t.exists('#study-round') && /Bilmediklerini tekrar et \(1\)/.test(await t.text('#study-again') || '') && /2\s*biliyorum/.test(await t.text('#study-round .round-score') || ''), await t.text('#study-round'));
  await t.shot('05_tur_sonu');
  // undo: back to the last card, its record as before
  await t.click('#study-undo'); await t.sleep(500);
  const c0 = await rec(t, 'candle'), c0db = await dbRec(t, 'candle');
  t.check('Geri al: son karta döner, kaydı eski hâline', (await t.text('#study-progress')) === '3 / 3' && (await word(t)) === 'candle' && c0?.interval === 7 && !c0.cardAt && c0db?.interval === 7 && !c0db.cardAt, JSON.stringify(c0db));
  await t.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`); await t.sleep(500);
  t.check('klavyede → = Biliyorum', await t.exists('#study-round') && (await rec(t, 'candle'))?.interval === 12);
  await t.click('#study-again'); await t.sleep(500);
  t.check('2. tur: yalnız bilinmeyen kart (1 / 1)', (await t.text('#study-progress')) === '1 / 1' && (await word(t)) === 'basket');
  await t.click('#study-yes'); await t.sleep(500);
  const b2 = await rec(t, 'basket');
  t.check('hepsi tamam: Tebrikler; bilinmeyen kart yarısından devam eder (3 gün)', await t.exists('#study-done') && b2?.interval === 3 && !b2.lapse, JSON.stringify(b2));
  const saved = await dbRec(t, 'basket');
  t.check('cevaplar veritabanına yazıldı', saved?.interval === 3 && saved.count === 6);
  await t.shot('06_tamam');
  await t.click('#study-close'); await t.sleep(900);
  t.check('Bugün: tekrar adımı bitti, hızlı tekrar düğmesi kalktı, sırada yeni kartlar', (await t.eval(`document.querySelector('#home-study').dataset.step`)) === 'look' && !(await t.exists('#home-swipe')) && await t.exists('#home-plan li.done[data-step="review"]'));

  // ---------- today's new cards: slide through them, then their Quiz ----------
  await t.click('#home-study'); await t.sleep(900);
  t.check('yeni kartlar kaydırarak: 1 / 6, durum “Yeni”', (await t.text('#study-progress')) === '1 / 6' && (await t.text('#study-stage .cv-meta .stage-name')) === 'Yeni');
  await t.b.swipe(60, 330, y); await t.sleep(600);
  t.check('üç kaydırmadan sonra ipucu kalkar', !(await t.text('#study-hint')));
  for (let i = 0; i < 8 && !(await t.exists('#study-done')); i++) { await t.click(i === 1 ? '#study-no' : '#study-yes'); await t.sleep(450); }
  if (await t.exists('#study-again')) { await t.click('#study-again'); await t.sleep(400); await t.click('#study-yes'); await t.sleep(450); }
  t.check('yeni kartlar bitti: “Şimdi Quiz yap” birinci düğme', await t.exists('#study-done') && await t.eval(`document.querySelector('#study-quiz').classList.contains('primary')`));
  await t.go('#/kartlar', 900);
  t.check('kartlara bakınca sıradaki adım: aynı 6 kartla Quiz', (await t.eval(`document.querySelector('#home-study').dataset.step`)) === 'quiz' && (await t.text('#home-study .badge')) === '6', await t.text('#home-study'));
  const nw = await t.eval(`(async()=>{ const s = await import('./js/state.js'); const ui = await import('./js/ui.js'); return [...s.state.reviews.values()].filter(r => r.first && ui.todayKey(new Date(r.first)) === ui.todayKey()).map(r => r.interval).join(); })()`);
  t.check('yeni kartlar takvime girdi (biliyorum: yarın)', nw.split(',').length === 6 && nw.split(',').every(x => x === '1'), nw);

  // ---------- a list: "Kart çalış" the same way; leaving and coming back goes on ----------
  await t.eval(`(async()=>{ const s = await import('./js/state.js'); const l = await s.createList('Mutfak'); await s.saveList({ ...l, cardIds: s.state.cards.filter(c => ['glove','hammer','ink','jacket'].includes(c.word)).map(c => c.id) }); })()`);
  await t.go('#/listeler', 700); await t.click('.list-row'); await t.sleep(700);
  await t.click('#list-study'); await t.sleep(900);
  t.check('liste: kart çalış 1 / 4, Biliyorum/Bilmiyorum', (await t.text('#study-progress')) === '1 / 4' && await t.exists('#study-yes') && /Mutfak/.test(await t.text('.fs-title') || ''));
  await t.click('#study-no'); await t.sleep(450); await t.click('#study-close'); await t.sleep(700);
  await t.click('#list-study'); await t.sleep(900);
  t.check('kapatıp yeniden açınca kaldığı yerden: 2 / 4, sayaç 1', (await t.text('#study-progress')) === '2 / 4' && (await t.text('#study-tally .t-no b')) === '1');
  await t.click('#study-close'); await t.sleep(600);

  // ---------- "Hareketi azalt": no flying card, still answers ----------
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await t.go('#/calis?src=all', 900);
  const p1 = await t.text('#study-progress');
  await t.click('#study-yes'); await t.sleep(80);
  t.check('“Hareketi azalt”: kart uçmadan hemen sıradaki', (await t.text('#study-progress')) !== p1 && !(await t.eval(`document.querySelector('.swipe-card').getAnimations().length`)), p1 + ' → ' + await t.text('#study-progress'));
  await t.b.send('Emulation.setEmulatedMedia', { features: [] });
  t.check('sayfa ve kart alanı yana kaymaz', await t.eval(`document.scrollingElement.scrollLeft === 0 && document.documentElement.scrollWidth <= innerWidth && getComputedStyle(document.querySelector('#study-stage')).overflowX === 'hidden'`));
  await t.go('#/istatistik', 700);
  t.check('İstatistik: kelimelerin durumu (4 kutu)', (await t.eval(`document.querySelectorAll('#stats-stages .stat').length`)) === 4);
  return t.done();
}
