// 2.20: long lists — up to 500 words on Ekle, saved round by round, "Listeye de ekle" (also for words that already
// had a card), words that waited for the daily limit go into their list later; story words from a list (smart choice,
// "Başka kelimeler", "Listeden seç", at most 25); reflexive verbs come as "sich …" and an old card is fixed on renewal.
import { start } from './harness.mjs';

// Gemini answers in the page: one card per listed word; reflexive verbs come back with "sich"; after
// window.__quotaAfter requests every model says "daily limit"
const mock = `(() => {
  localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYexample12345678901234567', models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'] }));
  window.__calls = 0; window.__quotaAfter = 1e9; const real = window.__realFetch || (window.__realFetch = window.fetch);
  const REFL = { 'verabreden': 'sich verabreden', 'beeilen': 'sich beeilen' };
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generateContent')) return real(url, opts);
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    if (/Türkçe çevirileri denetle/.test(String(opts.body || ''))) return json({ candidates: [{ content: { parts: [{ text: '{"fixes":[]}' }] }, finishReason: 'STOP' }] }); // 2.22.3: translation check
    window.__calls++;
    if (window.__calls > window.__quotaAfter) return json({ error: { code: 429, message: 'Quota exceeded', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }, 429);
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text;
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    const cards = words.map(w => { const word = REFL[w] || w, refl = word.startsWith('sich ');
      return { word, asked: w, pos: refl ? 'Verb' : 'Nomen', level: 'A2', frequency: 3, meanings: [{ de: 'Bedeutung ' + word, tr: word + ' anlam, ikinci anlam', frequency: 4 }],
        examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: 'Satz mit ' + word + ' (' + l + ').', tr: 'Cümle (' + l + ').' })), ...(refl ? { grammar: { reflexive: true } } : {}) }; });
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards }) }] }, finishReason: 'STOP' }] });
  }; return 1; })()`;
const chipWords = `[...document.querySelectorAll('#story-words .wchip > span')].map(e => e.textContent)`;
const listCards = id => `import('./js/state.js').then(s => s.state.lists.find(l => l.id === '${id}').cardIds.map(c => s.state.byId.get(c)?.word))`;

