// 2.1 features: Bugün screen, centre add tab, language colours, dark mode, quiz types,
// story modes, automatic preparation (Gemini answers mocked in the page), quick add from search.
import { start, enPack, dePack } from './harness.mjs';

// Replaces fetch for the Gemini address only. mode: 'ok' | 'quota'. The first model answers 404 to test the fallback.
const mockAi = mode => `(()=>{ window.__ai = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts) => {
    const u = String(url);
    if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const check = /Türkçe çevirileri denetle/.test(String(opts?.body || '')); // 2.22.3: the translation check
    window.__ai.push(u.replace(/^.*models\\//, '') + (check ? ' [check ' + (JSON.parse(opts.body).generationConfig?.thinkingConfig?.thinkingLevel || '') + ']' : ''));
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    // 2.22.3: Gemini's real wording (it says "billing details" also to free keys)
    const msg429 = 'You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits.';
    if ('${mode}' === 'quota') return json({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: msg429, details: [{ violations: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] }] } }, 429);
    if ('${mode}' === 'quota-day') return json({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: msg429, details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }, 429);
    if (u.includes('gemini-3.8-flash')) return json({ error: { code: 404, message: 'not found' } }, 404);
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text; (window.__prompts ||= []).push(prompt);
    let out;
    if (check) out = { fixes: [{ id: 'e0.0', tr: 'Düzeltilmiş çeviri.', why: 'deneme' }] };
    else if (/hikâye yaz/.test(prompt)) {
      const words = (/HEPSİNİ[^\\n]*\\n([^\\n]+)/.exec(prompt) || [, ''])[1].split(', ').filter(Boolean);
      out = { schema: 'linguakart.story.v1', language: 'en', title: 'The Mock Story', level: 'A2', description: 'Deneme',
        glossary: { harbour: ['liman', 'noun'] }, chapters: [1, 2, 3].map(i => ({ chapter: 'Part ' + i, blocks: ['We walked to the harbour. ' + words.join(' and ') + '.', 'It was a quiet day number ' + i + '.'] })) };
    } else {
      const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
      out = { format: 'linguakart-v1', language: 'en', cards: words.map(w => ({ word: w, pos: 'noun', level: 'A2', frequency: 3,
        meanings: [{ en: 'meaning ' + w, tr: w + ' tr', frequency: 3 }],
        examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, en: 'I can see the ' + w + ' (' + l + ').', tr: 'x' })) })) };
    }
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] }, finishReason: 'STOP' }] });
  }; return true; })()`;

const WORDS = ['lantern', 'harbour', 'meadow', 'whisper', 'journey', 'pebble', 'thunder', 'blanket', 'orchard', 'compass'];

