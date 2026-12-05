// Comprehension questions at the end of a book (like graded readers). Made once by the connected AI when the person
// first asks for them at the end of the book (no AI request for books that are never finished), then kept in the book.
import { h, sheet, shuffle, fill } from './ui.js';
import { generateParsed } from './ai.js';
import { questionsPrompt } from './prompts.js';
import { extractJson } from './model.js';
import * as db from './db.js';

export const questionCount = book => (book.chapters.length <= 3 ? 3 : book.chapters.length <= 6 ? 5 : 8);

/** Keeps only well-formed questions: text, 3–4 options, a valid answer index. Exported for tests. */
export function cleanQuestions(list) {
  return (Array.isArray(list) ? list : []).map(x => ({
    q: String(x?.q || '').trim(), tr: String(x?.tr || '').trim(),
    options: (Array.isArray(x?.options) ? x.options : []).map(o => String(o).trim()).filter(Boolean).slice(0, 4),
    answer: Number(x?.answer),
  })).filter(x => x.q && x.options.length >= 3 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.length);
}

/** The book's questions; asks the AI the first time and saves them in the book. */
export async function ensureQuestions(book, { signal } = {}) {
  if (book.questions?.length) return book.questions;
  const n = questionCount(book);
  const list = await generateParsed(questionsPrompt(book.lang, book, n), text => {
    const j = extractJson(text), qs = cleanQuestions(Array.isArray(j) ? j : j?.questions);
    if (qs.length < Math.min(3, n)) throw new Error('Sorular eksik geldi.');
    return qs.slice(0, n);
  }, { signal });
  const stored = await db.get('books', book.id);
  await db.put('books', { ...(stored || book), questions: list });
  book.questions = list;
  return list;
}

/** One question at a time: four choices, right/wrong at once, the Turkish of the question on request, a score at the end. */
export function questionsSheet(book) {
  const qs = book.questions || [];
  let i = 0, right = 0;
  sheet(close => {
    const box = h('div.qz#questions');
    const draw = () => {
      if (i >= qs.length) {
        const best = Math.max(book.questionsBest || 0, right);
        if (best !== (book.questionsBest || 0)) { book.questionsBest = best; db.get('books', book.id).then(b => b && db.put('books', { ...b, questionsBest: best })).catch(() => {}); }
        box.replaceChildren(
          h('p.qz-score#qz-score', `${right} / ${qs.length}`),
          h('p.center', right === qs.length ? 'Hepsi doğru, harika!' : right >= qs.length * 0.6 ? 'Güzel, hikâyeyi iyi anlamışsın.' : 'Bir kez daha okuyup yeniden deneyebilirsin.'),
          h('div.row-end', h('button.btn.ghost#qz-again', { type: 'button', onclick: () => { i = 0; right = 0; draw(); } }, 'Yeniden'),
            h('button.btn.primary', { type: 'button', onclick: () => close() }, 'Kapat')));
        return;
      }
      const q = qs[i];
      let answered = false;
      const trLine = h('p.qz-tr', { hidden: true }, q.tr);
      const next = h('button.btn.primary.full#qz-next', { type: 'button', hidden: true, onclick: () => { i++; draw(); } }, i === qs.length - 1 ? 'Sonucu gör' : 'Sonraki');
      const options = shuffle([...q.options.keys()]).map(k => h('button.option.qz-opt', { type: 'button', dataset: { k: String(k) }, onclick: e => {
        if (answered) return;
        answered = true;
        const ok = k === q.answer; if (ok) right++;
        e.currentTarget.classList.add(ok ? 'right' : 'wrong');
        if (!ok) box.querySelector(`.qz-opt[data-k="${q.answer}"]`)?.classList.add('right');
        for (const b of box.querySelectorAll('.qz-opt')) b.disabled = true;
        next.hidden = false;
      } }, q.options[k]));
      fill(box,
        h('p.muted', `Soru ${i + 1} / ${qs.length}`),
        h('h3.qz-q', q.q),
        q.tr ? h('button.link.small#qz-tr', { type: 'button', onclick: () => { trLine.hidden = !trLine.hidden; } }, 'Türkçesi') : null, trLine,
        h('div.qz-options', options), next);
    };
    draw();
    return box;
  }, { title: 'Anlama soruları' });
}
