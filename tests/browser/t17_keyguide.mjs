// 2.10 / 2.13: "Ücretsiz anahtar al: adım adım" — a full-screen walkthrough (#/anahtar) for a free Gemini key: drawings,
// the step kept while away in AI Studio (even if the phone closes the app), a pasted key connects by itself.
import { start } from './harness.mjs';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const mock = `(()=>{ const real = window.__realFetch || (window.__realFetch = window.fetch);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); if (!u.includes('generativelanguage.googleapis.com')) return real(url, opts);
    const json = o => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
    if (u.includes('/models?')) return json({ models: [{ name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] }] });
    return json({ candidates: [{ content: { parts: [{ text: 'OK' }] }, finishReason: 'STOP' }] });
  }; return true; })()`;

export default async function () {
  const t = await start('keyguide');
  await t.b.send('Emulation.setUserAgentOverride', { userAgent: IPHONE, platform: 'iPhone' });
  await t.open('#/ai');
  t.check('bağlı değilken büyük “Ücretsiz anahtar al” düğmesi; ücretli seçenekler kapalı bir bölümde',
    /Ücretsiz anahtar al/.test(await t.text('#ai-howto') || '') && !(await t.eval(`document.querySelector('#ai-paid').open`)) && (await t.eval(`document.querySelectorAll('#ai-paid .ai-option').length`)) === 2);
  t.check('iPhone’da çalışmayan “Yapıştır” düğmesi yok', !(await t.exists('#ai-paste')) && /basılı tut/.test(await t.eval(`document.querySelector('#ai-key').placeholder`)));
  await t.click('#ai-howto'); await t.sleep(400);
  t.check('rehber ayrı tam ekranda: #/anahtar, alt menü gizli, 1 / 4, AI Studio ayrı pencerede',
    (await t.eval('location.hash')).startsWith('#/anahtar') && !(await t.navVisible()) && /1 \/ 4/.test(await t.text('.kg-step') || '')
    && (await t.eval(`document.querySelector('#kg-open').href`)) === 'https://aistudio.google.com/apikey' && (await t.eval(`document.querySelector('#kg-open').target`)) === '_blank');
  const titles = [];
  for (let i = 0; i < 3; i++) { titles.push(await t.text('.kg-h')); await t.click('#kg-next'); await t.sleep(120); }
  titles.push(await t.text('.kg-h'));
  t.check('4 adım: aç → sayfayı bul → oluştur ve kopyala → yapıştır', titles.join(' | ') === 'AI Studio’yu aç | Anahtar sayfasını bul | Anahtarı oluştur ve kopyala | Buraya yapıştır', titles.join(' | '));
  t.check('son adımda kutu var, iPhone’da “Panodan yapıştır” düğmesi yok', await t.exists('#kg-key') && !(await t.exists('#kg-paste')));
  await t.click('#kg-back'); await t.sleep(120);
  t.check('“Geri” bir önceki adıma döner (kopyala simgesi, Almanca düğme adı)', /3 \/ 4/.test(await t.text('.kg-step') || '') && await t.exists('.kg-copy') && /API-Schlüssel erstellen/.test(await t.text('#key-guide') || ''));
  await t.click('#kg-back'); await t.sleep(120);
  t.check('“Playground” açılırsa: ☰ menüsü ve “Get API key” gösteriliyor', await t.exists('.kg-menu') && /Get API key/.test(await t.text('#key-guide') || ''));
  t.check('rehberde “null” yazısı yok', !/null/.test(await t.text('#key-guide') || ''));
  await t.shot('rehber_adim2');
  // away in AI Studio, the phone closes the app; it opens again at its start address and the steps continue
  await t.eval(`history.replaceState(null, '', '#/kartlar'); location.reload()`); await t.sleep(2500);
  t.check('uygulama yeniden açılınca rehber kaldığı adımda', (await t.eval('location.hash')).startsWith('#/anahtar') && /2 \/ 4/.test(await t.text('.kg-step') || ''));
  await t.click('#kg-close'); await t.sleep(400);
  t.check('× ile yapay zekâ ekranına döner, adım unutulur', (await t.eval('location.hash')) === '#/ai' && !(await t.exists('#key-guide')) && (await t.eval(`localStorage.getItem('lk2.keyGuideStep')`)) === null);
  // connect: pasting the key is enough (no button press)
  await t.click('#ai-howto'); await t.sleep(400);
  t.check('yeniden açınca baştan başlar', /1 \/ 4/.test(await t.text('.kg-step') || ''));
  for (let i = 0; i < 3; i++) { await t.click('#kg-next'); await t.sleep(100); }
  await t.eval(mock);
  await t.type('#kg-key', '  AQ.TESTKEYxxxxxxxxxxxxxxxxxxxxxxxxx  ');
  const ok = await t.waitFor(`document.querySelector('#ai-connected') ? 1 : null`, 8000);
  t.check('yapıştırınca kendiliğinden bağlandı, yapay zekâ ekranına döndü', !!ok && (await t.eval('location.hash')) === '#/ai' && /Bağlı: Google Gemini/.test(await t.text('#ai-connected') || ''));
  t.check('rehberin adımı unutuldu (bir daha kendiliğinden açılmaz)', (await t.eval(`localStorage.getItem('lk2.keyGuideStep')`)) === null);
  return t.done();
}
