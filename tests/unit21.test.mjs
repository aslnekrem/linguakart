// 2.1: quiz answer checking, cloze building, Gemini answer handling, prompts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTyped, clozeOf, findForm, normalizeAnswer, editDistance, defaultCount, stepCount } from '../js/quizlogic.js';
import { answerText, classify } from '../js/ai.js';
import { storyPrompt, pickGenre, GENRES } from '../js/prompts.js';

test('typed answers: a different letter changes the word even without a second card', () => {
  const en = word => ({ word, lang: 'en', pos: 'noun' });
  assert.equal(checkTyped('horse', en('house')), 'wrong');
  assert.equal(checkTyped('LIGHT!', en('night')), 'wrong');
  const de = { word: 'schön', lang: 'de' };
  assert.equal(checkTyped('schon', de), 'wrong');
  assert.equal(checkTyped('schoen', de), 'right');
  assert.equal(checkTyped('scho\u0308n', de), 'right');
  assert.equal(checkTyped('to slowly', { ...en('slowly'), pos: 'adverb' }), 'wrong');
  assert.equal(checkTyped('to get up', { ...en('get up'), pos: 'phrasal verb' }), 'right');
});

test('typed answers: one extra or missing letter must not match a different card', () => {
  const desert = { word: 'desert', lang: 'en' }, dessert = { word: 'dessert', lang: 'en', learned: true };
  const cards = [desert, dessert];
  assert.equal(checkTyped('Dessert!', desert, cards), 'wrong');
  assert.equal(checkTyped('desert', dessert, cards), 'wrong');
  assert.equal(checkTyped('desert', desert, cards), 'right');
  assert.equal(checkTyped('desrt', desert, cards), 'near');
  assert.equal(checkTyped('deserrt', desert, cards), 'near');
  assert.equal(checkTyped('dessert', desert, [{ ...dessert, lang: 'de' }]), 'near');
});

test('typed answers: exact, article, umlaut spelling, small typo, wrong article', () => {
  const de = { lang: 'de', word: 'Straße', grammar: { article: 'die' } };
  assert.equal(checkTyped('Straße', de), 'right');
  assert.equal(checkTyped('die Straße', de), 'right');
  assert.equal(checkTyped('strasse', de), 'right');
  assert.equal(checkTyped('der Straße', de), 'wrong-article');
  assert.equal(checkTyped('Strase', de), 'near');
  assert.equal(checkTyped('Weg', de), 'wrong');
  assert.equal(checkTyped('', de), 'wrong');
  const tuer = { lang: 'de', word: 'Tür', grammar: { article: 'die' } };
  assert.equal(checkTyped('tuer', tuer), 'right');
  const refl = { lang: 'de', word: 'sich verspäten', pos: 'Verb', grammar: { reflexive: true } }; // 2.20
  assert.equal(checkTyped('sich verspäten', refl), 'right');
  assert.equal(checkTyped('verspäten', refl), 'wrong-sich', 'without "sich": wrong, and told why');
  const en = { lang: 'en', word: 'decide', pos: 'verb' };
  assert.equal(checkTyped('to decide', en), 'right');
  assert.equal(checkTyped(' Decide. ', en), 'right');
  assert.equal(checkTyped('decde', en), 'near');
  assert.equal(checkTyped('dog', { lang: 'en', word: 'cat' }), 'wrong'); // short words: no typo tolerance
  assert.equal(editDistance('kitten', 'sitting'), 3);
  assert.equal(normalizeAnswer('  Look   Forward to! ', 'en'), 'look forward to');
});

test('cloze: finds the used form, never guesses multi-word inflections', () => {
  const en = { lang: 'en', word: 'decide', examples: [{ t: 'She decided to stay.', tr: 'Kalmaya karar verdi.' }] };
  assert.deepEqual(clozeOf(en), { before: 'She ', after: ' to stay.', form: 'decided', tr: 'Kalmaya karar verdi.' });
  const ph = { lang: 'en', word: 'run out of', examples: [{ t: 'We ran out of milk.' }, { t: 'Do not run out of time.' }] };
  assert.equal(clozeOf(ph).form, 'run out of');
  assert.equal(clozeOf({ lang: 'en', word: 'run out of', examples: [{ t: 'We ran out of milk.' }] }), null);
  assert.equal(clozeOf({ lang: 'de', word: 'sich freuen', examples: [{ t: 'Ich freue mich.' }] }).form, 'freue');
  assert.equal(findForm('The cat sat.', { lang: 'en', word: 'at' }), null); // no match inside other words
  assert.equal(clozeOf({ lang: 'en', word: 'book', examples: [] }), null);
});

