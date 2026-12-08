// 2.9: number on the app icon, "Bugünün hikâyesi" (one tap), comprehension questions at the end of a book.
import { start, enPack } from './harness.mjs';

const mock = `(()=>{ window.__g = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text; window.__g.push(prompt);
    const say = t => json({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }] });
    if (/anlama sorusu/.test(prompt)) return say(JSON.stringify({ questions: [
      { q: 'Where does Mia work?', tr: 'Mia nerede çalışıyor?', options: ['In an office', 'In a shop', 'At school', 'At home'], answer: 0 },
      { q: 'When does the meeting start?', tr: 'Toplantı ne zaman başlıyor?', options: ['At ten', 'At nine', 'At noon', 'At five'], answer: 1 },
      { q: 'What is near?', tr: 'Yakın olan ne?', options: ['The holiday', 'The weekend', 'The deadline', 'The party'], answer: 2 } ] }));
    if (/hikâye yaz/.test(prompt)) return say(JSON.stringify({ schema: 'linguakart.story.v1', language: 'en', title: 'Mia at Work', level: 'A2', description: 'x', glossary: {},
      chapters: [1, 2, 3].map(i => ({ chapter: 'Part ' + i, blocks: ['Mia works in an office. The meeting starts at nine.', 'The deadline is near. Paragraph ' + i + '.'] })) }));
    return say('{}');
  }; return true; })()`;

