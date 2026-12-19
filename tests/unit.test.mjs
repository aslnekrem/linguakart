// Logic tests (Node). Browser behaviour is tested separately in tests/browser/*.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWordInput } from '../js/input.js';
import { fromExternal, parseCardPack, extractJson, cardKey, displayWord, parseStory, toExternal, keepOwnVerb, usesOtherVerb, tidyCard, mentionsWord, applyTurkishFixes, cardSearch } from '../js/model.js';
import { nextInterval, applyAnswer } from '../js/srs.js';
import { cardPrompt, storyPrompt, reviewPrompt, GENRES, MAX_GENRES, topicsFor, pickGenre, TOPICS } from '../js/prompts.js';
import { enUnitToPosition } from '../js/migrate.js';
import { quotaDay } from '../js/ai.js';

const ex5 = lang => ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, [lang]: `Sentence ${l}.`, tr: `Cümle ${l}.` }));
const enCard = (word, extra = {}) => ({ word, pos: 'noun', level: 'A2', frequency: 3, meanings: [{ en: 'meaning', tr: 'anlam', frequency: 4 }], examples: ex5('en'), ...extra });
const deCard = (word, extra = {}) => ({ word, pos: 'Nomen', level: 'A1', frequency: 4, meanings: [{ de: 'Bedeutung', tr: 'anlam' }], examples: ex5('de'), ...extra });

test('search respects Turkish case and finds English I and German ß without changing card identity', () => {
  const en = { lang: 'en', word: 'Invoice', meanings: [{ t: 'Itemized bill', tr: 'IŞIK, İŞ' }] };
  const de = { lang: 'de', word: 'Straße', grammar: { article: 'die' }, meanings: [{ tr: 'sokak' }] };
  for (const q of [' invoice ', 'İNVOICE', 'ışık', 'iş']) assert.ok(cardSearch(q)(en), q);
  assert.ok(!cardSearch('itemized')(en));
  assert.ok(cardSearch('itemized', { definitions: true })(en));
  assert.ok(cardSearch('DIE STRASSE')(de));
  assert.ok(!cardSearch('der straße')(de));
  assert.ok(cardSearch('strasse', { exactWord: true })(de));
  assert.ok(!cardSearch('strass', { exactWord: true })(de));
  assert.notEqual(cardKey(de), cardKey({ ...de, word: 'Strasse' }));
});

test('phrases are never split by spaces (old bug: "look forward to" -> 3 words)', () => {
  assert.deepEqual(parseWordInput('look forward to\nrun out of\nresilient', 'en').entries, ['look forward to', 'run out of', 'resilient']);
  assert.deepEqual(parseWordInput('auf jeden Fall\nsich freuen\nder See\ndie See\nStraße', 'de').entries, ['auf jeden Fall', 'sich freuen', 'der See', 'die See', 'Straße']);
  assert.deepEqual(parseWordInput('"ice cream", book; 1. go on\n- take off', 'en').entries, ['ice cream', 'book', 'go on', 'take off']);
  assert.deepEqual(parseWordInput('Book\nbook\nBOOK', 'en').entries, ['Book'], 'case-insensitive duplicates');
  assert.deepEqual(parseWordInput('z.B.', 'de').entries, ['z.B.']);
  const many = parseWordInput(Array.from({ length: 505 }, (_, i) => 'w' + i).join('\n'), 'en'); // 2.20: a whole list, up to 500
  assert.equal(many.entries.length, 500); assert.equal(many.overflow, 5);
});

test('card conversion: en/de fields -> internal t, and back', () => {
  const r = fromExternal(enCard('book'), 'en');
  assert.equal(r.errors.length, 0); assert.equal(r.card.meanings[0].t, 'meaning'); assert.equal(r.card.examples.length, 5);
  const back = toExternal(r.card);
  assert.equal(back.meanings[0].en, 'meaning'); assert.equal(back.examples[4].en, 'Sentence B2.');
});

