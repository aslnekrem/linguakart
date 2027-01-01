import test from 'node:test';
import assert from 'node:assert/strict';
import { nouns } from '../js/archive/de-codex-01.js';
import { verbs, adjectives, adverbs } from '../js/archive/de-claude-01.js';
import { nouns as nouns03 } from '../js/archive/de-codex-03.js';
import { verbs as verbs03, adjectives as adjectives03, adverbs as adverbs03 } from '../js/archive/de-claude-03.js';
import { nouns as nouns02, phrases } from '../js/archive/de-codex-02.js';
import { verbs as verbs02, adjectives as adjectives02, adverbs as adverbs02 } from '../js/archive/de-claude-02.js';
import { parseWordInput } from '../js/input.js';
import { archiveCard, archiveEntry } from '../js/archive.js';
import { prepareCards } from '../js/ai.js';
import { deskItem, pictureFor } from '../js/desk.js';
import { displayWord, EXAMPLE_LEVELS, parseCardPack, mentionsWord } from '../js/model.js';
import { CARD_RULES_VERSION } from '../js/prompts.js';

import { nouns as codex04 } from '../js/archive/de-codex-04.js';
import { nouns as claude04 } from '../js/archive/de-claude-04.js';

import { nouns as nouns05a } from '../js/archive/de-05a.js';
import { nouns as nouns05b } from '../js/archive/de-05b.js';
import { nouns as nouns06a } from '../js/archive/de-06a.js';
import { nouns as nouns06b } from '../js/archive/de-06b.js';
import { nouns as nouns07 } from '../js/archive/de-07.js';
import { nouns as nouns08a } from '../js/archive/de-08a.js';
import { nouns as nouns08b } from '../js/archive/de-08b.js';
import { nouns as nouns08c } from '../js/archive/de-08c.js';
import { nouns as englishNouns } from '../js/archive/en-01.js';

const packs = [
  { id: '08a', groups: [nouns08a], counts: [20] },
  { id: '08b', groups: [nouns08b], counts: [500] },
  { id: '08c', groups: [nouns08c], counts: [500] },
  { id: '05a', groups: [nouns05a], counts: [500] },
  { id: '05b', groups: [nouns05b], counts: [500] },
  { id: '06a', groups: [nouns06a], counts: [500] },
  { id: '06b', groups: [nouns06b], counts: [500] },
  { id: '07', groups: [nouns07], counts: [500] },
  // One release, two separate imports at the 500-card input limit.
  { id: '04a', groups: [codex04], counts: [500] },
  { id: '04b', groups: [claude04], counts: [500] },
  { id: '01', groups: [nouns, verbs, adjectives, adverbs], counts: [250,140,70,40] },
  { id: '03', groups: [nouns03, verbs03, adjectives03, adverbs03], counts: [250,150,75,25] },
  { id: '02', groups: [nouns02, verbs02, adjectives02, adverbs02, phrases], counts: [200,150,75,25,50] },
];
const bareKey = label => label.toLowerCase().replace(/^(der|die|das|sich) /, '');

test('German archive lookup keys are unique across packs', () => {
  const keys = new Set();
  for (const {groups} of packs) for (const [label] of groups.flat()) {
    const key = bareKey(label);
    assert.ok(!keys.has(key), label);
    keys.add(key);
  }
  assert.equal(keys.size, 6020);
  assert.equal(archiveEntry('de', 'Symphonie').label, 'die Sinfonie');
});

test('German 05 through 08 have distinct German examples and Turkish translations', () => {
  const examples = [...nouns05a, ...nouns05b, ...nouns06a, ...nouns06b, ...nouns07, ...nouns08a, ...nouns08b, ...nouns08c].flatMap(row => row.slice(10,15));
  for (const [i,locale] of ['de','tr'].entries()) {
    const seen = new Set();
    for (const pair of examples) {
      const key = pair.split('=')[i].normalize('NFC').toLocaleLowerCase(locale).replace(/\p{P}/gu,'').trim();
      assert.ok(key && !seen.has(key), pair);
      seen.add(key);
    }
    assert.equal(seen.size,17600);
  }
});

