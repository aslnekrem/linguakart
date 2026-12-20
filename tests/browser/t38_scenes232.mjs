import { start } from './harness.mjs';

export default async function () {
  const t = await start('scenes232', {width:393, height:852});
  const last = { kitchen:'apple', beach:'bucket', desk:'screen', florist:'window', room:'mirror', bakery:'oven', camp:'mountain',
    farm:'mill', school:'chair', shop:'hammer' };
  const names = Object.keys(last);
  const fit = () => t.eval(`(()=>{
    const art = document.querySelector('.desk-art').getBoundingClientRect();
    const tags = [...document.querySelectorAll('.scene-tag')].map(e=>e.getBoundingClientRect());
    const tagsWithOverflow = [...document.querySelectorAll('.scene-tag')].map(e=>e.scrollWidth>e.clientWidth+1);
    const errors = [];
    if (art.bottom>innerHeight+1 || document.documentElement.scrollWidth>innerWidth) errors.push('height');
    for (const [i,r] of tags.entries()) {
      if (r.x<art.x || r.right>art.right || tagsWithOverflow[i] || tags.slice(i+1).some(b=>r.left<b.right && b.left<r.right && r.top<b.bottom && b.top<r.bottom)) errors.push([i,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]);
    }
    for (const chip of document.querySelectorAll('.desk-chip')) {
      if (chip.scrollWidth>chip.clientWidth+1 || chip.scrollHeight>chip.clientHeight+1) errors.push(chip.textContent);
    }
    return errors;
  })()`);
  const size = async (width,height) => {
    await t.b.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
    await t.sleep(200);
  };
  const place = `c=>{c.click(); document.querySelector('[data-object='+c.dataset.word+']').click();}`;
  try {
    await t.open('#/quiz', {lang:'de'});
    t.check('boş koleksiyonda tüm sahneler', await t.eval("document.querySelectorAll('.scene-link').length") === names.length);
    await t.click('#quiz-kitchen');
    for (const scene of names) {
      if (scene!=='kitchen') await t.go('#/resimli-oyun?scene='+scene);
      t.check(scene+' görsel ve 10 kelime', await t.eval("document.querySelector('.desk-board img').src.endsWith('/"+scene+".jpg') && document.querySelectorAll('.desk-art .desk-chip').length===10 && !document.body.innerText.includes('Kelimeyi sürükle')")===true);
      t.check(scene+' çevrimdışı', await t.eval("caches.match('./games/"+scene+".jpg').then(r=>r?.ok)")===true);
      if (['school','shop','farm'].includes(scene)) {
        await size(320,568);
        const initial = await fit();
        t.check(scene+' küçük ekranda ilk 10 kelime sığıyor', Array.isArray(initial)&&!initial.length, JSON.stringify(initial));
        await t.shot(scene+'-start-small');
        await size(393,852);
      }
      await t.shot(scene);
      await t.eval("[...document.querySelectorAll('.desk-chip')].filter(c=>c.dataset.word!=='"+last[scene]+"').forEach("+place+")");
      await t.sleep(440);
      await t.shot(scene+'-tags');
      for (const [w,h] of [[393,852],[320,568],[812,375]]) {
        await size(w,h);
        const errors = await fit();
        t.check(scene+' '+w+' etiketler ve dokunma alanları sığıyor', Array.isArray(errors)&&errors.length===0, JSON.stringify(errors));
        if (w===320) await t.shot(scene+'-small');
      }
      await size(393,852);
      await t.eval("document.querySelectorAll('.desk-chip:not(:disabled)').forEach("+place+")");
      await t.sleep(410); // Measure after the last label's entrance animation.
      const complete = await fit();
      t.check(scene+' tüm etiketler birlikte sığıyor', Array.isArray(complete) && !complete.length, JSON.stringify(complete));
      t.check(scene+' puanı', await t.waitFor("document.querySelector('#desk-result strong')?.textContent")==='10 / 10');
      await t.click('#desk-add');
      await t.waitFor("import('./js/addjob.js').then(m=>m.currentJob()?.status==='done')");
    }
    const cards = await t.db('cards','de');
    t.check('her sahne için 10 ayrı kart kaydedildi', cards.length===names.length*10 && new Set(cards.map(c=>c.word)).size===cards.length);
    await t.eval("import('./js/addjob.js').then(m=>m.dismissJob())");
    await t.go('#/quiz');
    await t.shot('quiz');
    t.check('ortak kelime grubu, kelime testine ait ayarlar ve tüm sahneler', await t.eval("!!document.querySelector('.quiz-setup > #quiz-pool') && !!document.querySelector('.quiz-classic .quiz-custom:not([open])') && document.querySelectorAll('.quiz-games .scene-link').length==="+names.length)===true);
    await t.click('.quiz-custom summary');
    await t.shot('custom');
    await t.click('#quiz-count-minus');
    t.check('ayarlar açıkken tek başlatma ve oyunların sayısı değişmiyor', await t.eval("!document.querySelector('#quiz-quick').offsetWidth && !!document.querySelector('#quiz-start').offsetWidth && [...document.querySelectorAll('.scene-link small')].every(e=>e.textContent==='10 kelime')")===true);
    await t.click('.quiz-custom summary');
    const id = await t.eval("import('./js/state.js').then(async m=>{const l=await m.createList('Tatil'); await m.saveList({...l,cardIds:m.state.cards.filter(c=>['Teller','Gabel','Kamera'].includes(c.word)).map(c=>c.id)});return l.id})");
    await t.go('#/quiz?pool=list:'+id);
    t.check('gruptaki kelimeler sahnelerine göre ayrılır', !await t.exists('#quiz-picture') && /2 kelime/.test(await t.text('#quiz-kitchen')) && /1 kelime/.test(await t.text('#quiz-beach')));
    await t.click('#quiz-beach');
    t.check('oyunda yalnızca gruptaki kamera var', await t.eval("document.querySelectorAll('.desk-chip').length===1 && !!document.querySelector('[data-word=camera]')")===true);
    const camera=cards.find(c=>c.word==='Kamera');
    await t.go('#/kelime/'+camera.id);
    await t.click('#cv-toggle');
    await t.sleep(500);
    t.check('kartta kendi sahnesinden görsel', await t.eval("document.querySelector('.desk-detail').style.backgroundImage.includes('beach.jpg')")===true);
    await t.shot('camera');

    // Drop English words on known image coordinates, independent of the hit box definitions.
    await t.setLang('en');
    await size(320,568);
    for (const [scene,word,x,y] of [['florist','vase',54,57],['room','guitar',51,79],['bakery','pin',21,62],['camp','canoe',82,36],
      ['farm','horse',35,28],['school','microscope',86,24],['shop','tape',43,86]]) {
      await t.go('#/resimli-oyun?scene='+scene);
      const [a,b] = await t.eval(`(()=>{
        const chip = document.querySelector('[data-word=${word}]').getBoundingClientRect();
        const img = document.querySelector('.desk-board img').getBoundingClientRect();
        return [{x:chip.left+chip.width/2, y:chip.top+chip.height/2},
          {x:img.left+img.width*${x}/100, y:img.top+img.height*${y}/100}];
      })()`);
      const touch = (type,touchPoints) => t.b.send('Input.dispatchTouchEvent',{type,touchPoints});
      await touch('touchStart',[a]);
      for (let i=1;i<=6;i++) await touch('touchMove',[{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6}]);
      await touch('touchEnd',[]);
      await t.sleep(200);
      t.check(scene+' İngilizce görsele sürükleme', await t.exists('[data-word='+word+']:disabled') && await t.text('.desk-count')==='1 / 10');
      await t.eval("document.querySelectorAll('.desk-chip:not(:disabled)').forEach("+place+")");
      await t.sleep(410);
      const errors = await fit();
      t.check(scene+' İngilizce küçük ekranda etiketler', Array.isArray(errors) && !errors.length && await t.eval("document.querySelectorAll('.scene-tag').length===10"), JSON.stringify(errors));
      await t.shot(scene+'-en');
      await t.waitFor("document.querySelector('#desk-result strong')?.textContent");
    }
  } catch(e) { t.check('test tamamlandı', false, String(e)); }
  return t.done();
}
