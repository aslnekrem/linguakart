// 2.27: cards made in the reader go into the one word job (addjob.js) — leaving the book or reloading the app does not
// lose them, the sentence goes along (also after a reload), a stop is told in the word panel with "Devam et", and the
// small button at the bottom of the page shows the job until it is closed. Also: "Zor kelimeler listesine kaydet" at the
// end of a card study round, and that list's play button.
import { start } from './harness.mjs';

// Gemini in the page, also after a reload. localStorage t30.mode: ok | key (invalid key); t30.delay: ms.
// window.__prompts: the card requests of this page.
const MOCK = `(()=>{ if (window.__mocked) return; window.__mocked = true; const real = window.fetch;
  window.fetch = async (url, opts) => {
    const u = String(url);
    if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const body = String(opts?.body || ''), json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    if (/Türkçe çevirileri denetle/.test(body)) return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ fixes: [] }) }] }, finishReason: 'STOP' }] });
    const prompt = JSON.parse(body).contents[0].parts[0].text;
    (window.__prompts = window.__prompts || []).push(prompt);
    await new Promise(r => setTimeout(r, +(localStorage.getItem('t30.delay') || 0)));
    if (localStorage.getItem('t30.mode') === 'key') return json({ error: { code: 401, message: 'API key not valid. Please pass a valid API key.' } }, 401);
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    const cards = words.map(w => ({ word: w, asked: w, pos: 'Nomen', level: 'A1', frequency: 4, meanings: [{ de: 'Bedeutung ' + w, tr: w + ' anlamı', frequency: 4 }],
      examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: 'Satz mit ' + w + ' (' + l + ').', tr: 'Cümle.' })) }));
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards }) }] }, finishReason: 'STOP' }] });
  }; import('./js/ai.js').then(m => { m.timing.scale = 0.01; }); })()`;

