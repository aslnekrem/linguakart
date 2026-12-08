// Story from my words, "to prepare" list from the reader, statistics, guide, single activation of taps.
import { start, enPack } from './harness.mjs';

export default async function () {
  const t = await start('story_misc');
  await t.open('#/ekle');
  await t.paste('#add-json', enPack(['journey', 'brave', 'lighthouse', 'whisper']));
  await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(600);

  // real touch taps activate exactly once (tap guard must not double-click)
  await t.go('#/calis?src=all', 900);
  await t.tapEl('#study-yes'); await t.sleep(700);
  t.check('dokunuş bir kez: 2 / 4', (await t.text('#study-progress')) === '2 / 4', await t.text('#study-progress'));
  await t.tapEl('#study-flip'); await t.sleep(700);
  t.check('Çevir dokunuşu bir kez (açık kaldı)', (await t.eval(`document.querySelector('#study-flip').getAttribute('aria-pressed') === 'true' && document.querySelector('.card-view').classList.contains('show-tr')`)) === true);
  await t.b.swipe(t.W - 60, 60, 420); await t.sleep(600);
  t.check('kartı sola kaydırma (Bilmiyorum): 3 / 4', (await t.text('#study-progress')) === '3 / 4', await t.text('#study-progress'));
  await t.tapEl('#study-close'); await t.sleep(600);

  // story from my words
  await t.go('#/hikayeler', 700); await t.click('#stories-new'); await t.sleep(900); // as a person opens it (2.22: × returns there)
  const prompt = await t.storyPrompt();
  t.check('hikâye talimatında kelimelerim var', ['journey', 'brave', 'lighthouse', 'whisper'].every(w => prompt.includes(w)), prompt.slice(0, 160));
  await t.click('#story-mode button:nth-child(3)');
  const random = await t.storyPrompt();
  t.check('“Kelimesiz”de kelime listesi yok, konu var', /Kelime listesi yok/.test(random) && /Konu:/.test(random));
  await t.click('#story-mode button:nth-child(1)');
  const story = { schema: 'linguakart.story.v1', language: 'en', title: 'The Brave Journey', level: 'A2', description: 'Kısa bir yolculuk.',
    glossary: { journey: ['yolculuk', 'noun'], brave: ['cesur', 'adjective'], lighthouse: ['deniz feneri', 'noun'] },
    chapters: [{ chapter: 'The Sea', blocks: ['Tom is brave. He starts a long journey to the lighthouse.', 'The wind is cold.'] }, { chapter: 'The Light', blocks: ['At night the lighthouse is bright.', 'Tom smiles at the old keeper.'] }] };
  await t.paste('#story-json', '```json\n' + JSON.stringify(story) + '\n```');
  await t.waitFor(`document.querySelector('#story-save')`, 3000);
  t.check('önizleme eksik kelimeyi söylüyor (whisper)', /whisper/.test(await t.eval(`document.querySelector('.story-preview').textContent`)));
  await t.click('#story-save');
  t.check('kaydedip okuyucu açıldı', !!(await t.waitFor(`document.getElementById('reader')?.lkReader ? 1 : null`, 5000)));
  // my card words are underlined as "mine"
  t.check('kartı olan kelimeler işaretli', await t.eval(`[...document.querySelectorAll('.w.mine')].some(e=>e.textContent==='journey')`));
  // a word without card -> "to prepare" list
  const keeper = await t.eval(`(()=>{const el=[...document.querySelectorAll('.w')].find(e=>e.textContent==='wind'); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  if (keeper) {
    await t.b.hold(keeper.x, keeper.y); await t.sleep(500);
    t.check('kartı olmayan kelime: anlam yok mesajı', /yok/.test(await t.text('#panel-meaning') || ''));
    await t.tapEl('#panel-prepare'); await t.sleep(500);
    t.check('hazırlama listesine eklendi', /listesinde/.test(await t.text('#panel-prepare') || ''));
    await t.tapEl('#panel-close');
  } else t.check('"wind" kelimesi bulunamadı', false);
  // mark a word, menu shows it
  const tom = await t.eval(`(()=>{const el=[...document.querySelectorAll('.w')].find(e=>e.textContent==='brave'); const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await t.b.hold(tom.x, tom.y); await t.sleep(400); await t.tapEl('#panel-mark'); await t.sleep(300); await t.tapEl('#panel-close');
  t.check('işaretlenen kelime vurgulu', await t.eval(`[...document.querySelectorAll('.w.marked')].some(e=>e.textContent==='brave')`));
  await t.tapEl('#reader-close'); await t.sleep(800);
  t.check('kitaplıkta "kaldığın yerden devam"', /The Brave Journey/.test(await t.text('#stories-continue') || ''));
  await t.go('#/kartlar', 700);
  t.check('Bugün’de bekleyen bandı yok (2.22: Ekle’de)', !(await t.exists('#home-pending')));
  await t.go('#/ekle', 700);
  t.check('Ekle’de "kelime kart bekliyor"', /1 kelime kart bekliyor/.test(await t.text('#add-waiting') || ''));
  await t.click('#add-waiting'); await t.sleep(700);
  t.check('Kelime ekle bekleyen kelimeyle dolu', /wind/.test(await t.eval(`document.querySelector('#add-words').value`)));
  t.check('talimat bekleyen kelimeyi içeriyor', /1\. wind/.test(await t.addPrompt() || ''));
  await t.paste('#add-json', enPack(['wind'])); await t.waitFor(`document.querySelector('#pv-save')`, 3000); await t.click('#pv-save'); await t.sleep(700);
  await t.go('#/kartlar', 300); await t.go('#/ekle', 600);
  t.check('kart hazırlanınca bekleyen listeden düştü', !(await t.exists('#add-waiting')));

  // statistics
  await t.go('#/istatistik', 900);
  const stats = await t.eval(`[...document.querySelectorAll('.stat')].map(s=>s.textContent).join(' | ')`);
  t.check('istatistik: 5 kart', /5kart/.test(stats), stats.slice(0, 120));
  t.check('istatistik: bugün etkinlik var (seri)', await t.eval(`!!document.querySelector('.day.on')`));
  await t.shot('istatistik');
  // guide: coach mark points at a real button
  await t.go('#/profil'); await t.click('#profile-guide'); await t.sleep(400); await t.click('#guide-add'); await t.sleep(1200);
  const coach = await t.eval(`(()=>{const hole=document.querySelector('.coach-hole'); const btn=document.querySelector('#tab-add'); if(!hole||!btn) return null; const a=hole.getBoundingClientRect(), b=btn.getBoundingClientRect(); return a.left<=b.left && a.right>=b.right && a.top<=b.top && a.bottom>=b.bottom;})()`);
  t.check('rehber "Kelime ekle" düğmesini çevreliyor', coach === true);
  await t.shot('rehber');
  await t.eval(`[...document.querySelectorAll('.coach .btn.primary')][0].click()`); await t.sleep(1200);
  t.check('rehber 2. adım Kelime ekle ekranında', (await t.eval('location.hash')) === '#/ekle' && /2\/4/.test(await t.text('.coach-step') || ''));
  await t.eval(`[...document.querySelectorAll('.coach .btn.ghost')][0].click()`);
  t.check('rehber kapanıyor', !(await t.exists('.coach')));
  return t.done();
}
