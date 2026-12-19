import test from 'node:test';
import assert from 'node:assert/strict';
import { desk, deskItem, pictureFor, labelOf, readyCard } from '../js/desk.js';
import { EXAMPLE_LEVELS, fromExternal, toExternal, parseCardPack } from '../js/model.js';
import { prepareCards } from '../js/ai.js';

test('Desk targets stay inside the image and never overlap', () => {
  assert.equal(new Set(desk.map(d => d.id)).size, 10);
  for (const [i, { box: [x,y,w,h] }] of desk.entries()) {
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 100 && y+h <= 100);
    for (const {box:[a,b,c,d]} of desk.slice(i+1)) {
      assert.ok(x+w <= a || a+c <= x || y+h <= b || b+d <= y);
    }
  }
});

for (const lang of ['en', 'de']) test('Offline ready cards, forms and translated examples in ' + lang, async () => {
  const words = desk.map(d => labelOf(d, lang));
  const result = await prepareCards(lang, words);
  const items = parseCardPack(result, lang).items;
  assert.equal(items.length, 10);
  for (const [index, item] of items.entries()) {
    assert.equal(item.status, 'new');
    assert.deepEqual(item.warnings, []);
    assert.deepEqual(item.card.examples.map(e => e.level), EXAMPLE_LEVELS);
    assert.ok(item.card.examples.every(e => e.tr && e.t));
    assert.ok(item.card.grammar.plural);
    assert.equal(pictureFor(item.card), desk[index]);
    assert.equal(deskItem(lang, item.card.word.toLowerCase()), desk[index]);
  }
});

test('Article variants share one card and book examples survive export and import', async () => {
  const text = await prepareCards('de', ['Tasse', 'die Tasse'], {context:{ Tasse:'Meine Tasse ist leer.' }});
  const result = parseCardPack(text,'de');
  assert.equal(result.items.length,1);
  const card = result.items[0].card;
  card.bookSentences = ['Die Tasse ist voll.', 'Die Tasse ist voll.', 'Hier ist eine Tasse.'];
  const roundTrip = fromExternal(toExternal(card),'de').card;
  assert.equal(roundTrip.sourceSentence, 'Meine Tasse ist leer.');
  assert.deepEqual(roundTrip.bookSentences, ['Die Tasse ist voll.', 'Hier ist eine Tasse.']);
});

test('A matching spelling alone cannot make a card a picture question', () => {
  assert.equal(deskItem('de','erledigen'), undefined);
  assert.equal(deskItem('de','der Tasse'), undefined);
  const mouse = fromExternal(readyCard('en','mouse'),'en').card;
  assert.equal(pictureFor({...mouse,meanings:[{tr:'fare (hayvan)'}]}), undefined);
  const screen = fromExternal(readyCard('en','screen'),'en').card;
  assert.equal(pictureFor({...screen, pos:'verb'}), undefined);
});

test('Updates wait for active picture rounds, including a quiz from a list', async () => {
  const { IN_USE } = await import('../js/updates.js');
  assert.ok(IN_USE.test('#/resimli-oyun'));
  assert.ok(IN_USE.test('#/resimli-oyun?pool=list%3Aabc'));
  assert.ok(!IN_USE.test('#/quiz'));
});