export default async function () {
  const t = await start('lists220');
  await t.open('#/kartlar', { lang: 'de' });
  await t.eval(mock);
  await t.go('#/ekle', 700);
  // a word that already has a card
  await t.type('#add-words', 'Hafen'); await t.click('#add-auto');
  await t.waitFor(`/1 kart eklendi/.test(document.querySelector('#add-result')?.textContent || '') ? 1 : null`, 6000);
  await t.click('#add-result-close'); // 2.26: the result stays until ×
  t.check('bağlıyken “Listeye de ekle” seçimi var', await t.exists('#add-list'));

  // ---------- "+ Yeni liste…" ----------
  await t.eval(`(() => { const s = document.querySelector('#add-list'); s.value = '__new'; s.dispatchEvent(new Event('change')); return 1; })()`); await t.sleep(300);
  await t.type('#new-list-name', 'Dizi: Dark'); await t.click('#new-list-create'); await t.sleep(500);
  const list = (await t.db('lists', 'de'))[0];
  t.check('yeni liste oluşturuldu ve seçildi', list?.name === 'Dizi: Dark' && (await t.eval(`document.querySelector('#add-list').value`)) === list.id);

  // ---------- 45 words, rounds of 40, the daily limit after the first round ----------
  const words = ['verabreden', 'Hafen', ...Array.from({ length: 43 }, (_, i) => 'Wort' + (i + 1))];
  await t.type('#add-words', words.join('\n')); await t.sleep(200);
  t.check('45 kelime: 44 yeni, var olan listeye eklenecek', (await t.text('#add-auto')) === '44 kelimeyi ekle' && /1 tanesi zaten var, listeye eklenir/.test(await t.text('#add-info') || ''), `${await t.text('#add-auto')} | ${await t.text('#add-info')}`);
  t.check('uzun listede ilk kelimeler ve “+N”', (await t.eval(`document.querySelectorAll('#add-chips .wchip:not(.more)').length`)) === 45 || (await t.text('#add-chips-more')) !== null);
  await t.eval('window.__calls = 0; window.__quotaAfter = 8; 1'); // the first round (40 words) needs exactly 8 requests of 5
  await t.click('#add-auto');
  const queued = await t.waitFor(`/40 kart eklendi/.test(document.querySelector('#add-result')?.textContent || '') && /4 kelime bekliyor; yarın/.test(document.querySelector('#add-result-quota')?.textContent || '') ? 1 : null`, 20000);
  t.check('günlük sınır dolunca: hazır olanlar kaydedildi, kalan bekliyor (sonuçta yazar)', !!queued, await t.text('#add-job'));
  const cards = await t.db('cards', 'de');
  t.check('ilk 40 kelime + Hafen kaydedildi (tur tur kayıt)', cards.length === 41, String(cards.length));
  t.check('dönüşlü fiil “sich” ile geldi', cards.some(c => c.word === 'sich verabreden') && !cards.some(c => c.word === 'verabreden'));
  const inList = await t.eval(listCards(list.id));
  t.check('yeni kartlar ve zaten var olan kelime listede', inList.length === 41 && inList.includes('Hafen') && inList.includes('sich verabreden'), String(inList.length));
  const pending = await t.eval(`import('./js/state.js').then(s => s.state.pending.map(p => [p.word, p.source, p.listId]))`);
  t.check('kalan 4 kelime listesiyle bekliyor', pending.length === 4 && pending.every(([, src, l]) => src === 'quota' && l === list.id), JSON.stringify(pending));
  t.check('kutu boşaldı', (await t.eval(`document.querySelector('#add-words').value`)) === '');
  await t.click('#add-result-close');

  // ---------- the next day: the waiting words go into their list ----------
  await t.eval(`localStorage.removeItem('lk2.aiDayOut'); window.__quotaAfter = 1e9; import('./js/quickadd.js').then(q => q.maybeRetryPending({ force: true })).then(() => 1)`);
  const after = await t.eval(listCards(list.id));
  t.check('ertesi gün bekleyenler hazırlanıp aynı listeye girdi', after.length === 45 && (await t.eval(`import('./js/state.js').then(s => s.state.pending.length)`)) === 0, String(after.length));

  // ---------- story words from the list ----------
  await t.eval(`(async () => { const s = await import('./js/state.js'), ui = await import('./js/ui.js'); const today = ui.todayKey();
    await s.saveReviews(s.state.cards.filter(c => c.word === 'Wort30' || c.word === 'Wort31').map(c => ({ cardId: c.id, lang: 'de', interval: 3, due: today, count: 1, correct: 1, wrong: 0, last: new Date(Date.now() - 3 * 864e5).toISOString() }))); return 1; })()`);
  await t.go('#/hikaye-yeni', 900);
  await t.pick('#story-source', 'list:' + list.id); await t.sleep(300);
  const first = await t.eval(chipWords);
  t.check('akıllı seçim: orta hikâye 12 kelime, tekrar zamanı gelenler önce', first.length === 12 && first.includes('Wort30') && first.includes('Wort31'), JSON.stringify(first));
  t.check('kaynak satırında listenin tamamı', /Liste: Dizi: Dark · 45/.test(await t.text('#story-source') || '') && /Akıllı seçim/.test(await t.text('#story-pick-hint') || ''));
  await t.click('#story-more'); await t.sleep(300);
  const second = await t.eval(chipWords);
  t.check('“Başka kelimeler”: 12 yeni kelime', second.length === 12 && !second.some(w => first.includes(w)), JSON.stringify(second));
  await t.shot('hikaye_listeden');
  await t.click('#story-pick'); await t.sleep(300);
  t.check('“Listeden seç”: listenin 45 kelimesi', (await t.eval(`document.querySelectorAll('#story-pick-list .check').length`)) === 45);
  await t.click('#story-pick-clear');
  await t.type('#story-pick-search', 'Wort4'); await t.sleep(200);
  t.check('arama süzer', (await t.eval(`document.querySelectorAll('#story-pick-list .check').length`)) === 5); // Wort4, Wort40–43
  await t.type('#story-pick-search', ''); await t.sleep(200);
  await t.eval(`[...document.querySelectorAll('#story-pick-list .check')].filter(l => ['Wort5', 'Wort6', 'sich verabreden'].includes(l.querySelector('span').textContent)).forEach(l => l.querySelector('input').click()); 1`);
  await t.click('#story-pick-done'); await t.sleep(300);
  const mine = await t.eval(chipWords);
  t.check('seçtiğim 3 kelime hikâyede', mine.length === 3 && ['Wort5', 'Wort6', 'sich verabreden'].every(w => mine.includes(w)) && /Senin seçtiğin 3 kelime/.test(await t.text('#story-pick-hint') || ''), JSON.stringify(mine));
  t.check('hikâye talimatında seçtiğim kelimeler', /sich verabreden/.test(await t.storyPrompt() || ''));
  await t.click('#story-pick'); await t.sleep(300); await t.click('#story-pick-clear');
  await t.eval(`[...document.querySelectorAll('#story-pick-list .check input')].slice(0, 26).forEach(i => i.click()); 1`);
  t.check('en fazla 25 kelime seçilir', (await t.text('#story-pick-count')) === '25 seçili');
  await t.click('.sheet-close'); await t.sleep(300);

  // ---------- an old card "beeilen" becomes "sich beeilen" on renewal (same card) ----------
  await t.go('#/ekle', 600);
  await t.paste('#add-json', JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards: [{ word: 'beeilen', pos: 'Verb', level: 'A2', frequency: 3,
    meanings: [{ de: 'schnell machen', tr: 'acele etmek' }], examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: 'Ich muss beeilen (' + l + ').', tr: 'Acele etmeliyim.' })) }] }));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(600);
  const old = (await t.db('cards', 'de')).find(c => c.word === 'beeilen');
  await t.eval(`localStorage.removeItem('lk2.aiDayOut'); localStorage.removeItem('lk2.noRenew'); import('./js/quickadd.js').then(q => q.renewOldCards({ gap: 10 })).then(() => { localStorage.setItem('lk2.noRenew', '1'); return 1; })`);
  const fixed = (await t.db('cards', 'de')).find(c => c.id === old?.id);
  t.check('yenilemede aynı kart “sich beeilen” oldu (kimlik aynı)', !!old && fixed?.word === 'sich beeilen' && fixed.gen === await t.eval("import('./js/prompts.js').then(m => m.CARD_RULES_VERSION)") && fixed.createdAt === old.createdAt, `${fixed?.word} ${fixed?.gen}`);

  // ---------- 2.22.5 / 2.23: adding words in a list — ⋯ › "Kartlarımdan ekle" (my cards) and "Yeni kelime ekle" (type) ----------
  const toastText = () => t.text('#toasts');
  const enter = `document.querySelector('#list-add-go').click(); 1`; // 2.26: a box for several lines; Enter is a new line, "Ekle" adds
  const openNew = async () => { await t.click('#list-menu'); await t.menuItem('/Yeni kelime ekle/'); await t.sleep(250); };
  const typeNew = async text => { await openNew(); await t.type('#list-add-input', text); await t.eval(enter); await t.sleep(150); };
  await t.eval(`(() => { const f = window.fetch; window.__slow = 0; window.fetch = async (u, o) => { if (String(u).includes('generateContent') && window.__slow) await new Promise((ok, no) => { const w = setTimeout(ok, window.__slow); o?.signal?.addEventListener('abort', () => { clearTimeout(w); no(new DOMException('Aborted', 'AbortError')); }); }); return f(u, o); }; return 1; })()`); // like a real request, a slow answer stops at once on "Durdur"
  const reise = await t.eval(`import('./js/state.js').then(s => s.createList('Reise')).then(l => l.id)`);
  await t.go('#/liste/' + reise, 800);
  t.check('boş liste: “Kartlarımdan ekle” ve “Yeni kelime ekle”, ekranda yazı kutusu yok', await t.exists('#list-empty-pick') && await t.exists('#list-empty-new') && !(await t.exists('#list-add-input')));
  let calls = await t.eval('window.__calls');
  // my cards: search, tick, "1 kelimeyi ekle" (no AI)
  await t.click('#list-empty-pick'); await t.sleep(300);
  const pickRows = await t.eval(`document.querySelectorAll('#list-pick-list .check').length`), allCards = await t.eval(`import('./js/state.js').then(s => s.state.cards.length)`);
  t.check('“Kartlarımdan ekle”: listede olmayan bütün kartlar', pickRows === allCards && pickRows > 3, `${pickRows}/${allCards}`);
  await t.type('#list-pick-search', 'Hafen'); await t.sleep(150);
  await t.eval(`document.querySelector('#list-pick-list .check input').click(); 1`);
  t.check('arama ve işaretleme: düğme “1 kelimeyi ekle”', (await t.eval(`document.querySelectorAll('#list-pick-list .check').length`)) === 1 && (await t.text('#list-pick-add')) === '1 kelimeyi ekle');
  await t.click('#list-pick-add'); await t.sleep(1100); // 2.29: the button shows ✓ first, then the sheet closes
  t.check('kartı olan kelime listeye girdi (yapay zekâ yok)', /Hafen” listeye eklendi/.test(await toastText() || '') && (await t.eval(listCards(reise))).join() === 'Hafen' && (await t.eval('window.__calls')) === calls, await toastText());
  // a word without a card in the search: "… için kart yap ve ekle"
  await t.click('#list-menu'); await t.menuItem('/Kartlarımdan ekle/'); await t.sleep(250);
  await t.type('#list-pick-search', 'Hafen'); await t.sleep(150);
  t.check('listede olan kelime: “zaten bu listede”', /zaten bu listede/.test(await t.text('#list-pick-none') || ''));
  await t.type('#list-pick-search', 'Rucksack'); await t.sleep(150);
  t.check('kartı olmayan kelime: “kart yap ve ekle” düğmesi', /Rucksack” için kart yap ve ekle/.test(await t.text('#list-pick-new') || ''));
  await t.eval(`document.querySelector('.sheet-close').click(); 1`); await t.sleep(250);
  // typing: a change in the lists while the box is open keeps the focus and the text (the keyboard stays)
  await openNew();
  t.check('“Yeni kelime ekle”: kutu odakta kalır (pencerenin × düğmesine kaymaz; iPhone klavyesi açık kalır)', (await t.eval(`document.activeElement?.id`)) === 'list-add-input', await t.eval(`document.activeElement?.id || document.activeElement?.className`));
  await t.type('#list-add-input', 'Bahnhofsuhr, Fahrziel');
  await t.eval(`import('./js/state.js').then(s => s.saveList({ ...s.state.lists.find(l => l.id === '${list.id}') })).then(() => 1)`); await t.sleep(200);
  t.check('liste değişince yazılan kutu yerinde (odak ve yazı)', (await t.eval(`document.activeElement?.id === 'list-add-input' && document.activeElement.value === 'Bahnhofsuhr, Fahrziel'`)) === true);
  await t.eval(enter);
  const added = await t.waitFor(`/2 kart eklendi/.test(document.querySelector('#jobbar')?.textContent || '') ? 1 : null`, 8000);
  await t.waitFor(`document.querySelector('.sheet') ? null : 1`, 2000); // 2.29: the box closes after its short check mark
  t.check('yeni kelimelerin kartı hazırlandı ve listeye girdi (“Ekle” ile, kutu kapandı; çubukta sonuç)', !!added && (await t.eval(listCards(reise))).join() === 'Hafen,Bahnhofsuhr,Fahrziel' && (await t.eval('window.__calls')) === calls + 1 && !(await t.exists('.sheet')), await t.text('#jobbar'));
  await t.click('#jobbar-close');
  t.check('liste ekranı: 3 satır, “3 kart · 3 son eklenen”, Kart çalış / Quiz / Hikâye yaz', (await t.eval(`document.querySelectorAll('#list-words .word-row').length`)) === 3 && (await t.text('.screen-head .sub')) === '3 kart · 3 son eklenen'
    && await t.exists('#list-study') && await t.exists('#list-quiz') && await t.exists('#list-story') && !(await t.exists('#list-words .icon-btn')), await t.text('.screen-head .sub'));
  t.check('üç düğme tek satırda, iki satıra kaymıyor', await t.eval(`(() => { const r = ['#list-study', '#list-quiz', '#list-story'].map(s => document.querySelector(s).getBoundingClientRect()); return r.every(x => Math.abs(x.top - r[0].top) < 2 && x.height < 90); })()`));
  // 2.22.6: the words of a list in alphabetical order (added: Hafen, Bahnhofsuhr, Fahrziel); a dot only on words of the last 3 days
  const rowWords = `[...document.querySelectorAll('#list-words .wr-word')].map(e => e.textContent)`;
  t.check('listedeki kelimeler alfabetik', (await t.eval(rowWords)).join() === 'Bahnhofsuhr,Fahrziel,der Hafen', JSON.stringify(await t.eval(rowWords)));
  await t.eval(`import('./js/state.js').then(async s => { const c = s.state.cards.find(x => x.word === 'Hafen'); c.createdAt = Date.now() - 10 * 864e5; await s.saveList({ ...s.state.lists.find(l => l.id === '${reise}') }); return 1; })`); await t.sleep(200);
  const dots = await t.eval(`[...document.querySelectorAll('#list-words .wr-word')].map(e => e.textContent + ':' + !!e.querySelector('.new-dot'))`);
  t.check('yalnız son 3 günde eklenenlerde küçük işaret', dots.join() === 'Bahnhofsuhr:true,Fahrziel:true,der Hafen:false' && (await t.text('.screen-head .sub')) === '3 kart · 2 son eklenen', dots.join() + ' | ' + await t.text('.screen-head .sub'));
  await t.shot('liste_kelime_ekle');
  // A made-up test noun keeps the first card out of the offline archive.
  await t.eval('window.__slow = 1500; 1');
  await typeNew('Testreiseproviant'); await typeNew('Schiene');
  t.check('hazırlanırken: sekmelerin üstündeki çubukta ilerleme (ikisi tek işte)', /Kartlar hazırlanıyor · \d \/ 2/.test(await t.text('#jobbar') || ''), await t.text('#jobbar'));
  await t.shot('liste_kelime_hazirlaniyor');
  const both = await t.waitFor(`import('./js/state.js').then(s => { const l = s.state.lists.find(x => x.id === '${reise}'); return l.cardIds.length === 5 ? 1 : null; })`, 12000);
  t.check('sıradaki kelime de eklendi', !!both && (await t.eval(listCards(reise))).slice(3).join() === 'Testreiseproviant,Schiene', JSON.stringify(await t.eval(listCards(reise))));
  await t.waitFor(`/2 kart eklendi/.test(document.querySelector('#jobbar')?.textContent || '') ? 1 : null`, 4000);
  await t.click('#jobbar-close');
  // "Durdur": the word waits in the "Yeni kelime ekle" box
  await t.eval('window.__slow = 4000; 1');
  await typeNew('Nachtzug'); await t.sleep(150);
  await t.click('#jobbar-open'); await t.sleep(500); await t.click('#add-job-stop'); await t.sleep(400);
  const stopped = await t.text('#add-job');
  const zug = await t.eval(`import('./js/state.js').then(s => s.state.pending.filter(p => p.word === 'Nachtzug').map(p => p.listId))`);
  t.check('“Durdur” (Ekle’de): “Durduruldu”, kelime bu listeyle bekler', /Durduruldu/.test(stopped || '') && zug.length === 1 && zug[0] === reise, stopped + ' ' + JSON.stringify(zug));
  await t.click('#add-result-close'); await t.go('#/liste/' + reise, 600);
  await t.eval('window.__slow = 0; 1');
  // the daily limit: the word waits with this list
  await t.eval('window.__quotaAfter = window.__calls; 1');
  await typeNew('Testfahrkarte');
  const waited = await t.waitFor(`import('./js/state.js').then(s => s.state.pending.some(p => p.word === 'Testfahrkarte' && p.source === 'quota') ? 1 : null)`, 8000);
  const p2 = await t.eval(`import('./js/state.js').then(s => s.state.pending.filter(p => p.word === 'Testfahrkarte').map(p => p.listId))`);
  t.check('günlük sınırda kelime bu listeyle bekliyor', !!waited && p2.length === 1 && p2[0] === reise, JSON.stringify(p2));
  await t.eval(`window.__quotaAfter = 1e9; localStorage.removeItem('lk2.aiDayOut'); 1`);
  await t.click('#jobbar-close');
  // "Eklemeden önce göster": the same preview, already set to this list; saving stays on the list
  await t.eval(`localStorage.setItem('lk2.aiReview', '1'); 1`);
  await typeNew('Handgepäck');
  await t.waitFor(`document.querySelector('#pv-save') ? 1 : null`, 8000);
  t.check('önizlemede bu liste seçili', (await t.eval(`document.querySelector('#pv-list').value`)) === reise);
  await t.click('#pv-save'); await t.sleep(500);
  t.check('önizleme: kart listede ve ekran değişmedi', (await t.eval(listCards(reise))).includes('Handgepäck') && (await t.eval('location.hash')) === '#/liste/' + reise, await t.eval('location.hash'));
  await t.eval(`localStorage.removeItem('lk2.aiReview'); 1`);
  // without a connection: the key guide opens; back with the AI connected, the word goes in by itself (2.23: no second tap)
  const aiCfg = await t.eval(`localStorage.getItem('lk2.ai')`);
  await t.eval(`localStorage.removeItem('lk2.ai'); 1`);
  // Use a word outside the offline archive so this still exercises the missing-key flow.
  const pendingWord = await t.eval(`Promise.all([import('./js/archive.js'), import('./js/state.js')]).then(([a, s]) =>
    ['Gleiswechsel', 'Fahrplanauskunft', 'Fahrkartenkontrolle'].find(w =>
      !a.archiveEntry('de', w) && !s.state.cards.some(c => c.word === w)))`);
  if (!pendingWord) throw new Error('No unarchived word for the missing-key test');
  await typeNew(pendingWord); await t.sleep(600);
  t.check('bağlantı yokken anahtar rehberi açılır', /^#\/anahtar/.test(await t.eval('location.hash')), await t.eval('location.hash'));
  await t.eval(`localStorage.setItem('lk2.ai', ${JSON.stringify(aiCfg)}); 1`);
  await t.go('#/liste/' + reise, 700);
  const auto = await t.waitFor(`import('./js/state.js').then(s => s.state.lists.find(l => l.id === '${reise}').cardIds.some(id => s.state.byId.get(id)?.word === ${JSON.stringify(pendingWord)}) ? 1 : null)`, 8000);
  t.check('bağlanıp dönünce bekleyen kelime kendiliğinden eklenir', !!auto);

  // ---------- 2.23: choose words (⋯ › "Kelimeleri çıkar veya sil" or a long press): remove, move, delete ----------
  const rowOf = w => `[...document.querySelectorAll('#list-words .word-row')].find(r => [...r.querySelector('.wr-word').childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('') === '${w}')`; // 2.28: the article is its own colored span
  await t.click('#list-menu'); await t.menuItem('/Kelimeleri seç/'); await t.sleep(300);
  t.check('seçim: alt çubukta Kopyala, Taşı, Çıkar, Sil; ⋯ yerine “Vazgeç”', await t.exists('#list-sel-copy') && await t.exists('#list-sel-move') && await t.exists('#list-sel-remove') && await t.exists('#list-sel-delete') && await t.exists('#list-sel-done') && !(await t.exists('#list-menu')));
  await t.eval(`${rowOf('Testreiseproviant')}.click(); ${rowOf('Schiene')}.click(); 1`); await t.sleep(200);
  t.check('dokununca seçilir, kart açılmaz', (await t.eval('location.hash')) === '#/liste/' + reise && /2 kart seçili/.test(await t.text('#list-sel-bar .sel-count') || ''));
  await t.shot('liste_secim');
  await t.click('#list-sel-remove'); await t.sleep(500);
  const after1 = await t.eval(listCards(reise)), stillCards = await t.eval(`import('./js/state.js').then(s => ['Testreiseproviant', 'Schiene'].every(w => s.state.cards.some(c => c.word === w)))`);
  t.check('“Listeden çıkar”: listeden çıktı, kartlar Kelimeler’de duruyor', !after1.includes('Testreiseproviant') && !after1.includes('Schiene') && stillCards && !(await t.exists('#list-sel-bar:not([hidden])')), JSON.stringify(after1));
  // a long press starts the choosing with that word; "Başka listeye" moves it
  await t.eval(`${rowOf('Handgepäck')}.id = 'row-gepaeck'; 1`);
  await t.holdEl('#row-gepaeck', 700); await t.sleep(200);
  t.check('basılı tutunca seçim başlar', /1 kart seçili/.test(await t.text('#list-sel-bar .sel-count') || ''));
  await t.click('#list-sel-move'); await t.sleep(300);
  await t.click(`#list-targets .list-row[data-target="${list.id}"]`); await t.sleep(500);
  const moved = await t.eval(`import('./js/state.js').then(s => [s.state.lists.find(l => l.id === '${reise}'), s.state.lists.find(l => l.id === '${list.id}')].map(l => l.cardIds.some(id => s.state.byId.get(id)?.word === 'Handgepäck')))`);
  t.check('“Taşı”: kelime öbür listeye taşındı', moved.join() === 'false,true', moved.join());
  // "Sil": the card itself, after asking
  await t.click('#list-menu'); await t.menuItem('/Kelimeleri seç/'); await t.sleep(300);
  await t.eval(`${rowOf(pendingWord)}.click(); 1`); await t.click('#list-sel-delete'); await t.sleep(300);
  t.check('“Sil” önce sorar (kalıcı)', /kalıcı olarak silinsin/.test(await t.text('.sheet') || ''));
  await t.click('.sheet .btn.danger'); await t.sleep(600);
  t.check('kart silindi', !(await t.eval(`import('./js/state.js').then(s => s.state.cards.some(c => c.word === ${JSON.stringify(pendingWord)}))`)));
  // "Hikâye yaz": the story form with this list chosen; ‹ goes back to the list
  await t.click('#list-story'); await t.sleep(1000);
  t.check('“Hikâye yaz”: hikâye formu bu listeyle açılır', (await t.eval('location.hash')).startsWith('#/hikaye-yeni?liste=') && /Liste: Reise/.test(await t.text('#story-source') || '') && (await t.eval(chipWords)).length > 0, await t.text('#story-source'));
  await t.click('.screen-head .back'); await t.sleep(700);
  t.check('‹ listeye döner', (await t.eval('location.hash')) === '#/liste/' + reise, await t.eval('location.hash'));
  // the list's Quiz: about a fifth of the list (at least 5), its own number remembered; both buttons say the same
  await t.click('#list-quiz'); await t.sleep(700);
  const qk = await t.text('#quiz-quick');
  await t.click('.quiz-custom summary'); await t.click('#quiz-count-minus'); await t.sleep(150);
  t.check('Quiz: küçük listede hepsi sorulur; − ile iki “başla” düğmesi birlikte değişir', qk === '3 soruyla başla' && (await t.text('#quiz-quick')) === '2 soruyla başla' && (await t.text('#quiz-start')) === '2 soruyla başla', `${qk} | ${await t.text('#quiz-quick')} | ${await t.text('#quiz-start')}`);
  await t.go('#/kartlar', 500); await t.go('#/quiz?pool=list:' + reise, 700);
  t.check('Quiz: listenin soru sayısı hatırlanır', (await t.text('#quiz-quick')) === '2 soruyla başla', await t.text('#quiz-quick'));


  // 2.22.6: lists in alphabetical order everywhere (also after a new list and a new name)
  const arbeit = await t.eval(`import('./js/state.js').then(s => s.createList('Arbeit')).then(l => l.id)`);
  await t.go('#/listeler', 700);
  const names = `[...document.querySelectorAll('#lists-box .list-row strong')].map(e => e.textContent)`;
  t.check('listeler alfabetik (yeni liste yerine girer)', (await t.eval(names)).join() === 'Arbeit,Dizi: Dark,Reise', JSON.stringify(await t.eval(names)));
  await t.eval(`import('./js/state.js').then(s => s.saveList({ ...s.state.lists.find(l => l.id === '${arbeit}'), name: 'Zug fahren' })).then(() => 1)`); await t.sleep(300);
  t.check('adı değişen liste yeni yerine geçer', (await t.eval(names)).join() === 'Dizi: Dark,Reise,Zug fahren', JSON.stringify(await t.eval(names)));
  await t.go('#/kelimeler', 700); await t.eval("document.querySelector('#words-filters .fchip.on')?.click(); 1"); await t.sleep(200); // every word (an earlier save opened "Son eklenenler"; 2.23: a lit chip is tapped off)
  t.check('Kelimeler: son eklenenlerde işaret, sayı satırında açıklaması', (await t.eval(`[...document.querySelectorAll('#words-list .word-row')].filter(r => r.querySelector('.new-dot')).length`)) > 0
    && (await t.eval(`(() => { const r = [...document.querySelectorAll('#words-list .word-row')].find(r => r.querySelector('.wr-word').textContent === 'der Hafen'); return !!r && !r.querySelector('.new-dot'); })()`)) === true
    && / son eklenen$/.test(await t.text('#words-count') || ''), await t.text('#words-count'));
  await t.shot('kelimeler_yeni_isaret');
  // 2.23: three chips (no "Tümü", no "Yeni"), on one line even on a small iPhone; a lit chip tapped again shows every word
  const chips = await t.eval(`[...document.querySelectorAll('#words-filters .fchip')].map(b => b.textContent)`);
  t.check('filtreler: Tekrar zamanı, Sorulmamış, Öğrenilen', chips.join() === 'Tekrar zamanı,Sorulmamış,Öğrenilen', chips.join());
  await t.b.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true }); await t.sleep(400);
  t.check('375 px genişlikte filtreler sığıyor (kesik düğme yok)', await t.eval(`(() => { const f = document.querySelector('#words-filters'); return f.scrollWidth <= f.clientWidth; })()`));
  await t.b.send('Emulation.setDeviceMetricsOverride', { width: t.W, height: t.H, deviceScaleFactor: 2, mobile: true }); await t.sleep(300);
  const total = Number((await t.text('#words-count')).match(/^\d+/)[0]);
  await t.click('#words-filters .fchip[data-f="learned"]'); await t.sleep(200);
  const on = await t.text('#words-count');
  await t.click('#words-filters .fchip[data-f="learned"]'); await t.sleep(200);
  t.check('filtre açılır, aynı düğmeyle kapanır (bütün kelimeler)', /toplam/.test(on) && Number((await t.text('#words-count')).match(/^\d+/)[0]) === total && !(await t.exists('#words-filters .fchip.on')), on + ' | ' + await t.text('#words-count'));
  return t.done();
}
