// Reader acceptance on several iPhone sizes, English sample book and an illustrated German book.
import { start } from './harness.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function germanBook() {
  const img = 'data:image/webp;base64,' + fs.readFileSync(path.join(root, 'books/assets/chapter-3.webp')).toString('base64');
  const s = ['Mia wohnt in einem kleinen Dorf am Rand des Waldes.', 'Jeden Morgen geht sie mit ihrem Hund spazieren.', 'Der Weg führt an einem alten Bauernhof vorbei.',
    'Dort arbeitet Herr Schmidt schon seit vielen Jahren.', 'Er grüßt Mia immer freundlich und erzählt kleine Geschichten.', 'Heute ist das Wetter schön, und die Vögel singen laut.',
    'Mia freut sich auf das Fest am Wochenende, auf jeden Fall.', 'Am Nachmittag hilft sie ihrer Mutter im Garten an der Straße.'];
  const story = { schema: 'linguakart.story.de.v1', language: 'de', title: 'Ein Jahr im Dorf', level: 'A2', description: 'Test',
    glossary: { 'das Dorf': ['köy', 'Nomen'], 'der Weg': ['yol', 'Nomen'], 'auf jeden Fall': ['kesinlikle', 'Ausdruck'], 'sich freuen': ['sevinmek', 'Verb'] },
    chapters: Array.from({ length: 8 }, (_, i) => ({ chapter: `Kapitel ${i + 1} – Ein neuer Tag`, blocks: s.map(x => x + ` (${i + 1})`) })) };
  return JSON.stringify({ format: 'linguakart-illustrated-book-v1', language: 'de', story, images: [1, 3, 5, 7].map(c => ({ chapter: c, data: img })) });
}

async function walkBook(t, tag) {
  const st = () => t.eval(`(()=>{const r=document.getElementById('reader'); return r?.lkReader ? {page:r.lkReader.page,total:r.lkReader.total,counter:document.getElementById('reader-counter').textContent} : null})()`);
  const s0 = await t.waitFor(`document.getElementById('reader')?.lkReader?.total > 1 ? 1 : null`, 5000) && await st();
  t.check(`${tag}: okuyucu açıldı, sayaç "1 / N"`, s0 && s0.counter === `1 / ${s0.total}`, JSON.stringify(s0));
  t.check(`${tag}: alt menü gizli`, !(await t.navVisible()));
  const x = await t.eval(`(()=>{const r=document.getElementById('reader-close').getBoundingClientRect(); return r.width>=40&&r.height>=40&&r.top>=0&&getComputedStyle(document.getElementById('reader-close')).visibility!=='hidden'})()`);
  t.check(`${tag}: X görünür ve en az 40×40`, x);
  let ok = true, clipped = 0, cur = 0, steps = 0;
  const clipCheck = `(()=>{const v=document.getElementById('reader-viewport').getBoundingClientRect(); let bad=0; for(const p of document.querySelectorAll('.rd-p')) for(const r of p.getClientRects()){ if(r.width>0 && r.right>v.left+1 && r.left<v.right-1 && (r.left<v.left-1 || r.right>v.right+1)) bad++; } return bad;})()`;
  for (let i = 0; i < (s0?.total || 0) + 2; i++) {
    await t.b.swipe(t.W - 60, 50, t.H / 2); await t.sleep(420);
    const s = await st(); clipped += await t.eval(clipCheck);
    if (s.page === cur) break;
    steps++; if (s.page !== cur + 1 || s.counter !== `${s.page + 1} / ${s0.total}`) { ok = false; console.log('    adım hatası', cur, JSON.stringify(s)); }
    cur = s.page;
  }
  t.check(`${tag}: ileri her kaydırma +1, sonda ${s0?.total}`, ok && cur === s0.total - 1, `${steps} adım, son ${cur + 1}`);
  t.check(`${tag}: kenardan kesik satır yok`, clipped === 0, `${clipped} kesik`);
  // fast repeated swipes backwards
  for (let i = 0; i < 4; i++) { await t.b.swipe(50, t.W - 60, t.H / 2, 3); await t.sleep(60); }
  await t.sleep(500);
  const fast = await st();
  t.check(`${tag}: hızlı kaydırmadan sonra sayfa tam hizalı`, await t.eval(`(()=>{const f=document.getElementById('reader-flow'); const m=new DOMMatrix(getComputedStyle(f).transform); const W=parseFloat(f.style.width); return Math.abs(m.m41 + ${fast.page}*W) < 1;})()`), JSON.stringify(fast));
  return { st, total: s0?.total };
}

async function closeReopen(t, tag, st, openSel) {
  const before = await st();
  const xInfo = await t.eval(`(()=>{const r=document.querySelector('#reader-close')?.getBoundingClientRect(); if(!r) return 'yok'; const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return {top:Math.round(r.top), hit:hit?.closest('button')?.id||String(hit?.className||hit?.tagName), panel:!document.getElementById('reader-panel')?.hidden, sheets:document.querySelectorAll('.backdrop').length};})()`);
  await t.tapEl('#reader-close'); await t.sleep(900);
  const hashAfter = await t.eval('location.hash');
  t.check(`${tag}: X → kitaplık`, hashAfter === '#/hikayeler', hashAfter + ' / ' + JSON.stringify(xInfo));
  t.check(`${tag}: X sonrası alt menü geri geldi`, await t.navVisible());
  await t.click(openSel); await t.waitFor(`document.getElementById('reader')?.lkReader?.total > 1 ? 1 : null`, 5000); await t.sleep(300);
  const again = await st();
  t.check(`${tag}: yeniden açınca aynı sayfa`, again?.page === before.page, `${before.counter} → ${again?.counter}`);
  await t.eval(`location.hash='#/hikayeler'; location.reload()`); await t.sleep(2500); // real reload
  await t.click(openSel); await t.waitFor(`document.getElementById('reader')?.lkReader?.total > 1 ? 1 : null`, 5000); await t.sleep(300);
  const reload = await st();
  t.check(`${tag}: uygulama yeniden yüklenince aynı sayfa`, reload?.page === before.page, `${before.counter} → ${reload?.counter}`);
}