export default async function () {
  const t = await start('v29');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['deadline', 'meeting', 'invoice']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(600);
  // one card due today (answered yesterday), so the icon number and "today's words" have something to show
  await t.eval(`(async()=>{ const s = await import('./js/state.js'); const db = await import('./js/db.js'); const ui = await import('./js/ui.js');
    const c = s.state.cards.find(x => x.word === 'invoice'); const r = { cardId: c.id, lang: 'en', interval: 1, due: ui.todayKey(), last: new Date().toISOString(), count: 1, correct: 1, wrong: 0 };
    await db.put('reviews', r); s.state.reviews.set(c.id, r); })()`);

  // ---------- number on the app icon ----------
  await t.go('#/ayarlar', 700);
  const supported = await t.eval(`'setAppBadge' in navigator`);
  if (supported) {
    await t.eval(`(()=>{ window.__badge = []; navigator.setAppBadge = n => { window.__badge.push(n); return Promise.resolve(); }; navigator.clearAppBadge = () => { window.__badge.push(0); return Promise.resolve(); };
      window.Notification = { permission: 'default', requestPermission: () => Promise.resolve('granted') }; })()`);
    t.check('Ayarlar: “Simgede tekrar sayısı” anahtarı', await t.exists('#set-badge'));
    await t.click('#set-badge'); await t.sleep(500);
    t.check('açınca izin istenir ve simgeye bugün/yarın tekrar sayısı yazılır (1)', (await t.eval('window.__badge')).at(-1) === 1 && (await t.eval(`JSON.parse(localStorage.getItem('lk2.settings')).badge`)) === true, JSON.stringify(await t.eval('window.__badge')));
    await t.eval(`window.Notification.requestPermission = () => Promise.resolve('denied'); window.Notification.permission = 'default'`);
    await t.click('#set-badge'); await t.sleep(300); // off
    t.check('kapatınca simgedeki sayı silinir', (await t.eval('window.__badge')).at(-1) === 0);
    await t.click('#set-badge'); await t.sleep(400); // on again, but the permission is refused
    t.check('izin verilmezse anahtar kapalı kalır ve söylenir', (await t.eval(`document.querySelector('#set-badge').checked`)) === false && /İzin verilmedi/.test(await t.text('#toasts') || ''));
  } else t.check('simge sayısı (bu tarayıcıda yok, atlandı)', !(await t.exists('#set-badge')));

  // ---------- Bugünün hikâyesi ----------
  await t.go('#/kartlar', 600);
  t.check('yapay zekâ bağlı değilken Bugünkü çalışmada hikâye adımı yok', !(await t.exists('#home-plan [data-step="story"]')) && await t.exists('#home-plan [data-step="look"]'));
  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({provider:'gemini', key:'AIzaTESTKEY12345678901234', models:['gemini-3.5-flash-lite']}))`);
  await t.go('#/kelimeler', 300); await t.go('#/kartlar', 800); await t.eval(mock);
  // 2.24 Bugünkü çalışma: the story is the last step, after the cards
  t.check('Bugünkü çalışma: önce kartlar, hikâye en son', (await t.eval(`document.querySelector('#home-study').dataset.step`)) === 'look' && await t.exists('#home-plan [data-step="story"]:not(.done)'));
  await t.click('#home-study'); await t.sleep(700);
  for (let i = 0; i < 4 && !(await t.exists('#study-done')); i++) { await t.click('#study-next'); await t.sleep(250); }
  await t.go('#/kartlar', 900);
  t.check('kartlara bakınca sıradaki adım: “Hikâyeyi yaz”', (await t.eval(`document.querySelector('#home-study').dataset.step`)) === 'story' && /Hikâyeyi yaz/.test(await t.text('#home-study') || '') && await t.exists('#home-plan li.now[data-step="story"]'), await t.text('#home-study'));
  await t.shot('bugunun_hikayesi');
  await t.click('#home-study');
  const opened = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 10000); await t.sleep(1200);
  const g = await t.eval('window.__g');
  const sp = g.find(p => /hikâye yaz/.test(p)) || '';
  t.check('tek dokunuşla kısa hikâye yazılıp açıldı; önce bugün sorulan kelime', !!opened && /TAM 3 bölüm/.test(sp) && /invoice, /.test(sp), (sp.match(/HEPSİNİ[^\n]*\n([^\n]+)/) || [])[1]);

  // ---------- comprehension questions at the end ----------
  const total = await t.eval(`document.getElementById('reader').lkReader.total`);
  for (let i = 0; i < total + 1; i++) { await t.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`); await t.sleep(60); }
  await t.sleep(500);
  t.check('son sayfada “Anlama soruları (3)”', /Anlama soruları \(3\)/.test(await t.text('#reader-questions') || ''), await t.text('#reader-questions'));
  await t.click('#reader-questions');
  const sheetOpen = await t.waitFor(`document.querySelector('#questions') ? 1 : null`, 6000);
  t.check('sorular hazırlanıp açıldı (tek istek)', !!sheetOpen && (await t.eval(`window.__g.filter(p => /anlama sorusu/.test(p)).length`)) === 1 && /Soru 1 \/ 3/.test(await t.text('#questions') || ''));
  t.check('soru isteği hikâyenin metnini içerir', (await t.eval(`window.__g.find(p => /anlama sorusu/.test(p))`)).includes('The meeting starts at nine.'));
  await t.click('#qz-tr'); await t.sleep(100);
  t.check('“Türkçesi” sorunun çevirisini gösterir', (await t.text('.qz-tr')) === 'Mia nerede çalışıyor?');
  // answer: right, wrong, right
  await t.click('.qz-opt[data-k="0"]'); await t.sleep(150);
  t.check('doğru cevap yeşil, “Sonraki” çıkar', await t.eval(`document.querySelector('.qz-opt[data-k="0"]').classList.contains('right') && !document.querySelector('#qz-next').hidden`));
  await t.click('#qz-next'); await t.sleep(150);
  await t.click('.qz-opt[data-k="3"]'); await t.sleep(150);
  t.check('yanlış cevap kırmızı, doğrusu gösterilir', await t.eval(`document.querySelector('.qz-opt[data-k="3"]').classList.contains('wrong') && document.querySelector('.qz-opt[data-k="1"]').classList.contains('right')`));
  await t.click('#qz-next'); await t.sleep(150);
  await t.click('.qz-opt[data-k="2"]'); await t.sleep(150); await t.click('#qz-next'); await t.sleep(200);
  t.check('sonuç: 2 / 3', (await t.text('#qz-score')) === '2 / 3');
  await t.shot('anlama_sorulari');
  await t.click('.sheet .btn.primary'); await t.sleep(300);
  const saved = (await t.db('books', 'en')).find(b => b.title === 'Mia at Work');
  t.check('sorular ve en iyi puan kitapta saklandı', saved?.questions?.length === 3 && saved.questionsBest === 2);
  await t.click('#reader-questions'); await t.sleep(400);
  t.check('ikinci açılışta yapay zekâya yeniden sorulmaz', (await t.eval(`window.__g.filter(p => /anlama sorusu/.test(p)).length`)) === 1 && await t.exists('#questions'));
  await t.click('.sheet-close'); await t.sleep(200);
  await t.click('#reader-close'); await t.sleep(800);

  // back on Bugün: today's story is ready (opens the same book)
  await t.go('#/kartlar', 900);
  t.check('Bugün: hikâye sonuna kadar okununca adım tamam, “Bugünlük tamam”', await t.exists('#home-plan li.done[data-step="story"]') && (await t.text('#home-title')) === 'Bugünlük tamam', await t.text('#home-title'));
  // half read: the button opens the same book
  await t.eval(`(async()=>{ const db = await import('./js/db.js'); const r = (await db.all('reading', 'en')).find(x => x.bookId === '${saved.id}'); await db.put('reading', { ...r, finished: false, maxPct: 40, page: 1 }); })()`);
  await t.go('#/kelimeler', 300); await t.go('#/kartlar', 900);
  t.check('yarım kalan hikâye: “Hikâyeyi oku” aynı kitabı açar', /Hikâyeyi oku/.test(await t.text('#home-study') || '') && !(await t.exists('#home-continue')), await t.text('#home-study'));
  await t.click('#home-study'); await t.sleep(900);
  t.check('…ve açılan kitap bugünün hikâyesi', (await t.eval('location.hash')) === '#/oku/' + saved.id, await t.eval('location.hash'));
  return t.done();
}
