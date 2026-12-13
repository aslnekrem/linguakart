// Yedekleme: one file with both languages (pictures included).
// Restore has two separate modes: safe merge, or full return to the backup (strong confirm).
import { h, icon, toast, sheet, confirmBox, download, readFileText, todayKey, doneFlash } from '../ui.js';
import { state, loadLang } from '../state.js';
import { header } from '../main.js';
import { LANGS, cardKey } from '../model.js';
import * as db from '../db.js';
import * as pc from '../pcsync.js';

const STORES = ['cards', 'lists', 'reviews', 'books', 'reading', 'quizzes'];

const blobToDataUrl = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
async function dataUrlToBlob(url) { return (await fetch(url)).blob(); }

export async function buildBackup() {
  const out = { format: 'linguakart-backup-2', app: 'LinguaKart', exportedAt: new Date().toISOString(), languages: {} };
  const images = await db.all('images');
  for (const lang of ['en', 'de']) {
    const data = {};
    for (const s of STORES) data[s] = await db.all(s, lang);
    data.pending = await db.getMeta('pending:' + lang, []);
    data.studyDay = await db.getMeta('studyDay:' + lang);
    data.activity = await db.getMeta('activity:' + lang, {});
    data.studyDays = await db.getMeta('studyDays:' + lang, {});
    const bookIds = new Set(data.books.map(b => b.id));
    data.images = [];
    for (const im of images.filter(i => bookIds.has(i.bookId))) data.images.push({ key: im.key, bookId: im.bookId, chapter: im.chapter, data: await blobToDataUrl(im.blob) });
    out.languages[lang] = data;
  }
  return out;
}

