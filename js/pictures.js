// Pictures for AI-written stories (Pollinations.ai).
// - Without a key: free anonymous service (image.pollinations.ai): a simple model, small logo in the corner,
//   about one picture every ~30 s (it answers 402/429 with Retry-After; we wait and try again).
// - With the person's own Pollinations key (Profil › Yapay zekâ bağlantısı › Daha kaliteli resimler): a better model
//   (Z-Image Turbo, ~0.4 US cents per picture from their prepaid Pollinations balance), fast.
// Only the short English scene description is sent. If the service cannot be reached, the connected text AI
// draws a simple SVG picture instead.
import { imagePrompt } from './prompts.js';
import { drawScene } from './ai.js';
import { busy } from './updates.js';

const FREE = 'https://image.pollinations.ai/prompt/';
const KEYED = 'https://gen.pollinations.ai/image/';
export const KEYED_MODEL = 'tongyi-mai/z-image-turbo';
export const KEYED_PRICE_CENTS = 0.4;
export const FEW = 4;
const KEY = 'lk2.imgKey';

// ---------- the optional picture key (stays on this device, never in backups) ----------
export const imageKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (_) { return ''; } };
export const looksLikeImageKey = k => /^sk_[\w-]{12,}$/.test(String(k || '').trim());
export function setImageKey(k) {
  k = String(k || '').replace(/\s+/g, '');
  if (k && !looksLikeImageKey(k)) throw new Error('Bu bir Pollinations gizli anahtarına benzemiyor (sk_ ile başlar).');
  try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); } catch (_) {}
}

/** Which chapters get a picture: 'few' = up to 4 spread over the book (first and last included), 'all' = every chapter. */
export function pictureChapters(n, mode = 'few') {
  if (mode === 'none' || n <= 0) return [];
  if (mode === 'all' || n <= FEW) return [...Array(n).keys()];
  return [...new Set(Array.from({ length: FEW }, (_, k) => Math.round(k * (n - 1) / (FEW - 1))))];
}

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('İptal', 'AbortError')); }, { once: true });
});
const toDataUrl = blob => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
const seedOf = text => { let x = 7; for (const ch of String(text)) x = (x * 31 + ch.codePointAt(0)) % 999983; return x; };
class KeyProblem extends Error { constructor(message, code) { super(message); this.code = code; } }

/** One picture as a data URL, or null when the service does not deliver within `maxWait`.
 *  With a key, a refused key or an empty balance throws KeyProblem (the caller switches to the free service). */
export async function realPicture(prompt, { seed = 1, signal, key = '', maxWait = 120_000 } = {}) {
  const url = key
    ? `${KEYED}${encodeURIComponent(prompt)}?model=${encodeURIComponent(KEYED_MODEL)}&width=1024&height=768&seed=${seed}`
    : `${FREE}${encodeURIComponent(prompt)}?width=800&height=600&nologo=true&seed=${seed}`;
  const init = key ? { signal, headers: { Authorization: 'Bearer ' + key } } : { signal };
  const end = Date.now() + maxWait;
  let netErrors = 0;
  for (;;) {
    let r = null;
    try { r = await fetch(url, init); } catch (e) { if (e.name === 'AbortError') throw e; if (++netErrors >= 2) return null; }
    if (r?.ok && /^image\//.test(r.headers.get('content-type') || '')) return toDataUrl(await r.blob());
    if (key && r && (r.status === 401 || r.status === 403)) throw new KeyProblem('Resim anahtarı kabul edilmedi; ücretsiz resimlerle devam ediliyor.', 'imgkey');
    if (key && r?.status === 402) throw new KeyProblem('Pollinations bakiyen bitti; ücretsiz resimlerle devam ediliyor.', 'imgcredit');
    const busy = r && [402, 429, 503].includes(r.status);
    if (r && !busy) return null;                      // a real refusal (e.g. 400): do not hammer the service
    const pause = busy ? Math.min(45, Number(r.headers.get('retry-after')) || (key ? 5 : 20)) * 1000 + 700 : 3000;
    if (Date.now() + pause > end) return null;
    await wait(pause, signal);
  }
}

/** Pictures for a book: {images: [{chapter (1-based), data}], failed, kind}. Stops quietly (keeping what it has)
 *  when `signal` aborts. mode: 'few' | 'all'. onProgress(done, total, kind) with kind 'keyed' | 'free' | 'drawn'. */
export const illustrate = (book, opts) => busy(() => illustrateNow(book, opts)); // a new app version waits meanwhile
async function illustrateNow(book, { characters = '', mode = 'few', signal, onProgress, onNotice } = {}) {
  const picks = pictureChapters(book.chapters.length, mode), images = [], seed = seedOf(book.title);
  let key = imageKey(), kind = key ? 'keyed' : 'free', failed = 0;
  for (let k = 0; k < picks.length; k++) {
    if (signal?.aborted) break;
    const i = picks[k], ch = book.chapters[i];
    const scene = ch.imageAlt || `${ch.title}. ${(ch.blocks[0] || '').slice(0, 220)}`;
    onProgress?.(k + 1, picks.length, kind);
    try {
      let data = null;
      if (kind !== 'drawn') {
        try { data = await realPicture(imagePrompt(scene, { characters }), { seed, signal, key: kind === 'keyed' ? key : '' }); }
        catch (e) {
          if (!(e instanceof KeyProblem)) throw e;
          onNotice?.(e.message); key = ''; kind = 'free'; onProgress?.(k + 1, picks.length, kind);
          data = await realPicture(imagePrompt(scene, { characters }), { seed, signal });
        }
        if (!data && k === 0 && !images.length) { kind = 'drawn'; onNotice?.('Resim servisine ulaşılamadı; yapay zekâ basit çizimler yapıyor.'); onProgress?.(k + 1, picks.length, kind); }
      }
      if (!data && kind === 'drawn') data = await drawScene(characters ? `${scene} ${characters}` : scene, { title: book.title, signal });
      if (data) images.push({ chapter: i + 1, data }); else failed++;
    } catch (e) {
      if (e.name === 'AbortError' || e.code === 'cancel') break;
      if (['quota', 'billing', 'key', 'network'].includes(e.code)) { failed += picks.length - k; break; }
      failed++;
    }
  }
  return { images, failed, kind };
}
