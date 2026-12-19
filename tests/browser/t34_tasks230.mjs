// 2.30: work that takes a while belongs to the app, not to its screen (tasks.js). The user (13.12.2026): "arka planda
// veya o ekranda çalıştığını bilelim; başka bir ekrana geçip dönünce sanki o işlem hiç yapılmamış gibi oluyordu".
// Today's story, the book questions, a new story, "Eklemeden önce göster": leave the screen, come back, finish elsewhere
// (the bar says it is ready, the screen never changes by itself). Also the short result on Ekle that does not come back
// after the app is opened again (the user: 48 words "hâlâ oradaydı"), and "Hepsini sil" for the word box.
import { start, enPack } from './harness.mjs';

// Gemini mocked in the page (also after a reload): cards, stories, questions; window.__delay slows the answers.
const MOCK = `(()=>{ if (window.__mocked) return; window.__mocked = true; const real = window.fetch;
  window.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    const say = t => json({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }] });
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text;
    await new Promise((ok, no) => { const w = setTimeout(ok, window.__delay || 0); opts.signal?.addEventListener('abort', () => { clearTimeout(w); no(new DOMException('x', 'AbortError')); }); });
    if (/Türkçe çevirileri denetle/.test(prompt)) return say(JSON.stringify({ fixes: [] }));
    if (/anlama sorusu/.test(prompt)) return say(JSON.stringify({ questions: [
      { q: 'Where does Mia work?', tr: 'Mia nerede çalışıyor?', options: ['In an office', 'In a shop', 'At school', 'At home'], answer: 0 },
      { q: 'When does the meeting start?', tr: 'Toplantı ne zaman başlıyor?', options: ['At ten', 'At nine', 'At noon', 'At five'], answer: 1 },
      { q: 'What is near?', tr: 'Yakın olan ne?', options: ['The holiday', 'The weekend', 'The deadline', 'The party'], answer: 2 } ] }));
    if (/hikâye yaz/.test(prompt)) return say(JSON.stringify({ schema: 'linguakart.story.v1', language: 'en', title: 'Mia at Work', level: 'A2', description: 'x', glossary: {},
      chapters: [1, 2, 3].map(i => ({ chapter: 'Part ' + i, blocks: ['Mia works in an office. The meeting starts at nine.', 'The deadline is near. Paragraph ' + i + '.'] })) }));
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    return say(JSON.stringify({ format: 'linguakart-v1', language: 'en', cards: words.map(w => ({ word: w, pos: 'noun', level: 'A2', frequency: 3,
      meanings: [{ en: 'meaning ' + w, tr: w + ' tr', frequency: 3 }],
      examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, en: 'I can see the ' + w + ' (' + l + ').', tr: 'x' })) })) }));
  }; import('./js/ai.js').then(m => { m.timing.scale = 0.01; }); })()`;

