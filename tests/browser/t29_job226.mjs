// 2.26: the word job (addjob.js) — goes on when the screen (or the app) is left, keeps what is done when a batch fails,
// tries again by itself after a lost connection, and the result stays until ×. Also: toasts above the tabs (and inside
// an open sheet), "Yeni kelimeler ekle" with several lines, copy / move words to another list, ▶ on Listeler.
import { start } from './harness.mjs';

// Gemini answers mocked in the page, also after a reload (Page.addScriptToEvaluateOnNewDocument).
// localStorage t29.mode: ok | net (connection lost) | key-after-2 (two batches, then "invalid key"); t29.delay: ms
const MOCK = `(()=>{ if (window.__mocked) return; window.__mocked = true; const real = window.fetch;
  window.fetch = async (url, opts) => {
    const u = String(url);
    if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const body = String(opts?.body || ''), json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    if (/Türkçe çevirileri denetle/.test(body)) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ fixes: [] }) }] }, finishReason: 'STOP' }] });
    const mode = localStorage.getItem('t29.mode') || 'ok', n = (window.__cardCalls = (window.__cardCalls || 0) + 1);
    await new Promise(r => setTimeout(r, +(localStorage.getItem('t29.delay') || 0)));
    if (mode === 'net') throw new TypeError('Load failed');
    if (mode === 'key-after-2' && n > 2) return json({ error: { code: 401, message: 'API key not valid. Please pass a valid API key.' } }, 401);
    const prompt = JSON.parse(body).contents[0].parts[0].text;
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    const out = { format: 'linguakart-v1', language: 'en', cards: words.map(w => ({ word: w, pos: 'noun', level: 'A2', frequency: 3,
      meanings: [{ en: 'meaning ' + w, tr: w + ' tr', frequency: 3 }],
      examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, en: 'I can see the ' + w + ' (' + l + ').', tr: 'x' })) })) };
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] }, finishReason: 'STOP' }] });
  }; import('./js/ai.js').then(m => { m.timing.scale = 0.01; }); })()`;