test('German noun: article moves to grammar, umlaut and ß kept, der/die See are different cards', () => {
  const a = fromExternal(deCard('der See'), 'de').card, b = fromExternal(deCard('die See'), 'de').card;
  assert.equal(a.word, 'See'); assert.equal(a.grammar.article, 'der'); assert.equal(displayWord(b), 'die See');
  assert.notEqual(cardKey(a), cardKey(b));
  assert.equal(fromExternal(deCard('Straße', { grammar: { article: 'die', plural: 'Straßen' } }), 'de').card.grammar.plural, 'Straßen');
  const clash = fromExternal(deCard('der See', { grammar: { article: 'die' } }), 'de');
  assert.ok(clash.errors.length, 'conflicting article is an error');
});

test('wrong language is rejected, never silently mixed', () => {
  const dePack = JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards: [deCard('Haus')] });
  assert.throws(() => parseCardPack(dePack, 'en'), e => e.wrongLang === 'de');
  const sneaky = JSON.stringify({ cards: [deCard('Haus')] }); // no header: detected from fields
  assert.throws(() => parseCardPack(sneaky, 'en'), e => e.wrongLang === 'de');
  const mixed = fromExternal({ ...enCard('house'), meanings: [{ de: 'Haus', tr: 'ev' }] }, 'en');
  assert.ok(mixed.errors.some(e => /Almanca/.test(e)));
});

test('pasted text: code fences, chat text around JSON, smart quotes, trailing commas', () => {
  const pack = { format: 'linguakart-v1', language: 'en', cards: [enCard('book')] };
  assert.equal(extractJson('Here you go:\n```json\n' + JSON.stringify(pack) + '\n```\nEnjoy!').cards.length, 1);
  assert.equal(extractJson('Sure! ' + JSON.stringify(pack) + ' Let me know.').cards[0].word, 'book');
  assert.equal(extractJson('{"a":[1,2,],}').a.length, 2);
  assert.equal(extractJson('{“a”: “b”}').a, 'b');
  assert.throws(() => extractJson('ChatGPT could not create the file.'), /JSON bulunamadı/);
  assert.throws(() => extractJson('{"cards": [{"word": "x"'), /yarım|bozuk/);
});

test('preview statuses: new, existing, invalid, duplicate inside pack', () => {
  const existing = fromExternal(enCard('book'), 'en').card; existing.id = 'c1';
  const text = JSON.stringify({ format: 'linguakart-v1', language: 'en', cards: [enCard('book'), enCard('Table'), enCard('table'), { word: '', meanings: [] }] });
  const { items } = parseCardPack(text, 'en', new Map([[cardKey(existing), existing]]));
  assert.deepEqual(items.map(i => i.status), ['existing', 'new', 'invalid', 'invalid']);
  assert.equal(items[0].existing.id, 'c1');
});

test('incomplete cards: 4 examples is a warning (still saved), no example is an error', () => {
  const four = fromExternal(enCard('old', { examples: ex5('en').slice(0, 4) }), 'en');
  assert.ok(four.card); assert.ok(four.warnings.some(w => /4 örnek/.test(w)));
  assert.equal(fromExternal(enCard('none', { examples: [] }), 'en').card, null);
});

