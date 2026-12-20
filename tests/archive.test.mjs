import test from 'node:test';
import assert from 'node:assert/strict';
import { nouns } from '../js/archive/de-codex-01.js';
import { verbs, adjectives, adverbs } from '../js/archive/de-claude-01.js';
import { archiveCard, archiveEntry } from '../js/archive.js';
import { prepareCards } from '../js/ai.js';
import { deskItem, pictureFor } from '../js/desk.js';
import { displayWord, EXAMPLE_LEVELS, parseCardPack, mentionsWord } from '../js/model.js';
import { CARD_RULES_VERSION } from '../js/prompts.js';

const rows = [...nouns, ...verbs, ...adjectives, ...adverbs];

test('German archive 01 has 500 unique new cards, no scene or lookup collisions', async t => {
  const request = t.mock.method(globalThis, 'fetch', () => { throw Error('unexpected network request'); });
  assert.deepEqual([nouns.length, verbs.length, adjectives.length, adverbs.length], [250,140,70,40]);
  const words = rows.map(([w]) => w);
  const items = parseCardPack(await prepareCards('de', words), 'de').items;
  assert.equal(request.mock.callCount(), 0);
  assert.equal(items.length, 500);
  for (const [i, {status, card, errors, warnings}] of items.entries()) {
    const w = words[i], bare = w.replace(/^(der|die|das|sich) /, '');
    assert.equal(status, 'new', w);
    assert.deepEqual([...errors,...warnings], [], w);
    assert.equal(displayWord(card), w);
    assert.equal(archiveEntry('de', bare.toLowerCase()).label, w);
    assert.equal(deskItem('de', bare), undefined, w);
    assert.equal(pictureFor(card), undefined, w);
    assert.equal(card.gen, CARD_RULES_VERSION);
    assert.ok(card.ipa && card.frequency && card.level, w);
    assert.ok(card.meanings.every(m => m.t && m.tr && !m.tr.includes('=')), w);
    assert.equal(new Set([card.usage, ...card.collocations]).size, 3, w);
    assert.equal(new Set(card.examples.map(e=>e.t)).size, 5, w);
    assert.deepEqual(card.examples.map(e=>e.level), EXAMPLE_LEVELS, w);
    assert.equal(new Set(card.examples.map(e=>e.tr)).size, 5, w);
    const raw = archiveCard('de', w);
    for (const phrase of [card.usage, ...card.collocations, ...card.examples.map(e=>e.t)]) {
      // Irregular forms that the general-purpose imported-card filter can't identify yet.
      const exception = { wechseln:'wechsle', üben:'übe', vergessen:'Vergiss', anfangen:'fängst', dunkel:'dunkle' }[w];
      assert.ok(mentionsWord(phrase, raw, 'de') || (exception && phrase.includes(exception)), w + ' / ' + phrase);
    }
    const g = card.grammar;
    if (card.pos === 'Nomen') assert.ok(g.article && g.plural, w);
    if (card.pos === 'Verb') assert.ok(g.praesens && g.praeteritum && g.perfekt, w);
    if (card.pos === 'Adjektiv' && !['möglich','unmöglich'].includes(w)) assert.ok(g.comparative && g.superlative, w);
  }
});

test('Book context, personal cards, reflexive forms and explicit articles', async () => {
  assert.equal(archiveEntry('de','der Haus'), undefined);
  assert.equal(archiveEntry('en','Bahnhof'), undefined);
  assert.equal(archiveEntry('de','Essen','Das Essen ist fertig.'), undefined);
  assert.equal(archiveEntry('de','Morgen','Guten Morgen!'), undefined);
  assert.equal(archiveEntry('de','morgen','Bis morgen!').tr,'yarın');
  assert.equal(archiveEntry('de','weiß','Ich weiß es nicht.'), undefined);
  assert.equal(archiveEntry('de','weiß','Der Schnee ist weiß.').tr, 'beyaz');
  assert.equal(archiveEntry('de','Liebe','Ich liebe dich.'), undefined);
  assert.equal(archiveEntry('de','meinen','Ich suche meinen Hut.'), undefined);
  assert.equal(archiveEntry('de','meinen','Was meinen Sie?').label, 'meinen');
  assert.equal(archiveEntry('de','Kosten','Wer trägt die Kosten?'), undefined);
  assert.equal(archiveEntry('de','leben','Im Leben lernt man nie aus.'), undefined);
  assert.equal(archiveEntry('de','See','Die See ist rau.'), undefined);
  assert.equal(archiveEntry('en','book','I need to book a room.'), undefined);
  assert.equal(archiveCard('de','anrufen').grammar.separable, true);
  assert.equal(archiveCard('de','beeilen').grammar.separable, false);
  assert.equal(archiveCard('de','beeilen').grammar.reflexive, true);
  const context = { Haus:'Das Haus ist alt.' };
  const existing = { id:'mine', word:'Haus', edited:true };
  const items = parseCardPack(await prepareCards('de',['Haus','das Haus','beeilen','sich beeilen'],{context}), 'de', new Map([['das haus',existing]])).items;
  assert.equal(items.length,2);
  assert.equal(items[0].existing,existing);
  assert.equal(items[0].card.sourceSentence,context.Haus);
  assert.equal(items[1].card.word,'sich beeilen');
  items[0].card.examples[0].tr = 'Edited';
  assert.notEqual(archiveCard('de','Haus').examples[0].tr, 'Edited');
});

test('Mixed input sends only the missing word and its context to the configured provider', async t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data = new Map([['lk2.ai',JSON.stringify({provider:'gemini', key:'AQ.TESTKEYexample12345678901234567', models:['gemini-3.8-flash','gemini-3.5-flash-lite']})]]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true, value:{
    getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v), removeItem:k=>data.delete(k),
  }});
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis,'localStorage',descriptor);
    else delete globalThis.localStorage;
  });
  const prompts = [];
  t.mock.method(globalThis, 'fetch', async (_,opts) => {
    const prompt = JSON.parse(opts.body).contents[0].parts[0].text;
    prompts.push(prompt);
    const response = prompt.includes('Türkçe çevirileri denetle') ? {fixes:[]} :
      {cards:[{word:'Sonderfahrt', pos:'Nomen', grammar:{article:'die'}, level:'B1', frequency:3,
        meanings:[{de:'zusätzliche Fahrt',tr:'ek sefer'}], examples:[{de:'Das ist eine Sonderfahrt.',tr:'Bu bir ek sefer.'}]}]};
    return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(response)}]},finishReason:'STOP'}]});
  });
  const context = { Bahnhof:'Der Bahnhof liegt neben dem Testmuseum.', Sonderfahrt:'Heute gibt es eine Sonderfahrt.' };
  const words = ['Bahnhof','die Tasse','lernen','gern'];
  await prepareCards('de',words,{context});
  assert.equal(prompts.length,0);
  const items = parseCardPack(await prepareCards('de',[...words,'Sonderfahrt'],{context}), 'de').items;
  assert.equal(items.length,5);
  assert.equal(items[0].card.sourceSentence,context.Bahnhof);
  assert.equal(items[4].card.sourceSentence,context.Sonderfahrt);
  assert.ok(prompts[0].includes('1. Sonderfahrt') && prompts[0].includes(context.Sonderfahrt));
  assert.ok(prompts.every(p=>!p.includes('Testmuseum') && !/^\d+\. (Bahnhof|die Tasse|lernen|gern)$/m.test(p)));
});
