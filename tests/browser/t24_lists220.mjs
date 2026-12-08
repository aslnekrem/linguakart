// 2.20: long lists — up to 500 words on Ekle, saved round by round, "Listeye de ekle" (also for words that already
// had a card), words that waited for the daily limit go into their list later; story words from a list (smart choice,
// "Başka kelimeler", "Listeden seç", at most 25); reflexive verbs come as "sich …" and an old card is fixed on renewal.
import { start } from './harness.mjs';

// Gemini answers in the page: one card per listed word; reflexive verbs come back with "sich"; after
// window.__quotaAfter requests every model says "daily limit"
const mock = `(() => {
  localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYexample12345678901234567', models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'] }));
  window.__calls = 0; window.__quotaAfter = 1e9; const real = window.__realFetch || (window.__realFetch = window.fetch);
  const REFL = { 'verspäten': 'sich verspäten', 'beeilen': 'sich beeilen' };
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
  await t.type('#add-words', 'Haus'); await t.click('#add-auto');
  await t.waitFor(`/Eklendi/.test(document.querySelector('#toasts')?.textContent || '') ? 1 : null`, 6000);
  t.check('bağlıyken “Listeye de ekle” seçimi var', await t.exists('#add-list'));

  // ---------- "+ Yeni liste…" ----------
  await t.eval(`(() => { const s = document.querySelector('#add-list'); s.value = '__new'; s.dispatchEvent(new Event('change')); return 1; })()`); await t.sleep(300);
  await t.type('#new-list-name', 'Dizi: Dark'); await t.click('#new-list-create'); await t.sleep(500);
  const list = (await t.db('lists', 'de'))[0];
  t.check('yeni liste oluşturuldu ve seçildi', list?.name === 'Dizi: Dark' && (await t.eval(`document.querySelector('#add-list').value`)) === list.id);

  // ---------- 45 words, rounds of 40, the daily limit after the first round ----------
  const words = ['verspäten', 'Haus', ...Array.from({ length: 43 }, (_, i) => 'Wort' + (i + 1))];
  await t.type('#add-words', words.join('\n')); await t.sleep(200);
  t.check('45 kelime: 44 yeni, var olan listeye eklenecek', (await t.text('#add-auto')) === '44 kelimeyi ekle' && /1 tanesi zaten var, listeye eklenir/.test(await t.text('#add-info') || ''), `${await t.text('#add-auto')} | ${await t.text('#add-info')}`);
  t.check('uzun listede ilk kelimeler ve “+N”', (await t.eval(`document.querySelectorAll('#add-chips .wchip:not(.more)').length`)) === 45 || (await t.text('#add-chips-more')) !== null);
  await t.eval('window.__calls = 0; window.__quotaAfter = 8; 1'); // the first round (40 words) needs exactly 8 requests of 5
  await t.click('#add-auto');
  const queued = await t.waitFor(`/40 kart eklendi\\. 4 kelime bekleme listesine alındı/.test(document.querySelector('#toasts')?.textContent || '') ? 1 : null`, 20000);
  t.check('günlük sınır dolunca: ilk tur kaydedildi, kalan bekliyor', !!queued, await t.text('#toasts'));
  const cards = await t.db('cards', 'de');
  t.check('ilk 40 kelime + Haus kaydedildi (tur tur kayıt)', cards.length === 41, String(cards.length));
  t.check('dönüşlü fiil “sich” ile geldi', cards.some(c => c.word === 'sich verspäten') && !cards.some(c => c.word === 'verspäten'));
  const inList = await t.eval(listCards(list.id));
  t.check('yeni kartlar ve zaten var olan kelime listede', inList.length === 41 && inList.includes('Haus') && inList.includes('sich verspäten'), String(inList.length));
  const pending = await t.eval(`import('./js/state.js').then(s => s.state.pending.map(p => [p.word, p.source, p.listId]))`);
  t.check('kalan 4 kelime listesiyle bekliyor', pending.length === 4 && pending.every(([, src, l]) => src === 'quota' && l === list.id), JSON.stringify(pending));
  t.check('kutu boşaldı', (await t.eval(`document.querySelector('#add-words').value`)) === '');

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
  await t.eval(`[...document.querySelectorAll('#story-pick-list .check')].filter(l => ['Wort5', 'Wort6', 'sich verspäten'].includes(l.querySelector('span').textContent)).forEach(l => l.querySelector('input').click()); 1`);
  await t.click('#story-pick-done'); await t.sleep(300);
  const mine = await t.eval(chipWords);
  t.check('seçtiğim 3 kelime hikâyede', mine.length === 3 && ['Wort5', 'Wort6', 'sich verspäten'].every(w => mine.includes(w)) && /Senin seçtiğin 3 kelime/.test(await t.text('#story-pick-hint') || ''), JSON.stringify(mine));
  t.check('hikâye talimatında seçtiğim kelimeler', /sich verspäten/.test(await t.storyPrompt() || ''));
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

  // ---------- 2.22.5: add a word right in the list ----------
  const toastText = () => t.text('#toasts');
  const enter = `document.querySelector('#list-add-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 1`;
  await t.eval(`(() => { const f = window.fetch; window.__slow = 0; window.fetch = async (u, o) => { if (String(u).includes('generateContent') && window.__slow) await new Promise((ok, no) => { const w = setTimeout(ok, window.__slow); o?.signal?.addEventListener('abort', () => { clearTimeout(w); no(new DOMException('Aborted', 'AbortError')); }); }); return f(u, o); }; return 1; })()`); // like a real request, a slow answer stops at once on "Durdur"
  const reise = await t.eval(`import('./js/state.js').then(s => s.createList('Reise')).then(l => l.id)`);
  await t.go('#/liste/' + reise, 800);
  t.check('liste ekranında kelime yazma kutusu ve “Ekle”', await t.exists('#list-add-input') && await t.exists('#list-add-go') && /yapay zekâ hazırlar/.test(await t.text('#list-empty') || ''));
  let calls = await t.eval('window.__calls');
  await t.type('#list-add-input', 'Haus'); await t.click('#list-add-go'); await t.sleep(300);
  t.check('kartı olan kelime hemen listeye girdi (yapay zekâ yok)', /Haus” listeye eklendi/.test(await toastText() || '') && (await t.eval(listCards(reise))).join() === 'Haus' && (await t.eval('window.__calls')) === calls && (await t.eval(`document.querySelector('#list-add-input').value`)) === '', await toastText());
  // a change in the lists while typing redraws only the words: the box keeps the focus and the text (the keyboard stays)
  await t.type('#list-add-input', 'Bahnhof, Fahrkarte');
  await t.eval(`import('./js/state.js').then(s => s.saveList({ ...s.state.lists.find(l => l.id === '${list.id}') })).then(() => 1)`); await t.sleep(200);
  t.check('liste değişince yazılan kutu yerinde (odak ve yazı)', (await t.eval(`document.activeElement?.id === 'list-add-input' && document.activeElement.value === 'Bahnhof, Fahrkarte'`)) === true);
  await t.eval(enter);
  const added = await t.waitFor(`/Listeye eklendi: Bahnhof, Fahrkarte/.test(document.querySelector('#toasts')?.textContent || '') ? 1 : null`, 8000);
  t.check('yeni kelimelerin kartı hazırlandı ve listeye girdi (Enter ile)', !!added && (await t.eval(listCards(reise))).join() === 'Haus,Bahnhof,Fahrkarte' && (await t.eval('window.__calls')) === calls + 1, await toastText());
  t.check('liste ekranı güncellendi: 3 satır, “3 kart · 3 son eklenen”', (await t.eval(`document.querySelectorAll('#list-words .word-row').length`)) === 3 && (await t.text('.screen-head .sub')) === '3 kart · 3 son eklenen' && await t.exists('#list-study'), await t.text('.screen-head .sub'));
  // 2.22.6: the words of a list in alphabetical order (added: Haus, Bahnhof, Fahrkarte); a dot only on words of the last 3 days
  const rowWords = `[...document.querySelectorAll('#list-words .wr-word')].map(e => e.textContent)`;
  t.check('listedeki kelimeler alfabetik', (await t.eval(rowWords)).join() === 'Bahnhof,Fahrkarte,Haus', JSON.stringify(await t.eval(rowWords)));
  await t.eval(`import('./js/state.js').then(async s => { const c = s.state.cards.find(x => x.word === 'Haus'); c.createdAt = Date.now() - 10 * 864e5; await s.saveList({ ...s.state.lists.find(l => l.id === '${reise}') }); return 1; })`); await t.sleep(200);
  const dots = await t.eval(`[...document.querySelectorAll('#list-words .wr-word')].map(e => e.textContent + ':' + !!e.querySelector('.new-dot'))`);
  t.check('yalnız son 3 günde eklenenlerde küçük işaret', dots.join() === 'Bahnhof:true,Fahrkarte:true,Haus:false' && (await t.text('.screen-head .sub')) === '3 kart · 2 son eklenen', dots.join() + ' | ' + await t.text('.screen-head .sub'));
  await t.shot('liste_kelime_ekle');
  // a second word typed while the first is being prepared waits in line
  await t.eval('window.__slow = 1500; 1');
  await t.type('#list-add-input', 'Koffer'); await t.eval(enter); await t.sleep(200);
  await t.type('#list-add-input', 'Gleis'); await t.eval(enter); await t.sleep(200);
  t.check('hazırlanırken: ilerleme, “Durdur” ve sıradaki kelime', /Koffer” hazırlanıyor/.test(await t.text('#list-add-progress') || '') && /1 kelime sırada/.test(await t.text('#list-add-progress') || '') && await t.exists('#list-add-stop'), await t.text('#list-add-progress'));
  await t.shot('liste_kelime_hazirlaniyor');
  const both = await t.waitFor(`import('./js/state.js').then(s => { const l = s.state.lists.find(x => x.id === '${reise}'); return l.cardIds.length === 5 ? 1 : null; })`, 12000);
  t.check('sıradaki kelime de eklendi', !!both && (await t.eval(listCards(reise))).slice(3).join() === 'Koffer,Gleis', JSON.stringify(await t.eval(listCards(reise))));
  await t.waitFor(`document.querySelector('#list-add-progress')?.textContent === '' ? 1 : null`, 4000);
  // "Durdur": the word goes back into the box
  await t.eval('window.__slow = 4000; 1');
  await t.type('#list-add-input', 'Zug'); await t.eval(enter); await t.sleep(300);
  await t.click('#list-add-stop'); await t.sleep(300);
  t.check('“Durdur”: kelime kutuya geri döner', /Durduruldu/.test(await toastText() || '') && (await t.eval(`document.querySelector('#list-add-input').value`)) === 'Zug', await toastText());
  await t.eval('window.__slow = 0; 1');
  // the daily limit: the word waits with this list
  await t.eval('window.__quotaAfter = window.__calls; 1');
  await t.type('#list-add-input', 'Ticket'); await t.eval(enter);
  const waited = await t.waitFor(`/bu listeye girer/.test(document.querySelector('#toasts')?.textContent || '') ? 1 : null`, 8000);
  const p2 = await t.eval(`import('./js/state.js').then(s => s.state.pending.filter(p => p.word === 'Ticket').map(p => p.listId))`);
  t.check('günlük sınırda kelime bu listeyle bekliyor', !!waited && p2.length === 1 && p2[0] === reise, JSON.stringify(p2));
  await t.eval(`window.__quotaAfter = 1e9; localStorage.removeItem('lk2.aiDayOut'); 1`);
  // "Eklemeden önce göster": the same preview, already set to this list; saving stays on the list
  await t.eval(`localStorage.setItem('lk2.aiReview', '1'); 1`);
  await t.type('#list-add-input', 'Gepäck'); await t.eval(enter);
  await t.waitFor(`document.querySelector('#pv-save') ? 1 : null`, 8000);
  t.check('önizlemede bu liste seçili', (await t.eval(`document.querySelector('#pv-list').value`)) === reise);
  await t.click('#pv-save'); await t.sleep(500);
  t.check('önizleme: kart listede ve ekran değişmedi', (await t.eval(listCards(reise))).includes('Gepäck') && (await t.eval('location.hash')) === '#/liste/' + reise, await t.eval('location.hash'));
  await t.eval(`localStorage.removeItem('lk2.aiReview'); 1`);
  // without a connection: the key guide opens, the word waits in the box
  const aiCfg = await t.eval(`localStorage.getItem('lk2.ai')`);
  await t.eval(`localStorage.removeItem('lk2.ai'); 1`);
  await t.type('#list-add-input', 'Bahnsteig'); await t.eval(enter); await t.sleep(600);
  t.check('bağlantı yokken anahtar rehberi açılır', /^#\/anahtar/.test(await t.eval('location.hash')), await t.eval('location.hash'));
  await t.go('#/liste/' + reise, 700);
  t.check('rehberden dönünce kelime kutuda bekliyor', (await t.eval(`document.querySelector('#list-add-input').value`)) === 'Bahnsteig');
  await t.eval(`localStorage.setItem('lk2.ai', ${JSON.stringify(aiCfg)}); 1`);

  // 2.22.6: lists in alphabetical order everywhere (also after a new list and a new name)
  const arbeit = await t.eval(`import('./js/state.js').then(s => s.createList('Arbeit')).then(l => l.id)`);
  await t.go('#/listeler', 700);
  const names = `[...document.querySelectorAll('#lists-box .list-row strong')].map(e => e.textContent)`;
  t.check('listeler alfabetik (yeni liste yerine girer)', (await t.eval(names)).join() === 'Arbeit,Dizi: Dark,Reise', JSON.stringify(await t.eval(names)));
  await t.eval(`import('./js/state.js').then(s => s.saveList({ ...s.state.lists.find(l => l.id === '${arbeit}'), name: 'Zug fahren' })).then(() => 1)`); await t.sleep(300);
  t.check('adı değişen liste yeni yerine geçer', (await t.eval(names)).join() === 'Dizi: Dark,Reise,Zug fahren', JSON.stringify(await t.eval(names)));
  await t.go('#/kelimeler', 700); await t.click('#words-filters .fchip'); // "Tümü" (an earlier save opened "Son eklenenler")
  t.check('Kelimeler: son eklenenlerde işaret, sayı satırında açıklaması', (await t.eval(`[...document.querySelectorAll('#words-list .word-row')].filter(r => r.querySelector('.new-dot')).length`)) > 0
    && (await t.eval(`(() => { const r = [...document.querySelectorAll('#words-list .word-row')].find(r => r.querySelector('.wr-word').textContent === 'Haus'); return !!r && !r.querySelector('.new-dot'); })()`)) === true
    && / son eklenen$/.test(await t.text('#words-count') || ''), await t.text('#words-count'));
  await t.shot('kelimeler_yeni_isaret');
  return t.done();
}
