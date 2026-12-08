// Browser test harness: real headless Chrome, iPhone-sized, fresh profile per test.
// Usage: node tests/browser/run.mjs [baseUrl]   (default http://127.0.0.1:18898/LinguaKart2/)
import { launch } from './cdp.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const BASE = process.env.LK_BASE || 'http://127.0.0.1:18898/LinguaKart2/';
export const OUT = path.join(os.tmpdir(), 'linguakart2-tests');
fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
let port = 9400;

export async function start(name, { width = 390, height = 844 } = {}) {
  const b = await launch({ profile: path.join(OUT, 'profile-' + name), port: port++, width, height });
  let fails = 0, passes = 0;
  const t = {
    b, name, W: width, H: height,
    check(label, ok, info = '') { ok ? passes++ : fails++; console.log(`  ${ok ? 'GECTI    ' : 'BASARISIZ'} | ${label}${info ? ' | ' + info : ''}`); return ok; },
    eval: expr => b.eval(expr),
    sleep: ms => b.sleep(ms),
    async go(hash, wait = 600) { await b.eval(`location.hash=${JSON.stringify(hash)}`); await b.sleep(wait); },
    async open(hash = '#/kartlar', { lang, skipFirstRun = true } = {}) {
      if (!skipFirstRun) { await b.goto(BASE + 'index.html' + hash, 2500); return; } // a true first start
      await b.goto(BASE + 'index.html', 1500);
      // The app creates the stores. Opening an empty database from the harness first
      // would create version 1 without them if the initial navigation is still loading.
      if (!await t.waitFor("document.querySelector('#welcome, #view .screen') ? 1 : null", 10000)) {
        throw new Error('Test profili açılırken ilk uygulama ekranı yüklenmedi.');
      }
      if (skipFirstRun) await b.eval(`(async()=>{ const db=await new Promise(r=>{const q=indexedDB.open('linguakart2',1);q.onsuccess=()=>r(q.result);});
        const tx=db.transaction('meta','readwrite'); tx.objectStore('meta').put({key:'guideSeen',value:true}); tx.objectStore('meta').put({key:'migration',value:{none:true}}); tx.objectStore('meta').put({key:'welcomeDone',value:true}); await new Promise(r=>tx.oncomplete=r); db.close(); })()`);
      await b.eval(`localStorage.setItem('lk2.noRenew','1')`); // background card renewal off (t21 turns it on)
      if (lang) await b.eval(`localStorage.setItem('lk2.lang','${lang}')`);
      await b.eval(`location.hash=${JSON.stringify(hash)}; location.reload()`); await b.sleep(2200); // real reload, not a hash-only jump
    },
    /** Learning language via the EN/DE chip on Bugün (it switches to the other language). */
    async setLang(code) { await t.go('#/kartlar', 500); if ((await b.eval('document.documentElement.dataset.lang')) !== code) { await t.click('#home-lang'); await b.sleep(700); } },
    async waitFor(expr, timeout = 5000) { const end = Date.now() + timeout; while (Date.now() < end) { const v = await b.eval(expr); if (v && !v.__error) return v; await b.sleep(120); } return null; },
    async click(sel) { const r = await b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'yok'; el.scrollIntoView({block:'center'}); el.click(); return 'ok';})()`); await b.sleep(350); return r === 'ok'; },
    async tapEl(sel) { const r = await b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return null; el.scrollIntoView({block:'center'}); const x=el.getBoundingClientRect(); return {x:x.left+x.width/2,y:x.top+x.height/2};})()`); if (!r) return false; await b.tap(r.x, r.y); await b.sleep(350); return true; },
    async holdEl(sel, ms = 700) { const r = await b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return null; el.scrollIntoView({block:'center'}); const x=el.getBoundingClientRect(); return {x:x.left+x.width/2,y:x.top+x.height/2};})()`); if (!r) return false; await b.hold(r.x, r.y, ms); await b.sleep(350); return true; },
    /** Story settings row -> choice sheet -> option with data-value. */
    async pick(rowSel, value) { await t.click(rowSel); await b.sleep(250); const ok = await t.click(`.sheet .pick-row[data-value="${value}"]`); await b.sleep(250); return ok; },
    /** 2.22.4 "Tür" sheet: exactly these genres (several = one story that mixes them), then "Tamam". */
    async genres(...names) {
      await t.click('#story-genre'); await b.sleep(250); await t.click('.sheet .fchip[data-value="Sürpriz"]');
      for (const g of names) if (g !== 'Sürpriz') await t.click(`.sheet .fchip[data-value="${g}"]`);
      const ok = await t.click('#story-genre-done'); await b.sleep(250); return ok;
    },
    /** 2.23 Quiz: − / + until the number of questions is n (it stops at the number of cards there are). */
    quizCount: n => b.eval(`(()=>{ for (let i = 0; i < 80; i++) { const v = +document.querySelector('#quiz-count-value').textContent; if (v === ${n}) return true; const btn = document.querySelector(v > ${n} ? '#quiz-count-minus' : '#quiz-count-plus'); if (btn.disabled) return false; btn.click(); } return false; })()`),
    /** A row of the open ⋯ menu (sheet) by its text. */
    menuItem: re => b.eval(`(()=>{ const x = [...document.querySelectorAll('.sheet .menu-item')].find(b => ${re}.test(b.textContent)); if (!x) return false; x.click(); return true; })()`),
    async type(sel, text) { return b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return false; el.focus(); el.value=${JSON.stringify(text)}; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`); },
    /** 2.16: there is no paste box any more; '#add-json' / '#story-json' hand a ready card pack / story file to the
     *  app's own preview (the same one the AI result goes through), so the save steps are still tested. */
    async paste(sel, text) {
      if (sel === '#add-json') return b.eval(`import('./js/screens/add.js').then(m => { m._test.preview(${JSON.stringify(text)}); return true; })`);
      if (sel === '#story-json') return b.eval(`import('./js/screens/stories.js').then(m => { m._test.storyText(${JSON.stringify(text)}); return true; })`);
      return b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return false; el.focus(); el.value=${JSON.stringify(text)}; el.dispatchEvent(new Event('paste',{bubbles:true})); return true;})()`);
    },
    /** The instruction the AI would get: for the words on Kelime ekle / for the story on Yeni hikâye. */
    addPrompt: () => b.eval(`import('./js/screens/add.js').then(m => m._test.prompt)`),
    storyPrompt: () => b.eval(`import('./js/screens/stories.js').then(m => m._test.prompt)`),
    text: sel => b.eval(`document.querySelector(${JSON.stringify(sel)})?.textContent.trim() ?? null`),
    exists: sel => b.eval(`!!document.querySelector(${JSON.stringify(sel)}) && document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().height>0`),
    navVisible: () => b.eval(`(()=>{const n=document.getElementById('tabbar'); const r=n.getBoundingClientRect(); return getComputedStyle(n).display!=='none' && r.height>0 && r.top<innerHeight;})()`),
    overflowX: () => b.eval(`document.documentElement.scrollWidth>innerWidth+1`),
    async shot(label) { await b.shot(path.join(OUT, 'shots', `${name}_${label}.png`)); },
    db: (store, lang) => b.eval(`(async()=>{const db=await new Promise(r=>{const q=indexedDB.open('linguakart2',1);q.onsuccess=()=>r(q.result);}); const s=db.transaction('${store}').objectStore('${store}'); const all=await new Promise(r=>{const q=${lang ? `s.index('lang').getAll('${lang}')` : 's.getAll()'};q.onsuccess=()=>r(q.result);}); db.close(); return all;})()`),
    async done() {
      const errs = b.log.filter(l => !/favicon/.test(l.text));
      t.check('konsol/ağ hatası yok', errs.length === 0, errs.map(l => `${l.kind}: ${l.text} ${l.url || ''}:${l.line ?? ''}`).join(' || ').slice(0, 600));
      await b.close();
      return { name, passes, fails };
    },
  };
  return t;
}

export const enPack = (words, extra = {}) => JSON.stringify({ format: 'linguakart-v1', language: 'en', cards: words.map(w => ({
  word: w, pos: w.includes(' ') ? 'phrasal verb' : 'noun', level: 'B1', frequency: 3, ipa: '/x/',
  meanings: [{ en: `meaning of ${w}`, tr: `${w} anlamı`, frequency: 4 }, { en: `second meaning of ${w}`, tr: `${w} ikinci anlam`, frequency: 2 }],
  examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, en: `This is a ${l} sentence with ${w}.`, tr: `Bu ${w} ile ${l} cümlesi.` })),
  grammar: { plural: w + 's' }, ...extra })) });
export const dePack = words => JSON.stringify({ format: 'linguakart-de-v1', language: 'de', cards: words.map(([w, art]) => ({
  word: art ? `${art} ${w}` : w, pos: art ? 'Nomen' : 'Ausdruck', level: 'A2', frequency: 4,
  meanings: [{ de: `Bedeutung von ${w}`, tr: `${w} anlamı`, frequency: 4 }],
  examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, de: `Das ist ein Satz mit ${w} (${l}).`, tr: `Bu ${w} ile bir cümle (${l}).` })),
  grammar: art ? { article: art, plural: w + 'n' } : {} })) });
