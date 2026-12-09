// 2.21: Instagram-like tabs (each tab keeps its last screen; tapping the open tab goes to its first screen), Claude model
// choice with its price, effort "medium" for cards, 5 words a request sent 3 at a time, the progress line names the
// model, and the paid renewal switch.
import { start, enPack } from './harness.mjs';

// Claude answers in the page after 1.2 s; it records the model, the effort and how many requests ran at once
const mockClaude = `(() => {
  localStorage.setItem('lk2.ai', JSON.stringify({ provider: 'claude', key: 'sk-ant-api03-TESTKEYabcdefghijklmnop', models: ['claude-haiku-5-5'] }));
  window.__req = []; window.__active = 0; window.__maxActive = 0; const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.startsWith('https://api.anthropic.com/')) return real(url, opts);
    const body = JSON.parse(opts.body), prompt = body.messages[0].content;
    window.__req.push({ model: body.model, effort: body.output_config?.effort });
    window.__active++; window.__maxActive = Math.max(window.__maxActive, window.__active);
    await new Promise(r => setTimeout(r, 1200));
    window.__active--;
    const words = [...prompt.matchAll(/^\\d+\\. (.+)$/gm)].map(m => m[1]);
    const cards = words.map(w => ({ word: w, pos: 'noun', level: 'B1', frequency: 3, meanings: [{ en: 'sense of ' + w, tr: w + ' anlamı', frequency: 4 }],
      examples: ['A1', 'A2', 'A2+', 'B1', 'B2'].map(l => ({ level: l, en: 'A ' + w + ' sentence (' + l + ').', tr: 'Cümle.' })) }));
    return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ format: 'linguakart-v1', language: 'en', cards }) }], stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 5000 } }), { status: 200, headers: { 'content-type': 'application/json' } });
  }; return 1; })()`;

