// 2.4: small EN/DE chip on Bugün, social-style profile card, Ayarlar (card display, focus, goal, theme),
// "Çevir" shows only Turkish, and no text box small enough to make iPhone Safari zoom in.
import { start, enPack } from './harness.mjs';

const visible = sel => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.offsetParent).length`;
// every visible text box must be at least 16px, or iPhone Safari zooms into the page when it is tapped
const smallBoxes = `[...document.querySelectorAll('input, textarea, select')].filter(e => e.offsetParent && !['checkbox','radio','range','file','hidden'].includes(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => (e.id || e.className) + ':' + getComputedStyle(e).fontSize)`;

export default async function () {
  const t = await start('settings');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['harbour', 'reliable']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(600);

  // ---------- Bugün: small language chip ----------
  await t.go('#/kartlar', 700);
  const chip = await t.eval(`(()=>{ const b = document.querySelector('#home-lang'); const r = b.getBoundingClientRect(); return { text: b.textContent.trim(), h: r.height, w: r.width, right: r.right }; })()`);
  t.check('dil düğmesi küçük ve seçili dili gösteriyor (EN)', chip.text === 'EN' && chip.h <= 44 && chip.w <= 90, JSON.stringify(chip));
  t.check('eski büyük dil anahtarı yok', !(await t.exists('.lang-switch')));
  await t.shot('bugun');
  await t.setLang('de');
  t.check('dokununca Almancaya geçer, düğmede DE yazar', (await t.text('#home-lang')) === 'DE' && (await t.eval('document.documentElement.dataset.lang')) === 'de');
  await t.setLang('en');

  // ---------- Profile card ----------
  await t.go('#/profil', 700);
  const stats = await t.eval(`[...document.querySelectorAll('#profile-me .pstat')].map(a => a.textContent.trim())`);
  t.check('profil kartı: kart / öğrenildi / gün seri', stats.length === 3 && stats[0] === '2kart', JSON.stringify(stats));
  t.check('profilde Ayarlar düğmesi, odak paneli yok', await t.exists('#profile-settings') && !(await t.exists('#profile-focus')));
  t.check('profil ekranı yatay taşmıyor', !(await t.overflowX()));
  await t.shot('profil');

  // ---------- Ayarlar ----------
  await t.click('#profile-settings'); await t.sleep(600);
  t.check('Ayarlar açıldı (3 bölüm + önizleme)', (await t.text('h1')) === 'Ayarlar' && (await t.eval(`document.querySelectorAll('.set-group').length`)) === 3 && await t.exists('#set-preview .card-view'));
  t.check('önizlemede okunuş görünür', (await t.eval(visible('#set-preview .cv-ipa'))) === 1);
  await t.click('#set-front button[data-k="ipa"]'); await t.sleep(200);
  t.check('okunuş kapatılınca gizlenir', (await t.eval(visible('#set-preview .cv-ipa'))) === 0);
  await t.click('#set-front button[data-k="freq"]'); await t.sleep(200);
  t.check('kullanım sıklığı kapatılınca noktalar gizlenir', (await t.eval(visible('#set-preview .dots'))) === 0);
  await t.click('#set-levels button:nth-child(1)'); await t.sleep(200);
  const lv = await t.eval(`[...document.querySelectorAll('#set-preview .ex .lvl')].map(e => e.textContent)`);
  t.check('A1 örneği kapatılınca gösterilmez', lv.length === 4 && !lv.includes('A1'), JSON.stringify(lv));
  // 2.19: card sections like the paper cards, each can be switched off; text size
  const secs = () => t.eval(`[...document.querySelectorAll('#set-preview [data-sec]')].filter(e => e.offsetParent).map(e => e.dataset.sec).join(',')`);
  t.check('önizlemede ön yüz bölümleri: biçimler, kullanım, sık kalıplar, kelime ailesi, örnekler, not', /forms,usage,colloc,family,examples,note/.test(await secs()), await secs());
  t.check('önizleme örnek kartı (bölümleri dolu)', /örnek kart/.test(await t.text('#set-preview .set-label') || '') && /Forms: charge · charged · charged/.test(await t.text('#set-preview [data-sec="forms"]') || ''));
  await t.click('#set-front button[data-k="colloc"]'); await t.sleep(150);
  await t.click('#set-front button[data-k="note"]'); await t.sleep(150);
  t.check('sık kalıplar ve not kapatılınca gizlenir', !/colloc|note/.test(await secs()), await secs());
  await t.click('#set-size button:nth-child(3)'); await t.sleep(150);
  t.check('yazı boyutu büyük: kart yazısı büyür', (await t.eval(`document.querySelector('#set-preview .card-view').classList.contains('cv-size-l') && parseFloat(getComputedStyle(document.querySelector('#set-preview .cv-word')).fontSize) > 34`)) === true);
  await t.shot('ayarlar_kart');
  await t.click('#set-size button:nth-child(2)'); await t.sleep(150);
  await t.click('#set-front button[data-k="colloc"]'); await t.sleep(150);
  await t.click('#set-front button[data-k="note"]'); await t.sleep(150);
  const flipPreview = async () => {
    await t.click('#set-preview #cv-toggle');
    await t.waitFor("document.querySelector('#set-preview .card-view:is(.show-tr,.flipped)') ? 1 : null", 2000);
  };
  await flipPreview();
  t.check('“Çevir”: yalnız Türkçe görünür', (await t.eval(visible('#set-preview .t'))) === 0 && (await t.eval(visible('#set-preview .tr'))) > 0);
  t.check('arka yüz: anlamlar, çeviriler, eş anlamlılar, not (örnek kartta zıt anlamlı yok)', /meanings,translations,synonyms,note/.test(await secs()), await secs());
  await t.click('#set-back button[data-k="translations"]'); await t.sleep(150);
  await flipPreview();
  t.check('çeviriler kapatılınca arka yüzde gizlenir', /meanings/.test(await secs()) && !/translations/.test(await secs()), await secs());
  await t.click('#set-back button[data-k="translations"]'); await t.sleep(150);
  await t.click('#set-tr button:nth-child(2)'); await t.sleep(200);
  await flipPreview();
  t.check('“İkisi alt alta” seçilince orijinal + Türkçe', (await t.eval(visible('#set-preview .t'))) > 0 && (await t.eval(visible('#set-preview .tr'))) > 0);
  await t.click('#set-tr button:nth-child(1)'); await t.sleep(200);
  t.check('ayarlar bu kişiye kaydedildi', await t.eval(`(()=>{ const s = JSON.parse(localStorage.getItem('lk2.settings') || '{}'); return s.ipa === false && s.freq === false && !s.exLevels.includes('A1') && !('trMode' in s); })()`));
  await t.click('#set-goal button:nth-child(1)'); await t.sleep(200);
  await t.shot('ayarlar');
  await t.click('#set-theme button:nth-child(3)'); await t.sleep(300);
  t.check('Koyu tema: sayfa koyu', (await t.eval('document.documentElement.dataset.theme')) === 'dark' && (await t.eval(`getComputedStyle(document.body).backgroundColor`)) === 'rgb(14, 17, 27)');
  await t.shot('ayarlar_koyu');
  await t.eval(`location.reload()`); await t.sleep(2200);
  t.check('tema yeniden açılınca korunur', (await t.eval('document.documentElement.dataset.theme')) === 'dark');
  await t.go('#/ayarlar', 600); await t.click('#set-theme button:nth-child(2)'); await t.sleep(300);
  t.check('Açık tema', (await t.eval('document.documentElement.dataset.theme')) === 'light' && (await t.eval(`getComputedStyle(document.body).backgroundColor`)) === 'rgb(244, 245, 250)');
  await t.click('#set-theme button:nth-child(1)'); await t.sleep(300);
  t.check('Otomatik tema: telefonun ayarı', (await t.eval('document.documentElement.dataset.theme || ""')) === '');
  t.check('Ayarlar yatay taşmıyor', !(await t.overflowX()));

  // ---------- goal and card detail ----------
  await t.go('#/kartlar', 600);
  t.check('günlük hedef 5 oldu', /\/5/.test(await t.text('#home-goal') || ''), await t.text('#home-goal'));
  const id = await t.eval(`(async()=>{ const m = await import('./js/state.js'); return m.state.cards[0].id; })()`);
  await t.go('#/kelime/' + id, 700);
  t.check('kartta örnekler hemen görünür, katlanmış bölüm yok', (await t.eval(visible('.detail .cv-front .ex .t'))) > 0 && !(await t.exists('.detail details')));
  t.check('kelime ayrıntısı önce orijinal (Türkçe gizli)', (await t.eval(visible('.detail .m-tr'))) === 0);
  await t.click('#cv-toggle'); await t.sleep(200);
  t.check('ayrıntıda “Çevir”: yalnız Türkçe', (await t.eval(visible('.detail .cv-front .t'))) === 0 && (await t.eval(visible('.detail .m-tr'))) > 0 && /Orijinal/.test(await t.text('#cv-toggle')));
  await t.shot('kelime_detay_turkce');

  // ---------- reset ----------
  await t.go('#/ayarlar', 600); await t.eval(`window.confirm = () => true`);
  await t.click('#set-reset'); await t.sleep(300); await t.click('.sheet .btn.primary'); await t.sleep(600);
  t.check('Ayarları sıfırla: ilk hâline döner', (await t.eval(`localStorage.getItem('lk2.settings')`)) === null && (await t.eval(visible('#set-preview .cv-ipa'))) === 1);

  // ---------- iPhone zoom guard: every text box ≥ 16px ----------
  const bad = [];
  for (const [hash, extra] of [['#/ai'], ['#/ekle'], ['#/kelimeler'], ['#/hikaye-yeni'], ['#/kartlar', '#home-who']]) {
    await t.go(hash, 700);
    if (extra) { await t.click(extra); await t.sleep(300); }
    bad.push(...(await t.eval(smallBoxes)).map(x => hash + ' ' + x));
    if (extra) await t.click('.sheet-close');
  }
  t.check('hiçbir yazı kutusu 16 pikselden küçük değil (iPhone yakınlaştırmaz)', bad.length === 0, bad.join(', '));
  return t.done();
}