test('spaced repetition', () => {
  assert.equal(nextInterval(0, true), 1); assert.equal(nextInterval(1, true), 2); assert.equal(nextInterval(2, true), 4); // 2.25: slower steps
  assert.equal(nextInterval(30, false), 0); assert.equal(nextInterval(100, true), 150); assert.equal(nextInterval(150, true), 180); assert.equal(nextInterval(180, true), 180);
  const at = new Date(2026, 10, 22, 10);
  const r1 = applyAnswer(null, 'c1', 'en', true, at);
  assert.equal(r1.due, '2026-11-23'); assert.equal(r1.correct, 1);
  const r2 = applyAnswer(r1, 'c1', 'en', false, at);
  assert.equal(r2.due, '2026-11-22'); assert.equal(r2.wrong, 1); assert.equal(r2.count, 2); assert.ok(r2.lastWrong);
  // gentle lapse: a 60-day card answered wrong comes back today, then continues at 30 days (not 1, 3, 7…)
  const long = { cardId: 'c2', lang: 'en', interval: 60, due: '2026-11-22', count: 6, correct: 6, wrong: 0 };
  const w = applyAnswer(long, 'c2', 'en', false, at);
  assert.equal(w.due, '2026-11-22'); assert.equal(w.lapse, 30);
  const w2 = applyAnswer(w, 'c2', 'en', false, at);             // wrong again the same day: still half of the old 60
  assert.equal(w2.lapse, 30);
  const back = applyAnswer(w2, 'c2', 'en', true, at);
  assert.equal(back.interval, 30); assert.equal(back.due, '2026-12-22'); assert.equal(back.lapse, undefined);
  assert.equal(applyAnswer(back, 'c2', 'en', true, new Date(2026, 11, 22, 9)).interval, 35); // on its day it grows normally again (next step)
  const young = applyAnswer({ interval: 1 }, 'c3', 'en', false, at);  // a new card that slipped: starts again at 1 day
  assert.equal(applyAnswer(young, 'c3', 'en', true, at).interval, 1);
});

test('2.19: a card asked before its day does not jump ahead', () => {
  const day1 = new Date(2026, 11, 6, 9);
  let r = applyAnswer(null, 'c1', 'de', true, day1);                  // first right answer: tomorrow
  assert.equal(r.interval, 1); assert.equal(r.due, '2026-12-07');
  for (let i = 0; i < 4; i++) r = applyAnswer(r, 'c1', 'de', true, new Date(2026, 11, 6, 10 + i)); // four more quizzes the same day
  assert.equal(r.interval, 1, 'still 1 day (before 2.19: 36 days)'); assert.equal(r.due, '2026-12-07');
  assert.equal(r.count, 5); assert.equal(r.correct, 5);
  const next = applyAnswer(r, 'c1', 'de', true, new Date(2026, 11, 7, 9)); // on its day: grows
  assert.equal(next.interval, 2); assert.equal(next.due, '2026-12-09');
  const slip = applyAnswer(next, 'c1', 'de', false, new Date(2026, 11, 8, 9)); // wrong before its day: back today
  assert.equal(slip.interval, 0); assert.equal(slip.due, '2026-12-08'); assert.equal(slip.wrong, 1);
});

test('2.19: free Gemini limits follow Google’s day (Pacific time)', () => {
  // 10:30 in Turkey (07:30 UTC) is still the previous day in California; 11:30 (08:30 UTC) is the new one
  assert.equal(quotaDay(new Date('2026-12-07T07:30:00Z')), '2026-12-06');
  assert.equal(quotaDay(new Date('2026-12-07T08:30:00Z')), '2026-12-07');
});

test('2.20: reflexive verbs with "sich", varied forms, word family, 1–2 Turkish equivalents', () => {
  const de = cardPrompt('de', ['verspäten']);
  assert.match(de, /"verspäten" istense de kart "sich verspäten" olur/); assert.match(de, /grammar\.reflexive = true/);
  assert.match(de, /farklı biçimlerde kullan: fiilde çekimli şimdiki zaman, Perfekt/); assert.match(de, /Doğal olmayacaksa zorlama/);
  assert.match(de, /- family: aynı kökten/); assert.match(de, /1 ya da 2 Türkçe karşılığı/);
  assert.doesNotMatch(de, /TEK bir Türkçe karşılık/);
  assert.match(cardPrompt('de', ['verspäten'], { keepWords: true }), /listedeki yazımı aynen koru.*fiil dönüşlüyse başına "sich" ekle/);
  assert.doesNotMatch(cardPrompt('en', ['charge'], { keepWords: true }), /sich/, 'no German rule in English renewals');
  const c = fromExternal(deCard('der Abbruch', { family: ['abbrechen (Verb)', 'abgebrochen (Adjektiv)'] }), 'de').card;
  assert.deepEqual(c.family, ['abbrechen (Verb)', 'abgebrochen (Adjektiv)']);
  assert.deepEqual(fromExternal(toExternal(c), 'de').card.family, c.family);
});

