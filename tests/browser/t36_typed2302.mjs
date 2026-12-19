import { start, enPack, dePack } from './harness.mjs';

export default async function () {
  const t = await start('typed2302', { width: 375, height: 667 });
  await t.open('#/ekle', { lang: 'en' });

  async function save(data, meanings) {
    const pack = JSON.parse(data);
    pack.cards.forEach((card, i) => { card.meanings = [{ ...card.meanings[0], tr: meanings[i] }]; });
    await t.go('#/ekle');
    await t.paste('#add-json', JSON.stringify(pack));
    await t.waitFor("document.querySelector('#pv-save')");
    await t.click('#pv-save');
    await t.waitFor("document.querySelector('#words-list .word-row')");
  }

  async function answer(lang, word, prompt, given, ok) {
    const card = (await t.db('cards', lang)).find(c => c.word === word);
    await t.go('#/quiz-oyna?pool=ids:' + card.id + '&n=1&types=type');
    const question = await t.text('#quiz-prompt');
    await t.type('#quiz-input', given);
    await t.click('#quiz-check');
    const result = await t.text('#quiz-feedback');
    t.check(word + ' / ' + given + ' cevabı', question === prompt &&
      await t.exists(ok ? '#quiz-input.right' : '#quiz-input.wrong') &&
      (ok ? result.startsWith('Doğru!') : result.startsWith('Doğru cevap:' + word)), result);
    if (!ok) await t.shot(word);
    await t.click('#quiz-next');
    await t.waitFor("/kaydedildi/.test(document.querySelector('#quiz-save')?.textContent || '')");
    const quiz = (await t.db('quizzes', lang)).find(q => q.pool === 'ids:' + card.id);
    const review = (await t.db('reviews', lang)).find(r => r.cardId === card.id);
    t.check(word + ' puanı ve tekrar kaydı', quiz?.total === 1 && quiz.correct === Number(ok) &&
      quiz.wrongIds.join() === (ok ? '' : card.id) && review?.count === 1 &&
      review.correct === Number(ok) && review.interval === Number(ok) && review.wrong === Number(!ok));
  }

  await save(enPack(['house', 'desert', 'dessert', 'light']), ['ev', 'çöl', 'tatlı', 'ışık']);
  await answer('en', 'house', 'ev', 'horse', false); // not in the archive
  await answer('en', 'desert', 'çöl', 'dessert', false); // in the archive, outside this quiz
  await t.setLang('de');
  await save(dePack([['schön'], ['Tür', 'die'], ['Uhr', 'die'], ['Insel', 'die']]), ['güzel', 'kapı', 'saat', 'ada']);
  await answer('de', 'schön', 'güzel', 'schon', false);
  await answer('de', 'Tür', 'kapı', 'Tuer', true);
  return t.done();
}
