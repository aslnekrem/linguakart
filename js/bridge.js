// Copy-paste bridge to any AI chat (ChatGPT, Claude, Gemini or another one): pick the chat once,
// one button opens it with the instruction (and copies it), the answer is pasted back.
import { h, icon, toast, copyText, readClipboard, canReadClipboard, fill } from './ui.js';

export const CHAT_AIS = {
  chatgpt: { name: 'ChatGPT', open: 'ChatGPT’de aç', url: q => 'https://chatgpt.com/?q=' + q, home: 'https://chatgpt.com/' },
  claude: { name: 'Claude', open: 'Claude’da aç', url: q => 'https://claude.ai/new?q=' + q, home: 'https://claude.ai/new' },
  gemini: { name: 'Gemini', open: 'Gemini’de aç', url: null, home: 'https://gemini.google.com/app' },
  other: { name: 'Başka', open: 'Talimatı kopyala', url: null, home: null },
};
const KEY = 'lk2.chatAi';
export const chatAi = () => { try { const v = localStorage.getItem(KEY); return CHAT_AIS[v] ? v : 'chatgpt'; } catch (_) { return 'chatgpt'; } };
const setChatAi = v => { try { localStorage.setItem(KEY, v); } catch (_) {} };

/** Address that opens the chosen chat, with the instruction typed in where the chat supports it. */
export function chatLink(id, prompt) {
  const a = CHAT_AIS[id] || CHAT_AIS.chatgpt, q = encodeURIComponent(prompt);
  return a.url && q.length < 7000 ? a.url(q) : a.home;
}

/** Step "send to the AI": chat choice + open/copy + the instruction itself. update(prompt) refreshes it. */
export function sendBox(idPrefix) {
  let prompt = '';
  const promptBox = h('pre.prompt-text', { id: idPrefix + '-prompt' });
  const choice = h('div.ai-choice', { id: idPrefix + '-ai', role: 'group', 'aria-label': 'Hangi yapay zekâ?' });
  const actions = h('div.row');
  const hint = h('p.hint');
  const copy = async () => {
    const ok = await copyText(prompt);
    if (ok) toast('Talimat kopyalandı. Yapay zekâ sohbetine yapıştır.');
    else { promptBox.parentElement.open = true; toast('Kopyalanamadı. “Talimatı gör” içindeki metni seçip kopyala.', 'error'); }
    return ok;
  };
  function draw() {
    const cur = chatAi(), a = CHAT_AIS[cur];
    choice.replaceChildren(...Object.entries(CHAT_AIS).map(([k, v]) => h('button', { type: 'button', class: k === cur ? 'on' : '', 'aria-pressed': String(k === cur), onclick: () => { setChatAi(k); draw(); } }, v.name)));
    const link = chatLink(cur, prompt);
    fill(actions,
      link ? h('a.btn.primary', { id: idPrefix + '-open', href: link, target: '_blank', rel: 'noopener', onclick: () => { copyText(prompt); } }, a.open, icon('external'))
        : h('button.btn.primary', { id: idPrefix + '-open', type: 'button', onclick: copy }, icon('copy'), a.open),
      link ? h('button.btn.ghost', { id: idPrefix + '-copy', type: 'button', onclick: copy }, icon('copy'), 'Kopyala') : null);
    hint.textContent = a.url ? `Talimat ${a.name}’de hazır açılır (ayrıca panoya kopyalanır). Gelen kod bloğunu kopyalayıp buraya dön.`
      : a.home ? `${a.name} açılır, talimat panoya kopyalanır: sohbete yapıştır. Gelen kod bloğunu kopyalayıp buraya dön.`
      : 'Talimatı kopyala, kullandığın yapay zekâya yapıştır. Gelen kod bloğunu kopyalayıp buraya dön.';
  }
  const el = h('div.col', h('div.field', h('span', 'Hangi yapay zekâ?'), choice), hint, actions, h('details.prompt', h('summary', 'Talimatı gör'), promptBox));
  return { el, update(p) { prompt = p; promptBox.textContent = p; draw(); } };
}

/** Step "bring the answer back": paste box (+ "Yapıştır" where the browser allows reading) and file choice. */
export function pasteBox(idPrefix, onText, { fileAccept = '.json,.txt,application/json,text/plain', maxBytes = 5_000_000 } = {}) {
  const canPaste = canReadClipboard();
  const area = h('textarea.input.mono', { id: idPrefix + '-json', rows: canPaste ? 3 : 4, 'aria-label': 'Yapay zekânın cevabı',
    placeholder: canPaste ? 'Kod bloğunu buraya da yapıştırabilirsin' : 'Buraya uzun bas › Yapıştır' });
  const file = h('input', { type: 'file', accept: fileAccept, hidden: true, id: idPrefix + '-file' });
  area.addEventListener('paste', () => setTimeout(() => area.value.trim() && onText(area.value), 0));
  area.addEventListener('change', () => area.value.trim() && onText(area.value));
  file.addEventListener('change', async () => {
    const f = file.files?.[0]; file.value = ''; if (!f) return;
    if (f.size > maxBytes) { toast(`Dosya çok büyük (en fazla ${Math.round(maxBytes / 1e6)} MB).`, 'error'); return; }
    try { onText(await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsText(f, 'utf-8'); })); }
    catch (e) { toast('Dosya okunamadı: ' + e.message, 'error'); }
  });
  const el = h('div.col',
    h('div.row',
      canPaste ? h('button.btn.primary', { id: idPrefix + '-paste', type: 'button', onclick: async () => {
        const text = await readClipboard();
        if (text === null) { area.focus(); toast('Pano okunamadı. Metni aşağıdaki kutuya uzun basıp “Yapıştır” ile ekle.', 'info', 4500); return; }
        if (!text.trim()) { toast('Panoda metin yok. Önce yapay zekânın verdiği kod bloğunu kopyala.', 'info'); return; }
        area.value = text; onText(text);
      } }, icon('paste'), 'Yapıştır') : null,
      h('button.btn.ghost', { id: idPrefix + '-file-btn', type: 'button', onclick: () => file.click() }, icon('file'), 'Dosya seç')),
    area, file);
  return { el, clear: () => { area.value = ''; } };
}
