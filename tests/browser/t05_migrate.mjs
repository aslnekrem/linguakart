// Copying data of the old app: everything arrives, old data stays byte-identical, re-running adds nothing.
import { start, BASE } from './harness.mjs';

const ex = lang => ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, [lang]: `Old ${l} sentence.`, tr: `Eski ${l} cümle.` }));
const OLD = {
  'linguakart.v1.cards': [
    { id: 'en-1', word: 'apple', pos: 'noun', level: 'A1', frequency: 5, meanings: [{ en: 'a fruit', tr: 'elma', frequency: 5 }], examples: ex('en'), grammar: { plural: 'apples' }, learned: true },
    { id: 'en-2', word: 'look forward to', pos: 'phrasal verb', level: 'B1', frequency: 4, meanings: [{ en: 'to wait happily', tr: 'dört gözle beklemek' }], examples: ex('en').slice(0, 4) },
    { id: 'en-3', word: 'broken', pos: 'adjective', meanings: [{ en: 'damaged', tr: 'kırık' }], examples: [] }, // incomplete old card must not be lost
  ],
  'linguakart.v1.lists': [{ id: 'l-en', name: 'Eski liste', words: ['apple', 'look forward to', 'not-a-card'] }],
  'linguakart.v1.reviews': { apple: { interval: 3, due: '2026-11-25', last: '2026-11-19T10:00:00.000Z', count: 2, rating: 'good', correct: 2, wrong: 0, source: 'quiz' } },
  'linguakart.story.pending-cards.v1': [{ word: 'garden', addedAt: 1 }, 'window'],
  'linguakart.de.v1.cards': [{ id: 'de-1', word: 'See', pos: 'Nomen', level: 'A2', frequency: 3, meanings: [{ de: 'Gewässer', tr: 'göl' }], examples: ex('de'), grammar: { article: 'der', pluralType: 'form', plural: 'Seen' } }],
  'linguakart.de.v1.lists': [{ id: 'l-de', name: 'Almanca liste', cardIds: ['de-1'] }],
  'linguakart.de.v1.reviews': { 'de-1': { interval: 1, due: '2026-11-21', last: '2026-11-20T10:00:00.000Z', count: 1, rating: 'again', correct: 0, wrong: 1 } },
  'lk-stories-position-v1:the-little-bookshop-v1': 25,
  'lk-stories-saved-v2:the-little-bookshop-v1': ['town', 'garden'],
  'lk-stories-position-de-v1:old-de-book': 1, 'lk-stories-position-de-v1:old-de-book:offset': 2,
};