export default async function () {
  const t = await start('v21');
  await t.open('#/kartlar');
  // ---------- Bugün (empty) ----------
  t.check('Bugün: boş koleksiyon kartı', /İngilizce koleksiyonun boş/.test(await t.text('#home-hero') || ''));
  t.check('ortada Ekle sekmesi var', await t.exists('#tab-add'));
  await t.click('#tab-add'); await t.sleep(400);
  t.check('Ekle sekmesi kelime eklemeyi açar', (await t.eval('location.hash')) === '#/ekle' && await t.navVisible());
  // ---------- without AI (2.16: no copy-paste path) ----------
  await t.type('#add-words', 'lighthouse\nlook forward to'); await t.sleep(200);
  t.check('anahtar yokken: kopyala-yapıştır yok, düğme “Yapay zekâyı bağla (ücretsiz)”',
    !(await t.exists('#add-json')) && !(await t.exists('#add-open')) && !(await t.exists('#add-step2')) && /Yapay zekâyı bağla/.test(await t.text('#add-auto') || ''));
  await t.click('#add-auto'); await t.sleep(400);
  t.check('düğme ücretsiz anahtar rehberini açar; kapatınca kelimeler kutuda bekliyor',
    (await t.eval('location.hash')).startsWith('#/anahtar') && !!(await t.click('#kg-close')) && (await t.sleep(400), (await t.eval('location.hash')) === '#/ekle') && /look forward to/.test(await t.eval(`document.querySelector('#add-words').value`)));
  await t.type('#add-words', '');
  // ---------- automatic preparation (mocked) ----------
  await t.go('#/ai');
  t.check('Yapay zekâ bağlantısı ekranı: ücretsiz anahtar düğmesi + 2 ücretli seçenek', (await t.text('h1')) === 'Yapay zekâ bağlantısı' && await t.exists('#ai-howto') && (await t.eval(`document.querySelectorAll('#ai-paid .ai-option').length`)) === 2);
  await t.type('#ai-key', 'sk-ant-api03-abcdefghijklmnop'); await t.sleep(100);
  t.check('anahtar türü tanınıyor', /Claude/.test(await t.text('#ai-detected')));
  await t.type('#ai-key', '');
  // 2.1 stored a bare Gemini key: still understood
  await t.eval(`localStorage.setItem('lk2.aiKey','AIzaOLDKEY1234567890123456')`);
  t.check('eski (2.1) anahtar tanınıyor', await t.eval(`import('./js/ai.js').then(m=>m.provider()?.id==='gemini')`));
  await t.eval(`localStorage.removeItem('lk2.aiKey'); localStorage.setItem('lk2.ai', JSON.stringify({provider:'gemini', key:'AIzaTESTKEY12345678901234', models:['gemini-3.8-flash','gemini-3.5-flash-lite']}))`);
  await t.go('#/ekle'); await t.eval(mockAi('ok'));
  const simple = await t.eval(`[!!document.querySelector('#add-auto'), [...document.querySelectorAll('.step-no')].filter(e=>!e.closest('details:not([open])') && e.getBoundingClientRect().height>0).length]`);
  t.check('bağlıyken sade ekran: büyük Ekle, adım yok', simple[0] === true && simple[1] === 0, JSON.stringify(simple));
  await t.type('#add-words', WORDS.join('\n')); await t.sleep(200);
  t.check('“10 kelimeyi ekle”', /10 kelimeyi ekle/.test(await t.text('#add-auto') || ''));
  await t.click('#add-auto');
  const res = await t.waitFor(`document.querySelector('#add-result') ? document.querySelector('#add-result .job-title')?.textContent || 'ok' : null`, 8000);
  t.check('kartlar doğrudan eklendi (sonuç kutusu: “10 kart eklendi”)', res === '10 kart eklendi' && (await t.db('cards', 'en')).length === 10, String(res));
  const all = await t.eval('window.__ai'), calls = all.filter(c => !/\[check/.test(c));
  // 2.21: 5 words a request, two requests at once; both may meet the missing model first
  t.check('5’erli parçalar (aynı anda) + model yedeği', calls.filter(c => c.startsWith('gemini-3.5-flash-lite')).length === 2 && calls.length <= 4 && calls[0].startsWith('gemini-3.8-flash') && calls.slice(-1)[0].startsWith('gemini-3.5-flash-lite'), JSON.stringify(calls));
  // 2.22.3: each batch's Turkish is checked once more by Flash-Lite (thinking first); its fixes are saved
  const checks = all.filter(c => /\[check/.test(c)), fixedTr = (await t.db('cards', 'en')).filter(c => c.examples?.some(e => e.tr === 'Düzeltilmiş çeviri.')).length;
  t.check('çeviri denetimi: her parça bir kez, Flash-Lite, önce düşünerek; düzeltme kaydedildi', checks.length === 2 && checks.every(c => /^gemini-3\.5-flash-lite.*\[check high\]$/.test(c)) && fixedTr === 2, `${JSON.stringify(checks)} ${fixedTr}`);
  t.check('çalışan model öne alındı', (await t.eval(`JSON.parse(localStorage.getItem('lk2.ai')).models[0]`)) === 'gemini-3.5-flash-lite');
  t.check('kutu boşaldı, son eklenenler görünüyor', (await t.eval(`document.querySelector('#add-words').value`)) === '' && /Son eklenenler/.test(await t.text('#add-recent') || ''));
  await t.shot('ekle_bagli');
  await t.click('#add-result-close');
  // undo
  await t.type('#add-words', 'kettle\nanchor\nribbon\ncandle'); await t.sleep(150); await t.click('#add-auto');
  await t.waitFor(`document.querySelector('#add-undo') ? 1 : null`, 8000);
  t.check('4 kart eklendi', (await t.db('cards', 'en')).length === 14);
  await t.click('#add-undo'); await t.sleep(500);
  t.check('“Geri al” ekleneni siler', (await t.db('cards', 'en')).length === 10);
  // "show before saving" option
  await t.eval(`localStorage.setItem('lk2.aiReview','1')`); await t.go('#/kelimeler'); await t.go('#/ekle'); await t.eval(mockAi('ok'));
  await t.type('#add-words', 'kettle'); await t.sleep(150); await t.click('#add-auto');
  const pv = await t.waitFor(`document.querySelector('#pv-save')?.textContent`, 8000);
  t.check('“Eklemeden önce göster” açıkken önizleme', pv === '1 kartı kaydet' && (await t.db('cards', 'en')).length === 10, pv);
  await t.click('#pv-cancel'); await t.eval(`localStorage.removeItem('lk2.aiReview')`); await t.type('#add-words', '');
  // quota error is explained, nothing saved
  await t.go('#/ekle'); await t.eval(mockAi('quota'));
  await t.type('#add-words', 'kettle'); await t.sleep(200); await t.click('#add-auto');
  const waiting = await t.waitFor(`/yoğun; [0-9]+ sn sonra yeniden deniyor/.test(document.querySelector('#add-job-sub')?.textContent || '') ? 1 : null`, 6000);
  t.check('dakikalık sınırda bekleyip yeniden dener (ekranda yazar)', !!waiting);
  await t.click('#add-job-stop'); await t.sleep(400);
  t.check('“Durdur” ile vazgeçilir, hiçbir şey eklenmez (kutuda “Durduruldu”)', /Durduruldu/.test(await t.text('#add-job') || '') && !(await t.db('cards', 'en')).some(c => c.word === 'kettle'), await t.text('#add-job'));
  await t.click('#add-result-close');
  await t.go('#/kartlar', 300); await t.go('#/ekle'); await t.eval(mockAi('quota-day'));
  await t.type('#add-words', 'kettle'); await t.sleep(200); await t.click('#add-auto');
  const quota = await t.waitFor(`/bugünkü ücretsiz sınırı doldu/.test(document.querySelector('#add-result-quota')?.textContent || '') ? 1 : null`, 6000);
  t.check('günlük sınır dolunca hemen anlaşılır mesaj', !!quota);
  await t.click('#add-result-close');
  await t.type('#add-words', '');
  // ---------- Bugün (with cards) ----------
  await t.go('#/kartlar', 800);
  t.check('Bugün: hedef halkası ve çalış düğmesi', await t.exists('#home-goal') && await t.exists('#home-study'));
  t.check('Bugün: “Bugünkü çalışma”, sırada 10 yeni kart', (await t.text('#home-title')) === 'Bugünkü çalışma' && /Sırada 10 yeni kart/.test(await t.text('#home-sub') || '') && /Yeni kartlara bak/.test(await t.text('#home-study') || ''), await t.text('#home-sub'));
  await t.shot('bugun_dolu');
  // ---------- quiz types ----------
  await t.go('#/quiz');
  t.check('Quiz: tür seçimi (İngilizcede artikel yok)', (await t.eval(`[...document.querySelectorAll('#quiz-types input')].map(i=>i.value).join(',')`)).split(',').includes('cloze') && !(await t.eval(`!!document.querySelector('#quiz-types input[value=article]')`)));
  await t.go('#/quiz-oyna?pool=all&n=5&types=type', 800);
  let typedOk = 0;
  for (let i = 0; i < 5; i++) {
    const tr = await t.text('#quiz-prompt'); const word = tr.replace(/ tr$/, '');
    await t.type('#quiz-input', i === 0 ? word.toUpperCase() + ' ' : i === 1 ? word.slice(0, -1) : word); await t.click('#quiz-check'); await t.sleep(200);
    if (/Doğru/.test(await t.text('#quiz-feedback'))) typedOk++;
    await t.click('#quiz-next'); await t.sleep(250);
  }
  t.check('yazarak: büyük harf/boşluk ve küçük yazım hatası kabul', typedOk === 5, `${typedOk}/5`);
  await t.waitFor(`/kaydedildi/.test(document.querySelector('#quiz-save')?.textContent||'')`, 3000);
  const qz = await t.db('quizzes', 'en');
  t.check('yazarak quiz bir kez kaydedildi', qz.length === 1 && qz[0].types === 'type' && qz[0].correct === 5);
  await t.go('#/quiz-oyna?pool=all&n=5&types=cloze', 800);
  t.check('boşluk doldurma: örnek cümle ve 4 seçenek', await t.exists('.cloze .blank') && (await t.eval(`document.querySelectorAll('#quiz-options .option').length`)) === 4);
  await t.click('#quiz-options .option'); await t.sleep(200);
  t.check('boşluk cevaptan sonra doluyor', (await t.text('.cloze .blank')).length > 2);
  await t.shot('quiz_bosluk');
  await t.go('#/quiz-oyna?pool=all&n=3&types=listen', 800);
  t.check('dinleyerek: ses düğmesi + seçenekler', await t.exists('#quiz-listen') && (await t.eval(`document.querySelectorAll('#quiz-options .option').length`)) >= 3);
  await t.click('#quiz-close'); await t.sleep(300); await t.click('.sheet .btn.danger, .sheet .btn.primary'); await t.sleep(300);
  // ---------- story create ----------
  await t.go('#/hikayeler', 600); await t.click('#stories-new'); await t.sleep(700); // from the library, as a person does (2.22: × returns there)
  t.check('hikâye: kelimeler için üç yol', (await t.eval(`[...document.querySelectorAll('#story-mode button')].map(b=>b.textContent).join('|')`)) === 'Kartlarımdan|Kendim yazayım|Kelimesiz');
  // 2.22.4: word count with − / +; "Başka kelimeler" stays in place while the words change
  const chips = () => t.eval(`document.querySelectorAll('#story-words .wchip').length`);
  const moreTop = () => t.eval(`Math.round(document.querySelector('#story-more').getBoundingClientRect().top + scrollY)`);
  const n0 = await chips(), top0 = await moreTop();
  await t.click('#story-count-minus'); await t.click('#story-count-minus');
  t.check('“−” iki kelime çıkardı (sayı ve kelimeler)', (await chips()) === n0 - 2 && (await t.text('#story-count-value')) === String(n0 - 2), `${n0} -> ${await chips()}`);
  const top1 = await moreTop();
  await t.click('#story-count-plus'); await t.click('#story-count-plus');
  t.check('“+” geri ekledi', (await chips()) === n0 && (await t.text('#story-count-value')) === String(n0), String(await chips()));
  t.check('“Başka kelimeler” düğmesi yerinden oynamıyor', top0 === top1 && top1 === await moreTop(), `${top0} ${top1}`);
  // words I type myself (no card needed); typing does not redraw the form, so the keyboard stays open
  await t.click('#story-mode button:nth-child(2)');
  await t.type('#story-typed', 'lighthouse, take off\nbrave, take off'); await t.sleep(200);
  const typedPrompt = await t.storyPrompt();
  t.check('“Kendim yazayım”: yazdığım kelimeler talimatta, tekrar tek sayılır', /take off/.test(typedPrompt) && /lighthouse/.test(typedPrompt) && /3 kelime/.test(await t.text('#story-typed-count') || '') && !(await t.exists('#story-words')), await t.text('#story-typed-count'));
  t.check('yazarken kutu yerinde (odak kaybolmadı)', await t.eval(`document.activeElement?.id === 'story-typed'`));
  await t.eval(`document.activeElement.blur(); scrollTo(0, 0); 1`); await t.shot('hikaye_kendim_yaz');
  await t.pick('#story-level', 'B1');
  // several genres at once
  await t.click('#story-genre'); await t.sleep(250);
  await t.click('.sheet .fchip[data-value="Polisiye"]'); await t.click('.sheet .fchip[data-value="Gizem"]');
  await t.click('.sheet .fchip[data-value="Korku"]'); await t.click('.sheet .fchip[data-value="Fantastik"]');
  t.check('en fazla 3 tür birlikte', (await t.eval(`document.querySelectorAll('.sheet .fchip.on').length`)) === 3 && !(await t.exists('.sheet .fchip.on[data-value="Fantastik"]')));
  await t.click('.sheet .fchip[data-value="Korku"]'); await t.shot('hikaye_tur_secimi');
  t.check('tür sayfası: “Polisiye + Gizem” birleşir', /Polisiye \+ Gizem/.test(await t.text('#story-genre-note') || ''), await t.text('#story-genre-note'));
  await t.click('#story-genre-done'); await t.sleep(250);
  t.check('satırda iki tür', (await t.text('#story-genre .opt-value')) === 'Polisiye + Gizem', await t.text('#story-genre .opt-value'));
  t.check('yazılan kelimeler mod değişmeden kaldı', (await t.eval(`document.querySelector('#story-typed')?.value`)) === 'lighthouse, take off\nbrave, take off');
  await t.click('#story-mode button:nth-child(1)'); await t.eval(mockAi('ok'));
  t.check('anahtar varken “Hikâyeyi yaz”', await t.exists('#story-auto'));
  await t.click('#story-auto');
  const opened = await t.waitFor(`/^#\\/oku\\//.test(location.hash) ? 1 : null`, 8000); await t.sleep(1500);
  t.check('hikâye doğrudan kaydedildi ve okuyucu açıldı', !!opened);
  const sp = await t.eval(`(window.__prompts || []).filter(p => /hikâye yaz/.test(p)).pop() || ''`);
  t.check('seviye, tür ve uzunluk (kelime sayısı) talimatta', /B1 seviyesinde/.test(sp) && /Tür: Polisiye \+ Gizem \(bu türleri tek bir hikâyede/.test(sp) && /Her bölüm TAM \d+ paragraf/.test(sp));
  // reader: tap a word without a card -> "Kartını yap" adds it at once
  const quiet = await t.eval(`(()=>{const w=[...document.querySelectorAll('.w')].find(x=>x.textContent==='quiet'); if(!w) return null; w.setAttribute('id','w-quiet'); return 1;})()`);
  if (quiet) { await t.holdEl('#w-quiet'); await t.sleep(400); }
  t.check('okuyucuda “Kartını yap”', await t.exists('#panel-make'));
  await t.eval(mockAi('ok')); await t.click('#panel-make');
  const made = await t.waitFor(`document.querySelector('#panel-card') ? 1 : null`, 6000);
  t.check('kelimeye dokununca kart doğrudan eklendi', !!made && (await t.db('cards', 'en')).some(c => c.word === 'quiet'));
  await t.shot('okuyucu_kart_yap');
  const books = (await t.db('books', 'en')).filter(b => b.title === 'The Mock Story');
  t.check('kitapla kelime kimlikleri saklandı', books.length === 1 && books[0].wordIds.length === 10);
  await t.click('#reader-close'); await t.sleep(700);
  const row = `.book-row[data-id="${books[0].id}"] .icon-btn`;
  await t.click(row); await t.sleep(300);
  t.check('kitaplıkta “Kelimeleriyle Quiz”', /Kelimeleriyle Quiz \(1[01]\)/.test(await t.text('.sheet') || ''));
  await t.click('.sheet-close');
  // ---------- quick add from search ----------
  await t.go('#/kelimeler'); await t.type('#words-search', 'serendipity'); await t.sleep(250);
  t.check('aramada yoksa ekleme kısayolu', await t.exists('#words-quick-add'));
  await t.click('#words-quick-add a'); await t.sleep(500);
  t.check('kısayol kelimeyi ekleme kutusuna koyar', /serendipity/.test(await t.eval(`document.querySelector('#add-words').value`)));
  await t.type('#add-words', '');
  await t.type('#words-search', '');
  // ---------- language colour + German article quiz ----------
  await t.go('#/kartlar'); await t.setLang('de'); await t.sleep(700);
  t.check('Almancada renk değişti', (await t.eval(`document.documentElement.dataset.lang`)) === 'de' && (await t.eval(`getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()`)) === '#0f766e');
  await t.go('#/ekle'); await t.paste('#add-json', dePack([['Straße', 'die'], ['Tisch', 'der'], ['Buch', 'das'], ['Lampe', 'die'], ['auf jeden Fall', null]]));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(700);
  await t.go('#/quiz');
  t.check('Almanca Quiz’de artikel türü var', await t.eval(`!!document.querySelector('#quiz-types input[value=article]')`));
  await t.go('#/quiz-oyna?pool=all&n=4&types=article', 800);
  t.check('artikel sorusu: der/die/das', (await t.eval(`[...document.querySelectorAll('.art-options .option')].map(o=>o.textContent).join(',')`)) === 'der,die,das');
  const word = await t.text('#quiz-prompt'); const art = { Straße: 'die', Tisch: 'der', Buch: 'das', Lampe: 'die' }[word];
  await t.click(`.art-options .option[data-art="${art}"]`); await t.sleep(200);
  t.check('doğru artikel kabul', /Doğru/.test(await t.text('#quiz-feedback')), word + ' ' + art);
  await t.shot('quiz_artikel');
  await t.click('#quiz-close'); await t.sleep(300); await t.click('.sheet .btn.danger, .sheet .btn.primary'); await t.sleep(300);
  // ---------- dark mode ----------
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await t.go('#/kartlar', 700);
  t.check('koyu tema', (await t.eval(`getComputedStyle(document.body).backgroundColor`)) === 'rgb(14, 17, 27)');
  t.check('koyu temada yatay taşma yok', !(await t.overflowX()));
  await t.shot('koyu_bugun');
  await t.go('#/quiz'); await t.shot('koyu_quiz_ayar');
  await t.go('#/kartlar', 500); await t.setLang('en'); await t.sleep(600);
  await t.go('#/hikayeler', 900); await t.click('.book-row .book-cover'); await t.sleep(1500); await t.shot('koyu_okuyucu');
  t.check('koyu temada okuyucu koyu', (await t.eval(`getComputedStyle(document.getElementById('reader')).backgroundColor`)) === 'rgb(21, 23, 31)');
  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  // ---------- Claude connection (Anthropic API mocked in the page) ----------
  await t.eval(`localStorage.removeItem('lk2.ai')`);
  await t.go('#/kartlar'); await t.setLang('en'); await t.sleep(500);
  await t.go('#/ai', 700);
  await t.eval(`(()=>{ window.__claude = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
    window.fetch = async (url, opts = {}) => {
      const u = String(url); if (!u.startsWith('https://api.anthropic.com/')) return real(url, opts);
      window.__claude.push({ u, h: opts.headers, b: opts.body ? JSON.parse(opts.body) : null });
      const json = o => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
      if (u.includes('/v1/models')) return json({ data: [{ id: 'claude-opus-5-5' }, { id: 'claude-haiku-5-5' }, { id: 'claude-sonnet-5-5' }] });
      const words = [...JSON.parse(opts.body).messages[0].content.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
      const pack = { format: 'linguakart-v1', language: 'en', cards: words.map(w => ({ word: w, pos: 'noun', level: 'B1', frequency: 2, meanings: [{ en: 'm ' + w, tr: w + ' tr', frequency: 2 }], examples: ['A1','A2','A2+','B1','B2'].map(l => ({ level: l, en: 'A ' + w + ' here (' + l + ').', tr: 'x' })) })) };
      return json({ content: [{ type: 'text', text: JSON.stringify(pack) }], stop_reason: 'end_turn', usage: { input_tokens: 900, output_tokens: 3000 } });
    }; })()`);
  await t.type('#ai-key', 'sk-ant-api03-TESTKEY-abcdefghij'); await t.click('#ai-save'); await t.sleep(900);
  t.check('Claude bağlandı, en ucuz model seçildi', /Claude/.test(await t.text('#ai-connected') || '') && (await t.eval(`JSON.parse(localStorage.getItem('lk2.ai')).models[0]`)) === 'claude-haiku-5-5');
  await t.go('#/ekle'); await t.type('#add-words', 'harbourmaster'); await t.sleep(150); await t.click('#add-auto');
  await t.waitFor(`(window.__claude||[]).some(c=>c.u.endsWith('/v1/messages')) ? 1 : null`, 6000); await t.sleep(500);
  const req = await t.eval(`window.__claude.find(c=>c.u.endsWith('/v1/messages'))`);
  t.check('Claude isteği: tarayıcı başlığı, Haiku, kartlar için orta çaba (2.21)', req && req.h['anthropic-dangerous-direct-browser-access'] === 'true' && req.h['anthropic-version'] && req.b.model === 'claude-haiku-5-5' && req.b.output_config?.effort === 'medium' && !('temperature' in req.b));
  t.check('Claude ile kart doğrudan eklendi', (await t.db('cards', 'en')).some(c => c.word === 'harbourmaster'));
  await t.go('#/ai', 600);
  t.check('bu ayın tahmini maliyeti gösteriliyor', /1 istek · tahmini maliyet bir sentten az/.test(await t.text('#ai-usage') || ''), await t.text('#ai-usage'));
  await t.shot('ai_bagli');
  return t.done();

}
