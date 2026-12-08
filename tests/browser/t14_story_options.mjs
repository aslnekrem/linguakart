// 2.6: compact story settings (rows + choice sheets), topics that fit the genre, "Çok uzun" written in parts,
// a picture for every chapter, the optional Pollinations key (better model) and its fallback.
import { start, enPack } from './harness.mjs';

// Gemini + Pollinations mocked in the page.
const mock = `(()=>{ window.__g = []; window.__img = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
  const png = () => Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
  window.fetch = async (url, opts = {}) => {
    const u = String(url);
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    if (u.includes('pollinations.ai')) {
      window.__img.push({ u: decodeURIComponent(u), auth: (opts.headers || {}).Authorization || '' });
      if (u.includes('gen.pollinations.ai') && window.__imgMode === 'credit') return json({ error: 'Payment required' }, 402);
      return new Response(png(), { status: 200, headers: { 'content-type': 'image/png' } });
    }
    if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    if (u.includes('/models?')) return json({ models: [{ name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] }] });
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text; window.__g.push(prompt);
    const say = t => json({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }] });
    if (/PLANINI hazırla/.test(prompt)) {
      const n = +(/TAM (\\d+) bölüm/.exec(prompt) || [, 3])[1];
      return say(JSON.stringify({ title: 'The Long Project', description: 'x', characters: 'Mia, a woman with short red hair',
        chapters: Array.from({ length: n }, (_, i) => ({ chapter: 'Part ' + (i + 1), summary: 'Something happens ' + (i + 1), scene: 'Mia in the office, scene ' + (i + 1) })) }));
    }
    if (/cümleyi doğal Türkçeye çevir/.test(prompt)) return say('“Toplantı saat dokuzda başlıyor.”');
    const part = /(\\d+)–(\\d+)\\. bölümlerini yaz/.exec(prompt);
    if (part) {
      const from = +part[1], to = +part[2];
      if (window.__failPart === from) return json({ error: { message: 'bad request' } }, 400);
      return say(JSON.stringify({ chapters: Array.from({ length: to - from + 1 }, (_, i) => ({ chapter: 'Part ' + (from + i), blocks: ['Chapter ' + (from + i) + ' starts at the office.', 'It ends with a plan ' + (from + i) + '.'] })), glossary: { office: ['ofis', 'noun'] } }));
    }
    if (/hikâye yaz/.test(prompt)) {
      const n = +(/TAM (\\d+) bölüm/.exec(prompt) || [, 3])[1];
      return say(JSON.stringify({ schema: 'linguakart.story.v1', language: 'en', title: 'Office Day', level: 'A2', description: 'x', glossary: {}, characters: 'Mia, a woman with short red hair',
        chapters: Array.from({ length: n }, (_, i) => ({ chapter: 'Part ' + (i + 1), scene: 'A small office, scene ' + (i + 1), blocks: ['The meeting starts at nine.', 'Paragraph ' + (i + 1) + '.'] })) }));
    }
    return say('{}');
  }; return true; })()`;

const latestBook = async t => (await t.db('books', 'en')).sort((a, b) => b.createdAt - a.createdAt)[0];

