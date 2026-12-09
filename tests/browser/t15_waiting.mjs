// 2.8: Gemini's daily free limit — the words wait in a list and are prepared automatically on a later day.
import { start } from './harness.mjs';

// Gemini mocked: window.__mode = 'day' (daily limit reached) or 'ok' (cards for the asked words).
const mock = `(()=>{ window.__calls = 0; const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    window.__calls++;
    if (window.__mode === 'day') return json({ error: { code: 429, message: 'Quota exceeded', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }, 429);
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text;
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    const card = w => ({ word: w, pos: 'noun', level: 'A2', frequency: 3, meanings: [{ en: 'm ' + w, tr: w + ' tr', frequency: 3 }],
      examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, en: 'The ' + w + ' is here.', tr: 'x' })) });
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ format: 'linguakart-v1', language: 'en', cards: words.map(card) }) }] }, finishReason: 'STOP' }] });
  }; return true; })()`;

export default async function () {
  const t = await start('waiting');
  await t.open('#/kartlar');
  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({provider:'gemini', key:'AIzaTESTKEY12345678901234', models:['gemini-3.5-flash-lite']}))`);
  await t.go('#/ekle', 700); await t.eval(mock); await t.eval(`window.__mode = 'day'`);
  await t.type('#add-words', 'kettle\nteapot'); await t.sleep(200); await t.click('#add-auto');
  const msg = await t.waitFor(`/yarın uygulamayı açınca kendiliğinden hazırlanır/.test(document.querySelector('#add-result-quota')?.textContent || '') ? document.querySelector('#add-result').textContent : null`, 8000);
  const pending = await t.eval(`import('./js/state.js').then(m => m.state.pending.map(p => p.word + ':' + p.source).join(','))`);
  t.check('günlük sınır dolunca kelimeler bekleme listesine alınır', !!msg && pending === 'kettle:quota,teapot:quota' && (await t.eval(`document.querySelector('#add-words').value`)) === '', `${pending} · ${msg}`);
  t.check('hiçbir kart eklenmedi; sonuç “Günlük sınır doldu”', (await t.db('cards', 'en')).length === 0 && /Günlük sınır doldu/.test(await t.text('#add-result .job-title') || ''), await t.text('#add-result .job-title'));
  await t.click('#add-result-close');

  // Bugün: the waiting words are shown; on the same day nothing is retried
  await t.go('#/kartlar', 900);
  const calls = await t.eval('window.__calls');
  await t.go('#/kelimeler', 300); await t.go('#/kartlar', 900);
  t.check('aynı gün kendiliğinden yeniden denenmez', (await t.eval('window.__calls')) === calls, String(calls));
  await t.go('#/ekle', 700);
  t.check('Ekle: “günlük sınır dolmuştu, ertesi gün kendiliğinden” + “Şimdi dene”', /günlük ücretsiz sınırı dolmuştu/.test(await t.text('#add-waiting') || '') && (await t.text('#add-waiting-make')) === 'Şimdi dene');
  await t.shot('bekleyen_kelimeler');

  // the next day: prepared quietly when the app opens
  await t.eval(`import('./js/db.js').then(db => Promise.all([db.setMeta('quotaDayAt', Date.now() - 864e5), db.setMeta('quotaRetryAt', Date.now() - 3 * 3600e3)]))`);
  await t.eval(`window.__mode = 'ok'`);
  await t.go('#/kelimeler', 300); await t.go('#/kartlar', 300);
  const done = await t.waitFor(`/Bekleyen 2 kelime hazırlandı/.test(document.querySelector('#toasts')?.textContent || '') ? 1 : null`, 8000);
  await t.sleep(500);
  const words = (await t.db('cards', 'en')).map(c => c.word).sort().join(',');
  t.check('ertesi gün kendiliğinden hazırlanıp eklenir', !!done && words === 'kettle,teapot' && (await t.eval(`import('./js/state.js').then(m => m.state.pending.length)`)) === 0, words);
  await t.go('#/ekle', 600);
  t.check('bekleme bandı kalkar', !(await t.exists('#add-waiting')));
  return t.done();
}
