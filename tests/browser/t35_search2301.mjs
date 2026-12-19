import { start, enPack, dePack } from './harness.mjs';

export default async function () {
  const t = await start('search2301', { width: 375, height: 667 });
  const names = () => t.eval(`[...document.querySelectorAll('#words-list .wr-word')].map(e => e.textContent).join(',')`);
  const input = () => t.eval(`document.querySelector('#words-search').value`);
  const fits = () => t.eval(`(() => {
    const buttons = [...document.querySelectorAll('#words-filters .fchip')];
    return buttons.length === 4 && buttons.every(b => {
      const r = b.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.height >= 36 &&
        b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
  })()`);
  const save = async (data, meanings) => {
    const pack = JSON.parse(data);
    pack.cards.forEach((card, i) => { card.meanings = [{ ...card.meanings[0], tr: meanings[i] }]; });
    await t.go('#/ekle');
    await t.paste('#add-json', JSON.stringify(pack));
    await t.waitFor("document.querySelector('#pv-save')");
    await t.click('#pv-save');
    await t.waitFor("document.querySelector('#words-list .word-row')");
    await t.waitFor("!document.querySelector('#toasts .toast')");
  };
  await t.open('#/ekle', { lang: 'en' });
  await save(enPack(['Invoice', 'river', 'train', 'house', 'garden', 'light', 'night', 'cloud']),
    ['fatura', 'nehir', 'tren', 'ev', 'bahçe', 'ışık', 'gece', 'bulut']);
  t.check('375 px, son eklenenlerle dört filtre de görünür ve dokunulabilir', await fits());
  await t.shot('recent');
  await t.tapEl('[data-f="learned"]');
  await t.type('#words-search', 'river');
  t.check('filtrede yok ama kart var, yeniden ekleme önerilmez', !(await t.exists('#words-quick-add')) &&
    (await t.text('#words-unfilter')) === '1 sonucu göster' && !(await t.exists('.sel-tip')));
  await t.shot('filtered');
  await t.tapEl('#words-unfilter');
  t.check('filtre kalktı, yazı ve tek doğru sonuç kaldı', await input() === 'river' && await names() === 'river');
  await t.tapEl('#words-list .word-row'); await t.tapEl('#detail-back');
  t.check('karttan geri gelince kaldırılan filtre geri gelmez', await input() === 'river' && await names() === 'river' && !(await t.exists('#words-filters .on')));
  await t.type('#words-search', 'invoice');
  t.check('küçük i ile Invoice bulundu', await names() === 'Invoice');
  await t.type('#words-search', 'IŞIK');
  t.check('Türkçe anlam Türkçe harf kurallarıyla bulunur', await names() === 'light');
  await t.type('#words-search', 'unseen');
  t.check('gerçekten bulunamadığında ekleme kısayolu var', await t.exists('#words-quick-add a'));
  await t.go('#/kelimeler'); await t.type('#words-search', 'night');
  await t.go('#/kartlar'); await t.click('#home-mastery [data-s="new"].m-item');
  t.check('Bugün’den açılan grup önceki aramayla daralmaz', await input() === '' && (await names()).split(',').length === 8);
  await t.go('#/kelimeler');
  t.check('normal arama kendi yerinde korunur', await input() === 'night');
  await t.go('#/ekle'); await t.click('#add-recent a.link');
  t.check('Ekle’de Tümü eski aramaya takılmaz', await input() === '' && (await names()).split(',').length === 8);
  await t.setLang('de');
  await save(dePack([['Straße', 'die'], ['Insel', 'die'], ['Uhr', 'die']]), ['sokak', 'ada', 'saat']);
  await t.eval("document.documentElement.dataset.theme = 'dark'");
  await t.b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
  await t.sleep(350);
  t.check('320 px koyu temada filtreler kesilmez', await fits() && !(await t.overflowX()));
  await t.shot('de_dark');
  await t.go('#/kelimeler');
  t.check('İngilizce arama Almanca kartları gizlemez', await input() === '' && await names() === 'die Insel,die Straße,die Uhr');
  await t.type('#words-search', 'STRASSE');
  t.check('ss ile Straße bulundu', await names() === 'die Straße');

  const id = await t.eval(`import('./js/state.js').then(s => s.createList('Yolculuk')).then(l => l.id)`);
  await t.go('#/liste/' + id); await t.click('#list-empty-pick');
  await t.type('#list-pick-search', 'insel');
  t.check('listeye eklerken Insel bulundu', await t.text('#list-pick-list .check span') === 'die Insel' && !(await t.exists('#list-pick-new')));
  await t.click('#list-pick-list .check input'); await t.click('#list-pick-add');
  await t.waitFor("!document.querySelector('#list-pick-add')");
  await t.click('#list-menu'); await t.menuItem('/Kartlarımdan ekle/'); await t.sleep(300);
  await t.type('#list-pick-search', 'insel');
  t.check('listede bulunan isim artikelsiz aranınca yeni kart önerilmez', (await t.text('#list-pick-none')) === '“die Insel” zaten bu listede.' && !(await t.exists('#list-pick-new')));
  await t.click('.sheet-close');
  await t.go('#/hikaye-yeni'); await t.click('#story-pick');
  await t.type('#story-pick-search', 'strasse');
  t.check('hikâye için seçerken Straße bulundu', await t.text('#story-pick-list .check span') === 'die Straße');
  await t.type('#story-pick-search', 'niemand');
  t.check('hikâye grubunda sonuç yoksa nedeni yazar', await t.text('#story-pick-list') === 'Bu grupta eşleşen kelime yok.');
  return t.done();
}