export default async function () {
  const t = await start('options');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['deadline', 'meeting', 'invoice']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(600);

  // ---------- compact settings (no AI connected) ----------
  await t.go('#/hikaye-yeni', 800);
  const rows = await t.eval(`[...document.querySelectorAll('#story-options .opt-row')].map(r => r.id)`);
  t.check('hikâye ayarları tek kartta satır satır (Seviye, Uzunluk, Tür, Konu)', rows.join(',') === 'story-level,story-length,story-genre,story-topic', rows.join(','));
  const wordRows = await t.eval(`[...document.querySelectorAll('#story-word-options .opt-row')].map(r => r.id)`);
  t.check('kelimeler ayrı kartta: hangi kartlar + kelime sayısı', wordRows.join(',') === 'story-source,story-count', wordRows.join(','));
  await t.shot('hikaye_form_ust');
  t.check('kelime yolları tek satır (iPhone genişliğinde)', (await t.eval(`[...document.querySelectorAll('#story-mode button')].every(b => b.getBoundingClientRect().height < 48)`)) === true);
  t.check('iki başlık: Kelimeler ve Hikâye', (await t.eval(`[...document.querySelectorAll('#story-form > .set-label')].map(e => e.textContent).join('|')`)) === 'Kelimeler|Hikâye');
  t.check('ekranı kaplayan düğme grupları yok', !(await t.exists('#story-genre .fchip')) && !(await t.exists('.segmented#story-level')));
  await t.click('#story-length'); await t.sleep(250);
  const lens = await t.eval(`[...document.querySelectorAll('.sheet .pick-row')].map(r => r.dataset.value)`);
  t.check('bağlantı yokken uzunluklar: kısa, orta, uzun', lens.join(',') === 'short,medium,long', lens.join(','));
  await t.click('.sheet-close'); await t.sleep(200);
  // topics that fit the genre
  await t.genres('İş hayatı');
  await t.click('#story-topic'); await t.sleep(250);
  const ideas = await t.eval(`[...document.querySelectorAll('#story-topic-ideas .fchip')].map(b => b.textContent)`);
  const { TOPICS } = await t.eval(`import('./js/prompts.js').then(m => ({ TOPICS: m.TOPICS }))`);
  t.check('İş hayatı için konu fikirleri hep iş konuları', ideas.length >= 6 && ideas.every(i => TOPICS['İş hayatı'].includes(i)) && !ideas.some(i => /doğum günü|yağmurlu/.test(i)), ideas.join(' | '));
  await t.shot('konu_secimi');
  await t.click('#story-topic-ideas .fchip'); await t.sleep(250);
  const topic = await t.text('#story-topic .opt-value');
  t.check('seçilen konu satırda ve talimatta', ideas.includes(topic) && (await t.storyPrompt()).includes('Konu: ' + topic), topic);
  await t.click('#story-topic'); await t.sleep(250); await t.click('#story-topic-auto'); await t.sleep(250);
  t.check('“Yapay zekâ seçsin”: türe uygun konuyu yapay zekâ seçer', (await t.text('#story-topic .opt-value')) === 'Yapay zekâ seçsin' && /türe uygun, özgün bir konuyu sen seç/.test(await t.storyPrompt()));
  await t.click('#story-topic'); await t.sleep(250); await t.type('#story-topic-input', 'ilk maaş günüm'); await t.click('#story-topic-save'); await t.sleep(250);
  t.check('kendi konusunu yazabilir', (await t.text('#story-topic .opt-value')) === 'ilk maaş günüm');
  await t.shot('hikaye_ayarlari');

  // ---------- connected: "Çok uzun" = plan + 6 parts of 5 chapters ----------
  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({provider:'gemini', key:'AIzaTESTKEY12345678901234', models:['gemini-3.5-flash-lite']}))`);
  await t.go('#/kartlar', 300); await t.go('#/hikaye-yeni', 800); await t.eval(mock);
  t.check('bağlıyken “Resimler” satırı da var', await t.exists('#story-pictures'));
  await t.click('#story-length'); await t.sleep(250);
  t.check('bağlıyken “Çok uzun · 18 bölüm” seçeneği', /Çok uzun · 18 bölüm/.test(await t.text('.sheet .pick-row[data-value="xlong"]') || ''));
  await t.click('.sheet .pick-row[data-value="xlong"]'); await t.sleep(250);
  await t.eval(`(()=>{ window.__prog = []; const el = document.querySelector('#story-progress'); new MutationObserver(() => window.__prog.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); })()`);
  await t.click('#story-auto');
  const opened = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 30000); await t.sleep(1500);
  const g = await t.eval('window.__g');
  const parts = g.filter(p => /bölümlerini yaz/.test(p));
  const prog = await t.eval('window.__prog');
  t.check('ilerleme: plan, sonra “Bölümler yazılıyor… x/18”', prog.some(p => /planı hazırlanıyor/.test(p)) && prog.some(p => /Bölümler yazılıyor… 17\/18/.test(p)), prog.filter(Boolean).slice(0, 3).join(' | '));
  t.check('önce plan, sonra uzun bölümler tek tek (18 istek)', !!opened && g.filter(p => /PLANINI hazırla/.test(p)).length === 1 && parts.length === 18 && parts.every(p => /TAM \d+ paragraf/.test(p)), `${parts.length} parça`);
  t.check('her parça bütün planı ve önceki bölümün sonunu görür', parts.slice(1).every(p => /Bütün bölümlerin planı/.test(p) && /Önceki bölümün son paragrafı/.test(p) && /It ends with a plan/.test(p)) && /ilk maaş günüm/.test(g[0]));
  const big = await latestBook(t);
  t.check('18 bölümlük kitap kaydedildi', big?.chapters.length === 18 && big.title === 'The Long Project', String(big?.chapters.length));
  await t.click('#reader-close'); await t.sleep(700);

  // a later part fails: the chapters written so far are kept
  await t.go('#/hikayeler', 600); await t.click('#stories-new'); await t.sleep(800); await t.eval(mock); await t.eval('window.__failPart = 13'); // from the library (2.22)
  await t.click('#story-auto');
  const opened2 = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 30000); await t.sleep(400);
  const cut = await t.text('#toasts');
  await t.sleep(1000);
  const cutBook = await latestBook(t);
  t.check('bir parça başarısız olursa yazılan 12 bölüm kaydedilir ve söylenir', !!opened2 && cutBook.chapters.length === 12 && /12 bölüm kaydedildi/.test(cut || '') && !!cutBook.continuation, `${cutBook.chapters.length} · ${cut}`);
  await t.click('#reader-close'); await t.sleep(900);
  // ... and can be finished later from the library
  const row = `.book-row[data-id="${cutBook.id}"]`;
  t.check('kitaplıkta “yarım · 12/18 bölüm”', /yarım · 12\/18 bölüm/.test(await t.text(row + ' .book-info') || ''));
  await t.eval('window.__failPart = 0'); await t.click(row + ' .icon-btn'); await t.sleep(300);
  await t.eval(`[...document.querySelectorAll('.sheet button')].find(b => b.textContent.includes('Hikâyeyi tamamla (12/18'))?.click()`);
  const finished = await t.waitFor(`/Hikâye tamamlandı/.test(document.querySelector('#toasts')?.textContent || '') ? 1 : null`, 20000); await t.sleep(600);
  const whole = (await t.db('books', 'en')).find(b => b.id === cutBook.id);
  t.check('“Hikâyeyi tamamla”: kalan 6 bölüm aynı kitaba eklendi', !!finished && whole.chapters.length === 18 && !whole.continuation && /It ends with a plan 18/.test(whole.chapters[17].blocks.join(' ')), String(whole.chapters.length));

  // ---------- a picture for every chapter (free service) ----------
  await t.go('#/hikaye-yeni', 800); await t.eval(mock); await t.eval('window.__failPart = 0');
  await t.pick('#story-length', 'medium');
  await t.click('#story-pictures'); await t.sleep(250);
  t.check('resim seçenekleri: resimsiz / birkaç / her bölüme (5) + bekleme süresi', (await t.eval(`[...document.querySelectorAll('.sheet .pick-row')].map(r => r.dataset.value).join(',')`)) === 'none,few,all' && /5 resim · yaklaşık \d+ dakika ek bekleme/.test(await t.text('.sheet .pick-row[data-value="all"]')) && /ücretsiz bir servisten/.test(await t.text('.sheet') || ''));
  await t.click('.sheet .pick-row[data-value="all"]'); await t.sleep(250);
  t.check('özet: 5 resim', /5 resim/.test(await t.text('#story-length-hint') || ''));
  await t.click('#story-auto');
  const opened3 = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 20000); await t.sleep(1500);
  const imgs = await t.eval(`[...document.querySelectorAll('.rd-figure img')].map(i => i.naturalWidth)`);
  t.check('her bölüme bir resim: 5 resim', !!opened3 && imgs.length === 5 && (await t.eval('window.__img')).length === 5, JSON.stringify(imgs));
  // reading aids: read aloud (device voice) and the Turkish of a sentence
  if (await t.exists('#reader-listen')) {
    await t.click('#reader-listen'); await t.sleep(400);
    t.check('sesli okuma: düğme açık, okunan paragraf vurgulu', (await t.eval(`document.querySelector('#reader-listen').getAttribute('aria-pressed')`)) === 'true' && (await t.eval(`document.querySelectorAll('.rd-p.reading').length`)) === 1);
    await t.click('#reader-listen'); await t.sleep(200);
    t.check('sesli okuma durur', (await t.eval(`document.querySelector('#reader-listen').getAttribute('aria-pressed')`)) === 'false' && (await t.eval(`document.querySelectorAll('.rd-p.reading').length`)) === 0);
  } else t.check('sesli okuma (bu tarayıcıda ses yok, atlandı)', true);
  await t.eval(`[...document.querySelectorAll('.w')].find(w => w.textContent === 'meeting' && w.getBoundingClientRect().width > 0)?.setAttribute('id', 'w-meeting')`);
  await t.holdEl('#w-meeting'); await t.sleep(300);
  t.check('kelime panelinde “Cümleyi çevir”', await t.exists('#panel-translate'));
  await t.click('#panel-translate'); await t.sleep(600);
  t.check('cümlenin Türkçesi görünür', (await t.text('#panel-translation')) === 'Toplantı saat dokuzda başlıyor.' && (await t.eval('window.__g')).some(p => /The meeting starts at nine\./.test(p) && /cümleyi doğal Türkçeye çevir/.test(p)), await t.text('#panel-translation'));
  await t.shot('cumle_cevir');
  await t.click('#panel-close'); await t.sleep(200);
  await t.click('#reader-close'); await t.sleep(700);

  // ---------- own Pollinations key: better model; empty balance -> free pictures ----------
  await t.go('#/ai', 700);
  t.check('ücretli resim anahtarı bölümü yok (ücretsiz resimler)', !(await t.exists('#ai-images')));
  await t.eval(`localStorage.setItem('lk2.imgKey', 'sk_TESTKEY1234567890')`);
  await t.go('#/hikaye-yeni', 800); await t.eval(mock);
  await t.pick('#story-length', 'short'); await t.pick('#story-pictures', 'few');
  await t.click('#story-auto');
  await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 20000); await t.sleep(1200);
  const keyed = await t.eval('window.__img');
  t.check('anahtarla kaliteli model (Z-Image Turbo), anahtar başlıkta', keyed.length === 3 && keyed.every(x => x.u.includes('gen.pollinations.ai') && x.u.includes('model=tongyi-mai/z-image-turbo') && x.auth === 'Bearer sk_TESTKEY1234567890'), JSON.stringify(keyed.map(x => x.u.slice(8, 40))));
  await t.click('#reader-close'); await t.sleep(700);
  await t.go('#/hikaye-yeni', 800); await t.eval(mock); await t.eval(`window.__imgMode = 'credit'`);
  await t.click('#story-auto');
  await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 20000); await t.sleep(300);
  const notice = /bakiyen bitti/.test(await t.text('#toasts') || ''); await t.sleep(900);
  const after = await t.eval('window.__img');
  t.check('bakiye bitince söyler ve ücretsiz resimlerle devam eder', !!notice && after[0].u.includes('gen.pollinations.ai') && after.slice(1).length >= 1 && after.slice(1).every(x => x.u.includes('image.pollinations.ai') && !x.auth), after.map(x => x.u.slice(8, 30)).join(' '));
  t.check('3 resim okuyucuda', (await t.eval(`document.querySelectorAll('.rd-figure img').length`)) === 3);
  await t.click('#reader-close'); await t.sleep(600);
  await t.eval(`localStorage.removeItem('lk2.imgKey')`);
  return t.done();
}
