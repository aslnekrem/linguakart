// REAL AI test (not part of run.mjs): connects with a real Gemini key, adds EN and DE words,
// writes an illustrated story. Uses the free Gemini tier. The key is read from the environment only
// and the temporary browser profile is deleted afterwards.
// Usage: LK_GEMINI_KEY=... node tests/browser/real_gemini.mjs   (test server on 127.0.0.1:18898)
import fs from 'node:fs';
import path from 'node:path';
import { start, OUT } from './harness.mjs';

const KEY = process.env.LK_GEMINI_KEY;
if (!KEY) { console.log('LK_GEMINI_KEY yok: gerçek yapay zekâ testi çalıştırılmadı.'); process.exit(0); }

// Logs model, HTTP status and duration of every Gemini call (never the key).
const spy = `(()=>{ if (window.__real) return; window.__real = []; const f = window.fetch;
  window.fetch = async (url, opts) => { const u = String(url); if (!u.includes('generativelanguage') && !u.includes('pollinations')) return f(url, opts);
    const e = { what: u.includes('pollinations') ? 'resim' : u.includes(':generateContent') ? u.split('/models/')[1].split(':')[0] : 'models-list', t0: performance.now() }; window.__real.push(e);
    try { const r = await f(url, opts); e.status = r.status; return r; } catch (err) { e.status = 'hata: ' + err.name; throw err; }
    finally { e.s = ((performance.now() - e.t0) / 1000).toFixed(1); delete e.t0; } }; })()`;
const DONE = `document.querySelector('#add-result') || /^Eklendi:/.test(document.querySelector('#toasts')?.textContent || '') ? 1 : (document.querySelector('.toast-error')?.textContent || null)`;
const secs = t0 => ((Date.now() - t0) / 1000).toFixed(1) + ' sn';

