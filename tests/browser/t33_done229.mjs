// 2.29 (the user's wishes, 13.12.2026): the button that did the work shows the result itself (green ✓ for a moment, the
// sheet closes after it); after studying, the goal ring and today's circle on Bugün fill up from what they showed and the
// number counts up (none with Reduce motion; a goal reached now turns full when the fill ends). And two bugs found in the
// trial book: German „…“ inside a story's text no longer makes it "JSON biçimi bozuk", and in the reader a separable
// verb's forms ("gab auf") no longer turn every "gab" / "auf" of a book into the card.
import { start } from './harness.mjs';

const ex = w => ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: `Das ist ein Satz mit ${w} (${l}).`, tr: `Bu ${w} ile bir cümle (${l}).` }));
const pack = JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards: [
  { word: 'aufgeben', pos: 'Verb', level: 'B1', frequency: 3, meanings: [{ de: 'nicht weitermachen', tr: 'vazgeçmek', frequency: 5 }], examples: ex('aufgeben'),
    grammar: { praesens: 'gibt auf', praeteritum: 'gab auf', perfekt: 'hat aufgegeben', separable: true } },
  ...[['Tisch', 'der'], ['Lampe', 'die'], ['Fenster', 'das']].map(([w, art]) => ({ word: `${art} ${w}`, pos: 'Nomen', level: 'A2', frequency: 4,
    meanings: [{ de: `Bedeutung von ${w}`, tr: `${w} anlamı`, frequency: 4 }], examples: ex(w), grammar: { article: art, plural: w + 'n' } }))] });
const story = JSON.stringify({ schema: 'linguakart.story.de.v1', language: 'de', title: 'Die Kisten', level: 'B1', description: 'Test',
  glossary: { 'das Regal': ['raf', 'Nomen'] },
  chapters: [{ chapter: 'Kapitel 1 – Der Keller', blocks: ['„Es gab alte Kisten auf dem Regal“, sagte Elif.', 'Elif gab nicht auf. Sie sah müde aus.'] },
    { chapter: 'Kapitel 2 – Der Brief', blocks: ['„Frau Demir?“, rief er. „Willkommen!“', 'Sie lachte und gab ihm die Hand.'] }] });