test('Gemini answers: text, thoughts skipped, cut-off and blocked answers rejected', () => {
  assert.equal(answerText({ candidates: [{ content: { parts: [{ text: 'think', thought: true }, { text: '{"a":1}' }] }, finishReason: 'STOP' }] }), '{"a":1}');
  assert.throws(() => answerText({ candidates: [{ content: { parts: [{ text: '{"a":' }] }, finishReason: 'MAX_TOKENS' }] }), e => e.code === 'truncated');
  assert.throws(() => answerText({ promptFeedback: { blockReason: 'SAFETY' } }), e => e.code === 'empty');
  assert.equal(classify(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }).code, 'key');
  assert.equal(classify(429, {}).code, 'quota');
  // 2.22.3: Gemini's real 429 says "billing details" (free keys too): a limit, not "no credit"
  const g429 = id => ({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits.',
    details: [{ '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [{ quotaId: id }] }] } });
  assert.equal(classify(429, g429('GenerateRequestsPerMinutePerProjectPerModel-FreeTier'), 'gemini').code, 'quota');
  assert.equal(classify(429, g429('GenerateRequestsPerDayPerProjectPerModel-FreeTier'), 'gemini').code, 'quota-day');
  assert.equal(classify(429, { error: { type: 'insufficient_quota', message: 'You exceeded your current quota, please check your plan and billing details.' } }, 'openai').code, 'billing');
  assert.equal(classify(400, { error: { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' } }, 'claude').code, 'billing');
  assert.equal(classify(404, {}).code, 'model');
  assert.equal(classify(503, {}).code, 'server');
});

test('story prompt carries level guide, genre and words', () => {
  const p = storyPrompt('de', { level: 'A1', length: 'short', words: ['der See'], topic: 'Urlaub', genre: 'Gizem' });
  assert.match(p, /A1 seviyesinde/); assert.match(p, /Tür: Gizem/); assert.match(p, /der See/); assert.match(p, /en fazla 8 kelime/);
  assert.match(p, /Dil kusursuz olsun/);
  for (let i = 0; i < 30; i++) { const g = pickGenre('Sürpriz'); assert.ok(GENRES.includes(g) && g !== 'Sürpriz'); }
});

test('2.2: key type detection and model choice per service', async () => {
  const { detectProvider, pickGemini, pickClaude, pickOpenAI, classify: cl } = await import('../js/ai.js');
  assert.equal(detectProvider('AIzaSyA1234567890abcdefghijk'), 'gemini');
  assert.equal(detectProvider('AQ.TESTKEYxxxxxxxxxxxxxxxxxxxxxxxxx'), 'gemini'); // AI Studio "auth key" (2026)
  assert.equal(detectProvider(' AQ.TESTKEYxxxxxx\nxxxxxxxxxxxxxxxxxxx '), 'gemini'); // line break from a phone copy
  assert.equal(detectProvider(' sk-ant-api03-abcdefghijk '), 'claude');
  assert.equal(detectProvider('sk-proj-abcdefghijkl'), 'openai');
  assert.equal(detectProvider('merhaba'), null);
  assert.deepEqual(pickGemini(['models/gemini-3.8-flash', 'models/gemini-3.6-flash', 'models/gemini-3.5-flash-lite', 'models/gemini-3.8-pro', 'models/gemini-3.9-flash-preview-06', 'models/gemini-flash-latest']).slice(0, 3),
    ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite']); // 2.16: the better Flash first
  assert.deepEqual(pickGemini(['gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.7-flash', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest']),
    ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest']);
  assert.equal(pickClaude(['claude-opus-5-5', 'claude-haiku-5-5', 'claude-haiku-4-5'])[0], 'claude-haiku-5-5');
  assert.equal(pickOpenAI(['gpt-5', 'gpt-5-mini', 'gpt-5.1-mini', 'gpt-4o-mini'])[0], 'gpt-5.1-mini');
  assert.equal(cl(400, { error: { message: 'Your credit balance is too low to access the Anthropic API.' } }, 'claude').code, 'billing');
  assert.equal(cl(429, { error: { code: 'insufficient_quota' } }, 'openai').code, 'billing');
  assert.equal(cl(401, {}, 'openai').code, 'key');
  assert.equal(cl(429, {}, 'claude').code, 'quota');
  assert.equal(cl(429, { error: { code: 429, details: [{ violations: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] }] } }, 'gemini').code, 'quota');
  assert.equal(cl(429, { error: { code: 429, details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }, 'gemini').code, 'quota-day');
});

test('2.2: chat links for any AI', async () => {
  const { chatLink } = await import('../js/bridge.js').catch(() => ({}));
  if (!chatLink) return; // bridge.js imports DOM helpers lazily only in the browser
  assert.match(chatLink('claude', 'merhaba'), /^https:\/\/claude\.ai\/new\?q=merhaba$/);
  assert.equal(chatLink('gemini', 'x'), 'https://gemini.google.com/app');
  assert.equal(chatLink('other', 'x'), null);
});

test('2.6: picture count, topics per genre, story size', async () => {
  const { pictureChapters } = await import('../js/pictures.js');
  const { topicsFor, TOPICS, storySize, randomTopic } = await import('../js/prompts.js');
  assert.deepEqual(pictureChapters(10, 'few'), [0, 3, 6, 9]);
  assert.deepEqual(pictureChapters(3, 'few'), [0, 1, 2]);
  assert.equal(pictureChapters(50, 'all').length, 50);
  assert.deepEqual(pictureChapters(6, 'none'), []);
  for (let i = 0; i < 20; i++) assert.ok(TOPICS['İş hayatı'].includes(randomTopic('İş hayatı')));
  assert.ok(topicsFor('Sürpriz').length > TOPICS['İş hayatı'].length);
  const x = storySize('xlong', 'A2');
  assert.equal(x.chapters, 18); assert.equal(x.pages, 100); assert.equal(x.paragraphs, 20); assert.equal(x.perPart, 1);
  assert.equal(storySize('medium', 'B1').chapters, 5);
  assert.ok(storySize('short', 'A1').paragraphs >= 4);
});

test('2.12: version order for "Yenilikler"', async () => {
  const { compareVersions } = await import('../js/updates.js');
  assert.equal(compareVersions('2.10.0', '2.9.0'), 1);
  assert.equal(compareVersions('2.9.0', '2.10.0'), -1);
  assert.equal(compareVersions('2.12.0', '2.12.0'), 0);
  assert.equal(compareVersions('3', '2.99.9'), 1);
  const { NOTES } = await import('../js/whatsnew.js');
  for (let i = 1; i < NOTES.length; i++) assert.equal(compareVersions(NOTES[i - 1].version, NOTES[i].version), 1, 'newest first');
});

test('2.23 quiz length: a list gets about a fifth (at least 5, at most 30), − / + steps', () => {
  assert.deepEqual([3, 10, 25, 37, 65, 100, 300].map(k => defaultCount('list:x', k)), [3, 5, 5, 7, 13, 20, 30]);
  assert.equal(defaultCount('all', 300), 10);
  assert.equal(defaultCount('ids:a,b', 7), 7);
  assert.equal(defaultCount('list:x', 0), 0);
  const up = []; for (let n = 1; n < 60;) { n = stepCount(n, 1, 60); up.push(n); }
  assert.deepEqual(up, [2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60]);
  assert.equal(stepCount(13, 1, 99), 15);   // 13 (a fifth of 65) goes to the next step
  assert.equal(stepCount(13, -1, 99), 10);
  assert.equal(stepCount(37, 1, 37), 37);   // never past the cards there are
  assert.equal(stepCount(1, -1, 9), 1);     // never below 1
  assert.equal(stepCount(55, -1, 99), 50);
});