async function main(t) {
  await t.open('#/ai'); await t.eval(spy);
  await t.type('#ai-key', KEY); await t.sleep(150);
  t.check('yeni Google anahtarı (AQ.) tanınıyor', /Google Gemini/.test(await t.text('#ai-detected') || ''), await t.text('#ai-detected'));
  let t0 = Date.now();
  await t.click('#ai-save');
  const ok = await t.waitFor(`document.querySelector('#ai-connected') ? 1 : (document.querySelector('#ai-status')?.textContent.includes('Bağlanılıyor') ? null : document.querySelector('#ai-status')?.textContent || null)`, 60000);
  const models = await t.eval(`JSON.parse(localStorage.getItem('lk2.ai')||'{}').models`);
  t.check('gerçek Gemini ile bağlandı', ok === 1, `${secs(t0)} · ${ok === 1 ? 'sıra: ' + JSON.stringify(models) : ok}`);
  if (ok !== 1) return;

  // ---------- English words ----------
  await t.go('#/ekle', 800);
  await t.type('#add-words', 'deadline\nlook forward to\nreliable'); await t.sleep(200);
  t0 = Date.now(); await t.click('#add-auto');
  const added = await t.waitFor(DONE, 180000);
  const en = await t.db('cards', 'en');
  t.check('3 İngilizce kelime gerçek yapay zekâyla eklendi', added === 1 && en.length === 3, secs(t0) + ' · ' + (added === 1 ? en.map(c => c.word).join(', ') : added));
  const good = c => c.meanings?.length && c.meanings.every(m => m.tr) && (c.examples || []).length >= 3 && c.examples.every(x => x.tr);
  t.check('her kartta anlam, Türkçe çeviri, örnek cümleler var', en.length === 3 && en.every(good));
  for (const c of en) console.log(`    ${c.word} [${c.pos || '-'} · ${c.level || '-'} · sıklık ${c.frequency ?? '-'}] ${c.meanings.map(m => m.tr).join(' / ')} | ${c.examples?.[0]?.t || ''} -> ${c.examples?.[0]?.tr || ''}`);
  await t.click('#add-result-ok'); await t.sleep(2800);

  // ---------- German words ----------
  await t.go('#/kartlar', 700); await t.setLang('de'); await t.sleep(700);
  await t.go('#/ekle', 800);
  await t.type('#add-words', 'Besprechung\nzuverlässig\nsich bewerben'); await t.sleep(200);
  t0 = Date.now(); await t.click('#add-auto');
  const addedDe = await t.waitFor(DONE, 180000);
  const de = await t.db('cards', 'de');
  t.check('3 Almanca kelime eklendi (İngilizceden ayrı)', addedDe === 1 && de.length === 3 && (await t.db('cards', 'en')).length === 3, secs(t0) + ' · ' + (addedDe === 1 ? de.map(c => (c.grammar?.article ? c.grammar.article + ' ' : '') + c.word).join(', ') : addedDe));
  const bes = de.find(c => /Besprechung/.test(c.word));
  t.check('“Besprechung” artikeli “die”', bes?.grammar?.article === 'die', JSON.stringify({ word: bes?.word, grammar: bes?.grammar }));
  for (const c of de) console.log(`    ${c.grammar?.article ? c.grammar.article + ' ' : ''}${c.word} [${c.pos || '-'} · ${c.level || '-'}] ${c.meanings.map(m => m.tr).join(' / ')} | ${c.examples?.[0]?.t || ''} -> ${c.examples?.[0]?.tr || ''}`);
  await t.click('#add-result-ok'); await t.sleep(2800);

  // ---------- illustrated story (German, work life, short) ----------
  await t.go('#/hikaye-yeni', 900);
  await t.pick('#story-length', 'short');
  await t.pick('#story-genre', 'İş hayatı');
  await t.pick('#story-pictures', 'all');
  t0 = Date.now(); await t.click('#story-auto');
  const opened = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 480000); await t.sleep(2500);
  const book = await t.eval(`({ title: document.querySelector('.rd-title, h1')?.textContent.trim(), p: document.querySelector('.rd-p')?.textContent.trim().slice(0, 220), imgs: [...document.querySelectorAll('.rd-figure img')].map(i => i.naturalWidth) })`);
  t.check('resimli Almanca hikâye yazıldı ve okuyucuda açıldı', opened === 1, `${secs(t0)} · ${book.title} · ${book.p}`);
  const pics = (await t.eval('window.__real')).filter(e => e.what === 'resim');
  t.check('gerçek resimler (Pollinations) geldi ve okuyucuda görünüyor', book.imgs.length >= 2 && book.imgs.every(w => w > 0) && pics.some(e => e.status === 200), JSON.stringify(book.imgs) + ' · ' + pics.map(e => e.status + '/' + e.s + 's').join(' '));
  await t.shot('hikaye_ilk_sayfa');
  for (let i = 0; i < 3; i++) {
    if (!await t.eval(`!!document.querySelectorAll('.rd-figure img')[${i}]`)) break;
    await t.eval(`document.querySelectorAll('.rd-figure img')[${i}].scrollIntoView({block:'center'})`); await t.sleep(400); await t.shot('cizim_' + (i + 1));
  }
  // optional: a "Çok uzun" story (30 chapters, written in parts) — LK_REAL_LONG=1
  if (process.env.LK_REAL_LONG) {
    await t.click('#reader-close'); await t.sleep(800);
    await t.go('#/hikaye-yeni', 900);
    await t.pick('#story-pictures', 'none'); await t.pick('#story-length', 'xlong');
    t0 = Date.now(); await t.click('#story-auto');
    const done = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 900000); await t.sleep(1500);
    const b = (await t.db('books', 'de')).sort((x, y) => y.createdAt - x.createdAt)[0];
    const words = b.chapters.reduce((n, c) => n + c.blocks.join(' ').split(/ +/).length, 0);
    const pages = await t.eval(`document.getElementById('reader')?.lkReader?.total || 0`);
    t.check('Çok uzun hikâye gerçek yapay zekâyla bölüm bölüm yazıldı', !!done && b.chapters.length >= 25, `${secs(t0)} · ${b.chapters.length} bölüm · ${words} kelime · ${pages} sayfa · ${b.title}`);
    console.log('    bölüm 15 başı: ' + (b.chapters[14]?.blocks[0] || '').slice(0, 200));
  }
  console.log('    istekler: ' + JSON.stringify(await t.eval('window.__real')));
  console.log('    kullanım: ' + await t.eval(`localStorage.getItem('lk2.aiUsage')`));
}

const t = await start('real');
t.b.log.splice(0); const keep = t.b.log.push.bind(t.b.log); t.b.log.push = (...l) => keep(...l.filter(x => !/generativelanguage\.googleapis\.com.*(503|429)|HTTP (503|429)|HTTP 402.*pollinations/.test(`${x.kind} ${x.text}`)));
let r;
try { await main(t); } finally {
  r = await t.done();
  fs.rmSync(path.join(OUT, 'profile-real'), { recursive: true, force: true, maxRetries: 20, retryDelay: 300 }); // the key never stays on disk
}
console.log(`\nTOPLAM: ${r.passes} geçti, ${r.fails} başarısız. Ekran görüntüleri: ${path.join(OUT, 'shots')}`);
process.exit(r.fails ? 1 : 0);
