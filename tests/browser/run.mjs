// Runs every browser test file (t*.mjs) or the ones given: node tests/browser/run.mjs t01 t03
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUT } from './harness.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const only = process.argv.slice(2);
const files = fs.readdirSync(dir).filter(f => /^t\d+_.*\.mjs$/.test(f) && (!only.length || only.some(o => f.startsWith(o)))).sort();
const results = [];
for (const f of files) {
  console.log(`\n=== ${f}`);
  try { results.push(await (await import('./' + f)).default()); }
  catch (e) { console.log('  BASARISIZ | test çöktü: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' / ')); results.push({ name: f, passes: 0, fails: 1 }); }
}
const pass = results.reduce((n, r) => n + r.passes, 0), fail = results.reduce((n, r) => n + r.fails, 0);
console.log(`\nTOPLAM: ${pass} geçti, ${fail} başarısız (${files.length} dosya). Ekran görüntüleri: ${path.join(OUT, 'shots')}`);
process.exit(fail ? 1 : 0);