export async function exportBackup() {
  const data = await buildBackup();
  const d = new Date(), stamp = `${todayKey(d)}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  download(`LinguaKart_Yedek_${stamp}.json`, JSON.stringify(data));
  await db.setMeta('lastBackup', Date.now());
  const n = ['en', 'de'].map(l => `${LANGS[l].name} ${data.languages[l].cards.length} kart`).join(', ');
  toast(`Yedek dosyası hazırlandı (${n}). İndirilenler klasörüne bak.`, 'ok', 5000);
}

function validBackup(data) {
  if (!data || data.format !== 'linguakart-backup-2' || typeof data.languages !== 'object') throw new Error('Bu bir LinguaKart 2 yedeği değil.');
  for (const [lang, d] of Object.entries(data.languages)) {
    if (!LANGS[lang] || typeof d !== 'object') throw new Error('Yedekte tanınmayan dil: ' + lang);
    for (const s of [...STORES, 'images']) if (d[s] !== undefined && !Array.isArray(d[s])) throw new Error('Yedek bozuk: ' + s);
    if ((d.cards || []).some(c => !c || typeof c.id !== 'string' || typeof c.word !== 'string' || c.lang !== lang)) throw new Error('Yedekteki kartlar bozuk veya dili karışmış.');
  }
  return data;
}

/** What a merge would do, per language. */
export async function planMerge(data) {
  const plan = {};
  for (const [lang, d] of Object.entries(data.languages)) {
    const cur = await db.all('cards', lang), byId = new Map(cur.map(c => [c.id, c])), byKey = new Map(cur.map(c => [cardKey(c), c]));
    const p = { add: [], update: [], same: 0, conflicts: [] };
    for (const c of d.cards || []) {
      const mine = byId.get(c.id);
      if (mine) { if ((c.updatedAt || 0) > (mine.updatedAt || 0)) p.update.push(c); else p.same++; continue; }
      const clash = byKey.get(cardKey(c));
      if (clash) p.conflicts.push(c.word); else p.add.push(c);
    }
    const books = new Set((await db.all('books', lang)).map(b => b.id));
    p.books = (d.books || []).filter(b => !books.has(b.id));
    p.lists = (d.lists || []).length;
    plan[lang] = p;
  }
  return plan;
}

async function applyMerge(data, plan) {
  for (const [lang, d] of Object.entries(data.languages)) {
    const p = plan[lang]; const ops = [];
    p.add.forEach(c => ops.push({ store: 'cards', put: c })); p.update.forEach(c => ops.push({ store: 'cards', put: c }));
    const known = new Set([...(await db.all('cards', lang)).map(c => c.id), ...p.add.map(c => c.id)]);
    const curLists = new Map((await db.all('lists', lang)).map(l => [l.id, l]));
    for (const l of d.lists || []) {
      const mine = curLists.get(l.id) || [...curLists.values()].find(x => x.name === l.name);
      const ids = (l.cardIds || []).filter(id => known.has(id));
      ops.push({ store: 'lists', put: mine ? { ...mine, cardIds: [...new Set([...mine.cardIds, ...ids])] } : { ...l, cardIds: ids } });
    }
    const curRev = new Map((await db.all('reviews', lang)).map(r => [r.cardId, r]));
    for (const r of d.reviews || []) { const m = curRev.get(r.cardId); if (known.has(r.cardId) && (!m || String(r.last) > String(m.last))) ops.push({ store: 'reviews', put: r }); }
    const curRead = new Map((await db.all('reading', lang)).map(r => [r.bookId, r]));
    for (const r of d.reading || []) { const m = curRead.get(r.bookId); if (!m || (r.updatedAt || 0) > (m.updatedAt || 0)) ops.push({ store: 'reading', put: { ...r, marks: [...new Set([...(m?.marks || []), ...(r.marks || [])])] } }); }
    const curQ = new Set((await db.all('quizzes', lang)).map(q => q.id));
    for (const q of d.quizzes || []) if (!curQ.has(q.id)) ops.push({ store: 'quizzes', put: q });
    for (const b of p.books) ops.push({ store: 'books', put: b });
    if (d.studyDay?.day === todayKey() && Array.isArray(d.studyDay.ids)) {
      const current = await db.getMeta('studyDay:' + lang);
      const ids = new Set([...(current?.day === todayKey() ? current.ids : []), ...d.studyDay.ids]);
      ops.push({ store: 'meta', put: { key: 'studyDay:' + lang, value: { day: todayKey(), ids: [...ids] } } });
    }
    if (d.studyDays && typeof d.studyDays === 'object') { // 2.28: cards per day, the larger number wins
      const days = { ...await db.getMeta('studyDays:' + lang, {}) };
      for (const [k, v] of Object.entries(d.studyDays)) if (Number.isFinite(v) && v > (days[k] || 0)) days[k] = v;
      ops.push({ store: 'meta', put: { key: 'studyDays:' + lang, value: days } });
    }
    const pend = await db.getMeta('pending:' + lang, []), have = new Set(pend.map(x => x.word.toLowerCase()));
    for (const x of d.pending || []) if (x?.word && !have.has(x.word.toLowerCase())) pend.push(x);
    ops.push({ store: 'meta', put: { key: 'pending:' + lang, value: pend } });
    await db.write(ops);
    const newBooks = new Set(p.books.map(b => b.id));
    for (const im of d.images || []) if (newBooks.has(im.bookId)) await db.put('images', { key: im.key, bookId: im.bookId, chapter: im.chapter, blob: await dataUrlToBlob(im.data) });
  }
}

async function applyReplace(data, langs) {
  for (const lang of langs) {
    const d = data.languages[lang];
    // convert pictures first: if one fails, nothing has been deleted yet
    const images = []; for (const im of d.images || []) images.push({ key: im.key, bookId: im.bookId, chapter: im.chapter, blob: await dataUrlToBlob(im.data) });
    const oldBooks = await db.all('books', lang);
    const oldImages = (await db.all('images')).filter(i => oldBooks.some(b => b.id === i.bookId));
    const ops = [...oldImages.map(i => ({ store: 'images', del: i.key }))];
    for (const s of STORES) { for (const row of await db.all(s, lang)) ops.push({ store: s, del: s === 'reviews' ? row.cardId : s === 'reading' ? row.bookId : row.id }); }
    for (const s of STORES) for (const row of d[s] || []) ops.push({ store: s, put: row });
    for (const im of images) ops.push({ store: 'images', put: im });
    ops.push({ store: 'meta', put: { key: 'pending:' + lang, value: d.pending || [] } }, { store: 'meta', put: { key: 'activity:' + lang, value: d.activity || {} } });
    ops.push({ store: 'meta', put: { key: 'studyDay:' + lang, value: Array.isArray(d.studyDay?.ids) ? d.studyDay : null } });
    ops.push({ store: 'meta', put: { key: 'studyDays:' + lang, value: d.studyDays && typeof d.studyDays === 'object' ? d.studyDays : {} } });
    await db.write(ops); // one transaction per language: all or nothing
  }
}

export function restoreFlow(text) {
  let data;
  try { data = validBackup(JSON.parse(text)); } catch (e) { toast(e instanceof SyntaxError ? 'Dosya JSON değil veya bozuk.' : e.message, 'error'); return; }
  planMerge(data).then(plan => sheet(close => {
    const langs = Object.keys(data.languages);
    const rows = langs.map(l => { const p = plan[l], d = data.languages[l];
      return h('div.plan-lang', h('h3', LANGS[l].name),
        h('ul', h('li', `Yedekte ${d.cards.length} kart, ${(d.lists || []).length} liste, ${(d.books || []).length} kitap`),
          h('li', `Birleştirirsen: ${p.add.length} kart eklenir, ${p.update.length} kart yedekteki daha yeni hâliyle güncellenir, ${p.same} kart aynı kalır, ${p.books.length} kitap eklenir`),
          p.conflicts.length ? h('li.warn', `${p.conflicts.length} kart atlanır: aynı kelime sende farklı bir kartla var (${p.conflicts.slice(0, 5).join(', ')}${p.conflicts.length > 5 ? '…' : ''})`) : null));
    });
    const mergeBtn = h('button.btn.primary.full#restore-merge', { type: 'button', onclick: async () => {
      mergeBtn.disabled = true;
      try { await applyMerge(data, plan); await loadLang(state.lang); close(); toast('Yedek birleştirildi. Mevcut verilerin korunarak eksikler eklendi.', 'ok', 5000); }
      catch (e) { mergeBtn.disabled = false; toast('Birleştirme yapılamadı: ' + e.message, 'error'); }
    } }, 'Güvenli birleştir');
    const replaceBtn = h('button.btn.danger.full#restore-replace', { type: 'button', onclick: async () => {
      const names = langs.map(l => LANGS[l].name).join(' ve ');
      if (!await confirmBox(`${names} verilerinin TAMAMI silinip yedekteki hâline dönülecek. Yedekten sonra eklediğin kartlar kaybolur. Önce şu anki verinin yedeğini almanı öneririm.`, { ok: 'Yedeğe dön', danger: true, title: 'Tamamen yedeğe dön' })) return;
      replaceBtn.disabled = true;
      try { await applyReplace(data, langs); await loadLang(state.lang); close(); toast('Veriler yedekteki hâline döndü.', 'ok', 5000); }
      catch (e) { replaceBtn.disabled = false; toast('Geri dönülemedi, veriler değişmedi: ' + e.message, 'error'); }
    } }, 'Tamamen yedeğe dön');
    return h('div', h('p.muted', `Yedek tarihi: ${new Date(data.exportedAt).toLocaleString('tr-TR')}`), rows,
      mergeBtn, h('p.hint', 'Önerilen. Hiçbir şey silinmez.'), replaceBtn, h('p.hint', 'Bu dillerdeki mevcut verinin yerine yedek gelir.'),
      h('button.btn.ghost.full', { type: 'button', onclick: () => close() }, 'Vazgeç (hiçbir şey değişmez)'));
  }, { title: 'Yedeği geri yükle', wide: true }));
}

async function pcSection() {
  if (!await pc.isAvailable()) return null;
  const at = await db.getMeta('pcBackupAt');
  const list = await pc.listBackups();
  const box = h('div.panel#backup-pc',
    h('h2', 'Bilgisayardaki yedekler'),
    h('p.hint', 'Uygulamayı bilgisayardaki başlatma dosyasıyla açtığın için her değişiklikten kısa süre sonra verinin bir kopyası bilgisayara, LinguaKart › Yedekler klasörüne yazılır.'),
    h('p.muted#backup-pc-last', at ? `Bu cihazın son bilgisayar yedeği: ${new Date(at).toLocaleString('tr-TR')}` : 'Bu cihazdan henüz bilgisayara yedek gitmedi.'),
    h('button.btn.ghost.full#backup-pc-now', { type: 'button', onclick: async e => {
      const btn = e.currentTarget; btn.disabled = true;
      const r = await pc.pushNow({ force: true }); btn.disabled = false;
      toast(r.ok ? 'Bilgisayara yedeklendi.' : r.reason === 'empty' ? 'Bu cihazda yedeklenecek veri yok.' : 'Yedeklenemedi: ' + r.reason, r.ok ? 'ok' : 'error');
    } }, 'Şimdi bilgisayara yedekle'),
    list.length ? h('ul.pc-list', list.slice(0, 12).map(b => h('li', h('button.menu-row', { type: 'button', onclick: async () => {
      try { restoreFlow(await pc.fetchBackup(b.name)); } catch (err) { toast(err.message, 'error'); }
    } }, h('span', h('strong', pc.describeBackup(b)), h('small', b.device === pc.deviceName() ? 'bu cihaz' : 'başka cihaz / adres')))))) : h('p.hint', 'Bilgisayarda henüz yedek yok.'),
    list.length ? h('p.hint', 'Birine dokununca önce ne değişeceğini gösterir; onay vermeden hiçbir şey yazılmaz.') : null);
  return box;
}

export async function render() {
  const last = await db.getMeta('lastBackup');
  const pcBox = await pcSection();
  const file = h('input#backup-file', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    try { restoreFlow(await readFileText(f)); } catch (err) { toast('Dosya okunamadı: ' + err.message, 'error'); }
  } });
  const exportBtn = h('button.btn.primary.full#backup-export', { type: 'button', onclick: async () => {
    exportBtn.disabled = true; let ok = false;
    try { await exportBackup(); ok = true; } catch (e) { toast('Yedek alınamadı: ' + e.message, 'error'); }
    exportBtn.disabled = false; if (ok) doneFlash(exportBtn, 'Hazır', { ms: 1200 });
  } }, icon('file'), 'Yedek dosyası indir');
  return h('section.screen.backup',
    header('Yedekleme', { backTo: '#/profil' }),
    h('p', 'Veriler yalnızca bu cihazda, bu tarayıcıda durur. Telefon değiştirirsen veya tarayıcı verisi silinirse kaybolmaması için düzenli yedek al.'),
    h('p.muted#backup-last', last ? `Son yedek: ${new Date(last).toLocaleString('tr-TR')}` : 'Bu cihazda henüz yedek alınmadı.'),
    exportBtn, h('p.hint', 'İngilizce ve Almanca kartlar, listeler, tekrar geçmişi, kitaplar (resimleriyle), okuma konumları — hepsi tek dosyada.'),
    h('button.btn.ghost.full#backup-import', { type: 'button', onclick: () => file.click() }, 'Yedekten geri yükle…'), file,
    h('p.hint', 'Önce ne değişeceğini gösterir; onay vermeden hiçbir şey yazılmaz.'),
    pcBox);
}
