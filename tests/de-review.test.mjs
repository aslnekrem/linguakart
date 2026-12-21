import test from 'node:test';
import assert from 'node:assert/strict';
import { review } from '../tools/de-review.mjs';
import { nouns } from '../js/archive/de-codex-04.js';

test('review reports level concerns and repeated frames without changing the cards', () => {
  const a = nouns[0].slice(), b = nouns[1].slice();
  a[10] = 'Das ist die Wüste.=Bu çöl.';
  b[10] = 'Das ist der König.=Bu kral.';
  b[14] = 'Der König winkt.=Kral el sallıyor.';
  const before = JSON.stringify([a,b]);
  const result = review([a,b],0);
  assert.ok(result.some(([w,l,r]) => w===b[0] && l==='A1' && r.includes('tekrar')));
  assert.ok(result.some(([,l,r]) => l==='B2' && r.includes('ilerleme')));
  assert.equal(JSON.stringify([a,b]),before);
  a[10] = 'Ich weiß, dass die Wüste heiß ist.=Çölün sıcak olduğunu biliyorum.';
  assert.ok(review([a],0).some(([,l,r]) => l==='A1' && r.includes('karmaşıklığı')));
});

test('sample includes all five levels even without warnings', () => {
  assert.deepEqual(review([nouns[0]],1).map(r=>r[1]), ['A1','A2','A2+','B1','B2']);
});
