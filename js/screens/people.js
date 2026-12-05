// "Kim öğreniyor?" — profile switcher sheet and the small round profile badge.
import { h, icon, toast, sheet, confirmBox } from '../ui.js';
import * as P from '../profiles.js';

export const avatar = (name, big = false) => h('span.avatar', { class: big ? 'big' : '', 'aria-hidden': 'true' }, P.initials(name));

export function profileSheet() {
  sheet(close => {
    const list = P.profiles(), cur = P.currentId();
    const nameIn = h('input.input#people-new', { placeholder: 'Ad (ör. Ayşe)', maxlength: 30, autocomplete: 'off' });
    const add = () => {
      try { const p = P.addProfile(nameIn.value); toast(`${p.name} için profil açılıyor…`); P.switchTo(p.id); }
      catch (e) { toast(e.message, 'error'); nameIn.focus(); }
    };
    nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    return h('div.people',
      h('p.muted', 'Her kişinin kelimeleri, ilerlemesi ve istatistikleri ayrı tutulur.'),
      h('ul.people-list', list.map(p => h('li', { class: p.id === cur ? 'on' : '' },
        h('button.people-pick', { type: 'button', 'aria-current': p.id === cur ? 'true' : null, onclick: () => { if (p.id !== cur) P.switchTo(p.id); else close(); } },
          avatar(p.name), h('span', h('strong', p.name), h('small', p.id === cur ? 'şu an açık' : 'aç'))),
        p.id === cur ? h('button.icon-btn.small', { type: 'button', 'aria-label': p.name + ' adını değiştir', onclick: () => {
          const n = prompt('Yeni ad:', p.name);
          if (n === null) return;
          try { P.renameProfile(p.id, n); close(); toast('Ad değişti.'); location.reload(); } catch (e) { toast(e.message, 'error'); }
        } }, icon('edit')) : null,
        p.id !== cur && p.id !== 'default' ? h('button.icon-btn.small', { type: 'button', 'aria-label': p.name + ' profilini sil', onclick: async () => {
          if (!await confirmBox(`${p.name} profili ve bu profildeki TÜM kelimeler, hikâyeler ve istatistikler bu cihazdan silinsin mi? Geri alınamaz.`, { ok: 'Profili sil', danger: true, title: 'Profili sil' })) return;
          await P.deleteProfile(p.id); close(); toast('Profil silindi.'); profileSheet();
        } }, icon('trash')) : null))),
      h('div.field', h('span', 'Yeni kişi ekle'), h('div.row', nameIn, h('button.btn.primary#people-add', { type: 'button', onclick: add }, icon('plus'), 'Ekle'))),
      h('p.hint', 'Aynı telefonu veya bilgisayarı birden fazla kişi kullanıyorsa her biri kendi profilini seçer. Herkes kendi telefonunu kullanıyorsa profile gerek yok; her telefonun verisi zaten ayrıdır.'));
  }, { title: 'Kim öğreniyor?' });
}