test('2.22.1: a prefixed verb is another word (the user\'s "brühen" card mixed in "aufbrühen")', () => {
  const de = cardPrompt('de', ['brühen']);
  assert.match(de, /Önekli fiil AYRI bir kelimedir: brühen ≠ aufbrühen/); assert.match(cardPrompt('en', ['get']), /Phrasal verb ayrı bir kelimedir/);
  const raw = { word: 'brühen', pos: 'Verb', usage: 'etwas brühen / aufbrühen + Akk.', collocations: ['frisch gebrühter Kaffee', 'Tee aufbrühen'],
    examples: [{ level: 'A1', de: 'Ich brühe morgens immer Tee auf.', tr: 'x' }, { level: 'A2', de: 'Er brüht frischen Kaffee.', tr: 'x' }, { level: 'B2', de: 'Der Duft von frisch gebrühtem Kaffee.', tr: 'x' }],
    family: ['aufbrühen (Verb)'] };
  const c = keepOwnVerb(raw, 'de');
  assert.equal(c.usage, 'etwas brühen'); assert.deepEqual(c.collocations, ['frisch gebrühter Kaffee']);
  assert.deepEqual(c.examples.map(e => e.level), ['A2', 'B2'], 'the "... auf." sentence is aufbrühen');
  assert.deepEqual(c.family, ['aufbrühen (Verb)'], 'the related verb may stay in the word family');
  assert.equal(keepOwnVerb({ word: 'aufstehen', pos: 'Verb', examples: [{ de: 'Ich stehe früh auf.' }] }, 'de').examples.length, 1, 'a prefixed card keeps its own sentences');
  assert.equal(usesOtherVerb('Ich warte auf dich.', 'warten'), false); assert.equal(usesOtherVerb('Er hört nie auf.', 'hören'), true);
  assert.equal(keepOwnVerb({ word: 'Haus', pos: 'Nomen', examples: [{ de: 'Ich gehe nach Hause auf.' }] }, 'de').examples.length, 1, 'nouns are not checked');
});

test('2.22.2: every card is checked before it is saved', () => {
  assert.match(cardPrompt('de', ['x']), /Göndermeden önce her kartı kontrol et/);
  const raw = { word: 'brühen', pos: 'Verb', grammar: { praesens: 'brüht', praeteritum: 'brühte', perfekt: 'hat gebrüht' }, asked: 'gebrühtem',
    usage: 'jemandem etwas schenken', collocations: ['frisch gebrühter Kaffee', 'Tee kochen'],
    synonyms: ['brühen', 'aufgießen'], family: ['brühen (Verb)', 'die Brühe (Nomen)'],
    meanings: [{ de: 'a', tr: 'haşlamak' }, { de: 'b', tr: 'Haşlamak' }, { de: 'c', tr: 'demlemek' }],
    examples: [{ de: 'Er brüht Kaffee.' }, { de: 'Sie brühte den Tee.' }, { de: 'Der frisch gebrühtem Kaffee duftet.' }, { de: 'Ich trinke gern Tee.' }] };
  const c = tidyCard(raw, 'de');
  assert.deepEqual(c.examples.map(e => e.de), ['Er brüht Kaffee.', 'Sie brühte den Tee.', 'Der frisch gebrühtem Kaffee duftet.'], 'a sentence without the word goes');
  assert.equal(c.usage, '', 'a usage about another word goes'); assert.deepEqual(c.collocations, ['frisch gebrühter Kaffee']);
  assert.deepEqual(c.synonyms, ['aufgießen']); assert.deepEqual(c.family, ['die Brühe (Nomen)']); assert.deepEqual(c.meanings.map(m => m.tr), ['haşlamak', 'demlemek']);
  const few = tidyCard({ word: 'gehen', examples: [{ de: 'Er ging.' }, { de: 'Wir laufen.' }, { de: 'Sie rennen.' }] }, 'de');
  assert.equal(few.examples.length, 3, 'fewer than 3 would stay: nothing is dropped');
  assert.equal(mentionsWord('Ich stehe früh auf.', { word: 'aufstehen' }, 'de'), true, 'a separable verb split in two still counts');
  assert.equal(mentionsWord('He charged my phone.', { word: 'charge' }, 'en'), true);
  assert.equal(mentionsWord('She is going home.', { word: 'go' }, 'en'), true); assert.equal(mentionsWord('We are running late.', { word: 'run' }, 'en'), true);
  assert.equal(tidyCard({ word: 'sich verspäten', grammar: {} }, 'de').grammar.reflexive, true);
});

