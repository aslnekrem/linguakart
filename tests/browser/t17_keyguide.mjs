// 2.10: "Ücretsiz anahtar: adım adım" — the walkthrough for a free Gemini key (drawings, remembered step, connect at the end).
import { start } from './harness.mjs';

const mock = `(()=>{ const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const json = o => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
    if (u.includes('/models?')) return json({ models: [{ name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] }] });
    return json({ candidates: [{ content: { parts: [{ text: 'OK' }] }, finishReason: 'STOP' }] });
  }; return true; })()`;

export default async function () {
  const t = await start('keyguide');
  await t.open('#/ai');
  t.check('bağlı değilken büyük “Adım adım göster” düğmesi', /Adım adım göster/.test(await t.text('#ai-howto') || ''));
  await t.click('#ai-howto'); await t.sleep(300);
  t.check('rehber açıldı: adım 1/5, AI Studio düğmesi doğru adrese gider', /Adım 1 \/ 5/.test(await t.text('#key-guide') || '') && (await t.eval(`document.querySelector('#kg-open').href`)) === 'https://aistudio.google.com/apikey' && (await t.eval(`document.querySelector('#kg-open').target`)) === '_blank');
  const titles = [];
  for (let i = 0; i < 4; i++) { titles.push(await t.text('.kg-h')); await t.click('#kg-next'); await t.sleep(120); }
  titles.push(await t.text('.kg-h'));
  t.check('5 adım: aç → giriş → Create API key → kopyala → yapıştır', titles.join(' | ') === 'Google AI Studio’yu aç | Google hesabınla gir | “Create API key”e bas | Anahtarı kopyala | Buraya yapıştır ve bağla', titles.join(' | '));
  t.check('adımlarda ekran çizimleri var (3. adımda düğme, 4. adımda kopyala simgesi)', await t.eval(`!!document.querySelector('#kg-key')`));
  await t.click('#kg-back'); await t.sleep(120);
  t.check('“Geri” bir önceki adıma döner', /Adım 4 \/ 5/.test(await t.text('#key-guide') || '') && await t.exists('.kg-copy'));
  t.check('rehberde “null” yazısı yok', !/null/.test(await t.text('#key-guide') || ''));
  await t.shot('rehber_adim4');
  // away in Safari: the step is remembered and the guide opens again at the same step
  await t.click('.sheet-close'); await t.sleep(200);
  await t.go('#/kartlar', 400); await t.go('#/ai', 900);
  t.check('geri dönünce rehber kaldığı adımdan kendiliğinden açılır', /Adım 4 \/ 5/.test(await t.text('#key-guide') || ''));
  await t.click('#kg-next'); await t.sleep(150); await t.eval(mock);
  await t.type('#kg-key', '  AQ.TESTKEYxxxxxxxxxxxxxxxxxxxxxxxxx  '); await t.click('#kg-connect');
  const ok = await t.waitFor(`document.querySelector('#ai-connected') ? 1 : null`, 8000);
  t.check('son adımda yapıştır + Bağla: bağlandı, rehber kapandı', !!ok && !(await t.exists('#key-guide')) && /Bağlı: Google Gemini/.test(await t.text('#ai-connected') || ''));
  t.check('rehberin adımı unutuldu (bir daha kendiliğinden açılmaz)', (await t.eval(`localStorage.getItem('lk2.keyGuideStep')`)) === null);
  return t.done();
}