export default async function () {
  const t = await start('tabs221');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['harbour', 'lantern'])); await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(700);
  const card = (await t.db('cards', 'en')).find(c => c.word === 'harbour');

  // ---------- tabs keep their screens ----------
  await t.click('.tab[data-tab="kelimeler"]'); await t.sleep(400);
  await t.click(`a[href="#/kelime/${card.id}"]`); await t.sleep(500);
  t.check('kelime kartı açık', (await t.eval('location.hash')) === '#/kelime/' + card.id);
  await t.click('.tab[data-tab="profil"]'); await t.sleep(400);
  t.check('Profil açıldı', (await t.eval('location.hash')) === '#/profil');
  await t.click('.tab[data-tab="kelimeler"]'); await t.sleep(500);
  t.check('Kelimeler’e dönünce aynı kelime kartı açılır (Instagram gibi)', (await t.eval('location.hash')) === '#/kelime/' + card.id && await t.exists('.detail .card-view'));
  await t.click('#detail-back'); await t.sleep(400);
  t.check('‹ geri bu sekmenin önceki ekranına döner', (await t.eval('location.hash')) === '#/kelimeler');
  await t.click(`a[href="#/kelime/${card.id}"]`); await t.sleep(400);
  await t.click('.tab[data-tab="kelimeler"]'); await t.sleep(400);
  t.check('açık sekmeye yeniden dokununca sekmenin ilk ekranı', (await t.eval('location.hash')) === '#/kelimeler');
  await t.click('.tab[data-tab="kelimeler"]'); await t.sleep(300);
  t.check('ilk ekrandayken yine dokunmak bir şey bozmaz', (await t.eval('location.hash')) === '#/kelimeler' && await t.exists('#words-list'));
  await t.click('.tab[data-tab="profil"]'); await t.click('a[href="#/ayarlar"]'); await t.sleep(400);
  await t.click('.tab[data-tab="kartlar"]'); await t.sleep(300); await t.click('.tab[data-tab="profil"]'); await t.sleep(400);
  t.check('her sekme kendi ekranını hatırlar (Profil › Ayarlar)', (await t.eval('location.hash')) === '#/ayarlar');

  // ---------- Claude: model choice, effort, requests at once, progress names the model ----------
  await t.eval(mockClaude);
  await t.go('#/ai', 700);
  t.check('Claude bağlıyken model seçimi: Haiku, Sonnet, Opus', (await t.eval(`[...document.querySelectorAll('#ai-tier-choice button')].map(b => b.textContent).join(',')`)) === 'Haiku,Sonnet,Opus'
    && /100 kart yaklaşık/.test(await t.text('#ai-tier-note') || ''));
  await t.click('#ai-tier-choice button[data-tier="sonnet"]'); await t.sleep(400);
  t.check('Sonnet seçildi ve saklandı', (await t.eval(`JSON.parse(localStorage.getItem('lk2.ai')).tier`)) === 'sonnet' && /Sonnet 5\.5/.test(await t.text('#ai-tier-note') || ''));
  t.check('ücretli anahtarda arka plan yenileme kapalı başlar', (await t.eval(`document.querySelector('#ai-renew-paid-box').checked`)) === false);
  await t.go('#/ekle', 600);
  const words = Array.from({ length: 12 }, (_, i) => 'word' + (i + 1));
  await t.type('#add-words', words.join('\n')); await t.sleep(200); await t.click('#add-auto'); await t.sleep(600);
  t.check('ilerleme modeli, sayıyı ve saniyeyi söyler', /Claude Sonnet hazırlıyor · \d+ sn/.test(await t.text('#add-job-sub') || '') && (await t.text('#add-job-count')) === '0 / 12', await t.text('#add-job'));
  await t.waitFor(`document.querySelector('#add-result') ? 1 : null`, 15000);
  const req = await t.eval('window.__req');
  t.check('5’erli 3 istek, aynı anda, Sonnet, effort “medium”', req.length === 3 && req.every(r => r.model === 'claude-sonnet-5-5' && r.effort === 'medium') && (await t.eval('window.__maxActive')) === 3, JSON.stringify(req) + ' max ' + await t.eval('window.__maxActive'));
  t.check('12 kart eklendi', (await t.db('cards', 'en')).length === 14);
  await t.click('#add-result-close'); await t.go('#/ai', 600);
  t.check('aylık harcama modelin kendi fiyatıyla (3 × Sonnet ≈ 0,16 $)', /0,16/.test(await t.text('#ai-usage') || ''), await t.text('#ai-usage'));

  // ---------- paid renewal only when switched on ----------
  await t.eval(`import('./js/state.js').then(s => s.updateCard({ ...s.state.cards.find(c => c.word === 'lantern'), gen: 1 })).then(() => 1)`);
  await t.go('#/kartlar', 300); await t.go('#/ai', 600);
  t.check('anahtar açıklaması kalan kartı ve tahmini maliyeti söyler', /yeniden hazırlanır, tahmini/.test(await t.text('#ai-renew-paid') || ''), await t.text('#ai-renew-paid'));
  await t.eval(`window.__req = []; localStorage.removeItem('lk2.noRenew'); import('./js/quickadd.js').then(q => q.renewOldCards({ gap: 10 })).then(() => 1)`);
  t.check('kapalıyken ücretli istek gitmez', (await t.eval('window.__req.length')) === 0);
  await t.click('#ai-renew-paid-box'); await t.sleep(300);
  await t.eval(`import('./js/quickadd.js').then(q => q.renewOldCards({ gap: 10 })).then(() => { localStorage.setItem('lk2.noRenew', '1'); return 1; })`);
  const lantern = (await t.db('cards', 'en')).find(c => c.word === 'lantern');
  t.check('açınca eski kart Claude ile yenilenir', (await t.eval('window.__req.length')) >= 1 && lantern.gen === await t.eval("import('./js/prompts.js').then(m => m.CARD_RULES_VERSION)"), `${await t.eval('window.__req.length')} ${lantern.gen}`);
  await t.eval(`window.fetch = window.__realFetch; localStorage.removeItem('lk2.ai'); 1`);
  return t.done();
}
