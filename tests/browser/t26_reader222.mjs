// 2.22: no "null" on Ekle / Kelimeler; links inside the app stay in the open tab (a book opened from Bugün goes back to
// Bugün); a card is found again from its forms in a book (the user's "gebrühtem" card); marked words become cards with
// one button and go into the book's own list; examples from A1 up; ‹ and ⋯ inside the card.
import { start } from './harness.mjs';

const card = (word, extra = {}) => ({ word, pos: 'Verb', level: 'A2', frequency: 4, meanings: [{ de: 'Bedeutung ' + word, tr: word + ' anlamı', frequency: 4 }],
  examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: 'Satz mit ' + word + ' (' + l + ').', tr: 'Cümle (' + l + ').' })), ...extra });
// Gemini in the page: one card per listed word
const mock = `(() => {
  localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key: 'AQ.TESTKEYexample12345678901234567', models: ['gemini-3.8-flash'] }));
  const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generateContent')) return real(url, opts);
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text;
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    const cards = words.map(w => ({ word: w, asked: w, pos: 'Nomen', level: 'A1', frequency: 4, meanings: [{ de: 'Bedeutung ' + w, tr: w + ' anlamı', frequency: 4 }],
      examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: 'Satz mit ' + w + ' (' + l + ').', tr: 'Cümle.' })) }));
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards }) }] }, finishReason: 'STOP' }] }), { status: 200, headers: { 'content-type': 'application/json' } });
  }; return 1; })()`;
const noNull = sel => `!/(^|[^a-z])null([^a-z]|$)/.test(document.querySelector('${sel}')?.textContent || '')`;

