// Kart denetimi: uygulamanın kendi kart hazırlama yolu (ai.prepareCards: kart isteği + Türkçe çeviri denetimi + tidyCard),
// gerçek Gemini ile, Node'da. Anahtar depo DIŞINDAKİ ../../GEMINI_ANAHTAR.txt dosyasından okunur ve hiçbir yere yazılmaz.
// Kullanıcının ücretsiz günlük hakkını harcar (Flash ~20 istek/gün; 5 kelime = 1 istek + 1 Flash-Lite denetimi): az kelimeyle çalıştır.
// Kullanım (LinguaKart2 içinden): node tools/kart-denetim.mjs de brühen auffallen See
// Çıktı: her kart kısa hâliyle ekrana; tam cevap ../kart-denetim-<dil>.json dosyasına (depo dışı).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keyFile = path.resolve(repo, '..', 'GEMINI_ANAHTAR.txt');
const [lang, ...words] = process.argv.slice(2);
if (!['de', 'en'].includes(lang) || !words.length) { console.log('Kullanım: node tools/kart-denetim.mjs de|en kelime1 kelime2 …'); process.exit(1); }
if (!fs.existsSync(keyFile)) { console.log('Anahtar dosyası yok: ' + keyFile); process.exit(1); }

const store = new Map(); // the app keeps its settings in localStorage
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), key: i => [...store.keys()][i] ?? null, get length() { return store.size; } };
const key = fs.readFileSync(keyFile, 'utf8').replace(/[\s​-‍﻿]+/g, '');
localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'gemini', key, models: [] }));

const realFetch = globalThis.fetch, t0 = Date.now(), sec = () => Math.round((Date.now() - t0) / 1000);
globalThis.fetch = async (url, opts) => { // logs model and time only (never the key)
  const m = String(url).replace(/^.*models\//, '').replace(/:.*$/, ''), check = /Türkçe çevirileri denetle/.test(String(opts?.body || ''));
  console.log(`→ ${m}${check ? ' (çeviri denetimi)' : ''} · ${sec()} sn`);
  const r = await realFetch(url, opts);
  console.log(`← ${m}${check ? ' (çeviri denetimi)' : ''} HTTP ${r.status} · ${sec()} sn`);
  if (check && r.ok) { const b = await r.clone().json(); console.log('  denetimin düzeltmeleri: ' + (b.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text).join('').slice(0, 1500)); }
  return r;
};

const ai = await import(pathToFileURL(path.join(repo, 'js/ai.js')).href);
const pack = JSON.parse(await ai.prepareCards(lang, words, { onProgress: (d, n, phase, x) => phase === 'wait' && console.log(`  bekliyor ${x} sn (meşgul/sınır)`) }));
fs.writeFileSync(path.resolve(repo, '..', `kart-denetim-${lang}.json`), JSON.stringify(pack, null, 1));
const J = v => (Array.isArray(v) ? v.join(' | ') : v && typeof v === 'object' ? JSON.stringify(v) : v ?? '');
for (const c of pack.cards) {
  console.log(`\n== ${c.word} (${c.pos}, ${c.level})  ${J(c.grammar)}`);
  (c.meanings || []).forEach(m => console.log(`  A: ${m[lang]} = ${m.tr}`));
  (c.examples || []).forEach(e => console.log(`  ${e.level}: ${e[lang]} → ${e.tr}`));
  console.log(`  kullanım: ${J(c.usage)}\n  kalıplar: ${J(c.collocations)}\n  eş: ${J(c.synonyms)} · zıt: ${J(c.antonyms)}\n  aile: ${J(c.family)}\n  not: ${J(c.note)}`);
}
console.log(`\n${pack.cards.length} kart, ${sec()} sn`);