export default async function () {
  const t = await start('done229');
  await t.open('#/ekle', { lang: 'de' });
  await t.eval(`localStorage.setItem('lk2.settings', JSON.stringify({ goal: 3 })); location.reload(); 1`); // a goal reached in the test
  await t.sleep(2200);
  await t.paste('#add-json', pack);
  await t.waitFor(`document.querySelector('#pv-save')`, 3000);
  await t.click('#pv-save'); await t.sleep(120);
  const saving = await t.eval(`(()=>{ const b = document.querySelector('#pv-save'); return b ? b.classList.contains('done') + '|' + b.textContent.trim() + '|' + getComputedStyle(b).backgroundColor : 'yok'; })()`);
  t.check('Ekle › önizleme › Kaydet: düğme bir an yeşil ✓ “Kaydedildi” olur, pencere ondan sonra kapanır',
    /^true\|Kaydedildi\|rgb\(21, 122, 75\)$/.test(saving), saving);
  await t.sleep(1500);
  t.check('…sonra pencere kapandı, kartlar kayıtlı', !(await t.exists('#pv-save')) && (await t.db('cards', 'de')).length === 4);

  // ---------- German quotes in a story's text; separable verbs in the reader ----------
  await t.go('#/hikayeler', 800);
  await t.paste('#story-json', story);
  t.check('Almanca tırnaklı („…“) hikâye metni kabul edilir (önce “JSON biçimi bozuk” denirdi)', !!(await t.waitFor(`document.querySelector('#story-save')`, 4000)),
    await t.eval(`[...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | ')`));
  await t.click('#story-save'); await t.sleep(150);
  t.check('Kitaplığa kaydet: düğme ✓ “Kaydedildi”', /Kaydedildi/.test(await t.text('#story-save') || ''), await t.text('#story-save'));
  t.check('…sonra kitap açılır', !!(await t.waitFor(`document.querySelector('#reader .rd-p')`, 6000)));
  await t.sleep(600);
  const marks = await t.eval(`[...document.querySelectorAll('#reader .rd-p')].map(p => [...p.querySelectorAll('.w')].filter(w => /^(gab|auf|sah)$/i.test(w.textContent)).map(w => w.textContent + (w.classList.contains('mine') ? '+' : '-')).join(' ')).join(' / ')`);
  t.check('okuyucu: “Es gab … auf dem Regal” kart değil; “Elif gab nicht auf.” aufgeben kartı; “sah … aus” kart değil; “gab ihm die Hand” kart değil',
    marks === 'gab- auf- / gab+ auf+ sah- /  / gab-', marks);
  const quote = await t.eval(`[...document.querySelectorAll('#reader .rd-p')].map(p => p.textContent).find(x => /Frau Demir/.test(x)) || ''`);
  t.check('Almanca tırnaklar metinde olduğu gibi duruyor', quote === '„Frau Demir?“, rief er. „Willkommen!“', quote);
  await t.go('#/kartlar', 900);

  // ---------- the goal ring and today's circle fill up ----------
  const ring = () => t.eval(`(()=>{ const r = document.querySelector('#home-goal'), d = document.querySelector('#home-week .wd.today');
    return { grow: r.classList.contains('grow'), p: r.style.getPropertyValue('--p'), p0: r.style.getPropertyValue('--p0'), text: r.querySelector('span').firstChild.nodeValue,
      day: d.classList.contains('grow'), full: d.classList.contains('full'), dp: d.style.getPropertyValue('--p'), dp0: d.style.getPropertyValue('--p0') }; })()`);
  const first = await ring();
  t.check('Bugün ilk açılışta: dolma hareketi yok (önceki değer yok)', !first.grow && !first.day && first.text === '0/3', JSON.stringify(first));
  // one card at a time, each a different one (a card studied twice on a day counts once)
  const ids = (await t.db('cards', 'de')).map(c => c.id);
  const study = async (...cards) => { for (const id of cards) { await t.go('#/calis?src=card:' + id, 800); await t.click('#study-yes'); await t.sleep(420); } };
  await study(ids[0], ids[1]);
  await t.go('#/kartlar', 200);
  const grow = await ring();
  t.check('çalışıp dönünce: halka ve günün dairesi önceki değerden (0) yeni değere (2/3) dolar, sayı 0’dan başlar',
    grow.grow && grow.p0 === '0' && grow.p === '67' && grow.day && ['0', '15'].includes(grow.dp0) && grow.dp === '67' && /^[01]\/3$/.test(grow.text), JSON.stringify(grow));
  await t.shot('01_halka_doluyor');
  await t.sleep(1400);
  const grown = await ring();
  t.check('…ve 2/3’te durur', grown.text === '2/3', JSON.stringify(grown));
  await t.go('#/kelimeler', 500); await t.go('#/kartlar', 500);
  t.check('değer değişmeden yeniden açılınca hareket yok', !(await ring()).grow);

  await study(ids[2]);
  await t.go('#/kartlar', 200);
  const reach = await ring();
  t.check('hedefe bu çalışmayla ulaşınca günün dairesi önce dolar (henüz ✓ değil)…', reach.day && !reach.full && reach.dp0 === '67' && reach.dp === '100', JSON.stringify(reach));
  await t.sleep(1600);
  const reached = await ring();
  t.check('…dolunca ✓ (tam dolu) olur, sayı 3/3', reached.full && reached.text === '3/3', JSON.stringify(reached));
  await t.shot('02_hedef_tamam');

  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await study(ids[3]);
  await t.go('#/kartlar', 200);
  const calm = await ring();
  t.check('“Hareketi azalt” açıkken: dolma ve sayma yok, değer hemen yerinde', !calm.grow && !calm.day && calm.text === '4/3', JSON.stringify(calm));
  await t.b.send('Emulation.setEmulatedMedia', { features: [] });

  // ---------- ✓ in a sheet: Kelimeler › Seç › Listeye ekle › Kaydet ----------
  await t.go('#/kelimeler', 800);
  await t.click('#words-select');
  await t.click('.word-row[data-id]'); await t.sleep(150);
  await t.click('#words-sel-list'); await t.sleep(300);
  await t.type('.sheet input.input', 'Mutfak');
  await t.click('.sheet .row-end .btn.primary'); await t.sleep(150);
  const flash = await t.eval(`(()=>{ const b = document.querySelector('.sheet .row-end .btn.primary'); return b ? b.classList.contains('done') + '|' + b.textContent.trim() + '|' + b.disabled : 'kapandı'; })()`);
  t.check('Listeye ekle › Kaydet: düğme ✓ “Eklendi” olur ve tekrar basılamaz; pencere hemen kapanmaz', flash === 'true|Eklendi|true', flash);
  await t.sleep(1100);
  t.check('…sonra pencere kapanır, kelime yeni listede', !(await t.exists('.sheet')) && (await t.db('lists', 'de')).some(l => l.name === 'Mutfak' && l.cardIds.length === 1));

  return t.done();
}
