import { start } from './harness.mjs';

export default async function () {
  const t = await start('archive235', { width:393, height:852 });
  try {
    await t.open('#/kartlar', {lang:'de'});
    const id = await t.eval("import('./js/state.js').then(s=>s.createList('Yolculuk')).then(l=>l.id)");
    await t.go('#/ekle',600);
    t.check('boş koleksiyon kendiliğinden dolmaz', (await t.db('cards','de')).length===0);
    t.check('Almanca ve İngilizce arşiv dosyaları çevrimdışı hazır', await t.eval(`Promise.all(
      ['codex-01','claude-01','codex-02','claude-02','codex-03','claude-03','codex-04','claude-04','05a','05b','06a','06b','07','08a','08b','08c']
        .map(n=>'de-'+n).concat('en-01').map(n=>caches.match('./js/archive/'+n+'.js').then(r=>r?.ok))
    ).then(a=>a.every(Boolean))`)===true);
    await t.b.send('Network.emulateNetworkConditions', {offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    // The local backup server's HEAD probe runs on every boot. Record just that failed
    // request so unrelated network errors and any attempt to fetch cards still fail this test.
    await t.b.send('Page.addScriptToEvaluateOnNewDocument', {source:`{
      const realFetch = window.fetch;
      window.fetch = async (url, opts) => {
        if (url !== './version.json' || opts?.method !== 'HEAD') return realFetch(url,opts);
        try { return await realFetch(url,opts); }
        catch (error) { window.__offlineProbeFailed = !navigator.onLine; throw error; }
      };
    }`});
    await t.b.send('Page.reload');
    await t.sleep(1000);
    t.check('ağ kapalıyken uygulama açılır', !!await t.waitFor("!navigator.onLine && document.querySelector('#add-words')"));
    if (await t.eval('window.__offlineProbeFailed === true')) {
      const probe = t.b.log.findIndex(l=>l.kind==='NETFAIL' && l.text==='net::ERR_INTERNET_DISCONNECTED Fetch');
      if (probe >= 0) t.b.log.splice(probe,1);
    }
    t.check('Almanca 04 çevrimdışı iki kaynaktan beşer seviyeli örnek açar', await t.eval(`import('./js/archive.js').then(({archiveCard}) =>
      ['Traum','Schloss','Wasserhahn','Krankenversicherung','Aufnahme','Sache','Bleistift','Kugel'].every(w => archiveCard('de',w).examples.map(e=>e.level).join('/')==='A1/A2/A2+/B1/B2'))`));
    t.check('Almanca 05 iki dosyanın ilk ve son kartları çevrimdışı açılır', await t.eval(`import('./js/archive.js').then(({archiveCard}) =>
      ['Vertreter','Hingabe','Lungenentzündung','Bestechung'].every(w => archiveCard('de',w).examples.length===5))`));
    t.check('Almanca 06 iki dosyanın ilk ve son kartları çevrimdışı açılır', await t.eval(`import('./js/archive.js').then(({archiveCard}) =>
      ['Bienenstock','Salon','Sprachfamilie','Zusammenhalt'].every(w => archiveCard('de',w).examples.length===5))`));
    t.check('Almanca 07 kartı çevrimdışı açılır', await t.eval(`import('./js/archive.js').then(({archiveCard}) =>
      archiveCard('de','Testergebnis').examples.length===5)`));
    await t.type('#add-words','Bahnhof, anrufen, schön, gern, Sonderfahrt');
    t.check('bağlantı olmadan hazır kartların sayısı', /4 hazır/.test(await t.text('#add-auto')));
    await t.eval(`(()=>{const s=document.querySelector('#add-list');s.value='${id}';s.dispatchEvent(new Event('change'));return 1})()`);
    await t.click('#add-auto');
    const count = `import('./js/state.js').then(s=>s.state.lists.find(l=>l.id==='${id}').cardIds.length`;
    t.check('dört farklı türden kart seçili listeye gider', !!await t.waitFor(count+'===4)'));
    t.check('diğer kelime kaybolmadı', await t.eval("document.querySelector('#add-words').value.trim()")==='Sonderfahrt');
    const mine = await t.eval("import('./js/state.js').then(async s=>{const c=s.state.cards.find(x=>x.word==='Bahnhof');await s.updateCard({...c,note:'Kendi notum',edited:true,learned:true});return c.id})");
    await t.go('#/liste/'+id,600);
    await t.click('#list-menu'); await t.menuItem('/Yeni kelime ekle/'); await t.sleep(250);
    await t.type('#list-add-input','der Bahnhof, beeilen, die Fahrkarte');
    await t.click('#list-add-go');
    t.check('liste içinden eklemede mevcut kart çoğaltılmaz', !!await t.waitFor(count+'===6)') && (await t.db('cards','de')).length===6);
    const own = (await t.db('cards','de')).find(c=>c.id===mine);
    t.check('kişisel not, kimlik ve öğrenme durumu korunur', own?.note==='Kendi notum' && own?.learned);
    await t.eval("import('./js/db.js').then(db=>db.put('books',{id:'de-arch',lang:'de',title:'Unterwegs',chapters:[{title:'Unterwegs',blocks:['Hier ist der Zug. Der Zug ist neu.']}],glossary:{},createdAt:Date.now()}))");
    await t.go('#/oku/de-arch',1000);
    await t.eval("[...document.querySelectorAll('.rd-p .w')].filter(e=>e.textContent==='Zug').forEach((el,i)=>el.classList.add('zug'+i))");
    await t.holdEl('.zug0');
    t.check('kitapta anlamı gösterir', /tren/i.test(await t.text('#panel-meaning')));
    await t.click('#panel-make'); await t.waitFor("document.querySelector('#panel-card')");
    await t.click('#panel-close'); await t.holdEl('.zug1'); await t.click('#panel-close');
    const train=(await t.db('cards','de')).find(c=>c.word==='Zug');
    t.check('kitap cümleleri kişisel karta eklenir', train?.sourceSentence==='Hier ist der Zug.' && train?.bookSentences?.includes('Der Zug ist neu.'));
    await t.go('#/ekle',600);
    await t.type('#add-words','Zug');
    t.check('mevcut kart için bağlantı istenmez', /listeye ekle/.test(await t.text('#add-auto')));
    await t.click('#add-auto');
    t.check('aynı kart ikinci listede', !!await t.waitFor(count+'===7)') && (await t.db('cards','de')).length===7);
    await t.go('#/liste/'+id,600);
    await t.click('#list-menu'); await t.menuItem('/Yeni kelime ekle/'); await t.sleep(250);
    await t.type('#list-add-input','Fahrplan, mitkommen, gut, trotzdem, eine Entscheidung treffen, sich Zeit nehmen');
    await t.click('#list-add-go');
    t.check('ikinci paketten beş tür de çevrimdışı eklenir', !!await t.waitFor(count+'===13)'));
    const cards = await t.db('cards','de');
    t.check('kalıplar bölünmeden kaydedilir', cards.length===13 && ['eine Entscheidung treffen','sich Zeit nehmen'].every(w=>
      cards.some(c=>c.word===w && c.pos==='Ausdruck' && c.examples.length===5)));
    await t.go('#/ekle',600);
    await t.type('#add-words','zu Hause, zuhause');
    await t.click('#add-auto');
    t.check('farklı yazımlar tek kart ekler', !!await t.waitFor(count+'===14)'));
    t.check('iki yazım da karşılandı', await t.eval(`import('./js/quickadd.js').then(async q=>{
      const c=(await import('./js/state.js')).state.cards.find(c=>c.word==='zu Hause');
      return c && !q.remainingWords(['zu Hause','zuhause'],[{card:c,asked:'zu Hause'}]).length;
    })`)===true);
    await t.type('#add-words','zuhause');
    await t.click('#add-auto');
    t.check('var olan kalıbın diğer yazımı kutuda kalmaz', !!await t.waitFor("document.querySelector('#add-words').value === ''")
      && (await t.db('cards','de')).length===14);
    await t.type('#add-words','Birne, sich bedanken, zuverlässig, vorgestern');
    await t.click('#add-auto');
    t.check('üçüncü paketin dört türü çevrimdışı listede', !!await t.waitFor(count+'===18)') &&
      (await t.db('cards','de')).filter(c=>['Birne','sich bedanken','zuverlässig','vorgestern'].includes(c.word) && c.examples.length===5).length===4);
    const newWords = ['Abholschein','Paketfach','Fusselrolle','Einzahlung'];
    await t.type('#add-words',newWords.join(', '));
    await t.click('#add-auto');
    t.check('Almanca 08 kartları beş örnekle çevrimdışı kaydolur', !!await t.waitFor(count+'===22)') &&
      (await t.db('cards','de')).filter(c=>newWords.includes(c.word) && c.examples.length===5).length===newWords.length);
    t.check('yatay taşma yok', await t.eval('document.documentElement.scrollWidth<=innerWidth')===true);
    await t.setLang('en');
    await t.go('#/ekle',600);
    await t.type('#add-words','apartment, thermometer, year');
    t.check('İngilizce hazır kart sayısı çevrimdışı görünür', /3 hazır/.test(await t.text('#add-auto')));
    await t.click('#add-auto');
    t.check('İngilizce 01 kartları çevrimdışı kaydolur', !!await t.waitFor(`import('./js/state.js').then(s=>
      ['apartment','thermometer','year'].every(word=>s.state.cards.some(card=>card.word===word && card.examples.length===5)))`));
  } catch(e) { t.check('test tamamlandı',false,String(e)); }
  await t.b.send('Network.emulateNetworkConditions', {offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  return t.done();
}
