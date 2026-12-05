// Text-to-speech with the device's own voices (offline, free).
// No "finished" toast: only the pressed button shows a playing state.
import { LANGS } from './model.js';

let current = null; // {button, utterance}
const synth = () => window.speechSynthesis;
export const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

function pickVoice(lang) {
  const voices = synth()?.getVoices?.() || [];
  const want = LANGS[lang].tts.toLowerCase(), base = want.slice(0, 2);
  const score = v => {
    const l = (v.lang || '').toLowerCase().replace('_', '-');
    let s = l === want ? 4 : l.startsWith(base) ? 2 : 0;
    if (!s) return 0;
    if (/enhanced|premium|neural|natural/i.test(v.name)) s += 2;
    if (v.localService) s += 1;
    return s;
  };
  return voices.map(v => [score(v), v]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
}

export function stop() {
  if (!supported()) return;
  const was = current; current = null;  // first: a cancelled utterance must not count as "finished" (onEnd)
  if (was?.button) was.button.classList.remove('playing');
  synth().cancel();
}

/** Speaks text; pressing the same button again stops. Returns false when unsupported.
 *  onEnd runs only when the text was spoken to the end (not when stopped). */
export function speak(text, lang, button = null, { onEnd = null } = {}) {
  if (!supported() || !text) return false;
  const again = current && current.button === button && button;
  stop();
  if (again) return true;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGS[lang].tts;
  const v = pickVoice(lang); if (v) u.voice = v;
  u.rate = 0.92;
  const mine = { button, utterance: u };
  const end = finished => { if (current === mine) { button?.classList.remove('playing'); current = null; if (finished) onEnd?.(); } };
  u.onend = () => end(true); u.onerror = () => end(false);
  current = mine;
  button?.classList.add('playing');
  // iOS sometimes stays paused after a previous cancel().
  try { synth().resume(); } catch (_) {}
  synth().speak(u);
  return true;
}

// Voices load asynchronously on some browsers.
if (supported()) { try { synth().getVoices(); synth().addEventListener?.('voiceschanged', () => synth().getVoices()); } catch (_) {} }