export default async function () {
  const t = await start('tasks230', { width: 393, height: 852 });
  await t.b.send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['deadline', 'meeting', 'invoice']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(1200);
  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AIzaTESTKEY12345678901234', models: ['gemini-3.5-flash', 'gemini-3.5-flash-lite'] })); 1`);
  await t.eval('location.reload(); 1'); await t.sleep(2200);
  const row = key => `#jobbar [data-task${key.endsWith(':') ? '^' : ''}="${key}"]`;
  const rowText = async key => (await t.text(row(key))) || '';
  const books = async () => (await t.db('books', 'en')).filter(b => b.source !== 'builtin' && !/^sample/.test(b.id)).length;

  // ---------- today's story: leave Bugün while it is written ----------
  await t.go('#/kartlar', 800);
  await t.click('#home-study'); await t.sleep(700); // "Kartlara bak"
  for (let i = 0; i < 5 && !(await t.exists('#study-done')); i++) { await t.click('#study-yes'); await t.sleep(300); }
  await t.go('#/kartlar', 900);
  const step = await t.eval(`document.querySelector('#home-study')?.dataset.step`);
  t.check('hazırlık: Bugün’de sıradaki adım “Hikâyeyi yaz”', step === 'story', step);
  const books0 = await books();
  await t.eval('window.__delay = 1800; 1');
  await t.click('#home-study'); await t.sleep(200);
  t.check('Bugün: “Hikâye yazılıyor…”', /Hikâye yazılıyor/.test(await t.text('#home-study') || ''));
  await t.go('#/kelimeler', 400);
  t.check('başka ekranda: sekmelerin üstünde “Bugünün hikâyesi yazılıyor”', /Bugünün hikâyesi yazılıyor/.test(await rowText('daily-story')), await t.text('#jobbar'));
  await t.go('#/kartlar', 500);
  t.check('Bugün’e dönünce düğme hâlâ “Hikâye yazılıyor…” (sanki hiç başlamamış gibi değil)',
    /Hikâye yazılıyor/.test(await t.text('#home-study') || '') && await t.eval(`document.querySelector('#home-study').disabled`), await t.text('#home-study'));
  t.check('kendi ekranında çubukta aynı iş ikinci kez yok', !(await t.exists(row('daily-story'))));
  await t.go('#/kelimeler', 400);
  const dailyReady = await t.waitFor(`document.querySelector('${row('daily-story') + ' .jb-open'}') ? 1 : null`, 10000);
  t.check('başka ekrandayken biter: ekran değişmez, çubukta “Bugünün hikâyesi hazır · Okumak için dokun”',
    !!dailyReady && (await t.eval('location.hash')) === '#/kelimeler' && /Okumak için dokun/.test(await rowText('daily-story')) && (await books()) === books0 + 1, await t.eval('location.hash'));
  const toasts = () => t.eval(`[...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | ')`);
  const dailyToast = await toasts();
  t.check('aynı şeyi söyleyen ikinci bildirim yok (“hazır” yalnız çubukta)', !/iyi okumalar/.test(dailyToast), dailyToast);
  await t.shot('cubukta_hikaye_hazir');
  await t.click(row('daily-story') + ' .jb-open');
  const dailyOpen = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 4000);
  t.check('dokununca kitap açılır, çubuktaki satır kapanır', !!dailyOpen && !(await t.exists(row('daily-story'))));
  await t.sleep(800);

  // ---------- the book's questions: leave the book while they are made ----------
  const total = await t.eval(`document.getElementById('reader').lkReader.total`);
  for (let i = 0; i < total + 1; i++) { await t.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`); await t.sleep(60); }
  await t.sleep(400);
  await t.click('#reader-questions'); await t.sleep(200);
  t.check('kitabın sonunda: “Sorular hazırlanıyor…”', /Sorular hazırlanıyor/.test(await t.text('#reader-questions') || ''));
  await t.go('#/hikayeler', 600);
  t.check('kitaptan çıkınca çubukta “Anlama soruları hazırlanıyor”', /Anlama soruları hazırlanıyor/.test(await rowText('questions:')), await t.text('#jobbar'));
  const qReady = await t.waitFor(`document.querySelector('${row('questions:') + ' .jb-open'}') ? 1 : null`, 10000);
  t.check('hazır olunca ekran değişmez, çubukta “Anlama soruları hazır”', !!qReady && (await t.eval('location.hash')) === '#/hikayeler');
  await t.click(row('questions:') + ' .jb-open');
  const qOpen = await t.waitFor(`document.querySelector('#questions') ? 1 : null`, 4000);
  t.check('dokununca sorular açılır', !!qOpen && /Soru 1 \/ 3/.test(await t.text('#questions') || ''), (await t.text('#questions')) + ' | ' + (await t.text('#jobbar')));
  await t.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); 1`); await t.sleep(500);

  // ---------- a new story: leave the form while it is written ----------
  await t.go('#/hikaye-yeni', 800);
  await t.eval(`[...document.querySelectorAll('#story-mode button')].find(b => b.textContent === 'Kelimesiz')?.click(); 1`); await t.sleep(300);
  const books1 = await books();
  await t.click('#story-auto'); await t.sleep(250);
  t.check('yazarken: düğme “Durdur”, ilerleme satırı', (await t.text('#story-auto')) === 'Durdur' && /Hikâye yazılıyor/.test(await t.text('#story-progress') || ''));
  await t.go('#/kelimeler', 400);
  t.check('başka ekranda çubukta “Hikâye yazılıyor”', /Hikâye yazılıyor/.test(await rowText('story')), await t.text('#jobbar'));
  await t.go('#/hikaye-yeni', 500);
  t.check('forma dönünce iş görünür: “Durdur” ve ilerleme', (await t.text('#story-auto')) === 'Durdur' && /Hikâye yazılıyor/.test(await t.text('#story-progress') || ''), await t.text('#story-auto'));
  await t.go('#/kelimeler', 400);
  const storyReady = await t.waitFor(`document.querySelector('${row('story') + ' .jb-open'}') ? 1 : null`, 10000);
  t.check('başka ekrandayken biter: ekran değişmez, çubukta ““Mia at Work” hazır”, kitap kaydedildi',
    !!storyReady && (await t.eval('location.hash')) === '#/kelimeler' && /Mia at Work/.test(await rowText('story')) && (await books()) === books1 + 1);
  const storyToast = await toasts();
  t.check('…ve “Hikâye hazır, iyi okumalar” bildirimi çıkmaz', !/iyi okumalar/.test(storyToast), storyToast);
  await t.go('#/hikaye-yeni', 500);
  t.check('forma dönünce düğme yine “Hikâye oluştur” (iş bitti), çubukta “hazır” satırı duruyor', /Hikâye oluştur/.test(await t.text('#story-auto') || '') && await t.exists(row('story')));
  await t.click(row('story') + ' .jb-x'); await t.sleep(200);
  t.check('× ile kapanır', !(await t.exists(row('story'))));
  // stopped from the form after coming back
  await t.click('#story-auto'); await t.sleep(200);
  await t.go('#/kelimeler', 300); await t.go('#/hikaye-yeni', 400);
  await t.click('#story-auto'); await t.sleep(400);
  t.check('dönüp “Durdur”: iş durur, kitap eklenmez, çubuk boş', /Hikâye oluştur/.test(await t.text('#story-auto') || '') && !(await t.exists(row('story'))) && (await books()) === books1 + 1);

  // ---------- "Eklemeden önce göster": leave Ekle while the cards are made ----------
  await t.eval(`localStorage.setItem('lk2.aiReview', '1'); 1`);
  await t.go('#/ekle', 700);
  await t.type('#add-words', 'kettle\nanchor'); await t.sleep(200);
  await t.click('#add-auto'); await t.sleep(250);
  t.check('Ekle: “Durdur” ve ilerleme', (await t.text('#add-auto')) === 'Durdur' && /hazırlıyor/.test(await t.text('#add-progress') || ''), await t.text('#add-progress'));
  await t.go('#/kelimeler', 400);
  t.check('başka ekranda çubukta “Kartlar hazırlanıyor”', /Kartlar hazırlanıyor/.test(await rowText('review-cards')));
  await t.go('#/ekle', 500);
  t.check('Ekle’ye dönünce iş görünür (önce kaybolup boşa gidiyordu)', (await t.text('#add-auto')) === 'Durdur' && /hazırlıyor/.test(await t.text('#add-progress') || '') && /kettle/.test(await t.eval(`document.querySelector('#add-words').value`)));
  await t.go('#/kelimeler', 400);
  const revReady = await t.waitFor(`document.querySelector('${row('review-cards') + ' .jb-open'}') ? 1 : null`, 10000);
  t.check('başka ekrandayken hazır: pencere kendiliğinden açılmaz, çubukta “2 kelimenin kartı hazır”', !!revReady && !(await t.exists('#pv-save')) && /2 kelimenin kartı hazır/.test(await rowText('review-cards')), (await t.text('#jobbar')) + ' | pv:' + (await t.exists('#pv-save')) + ' | ' + (await t.text('#toasts')));
  await t.click(row('review-cards') + ' .jb-open');
  const pv = await t.waitFor(`document.querySelector('#pv-save') ? 1 : null`, 3000);
  t.check('dokununca kaydetmeden önce bakma penceresi', !!pv);
  const cards0 = (await t.db('cards', 'en')).length;
  await t.click('#pv-save'); await t.sleep(1400);
  t.check('kaydedince 2 kart eklendi, ekran değişmedi, kelimeler Ekle kutusundan çıktı', (await t.db('cards', 'en')).length === cards0 + 2
    && (await t.eval('location.hash')) === '#/kelimeler' && !/kettle|anchor/.test(await t.eval(`localStorage.getItem('lk2.addDraft.en') || ''`)));
  await t.eval(`localStorage.removeItem('lk2.aiReview'); 1`);

  // ---------- Ekle: a short result that does not come back after the app is opened again ----------
  await t.eval('window.__delay = 0; 1');
  await t.go('#/ekle', 700);
  await t.type('#add-words', ['lantern', 'harbour', 'meadow', 'whisper', 'journey', 'pebble', 'thunder', 'blanket'].join('\n')); await t.sleep(200);
  await t.click('#add-auto');
  const done8 = await t.waitFor(`/8 kart eklendi/.test(document.querySelector('#add-job')?.textContent || '') ? 1 : null`, 20000);
  t.check('sonuç kısa: 3 kart satırı ve “8 kartın hepsini gör”', !!done8 && (await t.eval(`document.querySelectorAll('#add-job-cards li').length`)) === 3
    && (await t.text('#add-result-all')) === '8 kartın hepsini gör');
  t.check('yazı kutusu ilk ekranda kalır (sonuç onu aşağı itmez)', (await t.eval(`document.querySelector('#add-words').getBoundingClientRect().top`)) < 600);
  await t.shot('ekle_sonuc_kisa');
  await t.click('#add-result-all');
  const shown = await t.eval(`[...document.querySelectorAll('#words-list .wr-word')].map(el => el.textContent).join(',')`);
  t.check('yalnız bu 8 kart var, aynı gün eklenen eski kartlar yok', shown === 'blanket,harbour,journey,lantern,meadow,pebble,thunder,whisper', shown);
  await t.shot('eklenenler');
  await t.click('#words-list .word-row'); await t.click('#detail-back');
  t.check('karttan geri gelince aynı 8 kelime', (await t.eval("document.querySelectorAll('#words-list .word-row').length")) === 8);
  await t.go('#/ekle');
  await t.eval('location.reload(); 1'); await t.sleep(2200);
  t.check('uygulama yeniden açılınca biten sonuç kendiliğinden gider (kartlar duruyor)', !(await t.exists('#add-job')) && !(await t.eval(`Object.keys(localStorage).some(k => k.startsWith('lk2.addJob'))`))
    && (await t.db('cards', 'en')).length === cards0 + 10);

  // ---------- "Hepsini sil" ----------
  await t.type('#add-words', 'apple'); await t.sleep(150);
  t.check('tek kelimede “Hepsini sil” yok', !(await t.exists('#add-clear')));
  await t.type('#add-words', 'apple\nbutter'); await t.sleep(150);
  await t.click('#add-clear'); await t.sleep(250);
  t.check('2 kelime: sormadan boşaltır', (await t.eval(`document.querySelector('#add-words').value`)) === '' && !(await t.exists('.sheet')));
  await t.type('#add-words', 'apple\nbutter\ncarrot\ndough\nfennel'); await t.sleep(150);
  await t.click('#add-clear'); await t.sleep(400);
  t.check('5 kelime: önce sorar', /5 kelime silinsin mi/.test(await t.text('.sheet') || ''));
  await t.shot('hepsini_sil_soru');
  await t.eval(`[...document.querySelectorAll('.sheet .confirm button')].find(b => /Kutuyu boşalt/.test(b.textContent)).click(); 1`); await t.sleep(400);
  t.check('onaylayınca kutu boş, taslak da gitti', (await t.eval(`document.querySelector('#add-words').value`)) === '' && !(await t.eval(`localStorage.getItem('lk2.addDraft.en')`)));
  return t.done();
}
