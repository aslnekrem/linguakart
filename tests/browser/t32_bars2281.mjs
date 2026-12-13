// 2.28.1 (the user's iPhone screenshot, 13.12.2026): in the home-screen app only the top half of the tab bar showed —
// 2.26 hung the bars from 100lvh, which on the phone was taller than the screen. Now they hang from the height main.js
// measures (--app-h), which only grows or changes with the width (a keyboard never pulls the bars up). Chrome cannot
// pretend display-mode: standalone, so the test sets the class main.js sets for it. And buttons react when pressed:
// iPhone shows :active only with a touch listener on the page; Reduce motion keeps the fading without the shrinking.
import { start, dePack } from './harness.mjs';

export default async function () {
  const W = 393, H = 852;
  const ios = process.env.LK_DEVICE !== 'android'; // Android: the rule is iPhone-only, the bars stay at bottom: 0
  const t = await start('bars2281', { width: W, height: H });
  const metrics = (width, height) => t.b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  const bar = sel => t.eval(`(()=>{ const el = document.querySelector('${sel}'); if (!el || el.hidden) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), appH: getComputedStyle(document.documentElement).getPropertyValue('--app-h').trim() }; })()`);

  await t.open('#/ekle', { lang: 'de' });
  await t.paste('#add-json', dePack([['Tisch', 'der'], ['Lampe', 'die'], ['Fenster', 'das']]));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(800);
  await t.go('#/kartlar', 900);
  const plain = await bar('#tabbar');
  t.check('iPhone (test telefonu), tarayıcıda: sekme çubuğu ekranın altında, alt kenarı ekranın alt kenarında',
    (await t.eval(`document.documentElement.classList.contains('ios')`)) === ios && plain.bottom === H && plain.top > H - 110, JSON.stringify(plain));

  // ---------- the home-screen app ----------
  await t.eval(`document.documentElement.classList.add('standalone'); 1`); await t.sleep(200);
  const app = await bar('#tabbar');
  t.check('ana ekran uygulaması: sekme çubuğu tam görünür, alt kenarı ekranın alt kenarında (2.28.0’da yarısı dışarıdaydı)',
    app.appH === H + 'px' && app.bottom === H && app.top === plain.top, JSON.stringify(app));
  await t.shot('01_bugun_ana_ekran');

  // keyboard: the visible area gets smaller without the width changing; the measured height stays
  await metrics(W, 480); await t.sleep(400);
  const kb = await bar('#tabbar');
  t.check('klavye açıkken (ekran küçülür, genişlik aynı) ölçü küçülmez: çubuk ekranın gerçek altına bağlı kalır, ortaya çıkmaz',
    kb.appH === H + 'px' && kb.bottom === (ios ? H : 480), JSON.stringify(kb));
  await metrics(W, H); await t.sleep(400);
  const back = await bar('#tabbar');
  t.check('klavye kapanınca çubuk yine aynı yerde', back.appH === H + 'px' && back.bottom === H, JSON.stringify(back));

  // turning the phone: the width changes, the new (smaller) height is taken, and back
  await metrics(H, W); await t.sleep(400);
  const land = await bar('#tabbar');
  t.check('telefon yan çevrilince çubuk yeni ekranın altında', land.appH === W + 'px' && land.bottom === W, JSON.stringify(land));
  await metrics(W, H); await t.sleep(400);
  const port = await bar('#tabbar');
  t.check('dik tutulunca yine en altta', port.appH === H + 'px' && port.bottom === H, JSON.stringify(port));

  // the selection bar of Kelimeler hangs from the same height, right above the tab bar
  await t.go('#/kelimeler', 900);
  await t.click('#words-select'); await t.sleep(300);
  const sel = await bar('#words-actions'), tabs = await bar('#tabbar');
  t.check('Kelimeler › Seç: alttaki işlem çubuğu sekme çubuğunun hemen üstünde, ekranın içinde',
    sel && tabs && sel.bottom <= tabs.top && sel.bottom >= tabs.top - 20 && sel.top > H / 2, JSON.stringify({ sel, tabs }));
  await t.shot('02_kelimeler_sec_ana_ekran');
  await t.click('#words-select'); await t.sleep(200);

  // ---------- pressed look ----------
  t.check('sayfa dokunuşları dinliyor (iPhone basılı görünümü ancak böyle gösterir)',
    await t.eval(`import('./js/main.js').then(() => true)`) && /touchstart/.test(await t.eval(`fetch('./js/main.js').then(r => r.text())`)));
  // the browser's own "pressed" state (:active) held on the element: a test touch in Chrome only presses at release,
  // and the press would also open the screen (the + goes to Ekle). The iPhone touch path itself is not testable here.
  await t.b.send('DOM.enable'); await t.b.send('CSS.enable');
  const pressed = async (sel, inner = '') => {
    const { root } = await t.b.send('DOM.getDocument', { depth: 0 }); // the same node id for pressing and releasing
    const { nodeId } = await t.b.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
    await t.b.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] }); await t.sleep(260);
    const st = await t.eval(`(()=>{ const el = document.querySelector('${sel}${inner}'); const s = getComputedStyle(el); return { transform: s.transform, opacity: s.opacity, bg: s.backgroundColor }; })()`);
    await t.b.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] }); await t.sleep(260);
    const after = await t.eval(`(()=>{ const el = document.querySelector('${sel}${inner}'); const s = getComputedStyle(el); return { transform: s.transform, opacity: s.opacity }; })()`);
    return { st, after };
  };
  const scale = tr => tr === 'none' ? 1 : +tr.match(/matrix\(([^,]+)/)[1];
  await t.go('#/kelimeler', 900); // a screen with a tile-free header: press the "Seç" button
  const btn = await pressed('#words-select');
  t.check('düğmeye basılınca küçülür ve hafifçe solar, bırakınca eski haline döner',
    Math.abs(scale(btn.st.transform) - .95) < .011 && +btn.st.opacity < .8 && scale(btn.after.transform) === 1 && +btn.after.opacity === 1, JSON.stringify(btn));
  const plus = await pressed('#tab-add', ' .plus');
  t.check('alttaki + (Ekle) basılınca belirgin küçülür', Math.abs(scale(plus.st.transform) - .88) < .011 && scale(plus.after.transform) === 1, JSON.stringify(plus));
  const row = await pressed('.word-row[data-id]');
  t.check('kelime satırı basılınca açık renkli zemin alır, küçülmez (kaydırırken liste titremesin)',
    row.st.bg !== 'rgba(0, 0, 0, 0)' && scale(row.st.transform) === 1, JSON.stringify(row));

  await t.b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await t.sleep(200);
  const calm = await pressed('#words-select');
  t.check('“Hareketi azalt” açıkken: küçülme yok, yalnız solma', scale(calm.st.transform) === 1 && +calm.st.opacity < .8, JSON.stringify(calm));
  await t.b.send('Emulation.setEmulatedMedia', { features: [] });

  return t.done();
}
