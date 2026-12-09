// 2.3: profiles (separate data per person), work focus, illustrated stories (AI draws SVG; mocked),
// sharing the AI connection with a link.
import { start, enPack } from './harness.mjs';

// Gemini mocked in the page: model list, cards (JSON), stories (JSON) and drawings (plain SVG; chapter 2 unsafe on purpose).
const mock = `(()=>{ window.__g = []; const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('image.pollinations.ai')) {
      (window.__img ||= []).push(decodeURIComponent(u));
      if (window.__imgMode === 'down') throw new TypeError('Failed to fetch');
      if (window.__img.length === 1) return new Response('{}', { status: 402, headers: { 'retry-after': '1' } });
      const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
      return new Response(png, { status: 200, headers: { 'content-type': 'image/png' } });
    }
    if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
    if (u.includes('/models?')) return json({ models: [{ name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] }] });
    if (/Türkçe çevirileri denetle/.test(String(opts.body || ''))) return json({ candidates: [{ content: { parts: [{ text: '{"fixes":[]}' }] }, finishReason: 'STOP' }] }); // 2.22.3: translation check
    const body = JSON.parse(opts.body), prompt = body.contents[0].parts[0].text; window.__g.push({ prompt, json: !!body.generationConfig });
    const say = t => json({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }] });
    if (/SVG code/.test(prompt)) {
      const n = window.__g.filter(x => /SVG code/.test(x.prompt)).length;
      return say(n === 2 ? '<svg viewBox="0 0 800 600"><script>alert(1)</script></svg>'
        : 'Here you go:\\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#9cf"/><circle cx="400" cy="300" r="120" fill="#fc6"/></svg>');
    }
    if (/hikâye yaz/.test(prompt)) return say(JSON.stringify({ schema: 'linguakart.story.v1', language: 'en', title: 'Office Day', level: 'A2', description: 'x', glossary: {}, characters: 'Mia, a woman with short red hair',
      chapters: [1, 2, 3].map(i => ({ chapter: 'Part ' + i, scene: 'A small office with a window, scene ' + i, blocks: ['The meeting starts at nine. Deadline is near.', 'Paragraph ' + i + '.'] })) }));
    if (window.__breakOnce && !/hikâye yaz|SVG code|single word OK/.test(prompt)) { window.__breakOnce = false; return say('{"format":"linguakart-v1","cards":[{"word":"x","meanings":[{"tr":örtmek}]}]}'); }
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    return say(JSON.stringify({ format: 'linguakart-v1', language: 'en', cards: words.map(w => ({ word: w, pos: 'noun', level: 'A2', frequency: 3, meanings: [{ en: 'm ' + w, tr: w + ' tr', frequency: 3 }],
      examples: ['A1','A2','A2+','B1','B2'].map(l => ({ level: l, en: 'The ' + w + ' is here (' + l + ').', tr: 'x' })) })) }));
  }; return true; })()`;

