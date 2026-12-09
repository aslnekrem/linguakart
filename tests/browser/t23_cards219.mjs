// 2.19: the user's paper-card layout (front: Formen, Verwendung, Typische Verbindungen, Beispiele, Hinweis; back:
// Bedeutung, Çeviriler, Synonyme, Gegenteile), a clean card screen with the ⋯ menu, edits that keep the story sentence,
// the reader's "Kartını yap" with visible progress and a clear end, sentence translation with the light model, no
// background requests with a paid key or after the best model's daily limit, and due cards first in a quiz.
import { start, dePack } from './harness.mjs';

const abbrechen = JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards: [{
  word: 'abbrechen', pos: 'Verb', level: 'B1', frequency: 5, ipa: '/ˈapˌbʁɛçn̩/',
  meanings: [{ de: 'etwas Begonnenes beenden', tr: 'yarıda kesmek', frequency: 5 }, { de: 'stoppen', tr: 'iptal etmek', frequency: 4 }],
  examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map((l, i) => ({ level: l, de: `Der Test bricht ab (${l}).`, tr: `Test yarıda kesiliyor (${i + 1}).` })),
  grammar: { praesens: 'bricht ab', praeteritum: 'brach ab', perfekt: 'hat abgebrochen', separable: true },
  usage: 'etwas abbrechen + Akk.', collocations: ['einen Test abbrechen', 'ein Gespräch abbrechen'],
  synonyms: ['beenden', 'unterbrechen'], antonyms: ['fortsetzen'], note: 'abbrechen = başlamış olanı durdurmak.' }] });

// Gemini answers in the page: a sentence translation at once; a card after one "busy" (503) and 2.5 s
const mockGemini = `(() => {
  localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYexample12345678901234567', models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'] }));
  window.__models = []; window.__busyOnce = true; const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generateContent')) return real(url, opts);
    const model = u.split('/models/')[1].split(':')[0], prompt = JSON.parse(opts.body).contents[0].parts[0].text;
    window.__models.push(model + ' | ' + prompt.slice(0, 30));
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    if (/doğal Türkçeye çevir/.test(prompt)) return json({ candidates: [{ content: { parts: [{ text: 'Mila bir bankta oturuyor.' }] }, finishReason: 'STOP' }] });
    if (window.__busyOnce) { window.__busyOnce = false; return json({ error: { code: 503, message: 'overloaded' } }, 503); }
    await new Promise(r => setTimeout(r, 2500));
    const pack = { format: 'linguakart-de-v1', language: 'de', cards: [{ word: 'Bank', pos: 'Nomen', level: 'A1', frequency: 5,
      meanings: [{ de: 'Sitzmöbel', tr: 'bank', frequency: 5 }], examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: 'Die Bank steht im Park (' + l + ').', tr: 'Bank parkta.' })),
      grammar: { article: 'die', plural: 'Bänke' } }] };
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(pack) }] }, finishReason: 'STOP' }] });
  }; return 1; })()`;

