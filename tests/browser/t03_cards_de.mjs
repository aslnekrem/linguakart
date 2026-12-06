// German flow + language isolation.
import { start, dePack, enPack } from './harness.mjs';

export default async function () {
  const t = await start('cards_de');
  await t.open('#/ekle');
  await t.waitFor(`document.querySelector('#add-words') ? 1 : null`, 5000);
  await t.paste('#add-json', enPack(['house', 'garden', 'window', 'street']));
  await t.waitFor(`document.querySelector('#pv-save')`, 6000); await t.click('#pv-save');
  await t.waitFor(`import('./js/state.js').then(m=>m.state.cards.length===4?1:null)`, 5000);
  t.check('önce 4 İngilizce kart', (await t.db('cards', 'en')).length === 4);
  await t.go('#/kartlar'); await t.setLang('de'); await t.sleep(700);
  await t.go('#/ekle', 800);
  t.check('Almanca ekranda İngilizce taslak yok', (await t.eval(`document.querySelector('#add-words').value`)) === '');
  await t.type('#add-words', 'auf jeden Fall\nsich freuen\nder See\ndie See\nStraße');
  await t.sleep(300);
  const chips = await t.eval(`[...document.querySelectorAll('#add-chips .wchip span:first-child')].map(s=>s.textContent)`);
  t.check('Almanca ifadeler bölünmüyor', JSON.stringify(chips) === JSON.stringify(['auf jeden Fall', 'sich freuen', 'der See', 'die See', 'Straße']), JSON.stringify(chips));
  const prompt = await t.addPrompt();
  t.check('Almanca talimat: artikel kuralı var, İngilizce örnek yok', /ARTİKELSİZ/.test(prompt) && !/run out of/.test(prompt) && /"language":"de"/.test(prompt));
  await t.paste('#add-json', dePack([['auf jeden Fall'], ['sich freuen'], ['See', 'der'], ['See', 'die'], ['Straße', 'die']]));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000);
  t.check('5 yeni Almanca kart önizlemede', (await t.text('#pv-save')) === '5 kartı kaydet');
  await t.click('#pv-save'); await t.sleep(700);
  const de = await t.db('cards', 'de');
  t.check('5 Almanca kart kaydedildi', de.length === 5, de.map(c => (c.grammar.article ? c.grammar.article + ' ' : '') + c.word).join(', '));
  t.check('der See ve die See ayrı kartlar', de.filter(c => c.word === 'See').map(c => c.grammar.article).sort().join() === 'der,die');
  t.check('ß korunuyor', de.some(c => c.word === 'Straße' && c.grammar.plural === 'Straßen'));
  t.check('İngilizce koleksiyon değişmedi', (await t.db('cards', 'en')).length === 4);
  const rows = await t.eval(`[...document.querySelectorAll('#words-list .wr-word')].map(e=>e.textContent)`);
  t.check('listede artikelle gösteriliyor', rows.includes('der See') && rows.includes('die See'), rows.join(' | '));
  await t.shot('01_kelimeler_de');
  // detail: article coloured
  const see = de.find(c => c.word === 'See' && c.grammar.article === 'die');
  await t.go('#/kelime/' + see.id, 800);
  t.check('kartta artikel renkli', (await t.eval(`document.querySelector('.cv-word .article')?.className`)) === 'article art-die');
  await t.shot('02_kart_de');
  // quiz in German
  await t.go('#/quiz'); await t.click('.quiz-custom summary'); await t.eval(`document.querySelectorAll('#quiz-types input').forEach(i=>{ if(i.value!=='choice' && i.checked) i.click(); })`); await t.click('#quiz-len button:nth-child(1)'); await t.click('#quiz-start'); await t.sleep(700);
  for (let i = 0; i < 5; i++) { await t.click('#quiz-options .option'); await t.sleep(200); await t.click('#quiz-next'); await t.sleep(250); }
  await t.waitFor(`/kaydedildi/.test(document.querySelector('#quiz-save')?.textContent||'')`, 3000);
  t.check('Almanca quiz kaydı Almancaya yazıldı', (await t.db('quizzes', 'de')).length === 1 && (await t.db('quizzes', 'en')).length === 0);
  // back to English: German data invisible
  await t.go('#/kartlar'); await t.setLang('en'); await t.sleep(700);
  await t.go('#/kelimeler', 800);
  const enRows = await t.eval(`[...document.querySelectorAll('#words-list .wr-word')].map(e=>e.textContent)`);
  t.check('İngilizcede Almanca kart görünmüyor', enRows.length === 4 && !enRows.some(w => /See|Straße/.test(w)), enRows.join(', '));
  await t.go('#/kelime/' + see.id, 800);
  t.check('Almanca kart adresi İngilizcede açılmaz', /bulunamadı/.test(await t.text('h1') || ''));
  return t.done();
}
