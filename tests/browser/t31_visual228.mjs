// 2.28 (the user's wishes): German article colors (der blue, die red, das green) and the English word-type strip, on the
// card and in Kelimeler; the deck in Kart çalış and a second of confetti when a round ends (none with reduced motion);
// Hikâyeler as a two-column shelf (big cover, thin progress line under it); the week circles on Bugün fill by that
// day's cards.
import { start, enPack, dePack } from './harness.mjs';

const rgb = { der: 'rgb(36, 87, 197)', die: 'rgb(192, 47, 74)', das: 'rgb(29, 138, 85)', noun: 'rgb(37, 99, 235)', verb: 'rgb(212, 85, 15)', adj: 'rgb(147, 51, 234)', adv: 'rgb(15, 138, 122)' };
const tones = sel => `[...document.querySelectorAll('${sel} .word-row')].map(r => r.querySelector('.wr-word').textContent + '|' + [...r.classList].filter(c => c.startsWith('tone-')).join() + '|' + (r.querySelector('.wr-word .article')?.className || '') + '|' + (r.classList.contains('toned') ? getComputedStyle(r, '::after').backgroundColor : '-')).sort().join(' ; ')`;
const deckClass = t => t.eval(`document.querySelector('#study-deck')?.className ?? 'none'`);
const cardTone = t => t.eval(`(()=>{ const c = document.querySelector('#study-stage .card-view'); const m = [...c.classList].find(x => x.startsWith('tone-')); return (m ? m.slice(5) : '') + '|' + getComputedStyle(c, '::before').backgroundColor; })()`);
// a landscape picture like the ones the picture service makes (800 x 600), so the crop of the cover can be judged
const picture = (sky, ground) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="${sky}"/><rect y="400" width="800" height="200" fill="${ground}"/><circle cx="640" cy="120" r="60" fill="#ffd54a"/><rect x="330" y="250" width="140" height="150" fill="#b5523b"/><polygon points="310,250 400,180 490,250" fill="#7a2e22"/><circle cx="220" cy="360" r="26" fill="#2f2f3a"/><rect x="205" y="385" width="30" height="60" fill="#2f2f3a"/></svg>`);

export default async function () {
  const t = await start('visual228', { width: 375, height: 740 });

  // ---------- German: der / die / das ----------
  await t.open('#/ekle', { lang: 'de' });
  await t.paste('#add-json', dePack([['Tisch', 'der'], ['Lampe', 'die'], ['Fenster', 'das'], ['Stuhl', 'der'], ['los', null]]));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.go('#/kelimeler', 900);
  const deRows = await t.eval(tones('#words-list'));
  t.check('Kelimeler: artikel renkli, satırın solunda artikel renginde şerit; isim olmayan şeritsiz',
    deRows === `das Fenster|tone-das|article art-das|${rgb.das} ; der Stuhl|tone-der|article art-der|${rgb.der} ; der Tisch|tone-der|article art-der|${rgb.der} ; die Lampe|tone-die|article art-die|${rgb.die} ; los|||-`, deRows);
  await t.shot('01_kelimeler_de');
  await t.eval(`[...document.querySelectorAll('#words-list .word-row')].find(r => r.textContent.includes('Lampe')).click(); 1`); await t.sleep(700);
  const deCard = await t.eval(`(()=>{ const c = document.querySelector('.detail .card-view'); return { cls: c.classList.contains('toned') && c.classList.contains('tone-die'), strip: getComputedStyle(c, '::before').backgroundColor, pos: document.querySelector('.detail .cv-pos')?.textContent, posColor: getComputedStyle(document.querySelector('.detail .cv-pos')).color, art: getComputedStyle(document.querySelector('.detail .cv-word .article')).color, meta: document.querySelector('.detail .cv-meta').textContent }; })()`);
  t.check('kart: “die” kırmızı, sol kenarda kırmızı şerit, “Nomen” aynı renkte; üst satırın yazısı değişmedi',
    deCard.cls && deCard.strip === rgb.die && deCard.art === rgb.die && deCard.pos === 'Nomen' && deCard.posColor === rgb.die && /^Nomen · A2/.test(deCard.meta), JSON.stringify(deCard));
  await t.shot('02_kart_die');

  // ---------- the deck, and confetti at the end of a round ----------
  await t.go('#/calis?src=all', 900);
  const decks = [await deckClass(t)];
  t.check('deste: arkada iki kartın kenarı görünür', decks[0] === 'deck d2' && (await t.eval(`getComputedStyle(document.querySelector('#study-deck'), '::before').display + getComputedStyle(document.querySelector('#study-deck'), '::after').display`)) === 'blockblock');
  const seen = [await cardTone(t)];
  await t.shot('03_deste');
  for (const yes of [1, 1, 1]) { await t.click(yes ? '#study-yes' : '#study-no'); await t.sleep(450); decks.push(await deckClass(t)); seen.push(await cardTone(t)); }
  await t.shot('04_deste_son_ikinci');
  await t.click('#study-no'); await t.sleep(450); decks.push(await deckClass(t)); seen.push(await cardTone(t));
  const toned = seen.filter(s => s[0] !== '|');
  t.check('kart çalışmada da artikel şeridi (4 isim, her biri kendi renginde)', toned.length === 4 && toned.every(s => s.split('|')[1] === rgb[s.split('|')[0]]), seen.join(' ; '));
  t.check('deste inceliyor: 2 kenar, sonra 1, son kartta yok', decks.join(',') === 'deck d2,deck d2,deck d2,deck d1,deck', decks.join(','));
  await t.click('#study-yes'); await t.sleep(420);
  const c1 = await t.eval(`(()=>{ const b = document.getElementById('confetti'); if (!b) return null; const r = b.getBoundingClientRect(); return { n: b.children.length, pe: getComputedStyle(b).pointerEvents, top: r.top, anim: b.firstElementChild.getAnimations().length }; })()`);
  t.check('tur bitti: konfeti (28 parça), dokunuşu engellemez, en üste değmez', !!c1 && c1.n === 28 && c1.pe === 'none' && c1.top >= 50 && c1.anim === 1 && await t.exists('#study-round'), JSON.stringify(c1));
  t.check('tur sonunda alttaki düğmeler ve sayaç gizli', (await t.eval(`[...document.querySelectorAll('.controls3.answer, #study-tally')].every(e => e.hidden && !e.offsetParent)`)) && (await t.eval(`document.querySelector('#study-menu')?.disabled ?? true`)));
  await t.shot('05_konfeti_tur');
  await t.sleep(1500);
  t.check('konfeti bir saniye sonra kaybolur', !(await t.exists('#confetti')));
  await t.click('#study-again'); await t.sleep(500);
  t.check('ikinci tur tek kart: deste kenarı yok', (await deckClass(t)) === 'deck');
  await t.click('#study-yes'); await t.sleep(420);
  const c2 = await t.eval(`document.getElementById('confetti')?.children.length || 0`);
  t.check('“Tebrikler”: daha çok konfeti (48)', c2 === 48 && await t.exists('#study-done'), String(c2));
  await t.shot('06_konfeti_tebrikler');
  await t.sleep(1500);
  // reduced motion ("Hareketi azalt"): no confetti, the deck stays (it does not move)
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await t.click('#study-restart'); await t.sleep(400);
  t.check('Hareketi azalt: deste yine görünür', (await deckClass(t)) === 'deck d2');
  for (let i = 0; i < 5; i++) { await t.click('#study-yes'); await t.sleep(250); }
  t.check('Hareketi azalt: tur bitince konfeti yok', await t.exists('#study-done') && !(await t.exists('#confetti')));
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  // ---------- the week circles ----------
  await t.go('#/kartlar', 900);
  const week = await t.eval(`(async()=>{ const db = await import('./js/db.js'); const ui = await import('./js/ui.js'); const today = ui.todayKey();
    const days = await db.getMeta('studyDays:de', {});
    return { today, stored: days[today], hero: document.querySelector('#home-goal').style.getPropertyValue('--p'),
      todayP: document.querySelector('#home-week .wd.today').dataset.p, todayCss: getComputedStyle(document.querySelector('#home-week .wd.today')).getPropertyValue('--p').trim() }; })()`);
  t.check('çalışılan kartlar güne yazılır (5 kart)', week.stored === 5, JSON.stringify(week));
  t.check('bugünün halkası hedefin yarısı kadar dolu, üstteki hedef halkası da (%50)', week.todayP === '50' && week.todayCss === '50' && week.hero === '50', JSON.stringify(week));
  t.check('eski yol (Object.assign) --p’yi yazmıyordu: hedef halkası önceden hep boştu', (await t.eval(`(()=>{ const d = document.createElement('a'); Object.assign(d.style, { '--p': 40 }); return d.style.getPropertyValue('--p'); })()`)) === '');
  // past days of this week: a goal day, half a goal, only reading, nothing; older answers count for days before 2.28
  const fills = await t.eval(`(async()=>{ const m = await import('./js/screens/home.js');
    const f = o => m.weekFill({ today: '2026-12-10', activity: {}, studyDays: {}, byAnswer: {}, goal: 10, done: 0, ...o });
    return [f({ day: '2026-12-07', studyDays: { '2026-12-07': 12 } }), f({ day: '2026-12-08', studyDays: { '2026-12-08': 5 } }), f({ day: '2026-12-09', activity: { '2026-12-09': { read: 1 } } }),
      f({ day: '2026-12-09' }), f({ day: '2026-12-08', byAnswer: { '2026-12-08': 7 }, studyDays: { '2026-12-08': 3 } }), f({ day: '2026-12-10', done: 4 }), f({ day: '2026-12-11', done: 4 })].join(); })()`);
  t.check('halka: hedef dolu 100, yarım 50, yalnız okuma küçük yay 15, hiç 0, eski cevaplar sayılır 70, bugün 40, gelecek 0', fills === '100,50,15,0,70,40,0', fills);
  await t.eval(`(async()=>{ const db = await import('./js/db.js'); const ui = await import('./js/ui.js'); const today = ui.todayKey();
    const start = ui.addDays(today, -((new Date().getDay() + 6) % 7)); const days = await db.getMeta('studyDays:de', {}); const act = await db.getMeta('activity:de', {});
    const plan = [12, 6, 3, 10, 8, 4]; let i = 0;
    for (let d = start; d < today; d = ui.addDays(d, 1)) { days[d] = plan[i % plan.length]; act[d] = { study: 1 }; i++; }
    await db.setMeta('studyDays:de', days); await db.setMeta('activity:de', act); })()`);
  await t.go('#/istatistik', 500); await t.go('#/kartlar', 900);
  const ring = await t.eval(`[...document.querySelectorAll('#home-week .wd')].map(d => d.dataset.p + (d.classList.contains('full') ? '✓' + (d.querySelector('i svg') ? 'i' : '') : '') + (d.classList.contains('later') ? 'L' : '')).join(' ')`);
  const expected = await t.eval(`(()=>{ const n = (new Date().getDay() + 6) % 7, plan = [100, 60, 30, 100, 80, 40]; const out = [];
    for (let i = 0; i < 7; i++) out.push(i < n ? plan[i] + (plan[i] >= 100 ? '✓i' : '') : i === n ? '50' : '0L'); return out.join(' '); })()`);
  t.check('hafta: her gün o günün kartları kadar dolar, hedef günü ✓, gelecek soluk', ring === expected, ring + ' / ' + expected);
  const look = await t.eval(`(()=>{ const d = document.querySelector('#home-week .wd.today i'); const cs = getComputedStyle(d); return /conic-gradient/.test(cs.backgroundImage) && getComputedStyle(d, '::before').content !== 'none'; })()`);
  t.check('halka çizimi: renkli yay, ortası boş', look);
  await t.shot('07_bugun_hafta');

  // ---------- the shelf ----------
  await t.eval(`(async()=>{ const db = await import('./js/db.js'); const now = Date.now();
    const book = (id, title, level, img, n) => ({ id, lang: 'de', title, level, source: 'ai', createdAt: now - n * 1000, wordIds: [],
      chapters: [1, 2, 3].map(k => ({ title: 'Kapitel ' + k, image: k === 1 ? img : undefined, blocks: ['Ein Satz.', 'Noch ein Satz.', 'Und noch einer.'] })) });
    await db.put('books', book('t31-a', 'Der Ausflug ans Meer und die verlorene Karte', 'A2', ${JSON.stringify(picture('#8ecae6', '#5a9e4b'))}, 1));
    await db.put('books', book('t31-b', 'Ein Abend in Berlin', 'B1', ${JSON.stringify(picture('#f4a261', '#6d597a'))}, 2));
    await db.put('books', book('t31-c', 'Ohne Bild', 'A1', undefined, 3));
    await db.put('reading', { bookId: 't31-a', lang: 'de', chapter: 1, para: 1, updatedAt: now });
    await db.put('reading', { bookId: 't31-b', lang: 'de', chapter: 0, para: 0, finished: true, updatedAt: now - 5000 }); })()`);
  await t.go('#/hikayeler', 1200);
  const shelf = await t.eval(`(()=>{ const lib = document.querySelector('#stories-library'); const rows = [...lib.querySelectorAll('.book-row')];
    const r = rows.find(x => x.dataset.id === 't31-a'); const rect = s => r.querySelector(s).getBoundingClientRect();
    const cover = rect('.book-cover'), bar = rect('.book-progress'), info = rect('.book-info'), more = rect('.icon-btn');
    return { cols: getComputedStyle(lib).gridTemplateColumns.split(' ').length, n: rows.length, w: Math.round(cover.width), ratio: +(cover.height / cover.width).toFixed(2),
      order: cover.bottom <= bar.top && bar.bottom <= info.top, barH: Math.round(bar.height), more: more.right <= cover.right && more.top >= cover.top && more.bottom <= cover.top + 50,
      fill: r.querySelector('.book-progress i').style.width, done: rows.find(x => x.dataset.id === 't31-b').querySelector('.book-info small.muted').textContent,
      fits: rows.every(x => x.getBoundingClientRect().right <= innerWidth) }; })()`);
  t.check('raf: iki sütun, büyük kapak (yaklaşık 4:5), ilerleme kapağın hemen altında ince çizgi, ⋯ kapağın köşesinde',
    shelf.cols === 2 && shelf.n >= 3 && shelf.w >= 150 && shelf.ratio === 1.25 && shelf.order && shelf.barH === 4 && shelf.more && shelf.fill === '44%' && shelf.done === 'Okundu' && shelf.fits, JSON.stringify(shelf));
  await t.shot('08_raf');
  await t.click('#stories-select'); await t.sleep(300);
  await t.click('.book-row[data-id="t31-b"]'); await t.sleep(250);
  const sel = await t.eval(`(()=>{ const r = document.querySelector('.book-row[data-id="t31-b"]'); const b = getComputedStyle(r, '::before'); return { sel: r.classList.contains('sel'), pos: b.position, more: getComputedStyle(r.querySelector('.icon-btn')).display, bg: getComputedStyle(r).backgroundColor, ring: getComputedStyle(r.querySelector('.book-cover')).boxShadow.includes('3px') }; })()`);
  t.check('rafta seçim: işaret kapağın üstünde, seçilen kapak çerçeveli, ⋯ gizli', sel.sel && sel.pos === 'absolute' && sel.more === 'none' && sel.ring && /rgba\(0, 0, 0, 0\)|transparent/.test(sel.bg), JSON.stringify(sel));
  await t.shot('09_raf_secim');
  await t.click('#stories-select'); await t.sleep(300);
  await t.click('.book-row[data-id="t31-b"] .icon-btn'); await t.sleep(400);
  t.check('⋯ kitabın menüsünü açar', /Baştan oku/.test(await t.text('.sheet') || ''));
  await t.click('.sheet-close'); await t.sleep(300);
  await t.click('.book-row[data-id="t31-a"] .book-cover'); await t.sleep(900);
  t.check('kapağa dokununca kitap açılır', (await t.eval('location.hash')) === '#/oku/t31-a');
  await t.go('#/hikayeler', 900);

  // ---------- English: the word-type strip ----------
  const p = JSON.parse(enPack(['table', 'run', 'happy', 'quickly', 'break a leg']));
  ['noun', 'verb', 'adjective', 'adverb', 'idiom'].forEach((pos, i) => { p.cards[i].pos = pos; });
  await t.open('#/ekle', { lang: 'en' });
  await t.paste('#add-json', JSON.stringify(p));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.go('#/kelimeler', 900);
  const enRows = await t.eval(tones('#words-list'));
  t.check('İngilizce: isim mavi, fiil turuncu, sıfat mor, zarf yeşil şerit; deyim şeritsiz; artikel yok',
    enRows === `break a leg|||- ; happy|tone-adj||${rgb.adj} ; quickly|tone-adv||${rgb.adv} ; run|tone-verb||${rgb.verb} ; table|tone-noun||${rgb.noun}`, enRows);
  await t.shot('10_kelimeler_en');
  await t.eval(`[...document.querySelectorAll('#words-list .word-row')].find(r => r.textContent.includes('run')).click(); 1`); await t.sleep(700);
  t.check('İngilizce kart: “verb” şeritle aynı renkte', (await t.eval(`getComputedStyle(document.querySelector('.detail .cv-pos')).color`)) === rgb.verb);
  await t.shot('11_kart_verb');

  // ---------- dark theme ----------
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await t.sleep(300); await t.shot('12_koyu_kart');
  await t.go('#/kelimeler', 700); await t.shot('13_koyu_kelimeler');
  await t.open('#/hikayeler', { lang: 'de' }); await t.sleep(900); await t.shot('14_koyu_raf');
  await t.go('#/kartlar', 900); await t.shot('15_koyu_bugun');
  await t.go('#/calis?src=all', 900); await t.shot('16_koyu_deste');
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  return t.done();
}
