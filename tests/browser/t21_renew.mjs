// 2.17: cards made with older card rules are renewed in the background (same word, best model only): new meanings and
// examples, but the same id, history, lists and "learned"; a card changed by hand is never touched; a few a day.
import { start, enPack } from './harness.mjs';

// the AI answers every asked word with three meanings; the prompts are kept for checks
const mock = `(()=>{ window.__prompts = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const json = o => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text; window.__prompts.push(u.split('/models/')[1].split(':')[0] + ' | ' + prompt);
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    const cards = words.map(w => ({ word: w, pos: 'noun', level: 'B1', frequency: 3,
      meanings: [1, 2, 3].map(i => ({ en: 'sense ' + i + ' of ' + w, tr: w + ' anlam ' + i, frequency: 4 - i })),
      examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map((l, i) => ({ level: l, en: 'New ' + l + ' sentence with ' + w + '.', tr: 'Yeni cümle ' + (i % 3 + 1) })) }));
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ format: 'linguakart-v1', language: 'en', cards }) }] }, finishReason: 'STOP' }] });
  }; return true; })()`;

export default async function () {
  const t = await start('renew');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['harbour', 'lantern', 'meadow'])); await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(700);
  const before = await t.db('cards', 'en');
  t.check('3 eski kart (kural sürümü yok, 2 anlam)', before.length === 3 && before.every(c => !c.gen && c.meanings.length === 2));
  const id = w => before.find(c => c.word === w).id;
  // "learned" on one, a hand edit on another
  await t.eval(`import('./js/state.js').then(async s => { await s.setLearned('${id('lantern')}', true); const m = s.state.byId.get('${id('meadow')}'); await s.updateCard({ ...m, meanings: [{ t: 'my own meaning', tr: 'benim anlamım' }], edited: true }); return 1; })`);
  t.check('kalan yenilenecek: 2 (elle düzenlenen sayılmaz)', (await t.eval(`import('./js/quickadd.js').then(q => q.cardsToRenew().length)`)) === 2);

  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYxxxxxxxxxxxxxxxxxxxxxxxxx', models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'] })); localStorage.removeItem('lk2.noRenew'); 1`);
  await t.eval(mock);
  await t.go('#/ai', 700);
  t.check('Yapay zekâ ekranında kalan sayı yazar', /2 kart kaldı/.test(await t.text('#ai-renew') || ''));
  await t.eval(`import('./js/quickadd.js').then(q => { q.renewOldCards({ gap: 50 }); return 1; })`);
  await t.waitFor(`import('./js/quickadd.js').then(q => q.cardsToRenew().length === 0 ? 1 : null)`, 8000);
  const after = await t.db('cards', 'en'), by = w => after.find(c => c.word === w);
  const cardsOnly = p => p.filter(x => !/Türkçe çevirileri denetle/.test(x)); // 2.22.3: the translation check comes on top
  const prompts = cardsOnly(await t.eval('window.__prompts'));
  t.check('yalnız güçlü model (Flash) soruldu, kelime aynen korundu', prompts.length === 1 && prompts[0].startsWith('gemini-3.8-flash |') && /listedeki yazımı aynen koru/.test(prompts[0]) && /1\. harbour\n2\. lantern/.test(prompts[0]), prompts.map(p => p.slice(0, 40)).join(' / '));
  const V = await t.eval("import('./js/prompts.js').then(m => m.CARD_RULES_VERSION)");
  t.check('yenilenen kartlar: 3 anlam, yeni örnekler, güncel kural sürümü', ['harbour', 'lantern'].every(w => by(w).meanings.length === 3 && by(w).gen === V && /New A1 sentence/.test(by(w).examples[0].t)));
  t.check('aynı kart: id ve oluşturma zamanı aynı, “öğrenildi” korundu', ['harbour', 'lantern'].every(w => by(w).id === id(w) && by(w).createdAt === before.find(c => c.word === w).createdAt) && by('lantern').learned === true);
  t.check('elle düzenlenen karta dokunulmadı', by('meadow').meanings[0].t === 'my own meaning' && by('meadow').edited === true && !by('meadow').gen);
  t.check('günlük sayaç: 1 istek', (await t.eval(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.endsWith('lk2.renewDay')))).n`)) === 1);
  await t.go('#/kartlar', 300); await t.go('#/ai', 600);
  t.check('hepsi yenilenince satır kaybolur', !(await t.exists('#ai-renew')));
  // Flash's daily limit is used up: a new card comes from Flash-Lite and is marked to be renewed by Flash later
  await t.eval(`import('./js/ai.js').then(a => { localStorage.setItem('lk2.aiDayOut', JSON.stringify({ day: a.quotaDay(), models: ['gemini-3.8-flash'] })); return 1; })`);
  await t.eval(`import('./js/quickadd.js').then(q => q.autoAddWords(['kettle'])).then(() => 1)`);
  const kettle = (await t.db('cards', 'en')).find(c => c.word === 'kettle');
  const last = cardsOnly(await t.eval('window.__prompts')).at(-1) || '';
  t.check('Flash’ın günlük hakkı bitince: kart Flash-Lite’tan gelir, sonra yenilenmek üzere işaretlenir',
    !!kettle && kettle.gen === V - 1 && last.startsWith('gemini-3.5-flash-lite |') && (await t.eval(`import('./js/quickadd.js').then(q => q.cardsToRenew().some(c => c.word === 'kettle'))`)), `${kettle?.gen} ${last.slice(0, 30)}`);
  return t.done();
}