export default async function () {
  const t = await start('people');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['deadline', 'meeting', 'invoice', 'colleague']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(600);
  // ---------- profiles ----------
  await t.go('#/kartlar', 700);
  t.check('Bugün ekranında profil düğmesi', await t.exists('#home-who'));
  await t.click('#home-who'); await t.sleep(300);
  t.check('“Kim öğreniyor?” penceresi, tek profil “Ben”', /Kim öğreniyor/.test(await t.text('.sheet') || '') && (await t.eval(`document.querySelectorAll('.people-list li').length`)) === 1);
  await t.type('#people-new', 'Ayşe'); await t.click('#people-add'); await t.sleep(2500);
  // a new profile starts with the welcome steps; no name step (the name was just given): hello, language, sample card, Home Screen
  // (the test browser presents itself as an iPhone), key, done = 6
  t.check('yeni profil hoş geldin adımlarıyla açılır (ad adımı yok)', (await t.eval('location.hash')) === '#/hosgeldin' && (await t.eval(`document.querySelectorAll('.wl-dots span').length`)) === 6, `${await t.eval('location.hash')} · ${await t.eval(`document.querySelectorAll('.wl-dots span').length`)}`);
  await t.click('#wl-skip'); await t.sleep(700);
  t.check('yeni profil açıldı ve boş', /Ayşe/.test(await t.text('#home-who') || '') && /koleksiyonun boş/.test(await t.text('#home-hero') || ''));
  t.check('yeni profilin ayrı veritabanı var', await t.eval(`indexedDB.databases ? indexedDB.databases().then(l=>l.some(d=>/^linguakart2-p/.test(d.name))) : true`));
  await t.setLang('de'); await t.sleep(600);
  t.check('Ayşe Almancaya geçti', (await t.eval(`document.documentElement.dataset.lang`)) === 'de');
  // work focus
  await t.go('#/profil', 600);
  t.check('profil ekranında kişi ve Ayarlar', /Ayşe/.test(await t.text('#profile-me') || '') && await t.exists('#profile-settings'));
  await t.click('#profile-settings'); await t.sleep(500);
  t.check('Ayarlar: odak varsayılanı “İkisi de”', /İkisi de/.test(await t.text('#set-focus .on') || ''));
  await t.click('#set-focus button:nth-child(2)'); await t.sleep(300);
  await t.go('#/ekle'); await t.type('#add-words', 'die Besprechung'); await t.sleep(200);
  t.check('iş odağında örnek cümleler iş hayatından istenir', /iş hayatından/.test(await t.addPrompt()));
  await t.type('#add-words', '');
  await t.go('#/hikaye-yeni', 600);
  t.check('iş odağında hikâye türü “İş hayatı”', /İş hayatı/.test(await t.text('#story-genre .opt-value') || '') && /iş yerinde geçsin/.test(await t.storyPrompt()));
  // back to the first profile: its data and language are untouched
  await t.go('#/kartlar', 500); await t.click('#home-who'); await t.sleep(300);
  await t.click('.people-list li:first-child .people-pick'); await t.sleep(2500);
  t.check('ilk profile dönüldü: 4 kart, İngilizce', (await t.eval(`document.documentElement.dataset.lang`)) === 'en' && (await t.text('#home-cards small')) === 'Bütün kartlar (4)');
  t.check('ilk profilde odak ayrı (İkisi de)', /İkisi de/.test((await (async () => { await t.go('#/ayarlar', 500); return t.text('#set-focus .on'); })()) || ''));
  // delete the second profile (with its data)
  await t.go('#/kartlar', 500); await t.click('#home-who'); await t.sleep(300);
  await t.click('.people-list li:nth-child(2) .icon-btn'); await t.sleep(300);
  await t.click('.sheet .btn.danger'); await t.sleep(800);
  t.check('profil ve verisi silindi', (await t.eval(`document.querySelectorAll('.people-list li').length`)) === 1 && await t.eval(`indexedDB.databases ? indexedDB.databases().then(l=>!l.some(d=>/^linguakart2-p/.test(d.name))) : true`));
  await t.click('.sheet-close');
  await t.eval(`localStorage.setItem('lk2.ai', JSON.stringify({provider:'gemini', key:'AIzaTESTKEY12345678901234', models:['gemini-3.8-flash']}))`);
  // ---------- a broken (non-JSON) answer is asked again once ----------
  await t.go('#/ekle', 700); await t.eval(mock); await t.eval('window.__breakOnce = true');
  await t.type('#add-words', 'stakeholder'); await t.sleep(150); await t.click('#add-auto');
  const fixed = await t.waitFor(`/1 kart eklendi/.test(document.querySelector('#add-result')?.textContent || '') ? 1 : null`, 8000);
  t.check('bozuk cevap gelince bir kez yeniden istenir, kelime eklenir', !!fixed && (await t.eval('window.__g.length')) === 2 && (await t.db('cards', 'en')).some(c => c.word === 'stakeholder'), String(await t.eval('window.__g.length')));
  await t.click('#add-result-close');
  // ---------- illustrated story: real pictures from the free image service (mocked) ----------
  await t.go('#/hikayeler', 600); await t.click('#stories-new'); await t.sleep(700); await t.eval(mock); await t.eval(`window.__img = []; window.__imgMode = 'ok'`); // from the library (2.22: × returns there)
  t.check('bağlıyken sohbetle yazma bölümü yok (sade)', !(await t.exists('#story-prompt')) && !(await t.exists('#story-gpt-alt')));
  t.check('uzunluk altında kelime ve süre bilgisi', /bölüm · yaklaşık \d+(–\d+)? sayfa · \d+ dakikalık okuma/.test(await t.text('#story-length-hint') || ''), await t.text('#story-length-hint'));
  t.check('“Resimler” seçeneği', await t.exists('#story-pictures'));
  await t.pick('#story-length', 'short');
  await t.pick('#story-pictures', 'few');
  await t.click('#story-auto');
  const busyLabel = await t.waitFor(`/Resimleri bekleme/.test(document.querySelector('#story-auto')?.textContent || '') ? 1 : null`, 6000);
  t.check('resim beklerken düğme “Resimleri bekleme” olur', !!busyLabel);
  const opened = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 15000); await t.sleep(2000);
  const g = await t.eval('window.__g'), img = await t.eval('window.__img');
  t.check('hikâye isteği karakterleri ve sahneleri ister', g.some(x => /hikâye yaz/.test(x.prompt) && /"scene"/.test(x.prompt) && /"characters"/.test(x.prompt) && x.json));
  t.check('3 bölüm = 3 gerçek resim; meşgulken bekleyip yeniden denedi; karakterler her resimde', !!opened && img.length === 4 && img.slice(1).every(u => /Characters: Mia/.test(u) && /Cartoon illustration/.test(u)) && !g.some(x => /SVG code/.test(x.prompt)), String(img.length));
  const imgs = await t.eval(`[...document.querySelectorAll('.rd-figure img')].map(i=>i.naturalWidth)`);
  t.check('3 resim okuyucuda görünüyor', imgs.length === 3 && imgs.every(w => w > 0), JSON.stringify(imgs));
  await t.click('#reader-close'); await t.sleep(800);
  t.check('kitaplıkta resim kapak oldu', await t.eval(`[...document.querySelectorAll('.book-cover')].some(c=>/url\\("blob:/.test(c.style.backgroundImage))`));
  // ---------- service unreachable: the AI draws simple SVGs instead; an unsafe drawing is dropped ----------
  await t.go('#/hikaye-yeni', 700); await t.eval(mock); await t.eval(`window.__img = []; window.__imgMode = 'down'`);
  await t.click('#story-auto');
  const opened2 = await t.waitFor(`location.hash.startsWith('#/oku/') ? 1 : null`, 20000); await t.sleep(2000);
  const g2 = await t.eval('window.__g');
  t.check('servis yoksa yapay zekâ çizer (3 çizim, düz metin)', !!opened2 && g2.filter(x => /SVG code/.test(x.prompt)).length === 3 && g2.filter(x => /SVG code/.test(x.prompt)).every(x => !x.json));
  const imgs2 = await t.eval(`[...document.querySelectorAll('.rd-figure img')].map(i=>i.naturalWidth)`);
  t.check('güvenli 2 çizim görünüyor, zararlı olan atlandı', imgs2.length === 2 && imgs2.every(w => w > 0), JSON.stringify(imgs2));
  await t.shot('resimli_hikaye');
  await t.click('#reader-close'); await t.sleep(800);
  // ---------- share the AI connection ----------
  await t.go('#/ai', 600);
  t.check('bağlantıyı paylaşma bölümü', await t.exists('#ai-share'));
  const link = await t.eval(`location.origin + location.pathname + '#/ai?baglan=' + btoa('AIzaTESTKEY12345678901234').split('+').join('-').split('/').join('_').split('=').join('')`);
  await t.eval(`localStorage.removeItem('lk2.ai')`);
  await t.eval(`location.href = ${JSON.stringify(link)}`); await t.sleep(900); await t.eval(mock);
  t.check('bağlantı açılınca “Bu cihazı bağla”', await t.exists('#ai-invite-yes') && /Google Gemini/.test(await t.text('#ai-invite') || ''));
  await t.click('#ai-invite-yes'); await t.sleep(900);
  t.check('paylaşılan bağlantıyla bağlandı', /Bağlı: Google Gemini/.test(await t.text('#ai-connected') || '') && !(await t.eval('location.hash')).includes('baglan'));
  await t.shot('ai_paylas');
  return t.done();
}