export default async function () {
  const t = await start('reader222');
  await t.open('#/kartlar', { lang: 'de' });

  // ---------- a book opened from Bugün goes back to Bugün ----------
  await t.click('#home-story'); await t.sleep(1500);
  t.check('Bugün’den kitap açıldı', (await t.eval('location.hash')).startsWith('#/oku/'));
  await t.click('#reader-close'); await t.sleep(700);
  t.check('× Bugün’e döner (Hikâyeler’e değil)', (await t.eval('location.hash')) === '#/kartlar' && (await t.eval(`document.querySelector('.tab.active')?.dataset.tab`)) === 'kartlar');

  // ---------- no "null" on Ekle and on Kelimeler with one card ----------
  await t.go('#/ekle', 600);
  await t.type('#add-words', 'Haus'); await t.sleep(200);
  t.check('Ekle: kelime düğmelerinde “null” yok', await t.eval(noNull('#add-chips')));
  await t.type('#add-words', '');
  await t.paste('#add-json', JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards: [
    card('sitzen', { grammar: { praesens: 'sitzt', praeteritum: 'saß', perfekt: 'hat gesessen' } }),
    card('umschauen', { seen: ['schaut'] }), // 'schaut' cannot be guessed from 'umschauen': only the remembered form finds it
    card('gehören', { seen: ['gehört'], sourceSentence: 'Wem gehört er?', examples: [
      { level: 'B2', de: 'Wem gehört er?', tr: 'Kime ait?' }, { level: 'A1', de: 'Das gehört mir.', tr: 'Bu benim.' }, { level: 'B1', de: 'Es gehört dazu.', tr: 'Buna dahil.' }] })] }));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.go('#/kelimeler', 600);
  t.check('Kelimeler: ekranda “null” yok', await t.eval(noNull('#view')));

  // ---------- examples from A1 up, the story sentence in its place; ‹ and ⋯ inside the card ----------
  const geh = (await t.db('cards', 'de')).find(c => c.word === 'gehören');
  await t.go('#/kelime/' + geh.id, 700);
  const levels = await t.eval(`[...document.querySelectorAll('.detail .cv-front .ex .lvl')].map(e => e.textContent).join(',')`);
  t.check('örnekler A1’den başlar (B2 hikâye cümlesi en üstte değil)', levels === 'A1,B1,B2' && /Wem gehört er/.test(await t.text('.detail .ex.from-story .t') || '') && /Hikâyeden/.test(await t.text('.detail .ex.from-story') || ''), levels);
  t.check('‹ ve ⋯ kartın içinde, başlık satırı yok', await t.exists('.detail .card-view .cv-bar #detail-back') && await t.exists('.detail .card-view #detail-menu') && !(await t.exists('.detail .screen-head')));
  await t.shot('kart_ust_satir');
  await t.click('#detail-back'); await t.sleep(500);
  t.check('kartın ‹ düğmesi geri döner', (await t.eval('location.hash')) === '#/kelimeler');

  // ---------- the reader finds cards from their forms ----------
  await t.eval(mock);
  const bookId = await t.eval(`import('./js/migrate.js').then(m => m.sampleBook('de').id)`);
  await t.go('#/oku/' + bookId, 1500);
  await t.waitFor("document.querySelector('.rd-p .w')", 6000);
  const mine = w => t.eval(`[...document.querySelectorAll('.rd-p .w')].some(e => e.textContent === '${w}' && e.classList.contains('mine'))`);
  t.check('“sitzt” kartın çekiminden tanınır (sitzen)', await mine('sitzt'));
  t.check('“schaut” kartın hatırladığı biçimden tanınır (umschauen)', await mine('schaut'));
  await t.eval("document.querySelectorAll('.rd-p .w').forEach(w => { if (w.textContent === 'gehört') w.classList.add('t-geh'); if (w.textContent === 'Park') w.classList.add('t-park'); if (w.textContent === 'Schlüssel') w.classList.add('t-key'); if (w.textContent === 'liegt') w.classList.add('t-liegt'); }); 1");
  await t.holdEl('.t-geh');
  t.check('panel “Kartı gör” der, “Kartını yap” demez', await t.exists('#panel-card') && !(await t.exists('#panel-make')));
  await t.click('#panel-close');

  // ---------- a card from the reader goes into the book's list ----------
  await t.holdEl('.t-liegt'); await t.click('#panel-make');
  await t.waitFor(`/1 kart eklendi/.test(document.querySelector('#job-pill')?.textContent || '') ? 1 : null`, 10000);
  const lists = await t.db('lists', 'de');
  const bookList = lists.find(l => l.bookId === bookId);
  t.check('kitabın listesi oluştu, yeni kart içinde', !!bookList && bookList.name === 'Der verlorene Schlüssel' && bookList.cardIds.length === 1, JSON.stringify(lists.map(l => [l.name, l.cardIds.length])));
  t.check('kart okurken görülen biçimi hatırlar', (await t.db('cards', 'de')).some(c => c.word === 'liegt' || (c.seen || []).includes('liegt')));
  await t.click('#panel-close');

  // ---------- marked words: cards with one button, into the book's list ----------
  for (const sel of ['.t-park', '.t-key']) { await t.holdEl(sel); await t.click('#panel-mark'); await t.click('#panel-close'); }
  await t.click('#reader-menu'); await t.sleep(300);
  t.check('menüde “Kartlarını yap (2)”', (await t.text('#reader-make-marked')) === 'Kartlarını yap (2)' && /listesine de eklenir/.test(await t.text('.reader-menu') || ''));
  await t.click('#reader-make-marked');
  const sheetOk = await t.waitFor(`document.querySelector('#add-result') ? 1 : null`, 12000);
  const after = (await t.db('lists', 'de')).find(l => l.bookId === bookId);
  const words = (await t.db('cards', 'de')).filter(c => after.cardIds.includes(c.id)).map(c => c.word).sort().join(',');
  t.check('işaretli kelimelerin kartları yapıldı ve kitabın listesine girdi', !!sheetOk && after.cardIds.length === 3 && /Park/.test(words) && /Schlüssel/.test(words), words);
  t.check('sonuçta liste adı yazar', /Der verlorene Schlüssel/.test(await t.text('#add-result-list') || ''));
  t.check('işaretli kelimeler metinde “benim kelimem” oldu', await mine('Park') && await mine('Schlüssel'));
  await t.eval(`window.fetch = window.__realFetch; localStorage.removeItem('lk2.ai'); 1`);
  return t.done();
}
