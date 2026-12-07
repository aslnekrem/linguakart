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
  return t.done();
}
