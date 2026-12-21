import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { noun, prepare } from '../tools/de-draft.mjs';

const entry = { word: 'Birne', lang_code: 'de', pos: 'noun', sounds: [{ ipa: '[ˈbɪʁnə]' }],
  forms: [{ form: 'Birne', article: 'die', tags: ['nominative','singular'] },
    { form: 'Birnen', tags: ['nominative','plural'] }, { form: 'Birne', tags: ['dative','singular'] }],
  translations: [{ lang_code: 'tr', word: 'armut' }, { lang_code: 'en', word: 'pear' }] };

test('German noun fields keep alternatives separate and omit unrelated forms', () => {
  assert.deepEqual(noun(entry), { articles: ['die'], plurals: ['Birnen'], ipa: ['ˈbɪʁnə'], meanings: [['','armut']] });
  for (const patch of [{lang_code:'en'}, {pos:'verb'}, {tags:['form-of']}])
    assert.equal(noun({...entry,...patch}), undefined);
});

test('local draft preserves attribution, filters repeats, compounds and anonymous examples', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-de-'));
  const put = (name,data) => fs.writeFileSync(path.join(dir,name),data);
  t.after(() => {
    for (const name of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir,name));
    fs.rmdirSync(dir);
  });
  put('de.jsonl.gz', gzipSync(JSON.stringify(entry)));
  put('deu-tur_links.tsv','1\t11\n2\t12\n3\t13\n4\t14\n5\t15\n');
  put('deu_sentences_detailed.tsv','1\tdeu\tZwei Birnen.\tA\n2\tdeu\tZwei Birnen!\tB\n3\tdeu\tBirnenbaum.\tA\n4\tdeu\tEine Birne.\t\\N\n5\tdeu\tBirne?\tA\n');
  put('tur_sentences_detailed.tsv','11\ttur\tİki armut.\tC\n12\ttur\tİki armut!\tD\n13\ttur\tArmut ağacı.\tC\n14\ttur\tBir armut.\tC\n15\ttur\tArmut?\t\\N\n');
  const rows = await prepare(dir,['Birne','Birne','Testnomen']);
  assert.equal(rows.length,2);
  assert.equal(rows[0].existing,true);
  assert.equal(rows[0].examples.length,1);
  assert.equal(rows[0].examples[0].de.id,'1');
  assert.equal(rows[0].examples[0].tr.author,'C');
  assert.equal(rows[1].existing,false);
  assert.ok(rows[1].review.includes('sözlük kaydı'));
  await assert.rejects(prepare(dir,['die Birne']), /Tek isim/);
});
