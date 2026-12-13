import { start, enPack, dePack } from './harness.mjs';

export default async function () {
  const t = await start('practice');
  await t.open('#/kartlar', { lang: 'de' });
  await t.click('#home-help');
  t.check('yardım doğrudan rehberi açar', await t.exists('.sheet .guide'));
  await t.click('.sheet-close');
  await t.click('#home-story');
  await t.waitFor("document.querySelector('.rd-p .w')");
  t.check('Almanca hazır hikâye anahtarsız açılır', await t.exists('#reader') && /Bank/.test(await t.text('.rd-p')));
  await t.eval("document.querySelectorAll('.rd-p .w').forEach(w => { if (w.textContent === 'Bank') w.classList.add('check-bank'); })");
  await t.holdEl('.check-bank');
  await t.click('#panel-prepare');
  const pending = await t.eval("import('./js/state.js').then(s => s.state.pending[0])");
  t.check('bekleyen kelimenin kaynak cümlesi korunur', pending?.word === 'die Bank' && /Mila sitzt auf einer Bank/.test(pending.sentence));
  await t.eval("location.reload()"); await t.sleep(1400);
  t.check('yeniden açınca bağlam kart talimatına taşınır', await t.eval("import('./js/state.js').then(s => s.pendingContext(['die Bank'])['die Bank']?.includes('Mila sitzt'))"));
  const bank = dePack([['Bank', 'die']]);
  await t.eval(`(async () => {
    localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYexample', models: ['gemini-flash-latest'] }));
    const real = window.fetch;
    try {
      window.fetch = (url, opts) => {
        if (!String(url).includes('generateContent')) return real(url, opts);
        if (/Türkçe çevirileri denetle/.test(String(opts.body || ''))) return Promise.resolve(Response.json({candidates:[{content:{parts:[{text:'{"fixes":[]}'}]},finishReason:'STOP'}]})); // 2.22.3
        window.__bankPrompt = JSON.parse(opts.body).contents[0].parts[0].text;
        return Promise.resolve(Response.json({candidates:[{content:{parts:[{text:${JSON.stringify(bank)} }]},finishReason:'STOP'}]}));
      };
      const q = await import('./js/quickadd.js');
      await q.queueForTomorrow(['die Bank']);
      await q.maybeRetryPending({force:true});
    } finally { window.fetch = real; localStorage.removeItem('lk2.ai'); }
  })()`);
  const renewed = (await t.db('cards', 'de')).find(c => c.word === 'Bank');
  t.check('kota sonrası istek kaynak cümleyi içerir', !!pending?.sentence && (await t.eval("window.__bankPrompt || ''")).includes(pending.sentence));
  t.check('kaynak cümle hazırlanan kartla saklanır', !!renewed && renewed.sourceSentence === pending?.sentence);
  if (renewed) {
    await t.go('#/kelime/' + renewed.id);
    // 2.22: examples from A1 up; the story sentence keeps its place by level and its tag
    t.check('hikâyede okunan cümle örneklerde, “Hikâyeden” etiketiyle', (await t.text('.cv-examples .ex.from-story .t')) === pending.sentence && /Hikâyeden/.test(await t.text('.cv-examples .ex.from-story') || ''));
  }
  await t.setLang('en');
  await t.go('#/ekle');
  await t.paste('#add-json', enPack(['lamp','cup','door'])); await t.click('#pv-save');
  await t.go('#/quiz');
  t.check('üç kartla doğrudan kart çalışılır', /3 kartın hazır/.test(await t.text('.practice-intro')) && !(await t.exists('.quiz-custom')));
  await t.click('.practice-intro a'); await t.click('#study-yes'); await t.sleep(300);
  await t.click('#study-undo'); await t.sleep(300); await t.click('#study-close');
  await t.go('#/kartlar');
  // 2.29: the number counts up when it grew since Bugün was last shown: wait for it to settle
  const goalIs = async re => !!(await t.waitFor(`${re}.test(document.querySelector('#home-goal')?.textContent || '') || null`, 2500));
  t.check('tekrar bakılan kart hedefte bir kez sayılır', await goalIs(/2\/10/), await t.text('#home-goal'));
  await t.eval("localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYexample', models: ['gemini-flash-latest'] }))");
  await t.go('#/ekle');
  const answers = [enPack(['park']), enPack(['path'])];
  await t.eval(`(() => { const send = window.fetch, packs = ${JSON.stringify(answers)}; window.fetch = (url, opts) => String(url).includes('generateContent') ? Promise.resolve(Response.json({candidates:[{content:{parts:[{text: /Türkçe çevirileri denetle/.test(String(opts.body || '')) ? '{"fixes":[]}' : packs.shift()}]},finishReason:'STOP'}]})) : send(url, opts); })()`);
  await t.type('#add-words', 'park\npath'); await t.click('#add-auto');
  await t.waitFor("document.querySelector('#add-result-retry')");
  t.check('kısmi yanıtta eksik kelime sonuçta yazar (kaybolmaz), kutu boş', /Hazırlanamadı: path/.test(await t.text('#add-result') || '') && await t.eval("document.querySelector('#add-words').value === ''"), await t.text('#add-result'));
  await t.click('#add-result-retry');
  await t.waitFor(`/2 kart eklendi/.test(document.querySelector('#add-result')?.textContent || '') ? 1 : null`, 6000);
  t.check('tek dokunuşla yalnız kalan kart eklenir', (await t.db('cards','en')).length === 5 && await t.eval("document.querySelector('#add-words').value === ''"));
  await t.click('#add-result-close');
  await t.go('#/quiz');
  t.check('beş soruluk kısa test önde, ayarlar kapalı', (await t.text('#quiz-quick')) === '5 soruyla başla' && !await t.eval("document.querySelector('.quiz-custom').open"));
  await t.click('#quiz-quick');
  t.check('kısa test beş soru başlatır', /1 \/ 5/.test(await t.text('#quiz-progress') || ''));
  const before = await t.eval("import('./js/db.js').then(db => db.getMeta('studyDay:en')).then(v => v.ids)");
  for (let i = 0; i < 5; i++) {
    if (await t.exists('#quiz-giveup')) await t.click('#quiz-giveup');
    else await t.click('#quiz-options .option');
    if (i === 3) {
      const current = await t.eval("import('./js/db.js').then(db => db.getMeta('studyDay:en')).then(v => v.ids)");
      t.check('test bitmeden cevaplanan farklı kartlar hedefe yazılır', current.length >= 4 && before.length === 2);
    }
    await t.click('#quiz-next');
  }
  await t.waitFor("document.querySelector('#quiz-save')?.textContent.includes('kaydedildi')");
  await t.go('#/kartlar');
  t.check('çalışma ve testte aynı iki kart iki kez sayılmaz', await goalIs(/5\/10/), await t.text('#home-goal'));
  return t.done();
}
