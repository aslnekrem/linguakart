// Profil › Yapay zekâ bağlantısı: the user's own key for Gemini (free), Claude or OpenAI (paid, cheap).
import { h, icon, toast, confirmBox, copyText, canReadClipboard, readClipboard } from '../ui.js';
import { header, go } from '../main.js';
import * as ai from '../ai.js';
import { keyGuideButton } from './keyguide.js';
import { cardsToRenew, renewOldCards } from '../quickadd.js';

const mask = k => (k.length > 12 ? k.slice(0, 6) + '…' + k.slice(-4) : '••••');

const usd = v => (v < 0.01 ? 'bir sentten az' : '≈ ' + v.toLocaleString('tr-TR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }));

const OPTIONS = [
  { id: 'gemini', title: 'Google Gemini', badge: 'Ücretsiz', cls: 'ok', open: true,
    text: 'Önerilen. Google hesabınla iki dakikada kurulur. Günlük bir kullanım sınırı var; kişisel kullanım için genelde yeterli.',
    steps: [['', 'aistudio.google.com/apikey', 'https://aistudio.google.com/apikey', ' adresini aç (Google hesabınla).'], ['“Create API key” (API anahtarı oluştur) düğmesine bas.'], ['Anahtarı kopyala ve aşağıya yapıştır.']],
    note: 'Faturalandırmayı (billing) açmadığın sürece ücret çıkmaz. Ücretsiz sürümde Google gönderilen metinleri hizmetini geliştirmek için kullanabilir.' },
  { id: 'claude', title: 'Claude (Anthropic)', badge: 'Ücretli · çok ucuz', cls: 'soft',
    text: 'Claude Haiku 5.5 ile: 100 kelime yaklaşık 2–3 sent, bir hikâye yarım sentten az. Ayda birkaç yüz kelimeyle 1 €’nun çok altında kalır.',
    steps: [['', 'console.anthropic.com', 'https://console.anthropic.com/settings/billing', ' adresinde hesap aç ve az miktarda kredi yükle.'], ['Settings › API keys › “Create Key”.'], ['Anahtarı kopyala ve aşağıya yapıştır.']],
    note: 'Önceden yüklenen kredi kadar harcanır; kredi bitince durur, sürpriz fatura gelmez. Claude Pro aboneliği bu anahtarı içermez; API ayrı ödenir.' },
  { id: 'openai', title: 'OpenAI (ChatGPT)', badge: 'Ücretli · ucuz', cls: 'soft',
    text: 'Küçük “mini” modellerle kullanılır. Kullandıkça ödenir; bu uygulamadaki kullanımla aylık maliyet birkaç sent düzeyindedir.',
    steps: [['', 'platform.openai.com', 'https://platform.openai.com/api-keys', ' adresinde kredi yükle ve “Create new secret key” ile anahtar oluştur.'], ['Anahtarı kopyala ve aşağıya yapıştır.']],
    note: 'ChatGPT Plus aboneliği bu anahtarı içermez; API ayrı ödenir.' },
];

/** Link that connects another phone with the same key (opened in the app: #/ai?baglan=...). */
// base64url: no '+', '/' or '=' that a query string could change on the way
const pack = key => btoa(key).split('+').join('-').split('/').join('_').split('=').join('');
const unpack = v => atob(String(v).split('-').join('+').split('_').join('/'));
const shareLink = key => `${location.origin}${location.pathname}#/ai?baglan=${pack(key)}`;
const local = () => /^(localhost|127\.|\[::1\])/.test(location.hostname);

function invitePanel(ctx) {
  let key = '';
  try { key = unpack(ctx.query.baglan).trim(); } catch (_) {}
  const id = ai.detectProvider(key);
  if (!id) return h('p.warn#ai-invite', 'Bu bağlantıdaki anahtar okunamadı. Bağlantının tamamını kopyaladığından emin ol.');
  const btn = h('button.btn.primary.full#ai-invite-yes', { type: 'button', onclick: async () => {
    btn.disabled = true;
    try { await ai.connect(key); toast(`Bağlandı: ${ai.PROVIDERS[id].name}.`); go('#/ai', { replace: true }); }
    catch (e) { btn.disabled = false; toast(e.message, 'error', 5500); }
  } }, icon('check'), 'Bu cihazı bağla');
  return h('div.connected#ai-invite',
    h('div.connected-head', icon('spark'), h('div', h('strong', 'Sana bir yapay zekâ bağlantısı gönderildi'), h('small', `${ai.PROVIDERS[id].name} · ${ai.PROVIDERS[id].badge}`))),
    h('p', 'Bağlarsan kelimeyi yazıp “Ekle”ye basman yeter; kartlar kendiliğinden hazırlanır. Bu anahtarı gönderen kişinin hesabı kullanılır.'),
    btn, h('button.btn.ghost.full', { type: 'button', onclick: () => go('#/ai', { replace: true }) }, 'Vazgeç'));
}

function sharePanel(cfg) {
  const prov = ai.PROVIDERS[cfg.provider];
  return h('details.more#ai-share', h('summary', 'Başka telefonlara da bağla'),
    h('p', 'Bu bağlantıyı gönderdiğin kişi, tek dokunuşla aynı yapay zekâya bağlanır; anahtar almasına gerek kalmaz.'),
    h('p.warn', prov.paid ? `Bağlantıyı açan herkes senin ${prov.short} kredini harcar. Yalnız güvendiğin kişilere gönder.`
      : 'Bağlantıyı açan herkes senin ücretsiz günlük sınırını paylaşır. Çok kişi kullanacaksa herkesin kendi ücretsiz anahtarını alması daha iyi.'),
    local() ? h('p.hint', 'Şu an bilgisayarın kendi adresindesin; bu bağlantı yalnız bu bilgisayarda açılır. Paylaşmak için uygulamayı telefonda açtığın adresten (veya internetteki adresinden) paylaş.') : null,
    h('button.btn.ghost.full#ai-share-btn', { type: 'button', onclick: async () => {
      const url = shareLink(cfg.key);
      if (navigator.share) { try { await navigator.share({ title: 'LinguaKart', text: 'LinguaKart yapay zekâ bağlantısı', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      (await copyText(url)) ? toast('Bağlantı kopyalandı. WhatsApp veya mesajla gönderebilirsin.', 'ok', 4500) : toast('Kopyalanamadı.', 'error');
    } }, icon('copy'), 'Bağlantıyı paylaş'));
}

export function render(ctx) {
  const cfg = ai.config(), prov = ai.provider();
  const invite = ctx.query.baglan ? invitePanel(ctx) : null;
  const input = h('input.input.mono#ai-key', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: canReadClipboard() ? 'Anahtarı buraya yapıştır' : 'Buraya basılı tut › Yapıştır', 'aria-label': 'API anahtarı' });
  const detected = h('p.hint#ai-detected', { 'aria-live': 'polite' });
  input.addEventListener('input', () => {
    const id = ai.detectProvider(input.value);
    detected.textContent = !input.value.trim() ? '' : id ? `${ai.PROVIDERS[id].name} anahtarı · ${ai.PROVIDERS[id].badge}` : 'Bu anahtar tanınmadı (Gemini: AQ.… veya AIza…, Claude: sk-ant-…, OpenAI: sk-…).';
  });
  const status = h('p.hint#ai-status', { 'aria-live': 'polite' });
  const saveBtn = h('button.btn.primary.full#ai-save', { type: 'button', onclick: async () => {
    const k = input.value.trim();
    if (!k) { input.focus(); toast('Önce anahtarı kutuya yapıştır.', 'info'); return; }
    saveBtn.disabled = true; status.textContent = 'Bağlanılıyor… (birkaç saniye sürebilir)';
    try { const r = await ai.connect(k); toast(`Bağlandı: ${ai.PROVIDERS[r.provider].name}. Artık kelimeyi yazıp “Ekle”ye basman yeter.`, 'ok', 5000); ctx.rerender(); }
    catch (e) { status.textContent = e.message; toast(e.message, 'error', 5500); }
    finally { saveBtn.disabled = false; }
  } }, icon('check'), 'Bağla');
  const pasteKey = canReadClipboard() ? h('button.btn.ghost#ai-paste', { type: 'button', onclick: async () => {
    const t = await readClipboard(); if (t) { input.value = t.trim(); input.dispatchEvent(new Event('input')); } else toast('Panoda metin yok. Önce anahtarı kopyala.', 'info');
  } }, icon('paste'), 'Yapıştır') : null;
  const keyForm = h('div.col#ai-form', h('label.field', h('span', cfg ? 'Başka bir anahtar kullan' : 'Anahtarın zaten varsa'), h('div.row', input, pasteKey)), detected, saveBtn, status);

  const option = o => h('details.ai-option', { open: !cfg && o.open, id: 'ai-opt-' + o.id },
    h('summary', h('span', h('strong', o.title), h('span.chip', { class: o.cls }, o.badge)), icon('chevron')),
    h('p', o.text),
    h('ol.steps', o.steps.map(st => h('li', st.length === 1 ? st[0] : [st[0], h('a', { href: st[2], target: '_blank', rel: 'noopener' }, st[1]), st[3]]))),
    h('p.hint', o.note));

  if (cfg) {
    const u = ai.usageThisMonth();
    const old = cardsToRenew().length, tier = ai.claudeTier(), T = ai.CLAUDE_TIERS[tier];
    // 2.21: which Claude model writes the cards (the person pays per card)
    const tierBox = cfg.provider === 'claude' ? h('div.panel.ai-tier#ai-tier',
      h('strong', 'Kartları hangi Claude modeli hazırlasın?'),
      h('div.segmented#ai-tier-choice', Object.entries(ai.CLAUDE_TIERS).map(([k, t]) => h('button', { type: 'button', class: k === tier ? 'on' : '', 'aria-pressed': String(k === tier), dataset: { tier: k },
        onclick: () => { ai.setClaudeTier(k); toast(`Kartları artık ${t.label} hazırlayacak.`); ctx.rerender(); } }, t.label.replace(/ [\d.]+$/, '')))),
      h('p.hint#ai-tier-note', `${T.label}: ${T.note}. 100 kart yaklaşık ${usd(ai.cardCost(100, tier))} (tahmini; gerçek harcama aşağıda “Bu ay” satırında).`)) : null;
    // 2.21: renewing older cards with a paid key costs money, so only when switched on
    const renewBox = prov.paid ? h('label.check.panel#ai-renew-paid',
      h('input', { type: 'checkbox', id: 'ai-renew-paid-box', checked: ai.renewPaid(), onchange: e => {
        ai.setRenewPaid(e.target.checked);
        toast(e.target.checked ? 'Eski kartlar uygulama açıkken arka planda yenilenecek.' : 'Arka planda yenileme kapatıldı.');
        if (e.target.checked) setTimeout(() => renewOldCards(), 3000);
        ctx.rerender();
      } }),
      h('span', h('strong', 'Eski kartları arka planda yenile'), h('br'),
        h('small.muted', old ? `${old} kart yeni düzene göre yeniden hazırlanır${cfg.provider === 'claude' ? `, tahmini ${usd(ai.cardCost(old, tier))}` : ''}. Uygulama açıkken çalışır, günde en fazla 300 kart. Tekrar geçmişin ve listelerin korunur.`
          : 'Şu an yenilenecek eski kart yok.'))) : null;
    const review = h('input', { type: 'checkbox', id: 'ai-review', checked: ai.reviewFirst(), onchange: e => { ai.setReviewFirst(e.target.checked); toast(e.target.checked ? 'Eklemeden önce kartlar gösterilecek.' : 'Kelimeler doğrudan eklenecek.'); } });
    return h('section.screen.ai-settings',
      header('Yapay zekâ bağlantısı', { backTo: '#/profil' }),
      invite,
      h('div.connected#ai-connected',
        h('div.connected-head', icon('check'), h('div', h('strong', `Bağlı: ${prov.name}`), h('small', `${prov.badge} · ${mask(cfg.key)}${cfg.provider === 'claude' ? ' · ' + T.label : cfg.models?.[0] ? ' · ' + cfg.models[0] : ''}`))),
        h('p', 'Kelimeyi yazıp “Ekle”ye basman yeter: anlamı, kullanım sıklığı, örnek cümleler ve çevirileri kendiliğinden hazırlanıp eklenir. Hikâyeler de tek dokunuşla yazılır.'),
        (cfg.provider === 'gemini' || ai.renewPaid()) && old ? h('p.hint#ai-renew', `Eski kartların arka planda yeni düzene göre yenileniyor: ${old} kart kaldı, günde en fazla ${cfg.provider === 'gemini' ? 48 : 300}.`) : null,
        u ? h('p.hint#ai-usage', `Bu ay: ${u.calls} istek` + (u.free ? ' · ücretsiz' : u.usd !== null ? ` · tahmini maliyet ${usd(u.usd)}` : ` · ${Math.round((u.in + u.out) / 1000)} bin token`)) : null),
      tierBox, renewBox,
      h('label.check.panel', review, h('span', h('strong', 'Eklemeden önce göster'), h('br'), h('small.muted', 'Açıksa hazırlanan kartları ve hikâyeleri kaydetmeden önce kontrol edersin. Kapalıysa doğrudan eklenir (geri alabilirsin).'))),
      sharePanel(cfg),
      h('details.more', h('summary', 'Başka bir yapay zekâ kullan'), OPTIONS.map(option), keyForm),
      h('button.btn.ghost.full#ai-remove', { type: 'button', onclick: async () => {
        if (!await confirmBox('Bağlantı bu cihazdan kaldırılsın mı? Kartların ve hikâyelerin silinmez; yeni kart için yeniden bağlaman gerekir.', { ok: 'Kaldır' })) return;
        ai.clearKey(); toast('Bağlantı kaldırıldı.'); ctx.rerender();
      } }, 'Bağlantıyı kaldır'),
      notes());
  }
  return h('section.screen.ai-settings',
    header('Yapay zekâ bağlantısı', { backTo: '#/profil', sub: 'İsteğe bağlı' }),
    invite,
    h('p.lead', 'Bağlarsan kelimeyi yazman yeter; kart kendiliğinden hazırlanır. Google Gemini ücretsizdir.'),
    keyGuideButton({ back: 'ai' }),
    h('div.step', keyForm),
    h('details.more#ai-paid', h('summary', 'Ücretli seçenekler (Claude, OpenAI)'), h('div.ai-options', OPTIONS.filter(o => o.id !== 'gemini').map(option))),
    notes());
}

const notes = () => h('details.more#ai-notes', h('summary', 'Bilmen gerekenler'),
  h('ul.plain',
    h('li', 'Anahtar yalnız bu cihazda saklanır, yedeklere girmez.'),
    h('li', 'Yapay zekâya yalnız eklediğin kelimeler ve hikâye ayarları gider.'),
    h('li', 'ChatGPT Plus veya Claude Pro aboneliği bu bağlantıyı kapsamaz.')));
