// Editorial triage only. A flag is not an automatic CEFR classification.
import { pathToFileURL } from 'node:url';
import { EXAMPLE_LEVELS } from '../js/model.js';
import { nouns as firstHalf } from '../js/archive/de-05a.js';
import { nouns as secondHalf } from '../js/archive/de-05b.js';

const tokens = s => s.match(/\p{L}+/gu) || [];
const clause = /\b(?:obwohl|falls|sobald|weil|damit|dass|indem|nachdem|während|sofern|wenn|bevor|ob|bis)\b/iu;

export function review(rows, sampleEvery = 10) {
  const seen = new Map(), queue = [];
  for (const [i,row] of rows.entries()) {
    const [label,plural] = row;
    const forms = [label.split(' ').at(-1),plural];
    const notes = EXAMPLE_LEVELS.map((level,j) => {
      const pair = row[10+j], [de,tr] = pair.split('=');
      const words = tokens(de), reasons = [];
      const context = words.filter(w => !forms.includes(w));
      if (!tr || !de || de === tr) reasons.push('çeviri');
      if (j === 0 && (words.length > 9 || clause.test(de) || context.some(w => w.length >= 13)))
        reasons.push('A1 karmaşıklığı');
      if (j === 1 && words.length > 15) reasons.push('A2 uzunluğu');
      if (j >= 3 && !clause.test(de) && !de.includes(',') && words.length < 10)
        reasons.push('üst düzey yapı');
      if (j === 4 && words.length > 25) reasons.push('B2 uzunluğu');
      // Catch repeated frames even if the noun and its article change.
      const frame = context.filter(w => !/^(?:der|die|das|ein|eine|einen)$/i.test(w)).join(' ').toLowerCase();
      for (const key of [frame && 'de '+frame, tr && 'tr '+tokens(tr).join(' ').toLocaleLowerCase('tr')]) {
        if (!key) continue;
        if (seen.has(key)) reasons.push('tekrar '+seen.get(key));
        else seen.set(key, label+' '+level);
      }
      return { level, pair, reasons, length: words.length };
    });
    if (notes[4].length <= notes[0].length) notes[4].reasons.push('ilerleme');
    for (const {level,pair,reasons} of notes) {
      if (reasons.length || (sampleEvery > 0 && (i+1)%sampleEvery === 0))
        queue.push([label,level,reasons.join(', ') || 'örneklem',pair]);
    }
  }
  return queue;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = [...firstHalf, ...secondHalf];
  const queue = review(rows);
  console.error(rows.length+' kart, '+queue.length+' inceleme satırı');
  for (const item of queue) console.log(item.join('|'));
}
