// Ayarlar: how cards look, what the person learns for, daily goal, reading aloud, theme. Changes apply at once.
import { h, toast, confirmBox } from '../ui.js';
import { header } from '../main.js';
import { state } from '../state.js';
import * as P from '../profiles.js';
import { settings, setSetting, resetSettings, EX_LEVELS, theme, setTheme } from '../settings.js';
import { cardWithToggle, SAMPLE_CARDS } from '../cardview.js';
import { supported as canSpeak } from '../speech.js';
import { badgeSupported, enableBadge } from '../badge.js';

/** One-choice row: segmented buttons that update themselves. */
function choice(id, items, get, set) {
  const box = h('div.segmented#' + id);
  const draw = () => box.replaceChildren(...items.map(([k, label]) => h('button', {
    type: 'button', class: get() === k ? 'on' : '', 'aria-pressed': String(get() === k), onclick: () => { set(k); draw(); },
  }, label)));
  draw();
  return box;
}
const toggleRow = (id, title, sub, on, onchange) => h('label.set-row', { for: id },
  h('span.set-text', h('strong', title), sub ? h('small', sub) : null),
  h('input.switch', { type: 'checkbox', id, checked: on, onchange: e => onchange(e.target.checked) }));
const block = (title, sub, control) => h('div.set-row.stack', h('span.set-text', h('strong', title), sub ? h('small', sub) : null), control);

// 2.19: the sections of the card, switched on and off like the example levels (the user's wish)
const FRONT_PARTS = [['ipa', 'Okunuş'], ['freq', 'Sıklık'], ['forms', 'Biçimler'], ['usage', 'Kullanım'], ['colloc', 'Sık kalıplar'], ['family', 'Kelime ailesi'], ['defs', 'Açıklama'], ['note', 'Not']];
const BACK_PARTS = [['translations', 'Çeviriler'], ['synonyms', 'Eş anlamlılar'], ['antonyms', 'Zıt anlamlılar']];

export function render(ctx) {
  const S = () => settings();
  // the preview shows every section: my newest card that already has them, otherwise a sample card
  const mine = [...state.cards].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const sample = mine.find(c => c.usage || c.collocations?.length || c.note) || SAMPLE_CARDS[state.lang];
  const preview = h('div.set-preview#set-preview');
  const drawPreview = () => preview.replaceChildren(h('p.set-label', sample.id?.startsWith('sample-') ? 'Önizleme (örnek kart)' : 'Önizleme (son kartın)'), cardWithToggle(sample));
  const change = (name, value) => { setSetting(name, value); drawPreview(); };
  const parts = (id, items) => {
    const box = h('div.level-chips#' + id);
    const draw = () => box.replaceChildren(...items.map(([k, label]) => {
      const on = !!S()[k];
      return h('button', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on), dataset: { k }, onclick: () => { change(k, !on); draw(); } }, label);
    }));
    draw();
    return box;
  };

  const levels = h('div.level-chips#set-levels');
  const drawLevels = () => levels.replaceChildren(...EX_LEVELS.map(l => {
    const on = S().exLevels.includes(l);
    return h('button', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on), onclick: () => {
      change('exLevels', on ? S().exLevels.filter(x => x !== l) : EX_LEVELS.filter(x => x === l || S().exLevels.includes(x)));
      drawLevels();
    } }, l);
  }));
  drawLevels();
  drawPreview();

  return h('section.screen.prefs',
    header('Ayarlar', { backTo: '#/profil' }),

    h('section.set-group#set-cards',
      h('h2', 'Kart görünümü'),
      block('Yazı boyutu', null, choice('set-size', [['s', 'Küçük'], ['m', 'Orta'], ['l', 'Büyük']], () => S().cardSize, v => change('cardSize', v))),
      block('Ön yüzde göster', 'Dokunarak aç veya kapat. Not iki yüzde de görünür.', parts('set-front', FRONT_PARTS)),
      block('Örnek cümleler', 'Görmek istediğin seviyeler. Hiçbiri seçili değilse örnekler gizlenir.', levels),
      block('Arka yüzde göster', 'Türkçe anlamlar her zaman görünür.', parts('set-back', BACK_PARTS)),
      block('“Çevir”e basınca', null, choice('set-tr', [['replace', 'Yalnız Türkçe'], ['below', 'İkisi alt alta']], () => S().trMode, v => change('trMode', v))),
      preview),

    h('section.set-group#set-learning',
      h('h2', 'Öğrenme'),
      block('Ne için öğreniyorsun?', 'Günlük hayat, iş hayatı ya da ikisi. “İkisi de”: örnek cümlelerin 2’si iş hayatından, 3’ü günlük hayattan.',
        choice('set-focus', [['daily', 'Günlük'], ['work', 'İş'], ['mixed', 'İkisi de']], () => P.focus(), v => P.setFocus(v))),
      block('Günlük hedef', 'Bir günde kaç farklı kartla çalışmak istiyorsun?',
        choice('set-goal', [[5, '5'], [10, '10'], [20, '20'], [30, '30']], () => S().goal, v => setSetting('goal', v))),
      canSpeak() ? toggleRow('set-speak', 'Kartı açınca sesli oku', 'Kart çalışırken her yeni kartta kelime okunur', S().autoSpeak, v => setSetting('autoSpeak', v)) : null),

    h('section.set-group#set-look',
      h('h2', 'Görünüm'),
      block('Tema', null, choice('set-theme', [['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']], theme, setTheme)),
      badgeSupported() ? h('label.set-row', { for: 'set-badge' },
        h('span.set-text', h('strong', 'Simgede tekrar sayısı'),
          h('small', 'Ana ekrandaki uygulama simgesinde bugün ve yarın tekrar edilecek kart sayısı görünür. iPhone bunun için bildirim izni ister; bildirim gönderilmez.')),
        h('input.switch', { type: 'checkbox', id: 'set-badge', checked: S().badge, onchange: async e => {
          const box = e.target, ok = await enableBadge(box.checked);
          if (!ok) { box.checked = false; toast('İzin verilmedi; sayı gösterilemiyor. İzni telefonun Ayarlar › Bildirimler bölümünden açabilirsin.', 'info', 6000); }
          else toast(box.checked ? 'Simgede tekrar sayısı görünecek (ana ekrana eklenmiş uygulamada).' : 'Simgedeki sayı kapatıldı.');
        } })) : null),

    h('p.hint.center', 'Ayarlar bu kişiye özeldir (tema bu cihaza). Öğrenme dilini “Bugün” ekranının sağ üstünden değiştirirsin.'),
    h('button.btn.ghost.full#set-reset', { type: 'button', onclick: async () => {
      if (!await confirmBox('Ayarlar ilk hâline dönsün mü? Kartların ve istatistiklerin etkilenmez.', { ok: 'Sıfırla' })) return;
      resetSettings(); P.setFocus('mixed'); setTheme('auto'); toast('Ayarlar sıfırlandı.'); ctx.rerender();
    } }, 'Ayarları sıfırla'));
}
