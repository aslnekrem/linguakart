// Local editorial drafts only. Never import these records into the app without review.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { archiveEntry } from '../js/archive.js';

async function* lines(file) {
  const raw = fs.createReadStream(file);
  const input = file.endsWith('.gz') ? raw.pipe(createGunzip()) : raw;
  raw.on('error', e => input.destroy(e));
  try {
    yield* createInterface({ input, crlfDelay: Infinity });
  } finally { raw.destroy(); }
}

const unique = xs => [...new Set(xs.filter(Boolean))];
export function noun(r) {
  if (r.lang_code !== 'de' || r.pos !== 'noun' || r.tags?.includes('form-of')) return;
  const forms = (r.forms || []).filter(f => f.tags?.includes('nominative'));
  const articles = unique(forms.filter(f => f.tags.includes('singular') && f.form === r.word)
    .map(f => f.article).filter(a => ['der','die','das'].includes(a)));
  const plurals = unique(forms.filter(f => f.tags.includes('plural') && /^\p{L}+$/u.test(f.form)).map(f => f.form));
  const ipa = unique((r.sounds || []).map(s => s.ipa?.replace(/^\[|\]$/g, '')));
  const meanings = (r.translations || []).filter(t => t.lang_code === 'tr' && t.word && !t.raw_tags?.length)
    .map(t => [t.sense || '', t.word]);
  return { articles, plurals, ipa, meanings };
}

async function sentences(dir, lang, ids) {
  const found = new Map();
  for await (const line of lines(path.join(dir, lang + '_sentences_detailed.tsv'))) {
    const [id, code, text, author] = line.split('\t');
    if (ids.has(id) && code === lang && text && author && author !== '\\N' && text.length <= 85 && !/[.!?]\s+\p{Lu}/u.test(text))
      found.set(id, { id, text, author });
  }
  return found;
}

export async function prepare(dir, words) {
  const wanted = new Map();
  for (const word of words) {
    if (!/^\p{Lu}\p{L}+$/u.test(word)) throw Error('Tek isim bekleniyor ' + word);
    if (wanted.has(word)) continue;
    const known = archiveEntry('de', word);
    wanted.set(word, { word, existing: !!known, dictionary: [], examples: [] });
  }
  if (!wanted.size) throw Error('Kelime listesi boş');
  const file = path.join(dir, 'de.jsonl.gz');
  for await (const line of lines(file)) {
    if (!line) continue;
    const key = line.match(/"word"\s*:\s*"([^"\\]*)"/)?.[1];
    if (key && !wanted.has(key) && /^\{\s*"word"/.test(line)) continue;
    const r = JSON.parse(line);
    if (!wanted.has(r.word)) continue;
    const entry = noun(r);
    if (entry) wanted.get(r.word).dictionary.push(entry);
  }
  if (![...wanted.values()].some(r => r.dictionary.length)) throw Error('Almanca isim kaydı bulunamadı');
  const links = new Map(), ids = new Set();
  for await (const line of lines(path.join(dir, 'deu-tur_links.tsv'))) {
    const [de, tr] = line.split('\t');
    if (!/^\d+$/.test(de) || !/^\d+$/.test(tr)) throw Error('Bağlantı dosyası okunamadı');
    if (!links.has(de)) links.set(de, []);
    links.get(de).push(tr);
    ids.add(tr);
  }
  const targets = new Map();
  for (const row of wanted.values()) {
    const [d] = row.dictionary;
    const forms = row.dictionary.length === 1 && d.plurals.length === 1 ? d.plurals : [];
    for (const key of unique([row.word, ...forms])) {
      if (!targets.has(key)) targets.set(key, []);
      targets.get(key).push(row);
    }
  }
  const normalized = (s, lang) => s.toLocaleLowerCase(lang).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const german = await sentences(dir, 'deu', links);
  const turkish = await sentences(dir, 'tur', ids);
  if (!german.size || !turkish.size) throw Error('Cümle verisi eksik');
  for (const [id, de] of german) {
    const tr = links.get(id).map(i => turkish.get(i)).find(Boolean);
    if (!tr) continue;
    for (const key of new Set(de.text.match(/\p{L}+/gu))) {
      const matches = targets.get(key);
      if (matches?.length !== 1) continue;
      const [row] = matches;
      if (!row.examples.some(e => normalized(e.de.text, 'de') === normalized(de.text, 'de') ||
          normalized(e.tr.text, 'tr') === normalized(tr.text, 'tr'))) row.examples.push({ de, tr });
    }
  }
  const used = new Set();
  for (const row of [...wanted.values()].sort((a,b) => a.existing - b.existing || a.examples.length - b.examples.length)) {
    row.examples = row.examples.filter(e => !used.has(e.de.id));
    // Prefer varied lengths over five near-identical short sentences.
    row.examples.sort((a,b) => a.de.text.length - b.de.text.length);
    if (row.examples.length > 5) {
      const pool = row.examples;
      row.examples = [0,1,2,3,4].map(i => pool[Math.round(i * (pool.length - 1) / 4)]);
    }
    for (const e of row.examples) used.add(e.de.id);
    row.review = ['anlam', 'çeviri', 'seviye'];
    const [d] = row.dictionary;
    if (row.dictionary.length !== 1) row.review.push('sözlük kaydı');
    for (const k of ['articles','plurals','ipa','meanings']) if (d?.[k].length !== 1) row.review.push(k);
    if (row.examples.length < 5) row.review.push('örnek');
    row.source = 'https://de.wiktionary.org/wiki/' + encodeURIComponent(row.word);
  }
  return [...wanted.values()];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , dir, ...words] = process.argv;
  if (!dir || !words.length) throw Error('node tools/de-draft.mjs VERİ_KLASÖRÜ Kelime ...');
  const rows = await prepare(dir, words);
  const output = {
    created: new Date().toISOString(), status: 'review-only',
    sources: ['https://kaikki.org/dictionary/rawdata.html','https://downloads.tatoeba.org/exports/per_language/'],
    drafts: rows.filter(r => !r.existing), controls: rows.filter(r => r.existing),
  };
  const out = path.join(dir, 'draft-' + Date.now() + '.json');
  fs.writeFileSync(out, JSON.stringify(output, null, 2), { flag: 'wx' });
  // Share only the compact draft with a reviewer. Keep attribution in the local record.
  const brief = output.drafts.map(r => [r.word, r.dictionary.map(d =>
    [d.articles.join('/'), d.plurals.join('/'), d.ipa.join('/'), unique(d.meanings.map(m => m[1])).join('/')]),
    r.examples.map(e => [e.de.text,e.tr.text])]);
  fs.writeFileSync(out.replace('.json','.review.txt'), brief.map(row => JSON.stringify(row)).join('\n'), { flag: 'wx' });
  console.log(path.basename(out), output.drafts.length, 'taslak,', output.controls.length, 'mevcut kart');
}