test('2.22.3: what a real test of the card prompt showed', () => {
  // good sentences the 2.22.2 check dropped
  assert.equal(mentionsWord('Schön, dich kennenzulernen!', { word: 'kennenlernen', pos: 'Verb' }, 'de'), true, 'zu-infinitive inside');
  assert.equal(mentionsWord('Er versuchte, nicht aufzufallen.', { word: 'auffallen', pos: 'Verb' }, 'de'), true);
  assert.equal(mentionsWord('Viele Autos umfuhren die Stadt.', { word: 'umfahren', pos: 'Verb', grammar: { praeteritum: 'umfuhr / fuhr um' } }, 'de'), true, 'a known form with an ending');
  assert.equal(mentionsWord('Er genießt es in vollen Zügen.', { word: 'Zug', grammar: { article: 'der', plural: 'die Züge' } }, 'de'), true);
  assert.equal(mentionsWord('Er hat ein Konto bei einer Direktbank.', { word: 'Bank', grammar: { article: 'die' } }, 'de'), false, 'still: another word');
  // word family: not another prefixed verb's
  const fam = (word, family) => tidyCard({ word, pos: 'Verb', family }, 'de').family;
  assert.deepEqual(fam('auffallen', ['auffällig (Adjektiv)', 'der Einfall (Nomen)', 'unauffällig (Adjektiv)']), ['auffällig (Adjektiv)', 'unauffällig (Adjektiv)']);
  assert.deepEqual(fam('bekommen', ['bekömmlich (Adjektiv)', 'das Einkommen (Nomen)']), ['bekömmlich (Adjektiv)']);
  assert.deepEqual(fam('brühen', ['die Brühe (Nomen)', 'aufbrühen (Verb)']), ['die Brühe (Nomen)', 'aufbrühen (Verb)'], 'a verb without prefix keeps its prefixed relatives');
  assert.deepEqual(fam('sich verspäten', ['die Verspätung (Nomen)', 'spät (Adjektiv)']), ['die Verspätung (Nomen)', 'spät (Adjektiv)']);
  // one noun, two articles: the first one is the card's
  const see = tidyCard({ word: 'See', pos: 'Nomen', grammar: { article: 'der / die', plural: 'die Seen' } }, 'de');
  assert.equal(see.grammar.article, 'der'); assert.equal(fromExternal(see, 'de').draft.grammar.article, 'der', 'shown with its article');
  assert.deepEqual(tidyCard({ word: 'Leiter', grammar: { article: 'die / der', plural: 'die Leitern / die Leiter' } }, 'de').grammar, { article: 'die', plural: 'die Leitern' });
  assert.equal(tidyCard({ word: 'Mutter', grammar: { article: 'die', plural: 'die Mütter / die Muttern' } }, 'de').grammar.plural, 'die Mütter / die Muttern', 'one article: untouched');
  // the translation check
  const cards = [{ word: 'eigentlich', meanings: [{ de: 'in Wirklichkeit', tr: 'aslında' }], examples: [{ de: 'Was machst du eigentlich?', tr: 'Aslen ne yapıyorsun?' }] }];
  const p = reviewPrompt('de', cards);
  assert.match(p, /e0\.0: Was machst du eigentlich\? → "Aslen ne yapıyorsun\?"/); assert.match(p, /m0\.0: in Wirklichkeit → "aslında"/);
  const fixed = applyTurkishFixes(cards, [{ id: 'e0.0', tr: 'Aslında ne yapıyorsun?' }, { id: 'e5.0', tr: 'x' }, { id: 'zz', tr: 'y' }, { id: 'm0.0', tr: '' }]);
  assert.equal(fixed[0].examples[0].tr, 'Aslında ne yapıyorsun?'); assert.equal(fixed[0].meanings[0].tr, 'aslında', 'an empty fix changes nothing');
  assert.equal(cards[0].examples[0].tr, 'Aslen ne yapıyorsun?', 'the cards given are not changed');
  assert.match(cardPrompt('de', ['x']), /cümlede olmayan bir bilgi ekleme/); assert.match(cardPrompt('de', ['x']), /TEK artikel/); assert.match(cardPrompt('de', ['x']), /Einfall/);
});

