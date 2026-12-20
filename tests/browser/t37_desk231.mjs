import { start } from './harness.mjs';

export default async function () {
  const t = await start('desk231', { width: 375, height: 667 });
  try {
    await t.open('#/kartlar', { lang: 'de' });
    await t.shot('home');
    await t.click('#home-demo');
    await t.shot('setup');
    await t.click('#quiz-picture');
    t.check('boş koleksiyonla 10 kelime', await t.eval("document.querySelectorAll('.desk-chip').length === 10 && document.querySelector('.desk-board img').naturalWidth > 900"));
    await t.shot('game');
    const cached = await t.eval("Promise.all(['./games/desk.jpg','./js/desk.js','./js/screens/desk.js'].map(u=>caches.match(u))).then(a=>a.every(r=>r?.ok))");
    t.check('sahne, oyun ve arşiv çevrimdışı önbellekte', cached === true);
    const fits = () => t.eval("document.querySelector('.desk-tray').getBoundingClientRect().bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth");
    t.check('375 × 667 ekranına sığıyor', await fits() === true);
    const center = sel => t.eval("(()=>{const b=document.querySelector('" + sel + "').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
    const drag = async (id, dest) => {
      const a = await center('[data-word=' + id + ']'), b = await center('[data-object=' + dest + ']');
      const touch = (type, points) => t.b.send('Input.dispatchTouchEvent', {type, touchPoints:points});
      await touch('touchStart', [a]);
      for (let i=1;i<=8;i++) await touch('touchMove', [{x:a.x+(b.x-a.x)*i/8, y:a.y+(b.y-a.y)*i/8}]);
      await touch('touchEnd', []);
      await t.sleep(200);
    };
    await drag('lamp', 'screen');
    t.check('yanlışta yerine döndü', await t.exists('.desk-hint.miss') && !await t.exists('.desk-ghost') && !await t.exists('.placed'));
    await drag('lamp','lamp');
    t.check('parmakla doğru yere bırakma', await t.exists('[data-object=lamp].placed') && await t.exists('[data-word=lamp]:disabled'));
    await t.tapEl('[data-word=pen]');
    await t.tapEl('[data-object=pen]');
    t.check('dokunarak oynama', await t.exists('[data-object=pen].placed'));
    await t.shot('placed');
    const finish = async () => {
      await t.eval("document.querySelectorAll('.desk-chip:not(:disabled)').forEach(c=>{c.click(); document.querySelector('[data-object='+c.dataset.word+']').click();})");
      return t.waitFor("document.querySelector('#desk-result strong')?.textContent");
    };
    t.check('ilk deneme puanı, kendiliğinden kart yok', await finish() === '9 / 10' && !(await t.db('cards','de')).length);
    await t.shot('result');
    await t.click('#desk-add');
    await t.waitFor("import('./js/state.js').then(m=>m.state.cards.length===10)");
    const cards = await t.db('cards','de');
    t.check('anahtarsız 10 kart, her birinde 5 örnek', cards.length===10 && cards.every(c=>c.examples.length===5 && c.grammar.article));
    await t.click('#desk-again');
    t.check('yalnız yanlış kelime', await t.exists('[data-word=lamp]') && await finish()==='1 / 1' && !(await t.db('reviews','de')).length);
    const id = cards.find(c=>c.word==='Tasse')?.id;
    await t.go('#/kelime/'+id);
    await t.click('#cv-toggle');
    // The reverse side is mounted at the midpoint of the flip animation.
    t.check('kartta görsel', !!await t.waitFor("document.querySelector('.desk-detail[aria-label=fincan]')", 2500));
    await t.shot('card');
    const list = await t.eval("import('./js/state.js').then(async m=>{const l=await m.createList('Masa'); await m.saveList({...l,cardIds:m.state.cards.slice(0,3).map(c=>c.id)});return l.id})");
    await t.go('#/liste/' + list);
    await t.click('#list-quiz');
    await t.click('#quiz-picture');
    t.check('yalnız listedeki 3 kart', await t.eval("document.querySelectorAll('.desk-chip').length")===3 && await finish()==='3 / 3');
    t.check('3 tekrar kaydı', (await t.db('reviews','de')).length===3);
    await t.setLang('en');
    await t.go('#/ekle');
    await t.type('#add-words','lamp, notebook, another');
    await t.click('#add-auto');
    t.check('karışık girişte hazır kartlar eklendi, diğer kelime bekliyor', (await t.db('cards','en')).length===2 && await t.eval("document.querySelector('#add-words').value.trim()")==='another');
    const book = await t.eval("import('./js/db.js').then(async db=>{const id='test-desk';await db.put('books',{id,lang:'en',title:'Desk',chapters:[{title:'Desk',blocks:['My pen is here. I use a pen. I use a pen.']}],glossary:{},createdAt:Date.now()});return id;})");
    await t.go('#/oku/'+book,1000);
    await t.eval("[...document.querySelectorAll('.rd-p .w')].filter(e=>e.textContent==='pen').forEach((el,i)=>el.classList.add('pen'+i))");
    await t.holdEl('.pen0');
    await t.click('#panel-make');
    await t.waitFor("document.querySelector('#panel-card')");
    await t.click('#panel-close');
    for (const k of [1,2]) { await t.holdEl('.pen'+k); await t.click('#panel-close'); }
    const pen = (await t.db('cards','en')).find(c=>c.word==='pen');
    t.check('kitaptan hazır kart ve sonraki cümle yalnız bir kez', pen?.sourceSentence==='My pen is here.' && pen?.bookSentences?.join(' ')==='I use a pen.', JSON.stringify([pen?.sourceSentence,pen?.bookSentences]));
    await t.go('#/kelime/'+pen?.id);
    t.check('iki cümle de kartta görünür', await t.eval("document.querySelectorAll('.from-story').length===2")===true);
    await t.go('#/resimli-oyun');
    await t.eval("document.documentElement.dataset.theme='dark'");
    await t.shot('dark');
    await t.eval("document.documentElement.dataset.theme='light'");
    for (const [width,height] of [[320,568],[393,852],[812,375]]) {
      await t.b.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
      await t.sleep(300);
      await t.shot('size'+width);
      t.check(width+' × '+height+' ekranına sığıyor', await fits()===true);
    }
  } catch(e) { t.check('test tamamlandı',false,String(e)); }
  return t.done();
}
