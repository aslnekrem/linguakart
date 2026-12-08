// 2.24 (the user's choices): "Bugünkü çalışma" — one button walks through today's reviews, new cards (look, then a
// Quiz) and today's story; the week as seven circles; the card turns like paper; the A–Z strip on Kelimeler.
import { start, enPack, dePack } from './harness.mjs';

const answerAll = async t => {
  for (let i = 0; i < 60; i++) {
    if (await t.exists('#quiz-result')) return true;
    if (await t.exists('#quiz-options .option')) await t.click('#quiz-options .option');
    else if (await t.exists('#quiz-input')) { await t.type('#quiz-input', 'xx'); await t.click('#quiz-check'); }
    if (await t.exists('#quiz-next')) await t.click('#quiz-next');
  }
  return false;
};
const step = t => t.eval(`document.querySelector('#home-study')?.dataset.step`);

export default async function () {
  const t = await start('today224', { width: 375, height: 667 });
  await t.open('#/ekle');
  // ---------- fewer than 4 cards: only look at them, no tiles that do the same ----------
  await t.paste('#add-json', enPack(['apple', 'banana', 'cherry']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.go('#/kartlar', 800);
  t.check('3 kart: “Kartlara bak”, Kart/Quiz kutuları yok', (await step(t)) === 'look' && /Kartlara bak/.test(await t.text('#home-study') || '') && !(await t.exists('#home-cards')) && !(await t.exists('#home-quiz')));
  t.check('eski çift düğmeler yok (Kart çalış / Hikâye oluştur / Bugünün hikâyesi)', !(await t.exists('#home-story')) && !(await t.exists('#home-daily')));

  // ---------- 16 cards: 5 due, 3 later, 8 new ----------
  await t.go('#/ekle', 500);
  await t.paste('#add-json', enPack(['dolphin', 'eagle', 'forest', 'garden', 'harbor', 'island', 'jungle', 'kettle', 'lemon', 'mountain', 'needle', 'orange', 'pencil']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.eval(`(async()=>{ const s = await import('./js/state.js'); const db = await import('./js/db.js'); const ui = await import('./js/ui.js');
    const today = ui.todayKey(), ago = new Date(Date.now() - 4 * 864e5).toISOString();
    const set = async (w, due) => { const c = s.state.cards.find(x => x.word === w); const r = { cardId: c.id, lang: 'en', interval: 3, due, last: ago, count: 3, correct: 3, wrong: 0 }; await db.put('reviews', r); s.state.reviews.set(c.id, r); };
    for (const w of ['apple', 'banana', 'cherry', 'dolphin', 'eagle']) await set(w, ui.addDays(today, -1));
    for (const w of ['forest', 'garden', 'harbor']) await set(w, ui.addDays(today, 5));
    const monday = ui.addDays(today, -((new Date().getDay() + 6) % 7)); const act = {}; if (monday < today) act[monday] = { quiz: 1 }; await db.setMeta('activity:en', act); })()`);
  await t.go('#/kelimeler', 300); await t.go('#/kartlar', 900);
  t.check('önce tekrar: “Tekrara başla 5”, adımlar Tekrar 5 · Yeni 8', (await step(t)) === 'review' && (await t.text('#home-study .badge')) === '5'
    && (await t.eval(`[...document.querySelectorAll('#home-plan li')].map(l => l.dataset.step + (l.classList.contains('now') ? '*' : '') + (l.querySelector('small')?.textContent || '')).join(' ')`)) === 'review*5 new8',
    await t.eval(`document.querySelector('#home-plan').textContent`));
  t.check('Kart çalış ve Quiz kutuları (aynı işi yapan ikinci düğme yok)', /Bütün kartlar \(16\)/.test(await t.text('#home-cards') || '') && /Kendin seç/.test(await t.text('#home-quiz') || ''));
  // the week
  const week = await t.eval(`(()=>{ const d = [...document.querySelectorAll('#home-week .wd')]; return { n: d.length, names: d.map(x => x.textContent).join(''), today: d.filter(x => x.classList.contains('today')).length, on: d.filter(x => x.classList.contains('on')).map(x => x.dataset.day) }; })()`);
  t.check('hafta: 7 yuvarlak Pt…Pa, bugün işaretli', week.n === 7 && week.names === 'PtSaÇaPeCuCtPa' && week.today === 1, JSON.stringify(week));
  await t.shot('01_bugun');

  // ---------- step 1: the review Quiz on exactly the due cards ----------
  await t.click('#home-study'); await t.sleep(900);
  t.check('tekrar Quiz’i: “Tekrar zamanı gelenler”, 5 soru', /Tekrar zamanı gelenler/.test(await t.text('.fs-title') || '') && /1 \/ 5/.test(await t.text('#quiz-progress') || ''));
  t.check('Quiz bitti', await answerAll(t));
  await t.waitFor(`/kaydedildi/.test(document.querySelector('#quiz-save')?.textContent||'')`, 3000);
  await t.click('#quiz-close'); await t.sleep(900);
  t.check('× Bugün’e döner; sıradaki adım yeni kartlar (yanlışlar yarın gelir)', (await t.eval('location.hash')) === '#/kartlar' && (await step(t)) === 'look'
    && await t.exists('#home-plan li.done[data-step="review"]') && /Sırada 8 yeni kart/.test(await t.text('#home-sub') || ''), await t.text('#home-sub'));
  const todayOn = await t.eval(`document.querySelector('#home-week .wd.today').classList.contains('on')`);
  t.check('hafta: bugün dolu yuvarlak', todayOn);

  // ---------- step 2: look at the new cards (the card turns), then their Quiz ----------
  await t.click('#home-study'); await t.sleep(900);
  t.check('yeni kartlar: “Bugünün yeni kartları” 1 / 8', /Bugünün yeni kartları/.test(await t.text('.fs-title') || '') && (await t.text('#study-progress')) === '1 / 8' && /^(island|jungle|kettle|lemon|mountain|needle|orange|pencil)/.test(await t.text('.card-view .cv-word') || ''), await t.text('.card-view .cv-word'));
  await t.eval(`document.querySelector('#study-flip').click()`); await t.sleep(60);
  t.check('çevirince kart döner (hareket)', await t.eval(`document.querySelector('.card-view').getAnimations().length > 0`));
  // 0.3 s; a busy test machine can be slower (one full run failed the next two checks at a fixed 400 ms)
  await t.waitFor(`document.querySelector('.card-view').getAnimations().length === 0`, 3000);
  t.check('dönüş bitince Türkçe yüz görünür', await t.eval(`[...document.querySelectorAll('.card-view .m-tr')].some(e => e.offsetParent)`) && !(await t.eval(`document.querySelector('.card-view').getAnimations().length`)));
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await t.eval(`document.querySelector('#study-flip').click()`); await t.sleep(30);
  t.check('“Hareketi azalt” açıkken dönmeden değişir', !(await t.eval(`document.querySelector('.card-view').getAnimations().length`)) && !(await t.eval(`[...document.querySelectorAll('.card-view .m-tr')].some(e => e.offsetParent)`)));
  await t.b.send('Emulation.setEmulatedMedia', { features: [] });
  for (let i = 0; i < 10 && !(await t.exists('#study-done')); i++) { await t.click('#study-yes'); await t.sleep(300); } // 2.25: "Biliyorum"
  await t.click('#study-quiz'); await t.sleep(900);
  t.check('“Şimdi Quiz yap”: aynı 8 yeni kart', /Bugünün yeni kartları/.test(await t.text('.fs-title') || '') && /1 \/ 8/.test(await t.text('#quiz-progress') || ''));
  await answerAll(t);
  await t.waitFor(`/kaydedildi/.test(document.querySelector('#quiz-save')?.textContent||'')`, 3000);
  await t.click('#quiz-close'); await t.sleep(900);
  t.check('Quiz’i kapatınca kartlara değil Bugün’e dönülür', (await t.eval('location.hash')) === '#/kartlar', await t.eval('location.hash'));
  const wrongToday = await t.eval(`(async()=>{ const s = await import('./js/state.js'); const ui = await import('./js/ui.js'); const t0 = ui.todayKey(), t1 = ui.addDays(t0, 1);
    return [...s.state.reviews.values()].filter(r => r.due <= t0 || r.due === t1).length; })()`);
  t.check('hepsi bitti: “Bugünlük tamam”, yarın gelecek kart sayısı (bugün yanlışlar dahil)', (await t.text('#home-title')) === 'Bugünlük tamam' && (await t.text('#home-sub')) === `Yarın ${wrongToday} kartın tekrar günü.` && (await step(t)) === 'done', await t.text('#home-sub'));
  await t.shot('02_tamam');
  const firstSaved = await t.eval(`(async()=>{ const s = await import('./js/state.js'); return [...s.state.reviews.values()].filter(r => r.first).length; })()`);
  t.check('ilk soruluş günü kaydedildi (8 yeni kart)', firstSaved === 8, String(firstSaved));

  // ---------- "Biraz daha çalış" with new cards waiting (daily goal 3) ----------
  await t.go('#/ekle', 500);
  await t.paste('#add-json', enPack(['quill', 'river', 'saddle', 'tunnel', 'umbrella']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.go('#/kartlar', 900);
  t.check('günlük 10 yeni kart dolmadıysa 2 yeni kart daha sıraya girer', (await step(t)) === 'look' && (await t.text('#home-study .badge')) === '2', await t.text('#home-study'));
  await t.eval(`(async()=>{ const db = await import('./js/db.js'); const s = await import('./js/state.js'); const srs = await import('./js/srs.js');
    for (const w of ['umbrella', 'tunnel']) { const c = s.state.cards.find(x => x.word === w); const r = srs.applyAnswer(undefined, c.id, 'en', true); await db.put('reviews', r); s.state.reviews.set(c.id, r); } })()`);
  await t.go('#/kelimeler', 300); await t.go('#/kartlar', 900);
  t.check('10 yeni kart dolunca: tamam, “Biraz daha çalış”', (await step(t)) === 'done' && /Biraz daha çalış/.test(await t.text('#home-study') || ''));
  await t.click('#home-study'); await t.sleep(900);
  t.check('“Biraz daha çalış”: bekleyen 3 yeni karta bakılır', (await t.eval('location.hash')).startsWith('#/calis?src=ids') && (await t.text('#study-progress')) === '1 / 3', await t.text('#study-progress'));

  // ---------- A–Z strip ----------
  await t.go('#/kelimeler', 900);
  const az = await t.eval(`(()=>{ const a = document.querySelector('#words-az'); if (!a || a.hidden) return null; const r = a.getBoundingClientRect(), f = document.querySelector('#words-filters').getBoundingClientRect(), l = document.querySelector('#words-list').getBoundingClientRect(), tab = document.getElementById('tabbar').getBoundingClientRect();
    return { letters: [...a.querySelectorAll('b')].map(b => b.textContent).join(''), belowFilters: r.top >= f.bottom, atList: Math.abs(r.top - l.top) < 12, aboveTabs: r.bottom <= tab.top + 1, overlapRows: l.right > r.left }; })()`);
  t.check('A–Z şeridi: yalnız kelimesi olan harfler, filtrelerin altında, sekme çubuğunun üstünde, satırları örtmez', az && az.letters === 'ABCDEFGHIJKLMNOPQRSTU' && az.belowFilters && az.atList && az.aboveTabs && !az.overlapRows, JSON.stringify(az));
  await t.shot('03_az');
  const m = await t.eval(`(()=>{ const r = [...document.querySelectorAll('#words-az b')].find(x => x.textContent === 'M').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await t.b.tap(m.x, m.y); await t.sleep(500);
  const mTop = await t.eval(`Math.round([...document.querySelectorAll('h3.letter')].find(x => x.textContent === 'M').getBoundingClientRect().top - document.querySelector('.sticky-tools').getBoundingClientRect().bottom)`);
  t.check('M’ye dokununca M grubu aramanın hemen altına gelir', Math.abs(mTop) <= 3, String(mTop));
  t.check('şerit kayınca aramanın altında kalır', await t.eval(`Math.abs(document.querySelector('#words-az').getBoundingClientRect().top - document.querySelector('.sticky-tools').getBoundingClientRect().bottom) <= 6`));
  await t.shot('04_az_M');
  await t.type('#words-search', 'an'); await t.sleep(300);
  t.check('ararken şerit gizli', await t.eval(`document.querySelector('#words-az').hidden`));
  await t.type('#words-search', ''); await t.sleep(200);

  // ---------- German: Ä, Ö, Ü under A, O, U ----------
  await t.setLang('de');
  await t.go('#/ekle', 500);
  await t.paste('#add-json', dePack([['Apfel', 'der'], ['Ärger', 'der'], ['Auto', 'das'], ['Öl', 'das'], ['Ofen', 'der'], ['Uhr', 'die'], ['Übung', 'die']]));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.go('#/kelimeler', 900);
  t.check('Almanca: Ä, Ö, Ü kendi A, O, U grubunda (iki ayrı A yok)', (await t.eval(`[...document.querySelectorAll('h3.letter')].map(h => h.textContent).join(' ')`)) === 'A O U');
  return t.done();
}