export default async function () {
  const t = await start('cards219');
  await t.open('#/ekle', { lang: 'de' });
  await t.paste('#add-json', abbrechen); await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(700);
  const card = (await t.db('cards', 'de')).find(c => c.word === 'abbrechen');
  t.check('yeni bölümler kaydedildi', !!card && card.usage === 'etwas abbrechen + Akk.' && card.collocations.length === 2 && card.antonyms[0] === 'fortsetzen' && /başlamış/.test(card.note));

  // ---------- front: the paper card ----------
  await t.go('#/kelime/' + card.id, 800);
  const order = await t.eval(`[...document.querySelectorAll('.detail .cv-front [data-sec]')].map(e => e.dataset.sec).join(',')`);
  t.check('ön yüz sırası kağıt kart gibi', order === 'forms,usage,colloc,examples,note', order);
  t.check('Formen: bricht ab · brach ab · hat abgebrochen', (await t.text('.detail [data-sec="forms"]')) === 'Formen: bricht ab · brach ab · hat abgebrochen', await t.text('.detail [data-sec="forms"]'));
  const meta = await t.text('.detail .cv-meta') || '';
  t.check('üst satır: Verb · B1 · trennbar · Häufigkeit', /^Verb · B1 · trennbar · Häufigkeit/.test(meta), meta);
  t.check('Almanca başlıklar', (await t.text('.detail [data-sec="examples"] h3')) === 'Beispiele' && (await t.text('.detail [data-sec="colloc"]')) === 'Typische Verbindungen: einen Test abbrechen · ein Gespräch abbrechen' && (await t.text('.detail .cv-front [data-sec="note"]')) === 'Hinweis: abbrechen = başlamış olanı durdurmak.');
  t.check('kelime ekranda bir kez, başlık satırı yok, ‹ ve ⋯ kartın içinde (2.22)', !(await t.exists('.detail .screen-head')) && await t.exists('.detail .card-view .cv-bar #detail-back') && await t.exists('.detail .card-view .cv-bar #detail-menu') && !/Quiz|listede/.test(await t.text('.detail') || ''));
  t.check('kart ekranı yatay taşmıyor', !(await t.overflowX()));
  await t.shot('kart_on');

  // ---------- back: Turkish ----------
  await t.click('#cv-toggle'); await t.sleep(200);
  const back = await t.eval(`[...document.querySelectorAll('.detail .cv-back [data-sec]')].map(e => e.dataset.sec).join(',')`);
  t.check('arka yüz: anlamlar, çeviriler, eş, zıt, not', back === 'meanings,translations,synonyms,antonyms,note', back);
  t.check('arka yüzde anlam ve sıklık noktaları', (await t.text('.detail .cv-back .m-tr')) === 'yarıda kesmek' && (await t.eval(`document.querySelectorAll('.detail .cv-back .cv-meanings .dots').length`)) === 2);
  t.check('Çeviriler seviyeyle, örneklerle aynı sırada (2.21: numara yok)', (await t.text('.detail .cv-trs li')) === 'A1Test yarıda kesiliyor (1).' && (await t.text('.detail .cv-front .ex .lvl')) === 'A1' && !(await t.exists('.detail .cv-n')), await t.text('.detail .cv-trs li'));
  t.check('Synonyme ve Gegenteile', (await t.text('.detail [data-sec="synonyms"]')) === 'Synonyme: beenden · unterbrechen' && (await t.text('.detail [data-sec="antonyms"]')) === 'Gegenteile: fortsetzen');
  await t.shot('kart_arka');

  // ---------- ⋯ menu ----------
  await t.click('#detail-menu');
  const items = await t.eval(`[...document.querySelectorAll('.sheet .menu-item')].map(b => b.textContent.trim())`);
  t.check('⋯ menüsünde “Bu kartı çalış” ve listeler', items[0] === 'Bu kartı çalış' && items.some(x => /Listelere/.test(x)), JSON.stringify(items));
  await t.eval(`[...document.querySelectorAll('.sheet .menu-item')][0].click()`); await t.sleep(700);
  t.check('“Bu kartı çalış” çalışma ekranını açar', (await t.eval('location.hash')).startsWith('#/calis?src=card:') && (await t.text('#study-progress')) === '1 / 1');
  await t.click('#study-menu');
  t.check('çalışırken menüde “Bu kartı çalış” yok', !(await t.eval(`[...document.querySelectorAll('.sheet .menu-item')].some(b => /Bu kartı çalış/.test(b.textContent))`)));
  await t.click('.sheet-close'); await t.click('#study-close'); await t.sleep(500);

  // ---------- edit: new sections, the story sentence stays ----------
  await t.eval(`import('./js/state.js').then(s => s.updateCard({ ...s.state.byId.get('${card.id}'), sourceSentence: 'Er musste das Spiel abbrechen.' })).then(() => 1)`);
  await t.go('#/duzenle/' + card.id, 800);
  t.check('düzenleme ekranında yeni alanlar', (await t.eval(`document.querySelector('#ed-usage').value`)) === 'etwas abbrechen + Akk.' && (await t.eval(`document.querySelector('#ed-colloc').value`)) === 'einen Test abbrechen\nein Gespräch abbrechen');
  await t.type('#ed-synonyms', 'beenden, stoppen');
  await t.click('#ed-save'); await t.sleep(600);
  const edited = (await t.db('cards', 'de')).find(c => c.id === card.id);
  t.check('düzenleme kaydedilir, hikâye cümlesi kaybolmaz', edited.synonyms.join(',') === 'beenden,stoppen' && edited.usage === card.usage && edited.sourceSentence === 'Er musste das Spiel abbrechen.' && edited.edited === true);

  // ---------- reader: "Kartını yap" shows its progress and always tells the end ----------
  await t.eval(mockGemini);
  const bookId = await t.eval(`import('./js/migrate.js').then(m => m.sampleBook('de').id)`);
  await t.go('#/oku/' + bookId, 1500);
  await t.waitFor("document.querySelector('.rd-p .w')", 6000);
  await t.eval("document.querySelectorAll('.rd-p .w').forEach(w => { if (w.textContent === 'Bank') w.classList.add('check-bank'); }); 1");
  await t.holdEl('.check-bank');
  t.check('kelime paneli: Kartını yap', await t.exists('#panel-make'));
  await t.click('#panel-translate'); await t.sleep(700);
  const firstModel = (await t.eval('window.__models'))[0] || '';
  t.check('Cümleyi çevir hızlı modelle (Flash-Lite)', firstModel.startsWith('gemini-3.5-flash-lite') && /bankta/.test(await t.text('#panel-translation') || ''), firstModel);
  await t.click('#panel-make'); await t.sleep(1500);
  t.check('yapay zekâ yoğunken bekleme görünür', /yoğun; \d+ sn sonra yeniden deniyor/.test(await t.text('#panel-status') || ''), await t.text('#panel-status'));
  t.check('düğme meşgul', (await t.eval(`document.querySelector('#panel-make').disabled`)) === true);
  await t.click('#panel-close'); await t.sleep(300);
  await t.holdEl('.check-bank');
  t.check('panel yeniden açılınca ilerleme yine görünür', (await t.eval(`document.querySelector('#panel-make')?.disabled`)) === true && /\d+ sn/.test(await t.text('#panel-status') || ''), await t.text('#panel-status'));
  await t.shot('okuyucu_kart_hazirlaniyor');
  // 2.27: the end is told by the small job button at the bottom of the page (it stays until ×), not by a toast
  const told = await t.waitFor(`/1 kart eklendi/.test(document.querySelector('#job-pill')?.textContent || '') ? 1 : null`, 25000);
  t.check('bitince haber verilir (sayfanın altında “1 kart eklendi”)', !!told, await t.text('#job-pill'));
  t.check('kelime metinde “benim kelimem” olur, panel “Kartı gör” gösterir', (await t.eval(`document.querySelector('.check-bank').classList.contains('mine')`)) === true && await t.exists('#panel-card'));
  t.check('kart eklendi: die Bank', (await t.db('cards', 'de')).some(c => c.word === 'Bank' && c.grammar.article === 'die'));
  await t.click('#job-pill-close'); await t.click('#reader-close'); await t.sleep(600);

  // ---------- background renewal: never with a paid key, not after the best model's daily limit ----------
  await t.eval(`import('./js/state.js').then(s => s.updateCard({ ...s.state.cards.find(c => c.word === 'Bank'), gen: 1 })).then(() => 1)`);
  await t.eval(`(() => { window.__sent = 0; const real = window.__realFetch;
    window.fetch = async (url, opts) => { if (/anthropic|openai|generativelanguage/.test(String(url))) { window.__sent++; return new Response('{}', { status: 500 }); } return real(url, opts); };
    localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'claude', key: 'sk-ant-api03-TESTKEYabcdefghijklmnop', models: ['claude-haiku-5-5'] }));
    localStorage.removeItem('lk2.noRenew'); return 1; })()`);
  t.check('yenilenecek kart var', (await t.eval(`import('./js/quickadd.js').then(q => q.cardsToRenew().length)`)) >= 1);
  await t.eval(`import('./js/quickadd.js').then(q => q.renewOldCards({ gap: 10 })).then(() => 1)`);
  t.check('ücretli anahtarla arka planda istek gitmez', (await t.eval('window.__sent')) === 0);
  await t.eval(`import('./js/ai.js').then(a => { localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYexample12345678901234567', models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'] }));
    localStorage.setItem('lk2.aiDayOut', JSON.stringify({ day: a.quotaDay(), models: ['gemini-3.8-flash'] })); return 1; })`);
  await t.eval(`import('./js/quickadd.js').then(q => q.renewOldCards({ gap: 10 })).then(() => 1)`);
  const counted = await t.eval(`Object.keys(localStorage).filter(k => k.endsWith('lk2.renewDay')).map(k => JSON.parse(localStorage.getItem(k)).n).reduce((a, b) => a + b, 0)`);
  t.check('güçlü modelin günlük hakkı bitmişse (Google’ın günü) istek yok, sayaç artmaz', (await t.eval('window.__sent')) === 0 && counted === 0, String(counted));
  await t.eval(`localStorage.setItem('lk2.noRenew', '1'); localStorage.removeItem('lk2.aiDayOut'); localStorage.removeItem('lk2.ai'); window.fetch = window.__realFetch; 1`);

  // ---------- quiz: cards whose day has come are asked first ----------
  await t.go('#/ekle', 500);
  await t.paste('#add-json', dePack([['Haus', 'das'], ['Baum', 'der'], ['Tür', 'die'], ['Stuhl', 'der']])); await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(700);
  await t.eval(`(async () => { const s = await import('./js/state.js'), ui = await import('./js/ui.js'); const today = ui.todayKey(), later = ui.addDays(today, 5);
    await s.saveReviews(s.state.cards.map(c => ({ cardId: c.id, lang: 'de', interval: 5, due: c.word === 'Baum' ? today : later, count: 1, correct: 1, wrong: 0, last: new Date(Date.now() - 864e5).toISOString() }))); return 1; })()`);
  const picked = [];
  for (let i = 0; i < 3; i++) picked.push(...await t.eval(`import('./js/screens/quiz.js').then(q => q.buildQuestions(q.poolCards('all'), 'mix', 1, ['choice']).map(x => x.card.word))`));
  t.check('kısa test önce günü gelen kartı sorar', picked.length === 3 && picked.every(w => w === 'Baum'), JSON.stringify(picked));
  return t.done();
}