test('English 01 adds 500 complete offline cards and preserves alternate spellings', async t => {
  const request = t.mock.method(globalThis, 'fetch', () => { throw Error('unexpected network request'); });
  const words = englishNouns.map(([word]) => word);
  assert.equal(words.length, 500);
  assert.equal(new Set(words).size, 500);
  assert.deepEqual(parseWordInput(words.join(', '), 'en'), { entries: words, overflow: 0 });
  const { items } = parseCardPack(await prepareCards('en', words), 'en');
  assert.equal(request.mock.callCount(), 0);
  assert.equal(items.length, words.length);
  const english = new Set(), turkish = new Set();
  for (const [i, { status, card, errors, warnings }] of items.entries()) {
    const word = words[i];
    assert.equal(status, 'new', word);
    assert.deepEqual([...errors, ...warnings], [], word);
    assert.equal(displayWord(card), word);
    assert.equal(archiveEntry('en', word).label, word);
    assert.equal(deskItem('en', word), undefined, word);
    assert.equal(pictureFor(card), undefined, word);
    assert.ok(card.ipa && card.frequency && card.level && card.grammar.plural, word);
    assert.ok(card.meanings.every(m => m.t && m.tr) && card.meanings.length, word);
    assert.deepEqual(card.examples.map(e => e.level), EXAMPLE_LEVELS, word);
    const raw = archiveCard('en', word);
    for (const text of [card.usage, ...card.collocations, ...card.examples.map(e => e.t)]) {
      assert.ok(mentionsWord(text, raw, 'en'), word + ' / ' + text);
    }
    for (const e of card.examples) {
      const target = e.t.normalize('NFC').toLowerCase().replace(/\p{P}/gu, '');
      const tr = e.tr.normalize('NFC').toLocaleLowerCase('tr').replace(/\p{P}/gu, '');
      assert.ok(tr && !english.has(target) && !turkish.has(tr), word + ' / ' + e.t);
      english.add(target);
      turkish.add(tr);
    }
  }
  for (const [alias, word] of [['neighbour', 'neighbor'], ['counsellor', 'counselor']]) {
    assert.equal(archiveCard('en', alias).word, word);
    const { items } = parseCardPack(await prepareCards('en', [alias, word]), 'en');
    assert.deepEqual(items.map(item => item.card.word), [word]);
  }
  const sentence = 'The cook left the kitchen.';
  assert.equal(archiveCard('en', 'cook', sentence).sourceSentence, sentence);
  assert.equal(archiveCard('en', 'cook', 'She plans to cook dinner.'), undefined);
  assert.equal(archiveCard('en', 'turkey', 'We went to Turkey last summer.'), undefined);
});

for (const {id, groups, counts} of packs) test(`German archive ${id} adds ${counts.reduce((a,b)=>a+b)} complete offline cards without scene collisions`, async t => {
  const request = t.mock.method(globalThis, 'fetch', () => { throw Error('unexpected network request'); });
  assert.deepEqual(groups.map(group => group.length), counts);
  const rows = groups.flat();
  const words = rows.map(([w]) => w);
  assert.deepEqual(parseWordInput(words.join(', '), 'de'), {entries:words, overflow:0});
  const items = parseCardPack(await prepareCards('de', words), 'de').items;
  assert.equal(request.mock.callCount(), 0);
  assert.equal(items.length, words.length);
  for (const [i, {status, card, errors, warnings}] of items.entries()) {
    const w = words[i], bare = bareKey(w);
    assert.equal(rows[i].length,16,w);
    assert.ok(rows[i].slice(10,15).every(pair => /^[^=]+=[^=]+$/.test(pair)), w);
    assert.equal(status, 'new', w);
    assert.deepEqual([...errors,...warnings], [], w);
    assert.equal(displayWord(card), w);
    assert.equal(archiveEntry('de', bare).label, w);
    assert.equal(deskItem('de', bare), undefined, w);
    assert.equal(pictureFor(card), undefined, w);
    assert.equal(card.gen, CARD_RULES_VERSION);
    assert.ok(card.ipa && card.frequency && card.level, w);
    assert.equal(card.meanings.length,rows[i][5].split(';').length,w);
    assert.ok(card.usage && card.collocations?.length===2,w);
    assert.ok(card.meanings.every(m => m.t && m.tr && !m.tr.includes('=')), w);
    assert.equal(new Set([card.usage, ...card.collocations]).size, 3, w);
    assert.equal(new Set(card.examples.map(e=>e.t)).size, 5, w);
    assert.deepEqual(card.examples.map(e=>e.level), EXAMPLE_LEVELS, w);
    assert.equal(new Set(card.examples.map(e=>e.tr)).size, 5, w);
    const raw = archiveCard('de', w);
    // Supplement the three printed forms with verified irregular forms in the examples.
    raw.seen = {
      wechseln:['wechsle'], üben:['übe'], vergessen:['vergiss'], anfangen:['fängst'], dunkel:['dunkle'],
      sein:['bin','sind','wäre'], haben:['hast','hättest'], mögen:['möchte'], tun:['tust','tu'],
      geben:['gib'], werfen:['wirf'], fangen:['fängst'], abgeben:['gib','gibst'], anhalten:['anhält'], sauer:['saure'], bügeln:['bügle'], ansehen:['sieh'],
      widersprechen:['widersprich','widersprichst'],
      aufschließen:['aufschloss'], sammeln:['sammle'], herunterladen:['herunterlädst','herunterlädt'],
      hochladen:['hochlädt'], behandeln:['behandle'],
    }[w];
    for (const phrase of [card.usage, ...card.collocations, ...card.examples.map(e=>e.t)]) {
      assert.ok(mentionsWord(phrase, raw, 'de'), w + ' / ' + phrase);
    }
    const g = card.grammar;
    if (card.pos === 'Nomen') assert.ok(g.article && g.plural, w);
    if (card.pos === 'Verb') assert.ok(g.praesens && g.praeteritum && g.perfekt, w);
    if (card.pos === 'Adjektiv' && rows[i][1] !== '—') assert.ok(g.comparative && g.superlative, w);
    if (phrases.includes(rows[i])) {
      assert.equal(card.pos,'Ausdruck',w);
      assert.deepEqual(g,{},w);
    }
  }
});