export default async function () {
  const results = [];
  for (const [w, h] of [[390, 844], [375, 667]]) {
    const t = await start(`reader_${w}`, { width: w, height: h });
    await t.open('#/hikayeler');
    await t.click('.book-row .book-cover');
    const { st } = await walkBook(t, `EN ${w}`);
    // go back to a text page in the middle of the book, test the word panel
    for (let i = 0; i < 6; i++) { await t.b.swipe(50, t.W - 60, t.H / 2); await t.sleep(380); }
    const findWord = () => t.eval(`(()=>{const v=document.getElementById('reader-viewport').getBoundingClientRect(); const el=[...document.querySelectorAll('.w.gl')].find(e=>{const r=e.getBoundingClientRect(); return r.left>v.left+5&&r.right<v.right-5&&r.top>v.top+5&&r.bottom<v.bottom-60;}); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,text:el.textContent};})()`);
    let word = await findWord();
    for (let i = 0; i < 6 && !word; i++) { await t.b.swipe(50, t.W - 60, t.H / 2); await t.sleep(380); word = await findWord(); } // a page with a glossary word
    const mid = await st();
    if (word) {
      await t.b.tap(word.x, word.y); await t.sleep(500);
      t.check(`EN ${w}: kısa dokunuş kelimeyi açmaz`, await t.eval(`document.getElementById('reader-panel').hidden`));
      await t.b.hold(word.x, word.y); await t.sleep(500);
      const panel = await t.eval(`({open:!document.getElementById('reader-panel').hidden, word:document.getElementById('panel-word')?.textContent, meaning:document.getElementById('panel-meaning')?.textContent})`);
      t.check(`EN ${w}: basılı tutunca kelime paneli açıldı, başlık metindeki gibi`, panel.open && panel.word === word.text && !/yok\.$/.test(panel.meaning), JSON.stringify(panel));
      t.check(`EN ${w}: panelde "null" yazısı yok`, !/\bnull\b/.test(await t.eval(`document.getElementById('reader-panel').textContent`)));
      await t.shot('panel');
      await t.b.swipe(t.W - 60, 50, 200); await t.sleep(400);
      t.check(`EN ${w}: panel açıkken sayfa değişmez`, (await st()).page === mid.page);
      await t.click('#panel-close');
    } else t.check(`EN ${w}: sözlük kelimesi bulunamadı`, false);
    await t.shot('okuyucu');
    // menu: chapters with page numbers, no "N. sayfa" for chapters
    await t.click('#reader-menu');
    const items = await t.eval(`[...document.querySelectorAll('.chapter-choice')].map(b=>b.textContent)`);
    t.check(`EN ${w}: menüde bölüm + sayfa numarası`, items.length === 8 && /^1\. .*s\. 1$/.test(items[0]), items.slice(0, 2).join(' | '));
    await t.click('.sheet-close');
    await closeReopen(t, `EN ${w}`, st, '.book-row .book-cover');
    results.push(await t.done());
  }
  // German illustrated book
  const t = await start('reader_de');
  await t.open('#/hikayeler', { lang: 'de' });
  await t.paste('#story-json', germanBook());
  t.check('DE: resimli kitap önizlemesi', !!(await t.waitFor(`document.querySelector('#story-save')`, 4000)));
  await t.click('#story-save');
  const { st } = await walkBook(t, 'DE');
  await t.b.swipe(50, t.W - 60, t.H / 2); await t.sleep(400);
  t.check('DE: bölüm başlığı sayfada', await t.eval(`[...document.querySelectorAll('.rd-heading')].some(h=>/Kapitel 1/.test(h.textContent))`));
  t.check('DE: 4 resim yüklendi', (await t.eval(`[...document.querySelectorAll('.rd-figure img')].filter(i=>i.complete&&i.naturalWidth>0).length`)) === 4);
  t.check('DE: "auf jeden Fall" ifade olarak tanınıyor', await t.eval(`(()=>{const el=[...document.querySelectorAll('.w')].find(e=>e.textContent==='jeden'); return !!el && el.classList.contains('gl');})()`));
  t.check('DE: "freut" → sich freuen tanınıyor', await t.eval(`[...document.querySelectorAll('.w')].some(e=>e.textContent==='freut' && e.classList.contains('gl'))`));
  t.check('DE: ifade dışındaki "auf" ifadeye bağlanmıyor', await t.eval(`(()=>{const p=[...document.querySelectorAll('.rd-p')].find(x=>/freut sich auf das Fest/.test(x.textContent)); const aufs=[...p.querySelectorAll('.w')].filter(e=>e.textContent==='auf'); return aufs.length===2 && !aufs[0].classList.contains('gl') && aufs[1].classList.contains('gl');})()`));
  await t.shot('de');
  for (let i = 0; i < 6; i++) { await t.b.swipe(t.W - 60, 50, t.H / 2); await t.sleep(380); }
  await closeReopen(t, 'DE', st, '.book-row .book-cover');
  t.check('DE: İngilizce kitaplığa karışmadı', (await t.db('books', 'en')).every(b => b.lang === 'en') && (await t.db('books', 'de')).length === 2 && (await t.db('books', 'de')).some(b => b.id === 'der-verlorene-schluessel-v1'));
  results.push(await t.done());
  return { name: 'reader', passes: results.reduce((n, r) => n + r.passes, 0), fails: results.reduce((n, r) => n + r.fails, 0) };
}