const text = (t, sel) => t.eval(`document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const hidden = (t, sel) => t.eval(`!document.querySelector(${JSON.stringify(sel)}) || document.querySelector(${JSON.stringify(sel)}).hidden`);
const hasCard = (t, w) => t.db('cards', 'de').then(cs => cs.some(c => c.word === w));
/** Gives the first word span with this text a class, to hold it. */
const tag = (t, word, cls) => t.eval(`(()=>{ const w = [...document.querySelectorAll('.rd-p .w')].find(x => x.textContent === ${JSON.stringify(word)}); if (!w) return 0; w.classList.add(${JSON.stringify(cls)}); return 1; })()`);
const mine = (t, word) => t.eval(`[...document.querySelectorAll('.rd-p .w')].some(e => e.textContent === ${JSON.stringify(word)} && e.classList.contains('mine'))`);
const openBook = async (t, id) => { await t.go('#/oku/' + id, 1500); await t.waitFor("document.querySelector('.rd-p .w')", 6000); };

export default async function () {
  const t = await start('reader227');
  // German words starting with I must also match on a Turkish phone.
  await t.b.send('Emulation.setLocaleOverride', {locale:'tr_TR'});
  await t.b.send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await t.open('#/kartlar', { lang: 'de' });
  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AIzaTESTKEY12345678901234', models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'] })); localStorage.setItem('t30.mode', 'ok'); localStorage.setItem('t30.delay', '4000')`);
  // Use words outside the offline archive to exercise remote errors and interrupted requests.
  const bookId = await t.eval(`import('./js/db.js').then(async db=>{
    const id = 'reader-retry';
    await db.put('books',{id,lang:'de',title:'Im Innenhof',createdAt:Date.now(),
      glossary:{'die Bank':{tr:'bank'},'der Innenhof':{tr:'iç avlu'},'der Schlüsselbund':{tr:'anahtar demeti'}},
      chapters:[{title:'Der Fund',blocks:['Sie sitzt auf einer Bank im Innenhof. Neben ihr liegt ein Schlüsselbund. Wem gehört er?']}]});
    return id;
  })`);
  const bookList = () => t.eval(`import('./js/state.js').then(s => { const l = s.state.lists.find(l => l.bookId === ${JSON.stringify(bookId)}); return l ? { id: l.id, n: l.cardIds.length, ids: l.cardIds } : null; })`);

  // ---------- A: "Kartını yap", then leave the book at once: the card still comes ----------
  await openBook(t, bookId);
  await tag(t, 'Bank', 't-bank');
  await t.holdEl('.t-bank'); await t.click('#panel-make'); await t.sleep(300);
  t.check('panelde ilerleme: “Kart hazırlanıyor… N sn”, düğme meşgul', /Kart hazırlanıyor… \d+ sn/.test(await text(t, '#panel-status')) && (await t.eval(`document.querySelector('#panel-make').disabled`)) === true, await text(t, '#panel-status'));
  t.check('sayfanın altında küçük düğme: tam olarak “Kartlar hazırlanıyor · 0 / 1” (boş “null” yazısı yok)', !(await hidden(t, '#job-pill')) && (await text(t, '#job-pill')).trim() === 'Kartlar hazırlanıyor · 0 / 1', await text(t, '#job-pill'));
  // a German noun goes with its article, as the book's glossary shows it ("die Bank")
  const pend = await t.eval(`import('./js/state.js').then(s => s.state.pending.find(p => /Bank$/.test(p.word)))`);
  t.check('kelime bekleme listesinde cümlesiyle (kaybolmaz)', !!pend && pend.source === 'story' && /Bank/.test(pend.sentence || ''), JSON.stringify(pend));
  const pillBox = await t.eval(`(()=>{ const p = document.querySelector('#job-pill').getBoundingClientRect(), c = document.querySelector('#reader-counter').getBoundingClientRect(), v = document.querySelector('#reader-viewport').getBoundingClientRect(); return { left: p.left, top: p.top, bottom: p.bottom, cLeft: c.left, vBottom: v.bottom, ih: innerHeight }; })()`);
  t.check('düğme sayfa yazısının altında, sayfa numarasının solunda, ekranın içinde', pillBox.top >= pillBox.vBottom - 1 && pillBox.left < pillBox.cLeft && pillBox.bottom <= pillBox.ih, JSON.stringify(pillBox));
  await t.shot('okuyucu_dugme');
  await t.click('#reader-close'); await t.sleep(600);
  t.check('kitaptan çıkınca iş sürer: sekmelerin üstünde çubuk', /Kartlar hazırlanıyor/.test(await text(t, '#jobbar')), await text(t, '#jobbar'));
  const doneA = await t.waitFor(`/1 kart eklendi/.test(document.querySelector('#jobbar')?.textContent || '') ? 1 : null`, 15000);
  const listA = await bookList();
  t.check('kitaptan çıkınca da kart geldi ve kitabın listesine girdi', !!doneA && await hasCard(t, 'Bank') && listA?.n === 1);
  t.check('kartı istenirken kelimenin geçtiği cümle gönderildi', await t.eval(`(window.__prompts || []).some(p => /1\\. (die )?Bank\\n\\s+\\(bu cümlede geçti: ".*Bank/.test(p))`));
  await openBook(t, bookId);
  t.check('kitaba dönünce kelime “benim kelimem”', await mine(t, 'Bank'));
  t.check('sonuç düğmesi kitapta da durur: “1 kart eklendi”', /1 kart eklendi/.test(await text(t, '#job-pill')));
  await t.click('#job-pill-close'); await t.sleep(200);
  t.check('× ile kapanır', await hidden(t, '#job-pill'));

  // ---------- B: the app is reloaded while the card is made: it goes on, with the sentence ----------
  await t.eval(`localStorage.setItem('t30.delay', '3000')`);
  t.check('Türkçe cihazda büyük I ile başlayan kelime sözlükte bulunur', await t.eval("[...document.querySelectorAll('.rd-p .gl')].some(s=>s.textContent==='Innenhof')"));
  await tag(t, 'Innenhof', 't-courtyard');
  await t.holdEl('.t-courtyard'); await t.click('#panel-make'); await t.sleep(500);
  const courtyardSentence = await t.eval(`import('./js/state.js').then(s => s.state.pending.find(p => /Innenhof$/.test(p.word))?.sentence || '')`);
  await t.eval(`localStorage.setItem('t30.delay', '400'); location.reload()`); await t.sleep(2500);
  await t.waitFor("document.querySelector('.rd-p .w')", 6000);
  t.check('yeniden açılınca kitap ve iş düğmesi yerinde', (await t.eval('location.hash')).startsWith('#/oku/') && !(await hidden(t, '#job-pill')), await text(t, '#job-pill'));
  const doneB = await t.waitFor(`/1 kart eklendi/.test(document.querySelector('#job-pill')?.textContent || '') ? 1 : null`, 15000);
  t.check('yeniden açılınca kart kendiliğinden yapıldı', !!doneB && await hasCard(t, 'Innenhof') && (await bookList()).n === 2);
  t.check('yeniden açıldıktan sonra da cümle gönderildi', !!courtyardSentence && await t.eval(`(window.__prompts || []).some(p => p.includes(${JSON.stringify(courtyardSentence.slice(0, 40))}))`), courtyardSentence);
  t.check('kelime metinde işaretlendi', await mine(t, 'Innenhof'));

  // ---------- C: the result in a window; "Tamam" closes it ----------
  await t.click('#job-pill-open'); await t.sleep(400);
  t.check('düğmeye dokununca pencere: sonuç, kart bağlantısı ve “Tamam” (tek ×)', await t.exists('.sheet #add-result') && /Innenhof/.test(await text(t, '.sheet #add-job-cards, .sheet .result-cards')) && await t.exists('.sheet #job-ok') && !(await t.exists('.sheet #add-result-close')));
  await t.shot('okuyucu_sonuc_pencere');
  await t.click('#job-ok'); await t.sleep(300);
  t.check('“Tamam”: pencere kapanır, düğme gider', !(await t.exists('.sheet')) && await hidden(t, '#job-pill'));

  // ---------- D: a stop (invalid key) is told in the panel; "Devam et" goes on ----------
  await t.eval(`localStorage.setItem('t30.mode', 'key'); localStorage.setItem('t30.delay', '200')`);
  await tag(t, 'Schlüsselbund', 't-key');
  await t.holdEl('.t-key'); await t.click('#panel-make');
  const stopped = await t.waitFor(`/Durdu:/.test(document.querySelector('#panel-status')?.textContent || '') ? 1 : null`, 8000);
  t.check('hata panelde yazar, düğme “Devam et”', !!stopped && (await text(t, '#panel-make')) === 'Devam et' && (await t.eval(`document.querySelector('#panel-make').disabled`)) === false, await text(t, '#panel-status'));
  t.check('alttaki düğme: “Ekleme durdu”', /Ekleme durdu/.test(await text(t, '#job-pill')));
  await t.shot('okuyucu_durdu');
  await t.eval(`localStorage.setItem('t30.mode', 'ok')`);
  await t.click('#panel-make');
  const goneOn = await t.waitFor(`document.querySelector('#panel-card') ? 1 : null`, 10000);
  t.check('“Devam et”: kart yapıldı, panel “Kartı gör” der', !!goneOn && await hasCard(t, 'Schlüsselbund'));
  await t.click('#panel-close'); await t.click('#job-pill-close'); await t.sleep(200);

  // ---------- E: marked words: one button, the window shows the job, closing it does not stop it ----------
  for (const [w, cls] of [['liegt', 't-liegt'], ['gehört', 't-geh']]) { await tag(t, w, cls); await t.holdEl('.' + cls); await t.click('#panel-mark'); await t.click('#panel-close'); }
  await t.eval(`localStorage.setItem('t30.delay', '3000')`);
  await t.click('#reader-menu'); await t.sleep(300);
  await t.click('#reader-make-marked'); await t.sleep(400);
  t.check('işaretlilerin kartları: pencerede “Kartlar hazırlanıyor”', await t.exists('.sheet #add-job') && /Kartlar hazırlanıyor/.test(await text(t, '.sheet #add-job')) && /Pencereyi kapatıp okumaya devam edebilirsin/.test(await text(t, '.sheet #add-job')));
  await t.click('.sheet-close'); await t.sleep(200);
  t.check('pencere kapanınca iş sürer (alttaki düğme)', /Kartlar hazırlanıyor/.test(await text(t, '#job-pill')));
  const doneE = await t.waitFor(`/2 kart eklendi/.test(document.querySelector('#job-pill')?.textContent || '') ? 1 : null`, 15000);
  t.check('2 kart, kitabın listesinde (toplam 5)', !!doneE && (await bookList()).n === 5, JSON.stringify(await bookList()));
  await t.click('#job-pill-close'); await t.sleep(200);
  await t.click('#reader-close'); await t.sleep(600);

  // ---------- F: "Zor kelimeler listesine kaydet" at the end of a round ----------
  const L = await bookList();
  await t.go('#/calis?src=list:' + L.id, 900);
  for (const sel of ['#study-no', '#study-no', '#study-yes', '#study-yes', '#study-yes']) { await t.click(sel); await t.sleep(450); }
  t.check('tur sonunda “Zor kelimeler listesine kaydet (2)”', (await text(t, '#study-save-hard')).includes('Zor kelimeler listesine kaydet (2)'), await text(t, '#study-round'));
  await t.shot('calis_zor_kaydet');
  await t.click('#study-save-hard'); await t.sleep(500);
  const hard = await t.eval(`import('./js/state.js').then(s => { const l = s.state.lists.find(l => l.name === 'Zor kelimeler'); return l ? { id: l.id, hard: l.hard, ids: l.cardIds } : null; })`);
  t.check('“Zor kelimeler” listesi oluştu, bilinmeyen 2 kart içinde', !!hard && hard.hard === true && hard.ids.length === 2);
  t.check('düğme “listesinde” der ve bildirim çıkar', /“Zor kelimeler” listesinde/.test(await text(t, '#study-save-hard')) && (await t.eval(`document.querySelector('#study-save-hard').disabled`)) === true && /listesine eklendi/.test(await text(t, '#toasts')), await text(t, '#toasts'));
  await t.click('#study-again'); await t.sleep(400);
  await t.click('#study-no'); await t.sleep(450); await t.click('#study-yes'); await t.sleep(450);
  await t.click('#study-save-hard'); await t.sleep(500);
  const hard2 = await t.eval(`import('./js/state.js').then(s => s.state.lists.find(l => l.hard).cardIds.length)`);
  t.check('ikinci turda yine kaydetmek aynı kartı iki kez eklemez', hard2 === 2 && /zaten/.test(await text(t, '#toasts')), await text(t, '#toasts'));
  await t.click('#study-close'); await t.sleep(500);

  // ---------- G: the list's play button shows only those; no "save" button on that list ----------
  await t.go('#/listeler', 600);
  t.check('Listeler’de “Zor kelimeler” ve oynat düğmesi', await t.exists(`.list-play[data-play="${hard.id}"]`));
  await t.click(`.list-play[data-play="${hard.id}"]`); await t.sleep(900);
  t.check('oynat: yalnız zor kelimeler (1 / 2)', (await text(t, '#study-progress')) === '1 / 2', await text(t, '#study-progress'));
  await t.click('#study-no'); await t.sleep(450); await t.click('#study-no'); await t.sleep(450);
  t.check('kendi listesinde “Zor kelimeler’e kaydet” düğmesi yok', await t.exists('#study-round') && !(await t.exists('#study-save-hard')));
  await t.click('#study-close'); await t.sleep(400);
  return t.done();
}