test('German 02 distinguishes common book readings and preserves complete phrases', async () => {
  assert.equal(archiveEntry('de','sein','Er holt sein Fahrrad.'),undefined);
  assert.equal(archiveEntry('de','sein','Er will pünktlich sein.').label,'sein');
  assert.equal(archiveEntry('de','Wissen','Das Wissen ist wichtig.'),undefined);
  assert.equal(archiveEntry('de','wissen','Wir wissen es nicht.').label,'wissen');
  assert.equal(archiveEntry('de','bitte','Komm bitte mit.'),undefined);
  assert.equal(archiveEntry('de','Bitte','Bitte geh nach Hause.'),undefined);
  assert.equal(archiveEntry('de','Bitte','Ich habe eine Bitte.').label,'die Bitte');
  assert.equal(archiveCard('de','mitkommen').grammar.separable,true);
  assert.equal(archiveCard('de','ausruhen').grammar.reflexive,true);
  assert.equal(archiveCard('de','ausruhen').grammar.separable,true);
  assert.equal(archiveCard('de','sich gewöhnen').grammar.separable,false);
  for (const [key,label] of [['zuhause','zu Hause'],['infrage kommen','in Frage kommen'],['gerne geschehen','Gern geschehen']]) {
    assert.equal(archiveEntry('de',key).label,label);
    assert.equal(archiveEntry('en',key),undefined);
  }
  const variants = ['zu Hause','zuhause','in Frage kommen','infrage kommen','Gern geschehen','gerne geschehen'];
  const result = parseCardPack(await prepareCards('de',variants),'de');
  assert.deepEqual(result.items.map(i=>i.card.word),['zu Hause','in Frage kommen','Gern geschehen']);
  assert.equal(archiveEntry('de','Zuhause','Das ist mein Zuhause.'),undefined);
  assert.equal(archiveCard('de','gut').grammar.comparative,'besser');
  assert.equal(archiveCard('de','die U-Bahn').grammar.plural,'U-Bahnen');
  const context = { 'sich Zeit nehmen':'Ich möchte mir Zeit nehmen.' };
  const input = ['Zeit nehmen','sich Zeit nehmen','auf   jeden Fall','Auf jeden Fall'];
  const { items } = parseCardPack(await prepareCards('de',input,{context}),'de');
  assert.deepEqual(items.map(i=>i.card.word),['sich Zeit nehmen','auf jeden Fall']);
  assert.equal(items[0].card.sourceSentence,context['sich Zeit nehmen']);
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
