// English core flow: add -> prompt -> paste -> preview -> save -> edit -> list -> study -> quiz -> delete.
import { start, enPack, dePack } from './harness.mjs';

export default async function () {
  const t = await start('cards_en');
  await t.open('#/ekle');
  await t.type('#add-words', 'look forward to\nresilient\nrun out of\ntake off');
  await t.sleep(300);
  const chips = await t.eval(`[...document.querySelectorAll('#add-chips .wchip span:first-child')].map(s=>s.textContent)`);
  t.check('ifadeler bölünmüyor (4 giriş)', JSON.stringify(chips) === JSON.stringify(['look forward to', 'resilient', 'run out of', 'take off']), JSON.stringify(chips));
  const prompt = await t.addPrompt();
  t.check('talimatta her ifade ayrı satırda', /1\. look forward to\n2\. resilient\n3\. run out of\n4\. take off/.test(prompt || ''));
  t.check('talimat çok uzun değil', (prompt || '').length < 6000, String((prompt || '').length));
  // ChatGPT answered only 3 of 4, wrapped in chat text and a code fence
  await t.paste('#add-json', 'Here are your cards:\n```json\n' + enPack(['look forward to', 'resilient', 'run out of']) + '\n```');
  t.check('önizleme açıldı', !!(await t.waitFor(`document.querySelector('#pv-save')`, 3000)));
  t.check('eksik kelime uyarısı (take off)', /take off/.test(await t.text('#pv-missing') || ''));
  t.check('kaydet düğmesi 3 kart', (await t.text('#pv-save')) === '3 kartı kaydet');
  await t.sleep(500); await t.shot('01_onizleme');
  t.check('onay vermeden kayıt yok', (await t.db('cards', 'en')).length === 0);
  await t.click('#pv-save');
  await t.waitFor(`document.querySelector('#add-words')?.value === 'take off'`, 3000);
  t.check('eksik kelime kutuda kaldı', (await t.eval(`document.querySelector('#add-words')?.value`)) === 'take off');
  await t.go('#/kelimeler');
  const cards = await t.db('cards', 'en');
  t.check('3 kart kaydedildi', cards.length === 3, cards.map(c => c.word).join(', '));
  t.check('kelime listesinde 3 satır', (await t.eval(`document.querySelectorAll('#words-list .word-row').length`)) === 3);
  t.check('taslakta yalnız eksik kelime var', (await t.eval(`localStorage.getItem('lk2.addDraft.en')`)) === 'take off');
  await t.shot('02_kelimeler');
  const lft = cards.find(c => c.word === 'look forward to');

  // re-import the same pack: everything "existing", nothing saved unless update is chosen
  await t.go('#/ekle');
  await t.type('#add-words', '');
  await t.paste('#add-json', enPack(['look forward to', 'resilient', 'run out of', 'book', 'table']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000);
  t.check('tekrar içe aktarma: 2 yeni, 3 zaten var', (await t.text('#pv-save')) === '2 kartı kaydet');
  await t.click('#pv-update');
  t.check('güncelle seçilince 5', (await t.text('#pv-save')) === '5 kartı kaydet');
  await t.click('#pv-save'); await t.sleep(700);
  const after = await t.db('cards', 'en');
  t.check('toplam 5 kart, eski kimlik korundu', after.length === 5 && after.find(c => c.word === 'look forward to')?.id === lft.id);

  // wrong language
  await t.go('#/ekle');
  await t.paste('#add-json', dePack([['Haus', 'das']]));
  t.check('Almanca paket İngilizceye eklenmez', /Almanca kart paketi/.test(await t.waitFor(`document.querySelector('.sheet')?.textContent`, 2000) || ''));
  await t.click('.sheet-close');
  t.check('yanlış dilden kayıt yok', (await t.db('cards', 'en')).length === 5 && (await t.db('cards', 'de')).length === 0);

  // edit keeps identity; renaming onto another word is refused
  await t.go('#/duzenle/' + lft.id, 900);
  await t.type('.ed-row.meaning input[data-k="tr"]', 'dört gözle beklemek (düzeltildi)');
  await t.click('#ed-save'); await t.sleep(600);
  const edited = (await t.db('cards', 'en')).find(c => c.id === lft.id);
  t.check('düzenleme kaydedildi, kimlik aynı', edited?.meanings[0].tr === 'dört gözle beklemek (düzeltildi)' && edited.createdAt === lft.createdAt);
  await t.go('#/duzenle/' + lft.id, 900);
  await t.type('#ed-word', 'book');
  await t.click('#ed-save'); await t.sleep(500);
  t.check('başka kartın kelimesine çevrilemez', /zaten var/.test(await t.text('#toasts') || '') && (await t.db('cards', 'en')).find(c => c.id === lft.id).word === 'look forward to');

  // lists: create, add from detail (explicit save), remove from list keeps the card
  await t.go('#/listeler');
  await t.click('#lists-new'); await t.type('#list-name', 'İş'); await t.click('#list-name-save'); await t.sleep(400);
  const list = (await t.db('lists', 'en'))[0];
  t.check('liste oluşturuldu', list?.name === 'İş');
  await t.go('#/kelime/' + lft.id, 800);
  t.check('kart ekranı sade: Quiz/liste yazısı ve ayrı düğmeler yok (2.19)', !(await t.exists('.meta-box')) && !(await t.exists('#detail-lists')) && !/Henüz Quiz|Hiçbir listede|Bu kartı çalış/.test(await t.text('.detail') || ''));
  await t.click('#detail-menu'); await t.eval(`[...document.querySelectorAll('.sheet .menu-item')].find(b => /Listelere/.test(b.textContent)).click()`); await t.sleep(400);
  await t.eval(`document.querySelector('.sheet .check input').click()`);
  await t.click('.sheet .row-end .btn.ghost'); // Vazgeç
  t.check('Vazgeç: listeye eklenmedi', (await t.db('lists', 'en'))[0].cardIds.length === 0);
  await t.click('#detail-menu'); await t.eval(`[...document.querySelectorAll('.sheet .menu-item')].find(b => /Listelere/.test(b.textContent)).click()`); await t.sleep(400);
  await t.eval(`document.querySelector('.sheet .check input').click()`);
  await t.click('.sheet .row-end .btn.primary'); await t.sleep(400);
  t.check('Kaydet: listeye eklendi', (await t.db('lists', 'en'))[0].cardIds.includes(lft.id));
  await t.go('#/liste/' + list.id, 800);
  t.check('liste satırlarında × yok; çıkarmak ⋯ menüsünde (2.23)', !(await t.exists('#list-words .icon-btn')) && await t.exists('#list-words .word-row'));
  await t.click('#list-menu'); await t.menuItem('/Kelimeleri seç/'); await t.sleep(300);
  await t.click('#list-words .word-row'); await t.click('#list-sel-remove'); await t.sleep(400);
  t.check('listeden çıkarınca kart arşivde kalır', (await t.db('lists', 'en'))[0].cardIds.length === 0 && (await t.db('cards', 'en')).length === 5);

  // study: full screen, flip, next, back
  await t.go('#/kartlar'); await t.click('#home-study'); await t.sleep(700);
  t.check('kart çalışmada alt menü gizli', !(await t.navVisible()));
  t.check('ön yüzde Türkçe gizli, örnekler açık', !(await t.eval(`[...document.querySelectorAll('.card-view .m-tr, .card-view .cv-back')].some(e=>e.offsetParent)`)) && await t.eval(`[...document.querySelectorAll('.card-view .cv-front .ex .t')].some(e=>e.offsetParent)`));
  t.check('kartta katlanmış bölüm yok (2.19: “Diğer anlamlar” düğmesi kalktı)', !(await t.exists('.card-view details')));
  await t.click('#study-flip');
  // flipCard swaps the faces in an animation callback. Wait for the visible result.
  t.check('çevirince Türkçe anlamlar görünür', !!await t.waitFor(`[...document.querySelectorAll('.card-view .m-tr')].some(e=>e.offsetParent) ? 1 : null`, 2000));
  t.check('çevirince yalnız Türkçe yüz (ön yüz gizli)', await t.eval(`![...document.querySelectorAll('.card-view .cv-front .t')].some(e=>e.offsetParent)`));
  await t.shot('03_calis');
  await t.click('#study-yes'); await t.sleep(300); // 2.25: "Biliyorum"
  t.check('sonraki kart: 2 / 5', /2 \/ 5/.test(await t.text('#study-progress') || ''));
  const btnsVisible = await t.eval(`(()=>{const r=document.querySelector('#study-yes').getBoundingClientRect(), l=document.querySelector('#study-no').getBoundingClientRect(); return r.bottom<=innerHeight && r.height>40 && l.left>=0 && r.right<=innerWidth;})()`);
  t.check('alt düğmeler ekranda', btnsVisible);
  await t.click('#study-close'); await t.sleep(600);
  t.check('kapatınca Kartlar ve alt menü', (await t.eval('location.hash')) === '#/kartlar' && await t.navVisible());

  t.check('iki farklı çalışma kartı günlük hedefte', /2\/10/.test(await t.text('#home-goal')));
  // quiz: abandoned quiz is not saved
  await t.go('#/quiz'); await t.click('.quiz-custom summary'); await t.eval(`document.querySelectorAll('#quiz-types input').forEach(i=>{ if(i.value!=='choice' && i.checked) i.click(); })`); await t.click('#quiz-start'); await t.sleep(700);
  t.check('quizde alt menü gizli', !(await t.navVisible()));
  await t.click('#quiz-options .option'); await t.sleep(300);
  await t.click('#quiz-close'); await t.sleep(400);
  await t.click('.sheet .btn.primary'); await t.sleep(600);
  t.check('yarıda bırakılan quiz kaydedilmedi (yalnız kart çalışmadaki “Biliyorum”)', (await t.db('quizzes', 'en')).length === 0 && (await t.db('reviews', 'en')).length === 1);
  // complete quiz: answer the first option each time
  await t.go('#/quiz'); await t.click('.quiz-custom summary'); await t.eval(`document.querySelectorAll('#quiz-types input').forEach(i=>{ if(i.value!=='choice' && i.checked) i.click(); })`); await t.quizCount(5); await t.click('#quiz-start'); await t.sleep(700);
  const optCount = await t.eval(`document.querySelectorAll('#quiz-options .option').length`);
  t.check('4 seçenek (gerçek kartlardan)', optCount === 4, String(optCount));
  for (let i = 0; i < 5; i++) {
    const before = await t.eval(`[...document.querySelectorAll('#quiz-options .option')].map(o=>o.textContent)`);
    t.check(`soru ${i + 1}: seçenekler tekrarsız`, new Set(before).size === before.length);
    await t.click('#quiz-options .option'); await t.sleep(250);
    const nextVisible = await t.eval(`(()=>{const r=document.querySelector('#quiz-next').getBoundingClientRect(); return r.height>40 && r.bottom<=innerHeight;})()`);
    if (i === 0) t.check('Sonraki düğmesi ekranın altında görünür', nextVisible);
    await t.click('#quiz-next'); await t.sleep(300);
  }
  await t.waitFor(`/kaydedildi/.test(document.querySelector('#quiz-save')?.textContent||'')`, 3000);
  await t.shot('04_quiz_sonuc');
  const qz = await t.db('quizzes', 'en'), rv = await t.db('reviews', 'en');
  t.check('tamamlanan quiz bir kez kaydedildi', qz.length === 1 && qz[0].total === 5, `${qz.length} kayıt`);
  t.check('5 kartın tekrar kaydı', rv.length === 5);
  const wrong = qz[0].wrongIds.length;
  if (wrong) {
    await t.click('#quiz-retry'); await t.sleep(700);
    const total = await t.text('#quiz-progress');
    t.check('yanlışları tekrar et = yalnız yanlışlar', total === `1 / ${wrong}`, `${total} beklenen 1 / ${wrong}`);
    await t.click('#quiz-close'); await t.sleep(300);
  } else t.check('(hepsi doğru, yanlış tekrarı yok)', true);

  // delete: removed from lists and history
  await t.go('#/kelime/' + lft.id, 800);
  await t.click('#detail-menu'); await t.click('.menu-item.danger'); await t.click('.sheet .btn.danger'); await t.sleep(600);
  t.check('kart silindi, geçmişi de', !(await t.db('cards', 'en')).some(c => c.id === lft.id) && !(await t.db('reviews', 'en')).some(r => r.cardId === lft.id));
  t.check('silince Kelimeler’e dönüldü', (await t.eval('location.hash')).startsWith('#/kelimeler'));
  return t.done();
}