test('2.19: paper-card sections are read, cleaned and exported', () => {
  const raw = enCard('charge', { usage: ' charge sb for sth ', collocations: ['charge a fee', 'charge a fee', 'charge a phone'],
    synonyms: 'bill, accuse', antonyms: [], note: 'charge ile cost karışır.', grammar: { past: 'charged', pastParticiple: 'charged' } });
  const c = fromExternal(raw, 'en').card;
  assert.equal(c.usage, 'charge sb for sth');
  assert.deepEqual(c.collocations, ['charge a fee', 'charge a phone'], 'duplicates dropped');
  assert.deepEqual(c.synonyms, ['bill', 'accuse'], 'a comma list becomes a list');
  assert.equal(c.antonyms, undefined, 'empty list: no section');
  const back = fromExternal(toExternal(c), 'en').card;
  assert.equal(back.note, c.note); assert.deepEqual(back.collocations, c.collocations);
  const plain = fromExternal(enCard('book'), 'en').card;
  assert.ok(!('usage' in toExternal(plain)), 'older cards stay as they were');
});

test('prompts list every word on its own line and ask for one code block', () => {
  const p = cardPrompt('en', ['look forward to', 'resilient']);
  assert.match(p, /1\. look forward to\n2\. resilient/); assert.match(p, /```json/); assert.match(p, /"language":"en"/);
  assert.doesNotMatch(p, /Artikel|der See/, 'no German rules in an English prompt');
  assert.match(cardPrompt('de', ['der See']), /ARTİKELSİZ/);
  assert.ok(p.length < 6000, 'prompt stays reasonably short: ' + p.length); // 2.19+: more card sections, 2.22.2 self-check
  assert.match(p, /yaygın anlamlarının HEPSİ/); assert.match(p, /sayı doldurmak için anlam uydurma/); assert.match(p, /her anlam en az bir cümlede/); // 2.16/2.22.2: all common meanings, none invented
  const ctx = cardPrompt('de', ['überging'], { context: { 'überging': 'Er  überging die Frage.' } });
  assert.match(ctx, /1\. überging\n   \(bu cümlede geçti: "Er überging die Frage\."\)/); assert.match(ctx, /sözlük biçimi/);
  assert.match(storyPrompt('de', { level: 'A2', words: ['der Bahnhof'] }), /der Bahnhof/);
});

test('story parsing: plain, illustrated, wrong language, card file', () => {
  const story = { schema: 'linguakart.story.v1', language: 'en', title: 'T', level: 'A2', glossary: { home: ['ev', 'noun'] }, chapters: [{ chapter: 'One', blocks: ['Hello.', 'THE END'] }] };
  const r = parseStory(JSON.stringify(story), 'en');
  assert.equal(r.book.chapters[0].blocks.length, 1, '"THE END" removed'); assert.equal(r.book.glossary.home.tr, 'ev');
  const ill = parseStory(JSON.stringify({ format: 'linguakart-illustrated-book-v1', language: 'en', story, images: [{ chapter: 1, data: 'data:image/png;base64,iVBORw0KGgo=' }, { chapter: 9, data: 'data:image/png;base64,AAAA' }] }), 'en');
  assert.equal(ill.images.length, 1, 'image for a missing chapter is dropped');
  assert.throws(() => parseStory(JSON.stringify({ ...story, language: 'de' }), 'en'), e => e.wrongLang === 'de');
  assert.throws(() => parseStory(JSON.stringify({ format: 'linguakart-v1', cards: [] }), 'en'), /kart dosyası/);
});

test('old English reading position (sentence unit) -> chapter + paragraph', () => {
  const chapters = [{ blocks: ['a', 'b', 'c'] }, { blocks: [] }, { blocks: ['d', 'e'] }];
  assert.deepEqual(enUnitToPosition(chapters, 0), { chapter: 0, para: 0 });
  assert.deepEqual(enUnitToPosition(chapters, 2), { chapter: 0, para: 2 });
  assert.deepEqual(enUnitToPosition(chapters, 3), { chapter: 1, para: 0 });
  assert.deepEqual(enUnitToPosition(chapters, 5), { chapter: 2, para: 1 });
});

test('2.22.4: more genres, several in one story', () => {
  for (const g of ['Gizem', 'Polisiye', 'Gerilim', 'Korku', 'Fantastik', 'Dram', 'Tarihî']) assert.ok(GENRES.includes(g), g);
  assert.equal(GENRES.at(-1), 'Sürpriz');
  assert.equal(MAX_GENRES, 3);
  // every real genre has topic ideas; two genres give the ideas of both
  for (const g of GENRES.filter(g => g !== 'Sürpriz')) assert.ok((TOPICS[g] || []).length >= 6, g);
  const both = topicsFor('Polisiye + Gizem');
  assert.equal(both.length, TOPICS.Polisiye.length + TOPICS.Gizem.length);
  assert.ok(TOPICS.Polisiye.every(t => both.includes(t)) && TOPICS.Gizem.every(t => both.includes(t)));
  assert.ok(topicsFor('').length > 50); // no genre: every idea
  // the prompt names both and asks for one story that mixes them, with each genre's guide
  const p = storyPrompt('en', { level: 'B1', length: 'short', words: ['clue'], topic: '', genre: 'Polisiye + Gizem' });
  assert.match(p, /Tür: Polisiye \+ Gizem \(bu türleri tek bir hikâyede doğal biçimde birleştir\) — /);
  assert.match(p, /ipuçları/);
  const one = storyPrompt('en', { level: 'B1', length: 'short', words: [], topic: '', genre: 'Korku' });
  assert.match(one, /Tür: Korku — /); assert.doesNotMatch(one, /birleştir/); assert.match(one, /kan ve vahşet yok/);
  // "Sürpriz" never rolls horror (someone may not want it unasked) and never rolls "Sürpriz" itself
  const rolled = new Set(Array.from({ length: 400 }, () => pickGenre('Sürpriz')));
  assert.ok(!rolled.has('Korku') && !rolled.has('Sürpriz') && rolled.size >= 10, [...rolled].join(','));
  assert.equal(pickGenre('Polisiye + Gizem'), 'Polisiye + Gizem');
});

test('2.29 German quotes inside valid JSON are kept (they made German stories "JSON biçimi bozuk")', () => {
  assert.equal(extractJson('{"t":"„Frau Demir?“, rief er."}').t, '„Frau Demir?“, rief er.');
  assert.equal(extractJson('```json\n{"t":"Sie sagte: „Ja.“",}\n```').t, 'Sie sagte: „Ja.“'); // with a trailing comma too
  assert.equal(extractJson('{“a”: “b”, }').a, 'b'); // smart quotes as JSON quotes are still repaired
  const story = { schema: 'linguakart.story.de.v1', language: 'de', title: 'Der Brief', level: 'B1', description: 'x',
    chapters: [{ chapter: 1, scene: 'Bahnhof', blocks: ['„Frau Demir?“, rief er. „Willkommen!“', 'Sie lachte.'] }], glossary: { 'der Bahnsteig': ['peron', 'isim'] } };
  const r = parseStory(JSON.stringify(story), 'de');
  assert.equal(r.book.chapters[0].blocks[0], '„Frau Demir?“, rief er. „Willkommen!“');
});