const W12 = ['lantern', 'harbour', 'meadow', 'whisper', 'journey', 'pebble', 'thunder', 'blanket', 'orchard', 'compass', 'kettle', 'anchor'];
// This failure case needs three five-word AI requests. Apple and carrot are now available offline.
const W15 = ['apricot', 'butter', 'celery', 'dough', 'eggplant', 'fennel', 'garlic', 'honey', 'icing', 'jelly', 'kiwi', 'lemon', 'mango', 'nutmeg', 'olive'];
const W10 = ['saddle', 'bridle', 'stirrup', 'hoof', 'mane', 'reins', 'foal', 'stable', 'hay', 'paddock'];
const cardCount = t => t.db('cards', 'en').then(c => c.length);
const listOf = (t, name) => t.eval(`(async()=>{ const s = await import('./js/state.js'); const l = s.state.lists.find(l => l.name === ${JSON.stringify(name)}); return l ? { id: l.id, n: l.cardIds.length, ids: l.cardIds } : null; })()`);
const text = (t, sel) => t.eval(`document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const hidden = (t, sel) => t.eval(`!!document.querySelector(${JSON.stringify(sel)})?.hidden`);

export default async function () {
  const t = await start('job226');
  await t.b.send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await t.open('#/kartlar');
  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AIzaTESTKEY12345678901234', models: ['gemini-3.5-flash', 'gemini-3.5-flash-lite'] }))`);
  await t.eval(`(async()=>{ const s = await import('./js/state.js'); await s.createList('İş'); await s.createList('Mutfak'); return 1; })()`);
  const is = await listOf(t, 'İş');

  // ---------- A: leave the screen while the cards are made; the result stays until × ----------
  await t.eval(`localStorage.setItem('t29.mode','ok'); localStorage.setItem('t29.delay','700')`);
  await t.go('#/ekle', 700);
  await t.type('#add-words', W12.join('\n')); await t.sleep(200);
  await t.eval(`(()=>{ const s = document.querySelector('#add-list'); s.value = '${is.id}'; s.dispatchEvent(new Event('change')); return 1; })()`);
  await t.click('#add-auto'); await t.sleep(200);
  t.check('Ekle: kelimeler kutudan hemen çıkar; üstte “Kartlar hazırlanıyor”, … / 12 (boş “null” yazısı yok)',
    (await t.eval(`document.querySelector('#add-words').value`)) === '' && !/null/.test(await text(t, '#add-job')) && /Kartlar hazırlanıyor/.test(await text(t, '#add-job')) && /\/ 12$/.test(await text(t, '#add-job-count')), await text(t, '#add-job'));
  t.check('Ekle ekranında alttaki çubuk yok (ayrıntı kutusu orada)', await hidden(t, '#jobbar'));
  await t.shot('ekle_hazirlaniyor');
  await t.go('#/kelimeler', 500);
  t.check('başka ekranda sekmelerin üstünde çubuk: “Kartlar hazırlanıyor · n / 12”', !(await hidden(t, '#jobbar')) && /Kartlar hazırlanıyor · \d+ \/ 12/.test(await text(t, '#jobbar')), await text(t, '#jobbar'));
  t.check('çubuk sekme çubuğunun hemen üstünde', await t.eval(`(()=>{ const a = document.querySelector('#jobbar').getBoundingClientRect(), b = document.querySelector('#tabbar').getBoundingClientRect(); return a.bottom <= b.top + 1 && a.bottom > b.top - 30; })()`));
  await t.shot('kelimeler_cubuk');
  const doneA = await t.waitFor(`/12 kart eklendi/.test(document.querySelector('#jobbar')?.textContent || '') ? 1 : null`, 25000);
  const isA = await listOf(t, 'İş');
  t.check('başka ekrandayken iş biter: 12 kart, hepsi “İş” listesinde', !!doneA && (await cardCount(t)) === 12 && isA.n === 12, `${await cardCount(t)} / ${isA.n}`);
  await t.sleep(3500);
  t.check('sonuç kendiliğinden kaybolmaz (3,5 sn sonra da çubukta)', /12 kart eklendi/.test(await text(t, '#jobbar')));
  await t.shot('kelimeler_bitti');
  await t.click('#jobbar-open'); await t.sleep(700);
  // 2.30: a long result shows the newest 3 and "12 kartın hepsini gör" (before: all, up to 30 rows)
  t.check('çubuğa dokununca Ekle: sonuç, liste adı, son 3 kart ve “12 kartın hepsini gör”',
    (await t.eval('location.hash')) === '#/ekle' && /12 kart eklendi/.test(await text(t, '#add-result')) && /Hepsi “İş” listesinde/.test(await text(t, '#add-result-list'))
    && (await t.eval(`document.querySelectorAll('#add-job-cards li').length`)) === 3 && /12 kartın hepsini gör/.test(await text(t, '#add-result-all')));
  await t.shot('ekle_sonuc');
  await t.click('#add-result-close'); await t.sleep(300);
  t.check('× ile kapanır; çubuk da gider', (await hidden(t, '#add-job')) && (await hidden(t, '#jobbar')));

  // ---------- B: a batch fails — the cards made before it stay, the rest waits, "Yeniden dene" ----------
  await t.eval(`localStorage.setItem('t29.mode','key-after-2'); window.__cardCalls = 0; localStorage.setItem('t29.delay','150')`);
  await t.type('#add-words', W15.join('\n')); await t.sleep(200); await t.click('#add-auto');
  const errB = await t.waitFor(`/Ekleme durdu/.test(document.querySelector('#add-job')?.textContent || '') ? 1 : null`, 20000);
  t.check('bir parça hata verince önce hazır olan 10 kart kalır', !!errB && (await cardCount(t)) === 22, String(await cardCount(t)));
  t.check('neden açıkça yazar; kalan 5 kelime kaybolmaz', /Anahtar geçersiz/.test(await text(t, '#add-job-reason')) && /10 kart eklendi\. Kalan 5 kelime kaybolmadı/.test(await text(t, '#add-job')), await text(t, '#add-job'));
  const pend = await t.eval(`(async()=>{ const s = await import('./js/state.js'); return s.state.pending.map(p => p.word).sort().join(','); })()`);
  t.check('kalan 5 kelime telefonda bekliyor (bekleme listesi)', pend.split(',').length === 5 && pend.split(',').every(w => W15.includes(w)), pend);
  await t.shot('ekle_hata');
  await t.eval(`localStorage.setItem('t29.mode','ok')`);
  await t.click('#add-job-retry');
  const okB = await t.waitFor(`/15 kart eklendi/.test(document.querySelector('#add-result')?.textContent || '') ? 1 : null`, 20000);
  t.check('“Yeniden dene”: kalan 5 de eklenir, sonuç 15 kart, bekleyen kalmaz', !!okB && (await cardCount(t)) === 27
    && (await t.eval(`(async()=>{ const s = await import('./js/state.js'); return s.state.pending.length; })()`)) === 0);
  await t.click('#add-undo'); await t.sleep(500);
  t.check('“Geri al” bu işin 15 kartını siler', (await cardCount(t)) === 12);
  const toastAt = await t.eval(`(()=>{ const x = document.querySelector('#toasts .toast'); if (!x) return 'yok'; const r = x.getBoundingClientRect(), b = document.querySelector('#tabbar').getBoundingClientRect(); return r.bottom <= b.top && r.top > innerHeight / 2 ? 'alt' : 'üst ' + Math.round(r.top); })()`);
  t.check('bildirim ekranın altında, sekmelerin üstünde (üstte iPhone’un durum çubuğunu boyuyordu)', toastAt === 'alt', toastAt);

  // ---------- C: connection lost — "Bağlantı bekleniyor", then it goes on by itself ----------
  await t.eval(`localStorage.setItem('t29.mode','net'); localStorage.setItem('t29.delay','0')`);
  await t.type('#add-words', 'violin\ntrumpet'); await t.sleep(150); await t.click('#add-auto');
  const waitC = await t.waitFor(`/Bağlantı bekleniyor/.test(document.querySelector('#add-job')?.textContent || '') ? document.querySelector('#add-job').textContent : null`, 15000);
  t.check('internet kopunca: “Bağlantı bekleniyor”, kendiliğinden yeniden denenecek (kaybolmaz)', !!waitC && /kendiliğinden yeniden denenecek/.test(waitC), waitC || await text(t, '#add-job'));
  await t.eval(`localStorage.setItem('t29.mode','ok')`);
  const backC = await t.waitFor(`/2 kart eklendi/.test(document.querySelector('#add-job')?.textContent || '') ? 1 : null`, 15000);
  t.check('bağlantı gelince kendiliğinden sürer ve biter', !!backC && (await cardCount(t)) === 14, await text(t, '#add-job'));
  await t.click('#add-result-close'); await t.sleep(200);

  // ---------- D: the app is closed halfway — at the next start the job goes on ----------
  // 2.30: closed while the words are at the AI (the two batches go at once, so "5 / 10" was often already the end;
  // that only passed because a finished result came back after the reload, which 2.30 no longer does)
  await t.eval(`localStorage.setItem('t29.delay','2500'); window.__cardCalls = 0`);
  await t.type('#add-words', W10.join('\n')); await t.sleep(150); await t.click('#add-auto');
  await t.waitFor(`window.__cardCalls >= 1 ? 1 : null`, 5000); await t.sleep(300);
  const before = await cardCount(t);
  await t.eval('location.reload()'); await t.sleep(2500);
  const resumed = await t.waitFor(`/10 kart eklendi/.test(document.querySelector('#add-job')?.textContent || '') ? 1 : null`, 25000);
  t.check('uygulama yarıda kapanıp açılınca iş kaldığı yerden sürer ve biter', before === 14 && !!resumed && (await cardCount(t)) === 24, `${before} → ${await cardCount(t)}`);
  await t.click('#add-result-close'); await t.sleep(200);

  // ---------- E: a list — several new words at once, above the keyboard ----------
  await t.eval(`localStorage.setItem('t29.delay','1500')`);
  const mut = await listOf(t, 'Mutfak');
  await t.go('#/liste/' + mut.id, 700);
  await t.click('#list-menu'); await t.sleep(300);
  await t.eval(`[...document.querySelectorAll('.menu-item')].find(b => /Yeni kelime ekle/.test(b.textContent)).click()`); await t.sleep(400);
  t.check('“Yeni kelimeler ekle”: çok satırlı kutu açılır ve odakta', await t.eval(`document.activeElement?.id === 'list-add-input' && document.activeElement.tagName === 'TEXTAREA'`));
  t.check('yazarken pencere görünen alana oturur (klavyenin üstü)', !!(await t.eval(`document.getElementById('layer').style.getPropertyValue('--vvh')`)));
  await t.type('#list-add-input', 'cello\nflute\noboe\nlantern\nharbour'); await t.sleep(150);
  t.check('düğme “5 kelimeyi ekle”', /5 kelimeyi ekle/.test(await text(t, '#list-add-go')), await text(t, '#list-add-go'));
  await t.shot('liste_coklu');
  await t.click('#list-add-go'); await t.sleep(500);
  t.check('kartı olan 2 kelime hemen listede; yeni 3 kelime için çubuk görünür', (await listOf(t, 'Mutfak')).n === 2 && /Kartlar hazırlanıyor/.test(await text(t, '#jobbar')), await text(t, '#jobbar'));
  t.check('pencere kapanınca görünen alan ayarı kalkar', !(await t.eval(`document.getElementById('layer').style.getPropertyValue('--vvh')`)));
  const doneE = await t.waitFor(`/3 kart eklendi/.test(document.querySelector('#jobbar')?.textContent || '') ? 1 : null`, 15000);
  t.check('yeniler hazır olunca bu listeye girer (5 kelime)', !!doneE && (await listOf(t, 'Mutfak')).n === 5);
  await t.shot('liste_bitti');
  await t.click('#jobbar-close'); await t.sleep(200);

  // ---------- F: copy / move words to another list ----------
  t.check('listede “Seç” düğmesi görünür', !(await hidden(t, '#list-select')));
  await t.click('#list-select'); await t.sleep(200);
  t.check('seçince alt çubukta Kopyala, Taşı, Çıkar, Sil', await t.exists('#list-sel-copy') && await t.exists('#list-sel-move') && await t.exists('#list-sel-remove') && await t.exists('#list-sel-delete'));
  const ids = await t.eval(`(async()=>{ const s = await import('./js/state.js'); const by = w => s.state.cards.find(c => c.word === w).id; return { cello: by('cello'), flute: by('flute'), oboe: by('oboe') }; })()`);
  await t.click(`#list-words .word-row[data-id="${ids.cello}"]`); await t.click(`#list-words .word-row[data-id="${ids.flute}"]`);
  await t.shot('liste_secim');
  await t.click('#list-sel-copy'); await t.sleep(300);
  t.check('Kopyala: diğer listeler satır satır (tek dokunuş)', await t.exists(`#list-targets .list-row[data-target="${is.id}"]`));
  await t.shot('liste_kopyala');
  await t.click(`#list-targets .list-row[data-target="${is.id}"]`); await t.sleep(500);
  const isF = await listOf(t, 'İş'), mutF = await listOf(t, 'Mutfak');
  t.check('kopyalanan 2 kelime iki listede de', isF.ids.includes(ids.cello) && isF.ids.includes(ids.flute) && mutF.n === 5 && /kopyalandı/.test(await text(t, '#toasts')), await text(t, '#toasts'));
  await t.click('#list-select'); await t.sleep(200);
  await t.click(`#list-words .word-row[data-id="${ids.oboe}"]`);
  await t.click('#list-sel-move'); await t.sleep(300);
  await t.type('#list-target-name', 'Müzik'); await t.click('#list-target-create'); await t.sleep(500);
  const muz = await listOf(t, 'Müzik'), mutF2 = await listOf(t, 'Mutfak');
  t.check('Taşı (yeni listeye): kelime yeni listede, bu listeden çıktı', muz?.ids.includes(ids.oboe) && mutF2.n === 4 && !mutF2.ids.includes(ids.oboe));

  // ---------- G: ▶ on Listeler: the whole list as swipe cards, shuffled ----------
  await t.go('#/listeler', 600);
  t.check('Listeler: dolu her listede oynat düğmesi', (await t.eval(`document.querySelectorAll('#lists-box .list-play').length`)) === 3);
  await t.shot('listeler_oynat');
  // a finished job in the background: its bar must not show on the full-screen card study, nor pad the screen
  await t.eval(`(async()=>{ const [{ pkey }, a] = await Promise.all([import('./js/profiles.js'), import('./js/addjob.js')]);
    localStorage.setItem(pkey('lk2.addJob.en'), JSON.stringify({ v: 1, lang: 'en', status: 'done', startedAt: Date.now(), endedAt: Date.now(), total: 1, left: [], saved: [], existing: ['x'], invalid: [], missing: [], quota: [], lists: [], retries: 0 }));
    a._test.reset(); return 1; })()`);
  await t.go('#/kartlar', 300); await t.go('#/listeler', 500);
  t.check('arka planda iş varken Listeler’de çubuk görünür', !(await hidden(t, '#jobbar')));
  await t.click(`.list-play[data-play="${is.id}"]`); await t.sleep(900);
  t.check('tam ekran kart çalışmada iş çubuğu ve fazladan alt boşluk yok', await hidden(t, '#jobbar') && !(await t.eval(`document.body.classList.contains('has-jobbar')`)), await t.eval(`getComputedStyle(document.getElementById('view')).paddingBottom`));
  const isG = await listOf(t, 'İş');
  t.check(`oynat: bütün liste kartlarla açılır (1 / ${isG.n})`, (await t.eval('location.hash')).startsWith('#/calis?src=list:') && (await text(t, '#study-progress')) === `1 / ${isG.n}`, await text(t, '#study-progress'));
  const sh = await t.eval(`import('./js/screens/study.js').then(m => { const a = Array.from({ length: 30 }, (_, i) => i), r = m.shuffle(a); return [r.length, [...r].sort((x, y) => x - y).join() === a.join(), r.join() !== a.join()]; })`);
  t.check('karışık sıra: aynı kartlar, başka sıra', sh[0] === 30 && sh[1] && sh[2], JSON.stringify(sh));
  await t.click('#study-close'); await t.sleep(500);
  await t.click('#jobbar-close'); await t.sleep(200);

  // ---------- H: toasts inside an open sheet; iPhone rows always drawn ----------
  await t.go('#/listeler', 500);
  await t.click('#lists-new'); await t.sleep(300);
  await t.type('#list-name', 'İş'); await t.click('#list-name-save'); await t.sleep(200);
  t.check('pencere açıkken uyarı pencerenin içinde görünür', await t.exists('.sheet .sheet-toasts .toast-error'));
  await t.type('#list-name', 'Bahçe'); await t.click('#list-name-save'); await t.sleep(300);
  t.check('pencere kapanırken bildirimi alta devreder', /oluşturuldu/.test(await text(t, '#toasts')), await text(t, '#toasts'));
  await t.go('#/kelimeler', 600);
  const ios = await t.eval(`[document.documentElement.classList.contains('ios'), getComputedStyle(document.querySelector('.word-row')).contentVisibility]`);
  t.check('iPhone: satırlar her zaman çizilir (boş satır kalmaz)', ios[0] === (process.env.LK_DEVICE !== 'android') && (ios[0] ? ios[1] === 'visible' : true), JSON.stringify(ios));
  return t.done();
}