export default async function () {
  const t = await start('migrate');
  // open a non-app page of the same origin, so the app does not start before the old data exists
  await t.b.goto(BASE + 'version.json', 800);
  const seeded = await t.eval(`(async () => {
    const OLD = ${JSON.stringify(OLD)};
    for (const [k, v] of Object.entries(OLD)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    const db = await new Promise((res, rej) => { const q = indexedDB.open('LinguaKartStoriesLibrary1_DE', 1);
      q.onupgradeneeded = () => { q.result.createObjectStore('books', { keyPath: 'id' }); q.result.createObjectStore('images', { keyPath: 'key' }); };
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    const tx = db.transaction(['books', 'images'], 'readwrite');
    tx.objectStore('books').put({ id: 'old-de-book', createdAt: 1700000000000, story: { title: 'Alter Tag', language: 'de', level: 'A2', glossary: { 'der Weg': ['yol', 'Nomen'] },
      chapters: [{ chapter: 'Eins', blocks: ['Satz eins.', 'Satz zwei.'] }, { chapter: 'Zwei', blocks: ['A.', 'B.', 'C.', 'D.'] }] } });
    tx.objectStore('images').put({ key: 'old-de-book:1', bookId: 'old-de-book', chapter: 1, blob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }) });
    await new Promise(r => tx.oncomplete = r); db.close();
    const snap = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); snap[k] = localStorage.getItem(k); }
    return snap; })()`);
  t.check('eski veri yerleştirildi', Object.keys(seeded).length >= 10, String(Object.keys(seeded).length));
  await t.b.goto(BASE + 'index.html#/kartlar', 3000);
  const sheetText = await t.waitFor(`document.querySelector('.sheet .migrate')?.textContent`, 4000);
  t.check('aktarma teklifi açıldı', !!sheetText);
  t.check('teklifte sayılar doğru', /İngilizce: 3 kart, 1 liste, 1 tekrar kaydı, 2 hazırlanacak kelime/.test(sheetText || '') && /Almanca: 1 kart, 1 liste, 1 tekrar kaydı, 1 kitap/.test(sheetText || ''), (sheetText || '').slice(0, 220));
  await t.shot('01_teklif');
  await t.eval(`[...document.querySelectorAll('.sheet button')].find(b=>/kopyala/.test(b.textContent)).click()`);
  await t.sleep(3500); // copies, then reloads
  const en = await t.db('cards', 'en'), de = await t.db('cards', 'de');
  t.check('3 İngilizce kart (eksik eski kart da) aktarıldı', en.length === 3, en.map(c => c.word).join(', '));
  t.check('kimlikler korundu', en.some(c => c.id === 'en-1') && de[0]?.id === 'de-1');
  t.check('öğrenildi işareti korundu', en.find(c => c.id === 'en-1')?.learned === true);
  t.check('Almanca artikel ve çoğul korundu', de[0]?.word === 'See' && de[0]?.grammar.article === 'der' && de[0]?.grammar.plural === 'Seen');
  const lists = await t.db('lists', 'en'), dlists = await t.db('lists', 'de');
  t.check('İngilizce liste kelimeden kimliğe çevrildi', lists[0]?.name === 'Eski liste' && lists[0].cardIds.sort().join() === 'en-1,en-2');
  t.check('Almanca liste aktarıldı', dlists[0]?.cardIds.join() === 'de-1');
  const rev = await t.db('reviews', 'en'), drev = await t.db('reviews', 'de');
  t.check('tekrar geçmişi aktarıldı', rev[0]?.cardId === 'en-1' && rev[0].due === '2026-11-25' && rev[0].correct === 2 && drev[0]?.cardId === 'de-1' && drev[0].wrong === 1);
  const pending = await t.eval(`(async()=>{const db=await new Promise(r=>{const q=indexedDB.open('linguakart2',1);q.onsuccess=()=>r(q.result);}); const v=await new Promise(r=>{const q=db.transaction('meta').objectStore('meta').get('pending:en');q.onsuccess=()=>r(q.result?.value);}); db.close(); return v;})()`);
  t.check('hazırlanacak kelimeler aktarıldı', (pending || []).map(p => p.word).sort().join() === 'garden,window');
  const books = await t.db('books', 'de'), imgs = await t.db('images');
  t.check('Almanca kitap ve resmi aktarıldı', books[0]?.id === 'old-de-book' && books[0].chapters.length === 2 && imgs.some(i => i.key === 'old-de-book:1'));
  const reading = await t.db('reading');
  const enPos = reading.find(r => r.bookId === 'the-little-bookshop-v1'), dePos = reading.find(r => r.bookId === 'old-de-book');
  t.check('İngilizce okuma konumu (cümle 25) bölüm+paragrafa çevrildi', enPos && enPos.chapter === 1 && enPos.para === 7, JSON.stringify(enPos));
  t.check('işaretli kelimeler aktarıldı', enPos?.marks?.join() === 'town,garden');
  t.check('Almanca okuma konumu aktarıldı', dePos?.chapter === 1 && dePos.para === 2, JSON.stringify(dePos));
  // old data unchanged
  const now = await t.eval(`(()=>{const snap={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(!k.startsWith('lk2.')) snap[k]=localStorage.getItem(k);} return snap;})()`);
  t.check('eski localStorage verisi birebir aynı', JSON.stringify(now, Object.keys(now).sort()) === JSON.stringify(seeded, Object.keys(seeded).sort()));
  const oldBook = await t.eval(`(async()=>{const db=await new Promise(r=>{const q=indexedDB.open('LinguaKartStoriesLibrary1_DE');q.onsuccess=()=>r(q.result);}); const b=await new Promise(r=>{const q=db.transaction('books').objectStore('books').get('old-de-book');q.onsuccess=()=>r(q.result);}); db.close(); return !!b;})()`);
  t.check('eski kitap veritabanı yerinde', oldBook);
  t.check('olmayan eski İngilizce kitap veritabanı oluşturulmadı', !(await t.eval(`indexedDB.databases().then(l=>l.some(d=>d.name==='LinguaKartStoriesLibrary1'))`)));
  // run again (2.21.2: no Profil button any more, the same offer by hand): nothing duplicated
  await t.go('#/profil'); t.check('Profil’de “Eski uygulamadan aktar” yok', !(await t.exists('#profile-migrate')));
  await t.eval(`import('./js/migrate.js').then(m => { m.maybeOfferMigration({ force: true }); return 1; })`); await t.sleep(800);
  await t.eval(`[...document.querySelectorAll('.sheet button')].find(b=>/kopyala/.test(b.textContent))?.click()`);
  await t.sleep(3500);
  t.check('tekrar aktarma çift kayıt üretmedi', (await t.db('cards', 'en')).length === 3 && (await t.db('cards', 'de')).length === 1 && (await t.db('lists', 'en')).length === 1 && (await t.db('books', 'de')).length === 1);
  // the copied old position opens the right page in the reader
  await t.go('#/oku/the-little-bookshop-v1', 2500);
  const head = await t.eval(`document.getElementById('reader-chapter')?.textContent`);
  t.check('okuyucu eski konumdaki bölümde açılıyor', head === 'A New Friend', head);
  return t.done();
}
