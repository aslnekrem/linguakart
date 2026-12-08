// Instructions for the connected AI (Gemini, Claude or OpenAI). One language per prompt, one JSON code block back.
import { LANGS } from './model.js';


const CARD_RULES = {
  en: {
    pos: 'noun, verb, adjective, adverb, phrasal verb, idiom, preposition, conjunction, expression',
    grammar: 'fiil: past, pastParticiple; isim: plural; sıfat: comparative, superlative',
    sample: '{"word":"charge","asked":"charged","pos":"verb","level":"B1","frequency":4,"ipa":"/tʃɑːdʒ/","meanings":[{"en":"to ask an amount of money for something","tr":"ücret almak","frequency":5},{"en":"to put electricity into a battery","tr":"şarj etmek","frequency":4},{"en":"to accuse someone of a crime officially","tr":"suçlamak, itham etmek","frequency":3}],"examples":[{"level":"A1","en":"I charge my phone at night.","tr":"Telefonumu geceleri şarj ederim."}],"usage":"charge sb (money) for sth / charge sth (a battery)","collocations":["charge a fee","charge a phone","be charged with a crime"],"synonyms":["bill","accuse"],"antonyms":[],"family":["charger (noun)","rechargeable (adjective)"],"note":"charge (ücret almak) ile cost (tutmak) karışır: The hotel charges $100. / The room costs $100.","grammar":{"past":"charged","pastParticiple":"charged"}}',
    inflected: '"went" → "go", "children" → "child", "ran out of" → "run out of"',
    meanings: 'Phrasal verb, deyim ve kalıplarda da farklı kullanımları ayrı anlam yaz (ör. "take off": havalanmak / çıkarmak; "at least": en az / hiç değilse). Phrasal verb ayrı bir kelimedir: kart "get" ise anlamlarda, usage\'da, collocations\'ta ve örneklerde "get up", "get on" gibi başka kalıpları kullanma (yalnız family\'de anılabilir).',
    usage: 'ör. "charge sb for sth", "look forward to + -ing"',
    forms: 'fiilde -s, geçmiş zaman, -ing ve sıfat gibi kullanılan ortaç (ör. "a charged battery"); isimde tekil ve çoğul; sıfatta karşılaştırma',
    family: '"charger (noun)"',
    familyRule: 'Phrasal verb için başka bir phrasal verb yazma. ',
    keep: '',
    extra: '',
  },
  de: {
    pos: 'Nomen, Verb, Adjektiv, Adverb, Präposition, Konjunktion, Pronomen, Ausdruck',
    grammar: 'Nomen: article (der/die/das), plural; Verb: praesens (er/sie/es biçimi, ör. "bricht ab"), praeteritum ("brach ab"), perfekt ("hat abgebrochen", "ist gegangen"), separable (true/false), reflexive (true/false); Adjektiv: comparative, superlative; Präposition: cases (ör. ["Dativ"])',
    sample: '{"word":"abbrechen","asked":"brach ab","pos":"Verb","level":"B1","frequency":5,"ipa":"/ˈapˌbʁɛçn̩/","meanings":[{"de":"etwas Begonnenes vorzeitig beenden","tr":"yarıda kesmek, sonlandırmak","frequency":5},{"de":"einen geplanten Vorgang stoppen","tr":"iptal etmek","frequency":4},{"de":"ein Stück von etwas lösen","tr":"koparmak","frequency":3}],"examples":[{"level":"A1","de":"Der Download bricht immer ab.","tr":"İndirme hep yarıda kesiliyor."}],"usage":"etwas abbrechen + Akk. / etwas bricht ab","collocations":["einen Test abbrechen","ein Gespräch abbrechen","die Verbindung bricht ab"],"synonyms":["beenden","unterbrechen"],"antonyms":["fortsetzen"],"family":["der Abbruch (Nomen)","abgebrochen (Adjektiv)"],"note":"abbrechen = başlamış olanı durdurmak; verzichten = hiç yapmamaya karar vermek.","grammar":{"praesens":"bricht ab","praeteritum":"brach ab","perfekt":"hat abgebrochen","separable":true}}',
    usage: 'hangi hâli veya edatı aldığı, ör. "etwas abbrechen + Akk.", "sich freuen auf + Akk."',
    inflected: '"überging" → "übergehen", "gab auf" → "aufgeben", "Häuser" → "Haus", "verspätet sich" → "sich verspäten"',
    forms: 'fiilde çekimli şimdiki zaman, Perfekt veya Präteritum, modal fiille mastar ve sıfat gibi kullanılan ortaç (ör. "der abgebrochene Test"); isimde tekil, çoğul ve farklı hâller; sıfatta karşılaştırma',
    family: '"der Abbruch (Nomen)"',
    familyRule: 'Önekli fiilde yalnız AYNI önekli türevler (auffallen → auffällig; başka önekli fiilden gelen "der Einfall" değil). ',
    keep: ' Tek istisna: fiil dönüşlüyse başına "sich" ekle (ör. "verspäten" → "sich verspäten").',
    meanings: 'Önekli fiil AYRI bir kelimedir: brühen ≠ aufbrühen, stehen ≠ aufstehen, kaufen ≠ einkaufen. Kart hangi fiilse anlamlar, usage, collocations ve örnek cümlelerin HEPSİ yalnız o fiil olsun; cümle sonunda ayrılan önekli cümle (ör. "Ich brühe Tee auf.") başka fiildir, kullanma. Önekli akrabalar yalnız family\'de anılabilir. Yalnız AYNI yazılan fiilin ayrılabilen ve ayrılamayan okunuşları (übergehen: "geht über" = geçmek, dönüşmek; "übergeht" = atlamak, görmezden gelmek) aynı kartta ayrı anlam olur. Edatla değişen anlamları da ayrı yaz (ör. sich freuen auf / über). Deyim ve kalıplarda Türkçede başka karşılık gerektiren her kullanım ayrı anlamdır (ör. auf jeden Fall: "kesinlikle, mutlaka" ve "her durumda, ne olursa olsun").',
    extra: '- İsimlerde "word" ARTİKELSİZ yazılır; artikel grammar.article içinde, TEK artikel (der, die veya das). Aynı yazılıp artikeli farklı isimlerde (der See / die See, die Leiter / der Leiter) kart en yaygın olanın artikeliyle ve çoğuluyla yazılır; öbürünün anlamı ayrı anlam olur ve açıklamasında artikeli parantezle belirtilir (ör. "das Meer (die See)").\n'
      + '- Dönüşlü fiiller: fiil hep ya da çoğunlukla dönüşlü kullanılıyorsa (sich verspäten, sich beeilen, sich erinnern an) "sich" word alanına da yazılır: "verspäten" istense de kart "sich verspäten" olur ve grammar.reflexive = true. Fiil hem dönüşlü hem dönüşsüz yaygınsa (ändern / sich ändern) word dönüşsüz kalır; dönüşlü anlam ayrı bir anlam olur, açıklaması "sich ändern: …" diye başlar ve en az bir örnekte geçer.\n'
      + '- Umlaut ve ß karakterlerini aynen koru.\n',
  },
};

/** Version of the card rules: cards prepared with older rules (no or lower `gen`) are renewed in the background.
 *  Raise it only when the card content really changes (every renewal costs requests). 2 = 2.16: several meanings.
 *  3 = 2.19: the user's paper-card layout (usage, collocations, synonyms, antonyms, note, German present tense).
 *  4 = 2.20: reflexive verbs with "sich" (the user's "verspäten" card), examples in varied forms, word family,
 *      1–2 Turkish equivalents per meaning.
 *  5 = 2.21: idioms with every Turkish rendering as its own meaning, natural sentences (no forced work context),
 *      natural Turkish translations, short explanations.
 *  6 = 2.22.1: a prefixed verb is another word (the user's "brühen" card mixed in "aufbrühen"); see also model.keepOwnVerb.
 *  7 = 2.22.2: no meanings invented to reach a count, forms only where natural, usage/collocations contain the word,
 *      a self-check before answering; see also model.tidyCard.
 *  8 = 2.22.3: a real test with the user's free key: Turkish translations checked by a second request (ai.reviewTurkish),
 *      one article per noun, word family without other prefixed verbs, translations add or drop nothing. */
export const CARD_RULES_VERSION = 8;

const FOCUS_NOTE = {
  work: ' Bu kişi kelimeleri iş için öğreniyor: kelime iş hayatına doğal uyuyorsa en az 3 cümle iş hayatından olsun (toplantı, e-posta, proje, müşteri, iş arkadaşıyla konuşma); uymuyorsa zorlama, günlük hayattan yaz.',
  mixed: ' Bu kişi hem iş hem günlük hayat için öğreniyor: kelime iş hayatına doğal uyuyorsa 2 cümle iş hayatından (toplantı, e-posta, proje, iş arkadaşıyla konuşma), diğerleri günlük hayattan olsun; uymuyorsa hepsi günlük hayattan.',
};
/** context: {word: sentence it came from} (a word added from a story): that meaning must be on the card. */
export function cardPrompt(lang, words, { focus = 'daily', context = null, keepWords = false } = {}) {
  const L = LANGS[lang], R = CARD_RULES[lang];
  const wordRule = keepWords ? `- word: listedeki yazımı aynen koru (bu kartlar yenileniyor; kelimeyi değiştirme, Almanca isimde artikeli grammar.article içine yaz).${R.keep} "asked" alanına listedeki yazımı koy.`
    : `- word: kelimenin sözlük biçimi (master hâli). Listede çekimli bir biçim varsa (ör. ${R.inflected}) kartı sözlük biçimiyle yaz. "asked" alanına listedeki yazımı aynen koy.`;
  const line = (w, i) => { const s = context && Object.hasOwn(context, w) ? context[w] : ''; return `${i + 1}. ${w}` + (s ? `\n   (bu cümlede geçti: "${String(s).replace(/\s+/g, ' ').slice(0, 300)}")` : ''); };
  return `LinguaKart uygulaması için ${L.name} kelime kartları hazırla.

Kelimeler (her satır TEK kart; çok kelimeli ifadeleri bölme):
${words.map(line).join('\n')}

Yanıtın YALNIZCA tek bir \`\`\`json kod bloğu olsun. Kod bloğunun dışına hiçbir şey yazma.

Biçim:
{"format":"${L.format}","language":"${lang}","cards":[ ...her kelime için bir kart... ]}

Örnek kart (biçim için; gerçek kartta 5 örnek cümle olmalı):
${R.sample}

Kurallar:
${wordRule}
- pos: ${R.pos}
- level: A1–C2 arası kelime seviyesi. frequency: günlük dilde kullanım sıklığı, 1 (nadir) – 5 (çok sık).
- meanings: kelimenin gerçekten farklı, yaygın anlamlarının HEPSİ (en fazla 5), en yaygından başlayarak. Çok anlamlı kelimelerde bu genellikle 3 veya daha fazladır; bilinen yaygın anlamları atlama, ama sayı doldurmak için anlam uydurma: kelimenin 2 anlamı varsa 2 yaz. ${R.meanings} Her anlamda çok kısa (2–8 kelime) ${L.name} açıklama ("${lang}"), doğal Türkçe karşılık ("tr") ve 1–5 "frequency". Her anlamın "tr" alanında o anlamın en yaygın 1 ya da 2 Türkçe karşılığı olsun, virgülle (ör. "yarıda kesmek, sonlandırmak"). İkinci karşılığı yalnız gerçekten yaygınsa ve aynı anlamı veriyorsa ekle; sözlükte olmayan, uydurma ya da yanlış yazılmış karşılık yazma (farklı anlamlar zaten ayrı satırda).
- Kelimenin yanında bir cümle verilmişse: kelimenin O cümledeki anlamı kartta mutlaka bulunsun (ilk anlam olarak) ve ilk örnek mümkünse verilen cümlenin kendisi ve doğal Türkçe çevirisi olsun. Bu örneğe gerçek seviyesini yaz; diğer örneklerde kolaydan zora ilerle. Cümledeki kullanım yanlışsa ona uyan bir anlam uydurma; doğru anlamları ver.
- examples: TAM 5 cümle, sırayla A1, A2, A2+, B1, B2. Cümleler doğal olsun: anadili ${L.name} olan biri bu durumda gerçekten böyle söyler; kelimeyi uymadığı bir bağlama zorla koyma. Her birinde "${lang}" cümle ve Türkçe çevirisi "tr": kelimesi kelimesine değil, bir Türkün söyleyeceği doğal Türkçe, ama anlamı tam veren: cümlede olmayan bir bilgi ekleme, cümledeki bir bilgiyi atlama. Cümleler anlamlara dağılsın: her anlam en az bir cümlede geçsin. Her cümlenin Türkçesi, kelimenin o cümledeki anlamını doğru yansıtsın. Kelimeyi, cümle doğal kaldığı sürece farklı biçimlerde kullan: ${R.forms}. Doğal olmayacaksa zorlama.${FOCUS_NOTE[focus] || ''}
- usage: YALNIZ bu kelimenin kısa kullanım kalıbı, ${L.name}; kelimenin kendisini içersin (${R.usage}).
- collocations: bu kelimeyi içeren 2–4 sık kullanılan, doğal kalıp veya öbek (${L.name}).
- synonyms: en fazla 3 gerçekten yakın anlamlı ${L.name} kelime; antonyms: en fazla 3 zıt anlamlı ${L.name} kelime. Uygun olan yoksa boş liste [] yaz, uydurma.
- family: aynı kökten 2–3 yaygın ${L.name} kelime, türüyle (ör. ${R.family}). ${R.familyRule}Deyim ve kalıplarda, emin değilsen veya yoksa [].
- note: Türkçe tek cümlelik ipucu: sık karıştırılan bir kelimeyle farkı veya önemli bir kullanım uyarısı. Önemli bir şey yoksa "" yaz.
- grammar (yalnız emin olduğun biçimler): ${R.grammar}
${R.extra}- Alan adlarını değiştirme, Türkçeye çevirme. Tüm kelimeler tek "cards" listesinde olsun.
- Göndermeden önce her kartı kontrol et ve yanlışı düzelt: her örnek cümlede kartın kelimesi geçiyor mu (başka bir kelime değil, ör. önekli başka bir fiil değil); usage ve collocations bu kelimeyi mi anlatıyor; her Türkçe çeviri cümleyi ve kelimenin o cümledeki anlamını doğru veriyor mu; Türkçe karşılıklar gerçek ve doğru yazılmış mı; eş ve zıt anlamlılar gerçekten öyle mi; çekimler (grammar) doğru mu.`;
}

/** 2.22.3: a second look at the Turkish of new cards (free Gemini: Flash-Lite, thinking first). In a test with real
 *  cards it found most wrong translations ("aslen" for "eigentlich", an added "unutmuşum") and changed no right one.
 *  cards: raw cards (meanings / examples with [lang] and tr). Answer: {"fixes":[{"id":"e0.2","tr":"…"}]}. */
export function reviewPrompt(lang, cards) {
  const lines = [];
  cards.forEach((c, i) => {
    lines.push(`Kart ${i}: ${c.word}`);
    (c.meanings || []).forEach((m, k) => lines.push(`  m${i}.${k}: ${m?.[lang] ?? ''} → "${m?.tr ?? ''}"`));
    (c.examples || []).forEach((e, k) => lines.push(`  e${i}.${k}: ${e?.[lang] ?? ''} → "${e?.tr ?? ''}"`));
  });
  return `Bir ${LANGS[lang].name} öğrenme uygulamasının kartlarındaki Türkçe çevirileri denetle. Türkçeyi anadili gibi bilen titiz bir çevirmensin.

${lines.join('\n')}

m satırları: kelimenin bir anlamının açıklaması ve Türkçe karşılığı. e satırları: örnek cümle ve Türkçe çevirisi.
Her Türkçe metni kontrol et ve YALNIZ gerçekten yanlış olanları düzelt:
- anlamı yanlış veriyor, cümlede olmayan bir bilgi eklemiş ya da önemli bir bilgiyi atlamış;
- Türkçede yanlış anlama gelen bir kelime kullanmış (ör. "aslında" yerine "aslen") ya da Türkçesi bozuk;
- kartın kelimesini o cümlede yanlış anlamla çevirmiş.
Doğru olan çeviriye dokunma; yalnız üslup tercihi için değiştirme. Düzeltmen de doğal, kısa Türkçe olsun.
Yanıtın yalnız şu JSON olsun: {"fixes":[{"id":"e0.2","tr":"düzeltilmiş Türkçe","why":"kısa neden"}]} Hata yoksa {"fixes":[]}.`;
}

/** Topic ideas per genre ("Konu" suggestions). Without a topic the AI picks one that fits the genre. */
export const TOPICS = {
  'İş hayatı': ['iş görüşmesi', 'yeni işte ilk gün', 'zor bir müşteri', 'yaklaşan bir teslim tarihi', 'önemli bir sunum', 'toplantıda bir yanlış anlaşılma',
    'yeni bir iş arkadaşı', 'maaş zammı istemek', 'bir iş seyahati', 'evden çalışılan bir gün', 'bir projenin son haftası', 'şirkette beklenmedik bir değişiklik',
    'bir müşteriyle e-posta krizi', 'ekip içinde bir anlaşmazlık', 'terfi fırsatı', 'kaybolan önemli bir dosya'],
  'Günlük hayat': ['yeni bir şehirde ilk gün', 'pazarda alışveriş', 'evde küçük bir tamir', 'yeni komşularla tanışmak', 'doktor randevusu', 'kayıp bir anahtar',
    'bir kafede yanlış sipariş', 'taşınma günü', 'spor salonunda ilk gün', 'havaalanında rötar', 'bir aile yemeği', 'bozulan çamaşır makinesi'],
  'Macera': ['dağda kaybolan bir yürüyüş', 'eski bir harita', 'fırtınada bir tekne yolculuğu', 'çölde bozulan bir araba', 'ormanda gizli bir yol', 'kayıp bir hazine', 'bir adada mahsur kalmak'],
  'Gizem': ['kütüphanede kayıp bir defter', 'gece gelen gizemli bir mektup', 'otelde kaybolan bir çanta', 'eski evdeki kilitli oda', 'müzeden kaybolan bir tablo', 'ofiste kaybolan bir dizüstü bilgisayar'],
  'Komik': ['yanlış kişiye gönderilen bir mesaj', 'beceriksiz bir aşçı', 'karışan iki valiz', 'konuşan bir papağan', 'her şeyin ters gittiği bir gün', 'yanlış partiye gitmek'],
  'Romantik': ['trende tanışan iki yabancı', 'yanlış numaradan gelen mesaj', 'bir kitapçıda tanışma', 'yıllar sonra karşılaşan iki eski arkadaş', 'dans kursunda ilk ders', 'yağmurda paylaşılan bir şemsiye'],
  'Bilim kurgu': ['Mars’ta ilk sabah', 'zamanda yolculuk yapan bir öğrenci', 'insan gibi düşünen bir robot', 'uzay istasyonunda bir arıza', '2100 yılında bir şehir', 'başka bir gezegenden gelen mesaj'],
  'Masal': ['konuşan bir orman', 'sihirli bir anahtar', 'cesur küçük bir tilki', 'dilek dileyen bir balıkçı', 'uyuyan bir dev', 'yıldızlara ulaşmak isteyen bir kuş'],
  // 2.22.4
  'Polisiye': ['kasabada çalınan bir kolye', 'trende işlenen bir suç', 'kayıp bir tanık', 'kuyumcudan kaybolan elmas', 'genç bir dedektifin ilk vakası', 'müzedeki sahte tablo'],
  'Gerilim': ['gece yarısı çalan telefon', 'takip edildiğini fark eden biri', 'kar fırtınasında mahsur kalan bir otobüs', 'asansörde kalan iki yabancı', 'son treni yakalamak için yarış', 'yanlışlıkla alınan bir çanta'],
  'Korku': ['terk edilmiş bir otel', 'gece duyulan ayak sesleri', 'eski bir fotoğraftaki yabancı', 'ormandaki kulübe', 'kendi kendine çalan bir müzik kutusu', 'sisli bir köy'],
  'Fantastik': ['ejderha yumurtası bulan bir çocuk', 'sihirli bir kitapçı', 'başka bir dünyaya açılan kapı', 'konuşan bir kılıç', 'büyü okulunda ilk gün', 'kaybolan bir krallık tacı'],
  'Dram': ['yıllar sonra eve dönen bir kardeş', 'zor bir karar veren bir doktor', 'kapanmak üzere olan bir kafe', 'yeni bir şehirde yalnızlık', 'bir aile sırrı', 'büyükanneden kalan mektuplar'],
  'Tarihî': ['Roma’da bir pazar günü', 'ilk demiryolunun açıldığı gün', 'bir ortaçağ kalesinde çalışan bir genç', 'Berlin Duvarı’nın yıkıldığı gece', 'İpek Yolu’nda bir kervan', '1920’lerde bir caz kulübü'],
};
/** Topic ideas for one genre or several ("Polisiye + Gizem"); all ideas when none fits. */
export const topicsFor = genre => { const own = String(genre || '').split(/\s*\+\s*/).flatMap(g => TOPICS[g] || []); return own.length ? own : Object.values(TOPICS).flat(); };
export const randomTopic = genre => { const list = topicsFor(genre); return list[Math.floor(Math.random() * list.length)]; };

/** Story length is planned in PAGES (a phone page holds ~85 words), like graded readers: a longer book gets longer
 *  chapters, not just more of them. Small AI models follow a PARAGRAPH count far better than a word count, and keep
 *  long chapters long only when they write one at a time (both measured with Gemini Flash-Lite). */
export const PAGE_WORDS = 85;
export const STORY_LENGTHS = {
  short: { label: 'Kısa', pages: 5, chapters: 3 },
  medium: { label: 'Orta', pages: 15, chapters: 5 },
  long: { label: 'Uzun', pages: 40, chapters: 10, parts: true },     // plan first, then the chapters
  xlong: { label: 'Çok uzun', pages: 100, chapters: 18, parts: true, needsAi: true }, // too long for one chat answer
};
// words in a paragraph of 3–4 sentences at each level
const PARA_WORDS = { A1: 20, A2: 30, B1: 40, B2: 48, C1: 55 };
/** {chapters, pages, perChapter, paragraphs, perPart, total, minutes} for a length and level. */
export function storySize(length, level) {
  const len = STORY_LENGTHS[length] || STORY_LENGTHS.medium;
  // measured: stories written in parts come out at ~75–80 % of the asked length, so they are asked 25 % longer
  const per = Math.round(len.pages * PAGE_WORDS * (len.parts ? 1.25 : 1) / len.chapters / 10) * 10;
  const paragraphs = Math.min(20, Math.max(4, Math.round(per / (PARA_WORDS[level] || 40))));
  const total = per * len.chapters;
  return { chapters: len.chapters, pages: len.pages, perChapter: per, paragraphs, perPart: paragraphs >= 10 ? 1 : paragraphs >= 7 ? 2 : 3,
    total, minutes: Math.max(2, Math.round(total / 90)) };
}

// 2.22.4: more genres (the user: "insan polisiye okumak isteyebilir") and up to 3 at once, sent as "Polisiye + Gizem"
export const GENRES = ['Günlük hayat', 'İş hayatı', 'Macera', 'Gizem', 'Polisiye', 'Gerilim', 'Korku', 'Fantastik', 'Bilim kurgu', 'Masal', 'Komik', 'Romantik', 'Dram', 'Tarihî', 'Sürpriz'];
export const MAX_GENRES = 3;
const GENRE_GUIDE = {
  'Polisiye': 'Bir suç ya da gizemli bir olay ve onu çözen biri (dedektif, polis, meraklı biri): ipuçları, şüpheliler, sonda mantıklı bir çözüm.',
  'Gerilim': 'Merak ve gerilim adım adım artsın: kısa sahneler, zamana karşı yarış, sonda rahatlama.',
  'Korku': 'Ürkütücü, tekinsiz bir atmosfer ve gizem; kan ve vahşet yok, korku sezdirmeyle kurulsun.',
  'Fantastik': 'Büyü, hayali yaratıklar ya da başka bir dünya; o dünyanın kuralları tutarlı olsun.',
  'Dram': 'Karakterlerin duyguları ve ilişkileri ön planda: gerçekçi bir sorun ve karakterin değişimi.',
  'Tarihî': 'Gerçek bir tarihî dönemde geçsin; dönemin havası ve ayrıntıları doğru ve inandırıcı olsun.',
  'İş hayatı': 'Hikâye bir iş yerinde geçsin: toplantılar, e-postalar, telefon görüşmeleri, müşteriler ve iş arkadaşlarıyla diyaloglar. İş hayatında gerçekten kullanılan, doğal ifadeler seç.',
  'Günlük hayat': 'Gündelik durumlar ve günlük konuşma dili.',
};
const LEVEL_GUIDE = {
  A1: 'çok kısa cümleler (en fazla 8 kelime), geniş zaman ve şimdiki zaman, en temel kelimeler',
  A2: 'kısa cümleler (en fazla 12 kelime), basit geçmiş zaman, günlük kelimeler',
  B1: 'orta uzunlukta cümleler, geçmiş ve gelecek zamanlar, bağlaçlar, günlük ve biraz soyut kelimeler',
  B2: 'doğal, akıcı cümleler, çeşitli zamanlar ve yan cümleler, deyimler az miktarda',
  C1: 'zengin ve doğal anlatım, karmaşık yapılar, deyimler ve ince anlam farkları',
};
// "Sürpriz" never lands on Korku (nobody should get a horror story without asking for it)
const SURPRISE = GENRES.filter(g => g !== 'Sürpriz' && g !== 'Korku');
export const pickGenre = g => (!g || g === 'Sürpriz') ? SURPRISE[Math.floor(Math.random() * SURPRISE.length)] : g;
/** "Tür: …" line for one genre or several ("Polisiye + Gizem"), with each genre's guide. */
function genreLine(genre) {
  const list = String(genre || '').split(/\s*\+\s*/).filter(Boolean);
  if (!list.length) return '';
  const guides = list.map(g => GENRE_GUIDE[g]).filter(Boolean);
  return `Tür: ${list.join(' + ')}${list.length > 1 ? ' (bu türleri tek bir hikâyede doğal biçimde birleştir)' : ''}${guides.length ? ' — ' + guides.join(' ') : ''}\n`;
}

export function storyPrompt(lang, { level = 'A2', length = 'medium', words = [], topic = '', genre = '', illustrated = false } = {}) {
  const L = LANGS[lang], size = storySize(length, level);
  const wordPart = words.length
    ? `Bu kelime ve ifadelerin HEPSİNİ hikâyede doğal biçimde kullan (çekimli biçimler olabilir):\n${words.join(', ')}\n`
    : 'Kelime listesi yok; seviyeye uygun, günlük hayatta işe yarayan kelimeler kullan.\n';
  return `${L.name} öğrenen biri için ${level} seviyesinde bir hikâye yaz. Hikâye ${L.name} olsun.
${genreLine(genre)}${topicLine(topic, genre)}${wordPart}
Uzunluk: TAM ${size.chapters} bölüm. Her bölüm TAM ${size.paragraphs} paragraf olsun, her paragrafta 3–4 cümle (bölüm başına yaklaşık ${size.perChapter} kelime, toplam yaklaşık ${size.total}). Paragrafları ve bölümleri kısa kesme; seviye kolaysa cümleler kısa olur ama paragraf sayısı aynı kalır.
Dil seviyesi: ${LEVEL_GUIDE[level] || LEVEL_GUIDE.B1}.
Hikâye sürükleyici olsun: belirgin karakterler, kısa diyaloglar, bir başı, ortası ve sonu, sonda küçük bir sürpriz.
Dil kusursuz olsun: anadili ${L.name} olan bir yazarın kullanacağı doğru ve doğal cümleler. Listedeki her kelimeyi yalnız gerçek anlamıyla kullan; anlamına uymayan bir yere zorla koyma.

Yanıtın YALNIZCA tek bir \`\`\`json kod bloğu olsun. Kod bloğunun dışına hiçbir şey yazma.

Biçim:
{"schema":"${L.storySchema}","language":"${lang}","title":"${L.name} başlık","level":"${level}","description":"Türkçe tek cümlelik özet",${illustrated ? '"characters":"English: how the main characters look",' : ''}
 "glossary":{"kelime":["Türkçe anlamı","tür"]},
 "chapters":[{"chapter":"Bölüm başlığı",${illustrated ? '"scene":"one English sentence describing a picture for this chapter",' : ''}"blocks":["paragraf 1","paragraf 2"]}]}

Kurallar:
- glossary: hikâyedeki önemli ve zor kelimelerin (yukarıdaki kelimelerin hepsi dahil) temel biçimi ve BU hikâyedeki anlamının Türkçe karşılığı; 20–40 kelime.${lang === 'de' ? ' İsimleri artikelle yaz (ör. "der Bahnhof").' : ''}
- blocks içinde yalnız hikâye metni olsun; başlık, numara veya çeviri koyma.${illustrated ? '\n- characters: ana karakterlerin görünüşü, tek İngilizce cümle (yaş, saç, kıyafet; ör. "Lena, a woman in her 30s with short red hair and a green jacket"). Resimlerde hep aynı görünsünler.\n- scene: her bölüm için o bölümün en önemli anını tarif eden tek bir İngilizce cümle (kim, nerede, ne yapıyor; yazı yok).' : ''}
- Alan adlarını değiştirme.`;
}

function topicLine(topic, genre) {
  return topic ? `Konu: ${topic}\n` : `Konu: ${genre ? 'türe uygun, ' : ''}özgün bir konuyu sen seç (klişe olmasın).\n`;
}

/** "Çok uzun", step 1: the plan (title, characters, what happens in each chapter). */
export function storyPlanPrompt(lang, { level = 'A2', length = 'xlong', words = [], topic = '', genre = '', illustrated = false } = {}) {
  const L = LANGS[lang], size = storySize(length, level);
  return `${L.name} öğrenen biri için ${level} seviyesinde UZUN bir hikâyenin PLANINI hazırla. Hikâyenin metnini yazma, yalnız planı yaz.
${genreLine(genre)}${topicLine(topic, genre)}${words.length ? `Hikâyede şu kelimeler geçecek: ${words.join(', ')}\n` : ''}
Plan TAM ${size.chapters} bölüm olsun. Hikâye uzun soluklu ve sürükleyici olsun: belirgin karakterler, gelişen bir olay örgüsü, ara gerilimler, beklenmedik gelişmeler ve tatmin edici bir son. Bölümler birbirini tekrar etmesin.

Yanıtın YALNIZCA tek bir \`\`\`json kod bloğu olsun.
Biçim:
{"title":"${L.name} başlık","description":"Türkçe tek cümlelik özet","characters":"English: names and look of the main characters (age, hair, clothes)",
 "chapters":[{"chapter":"${L.name} bölüm başlığı","summary":"English: 3-4 sentences: the main events of this chapter"${illustrated ? ',"scene":"English: one sentence describing a picture for this chapter"' : ''}}]}`;
}

/** "Çok uzun", step 2: chapters from..to (1-based) following the plan. */
export function storyPartPrompt(lang, { level = 'A2', length = 'xlong', genre = '' } = {}, plan, from, to, { words = [], previous = '' } = {}) {
  const L = LANGS[lang], size = storySize(length, level);
  const outline = plan.chapters.map((c, i) => `${i + 1}. ${c.chapter}: ${c.summary || ''}`).join('\n');
  return `${L.name} öğrenen biri için ${level} seviyesinde yazılan uzun bir hikâyenin ${from}–${to}. bölümlerini yaz. Metin ${L.name} olsun.
Başlık: ${plan.title}
Karakterler: ${plan.characters || '-'}
${genre ? `Tür: ${genre}\n` : ''}Bütün bölümlerin planı:
${outline}
${previous ? `\nÖnceki bölümün son paragrafı (oradan devam et, tekrar etme):\n${previous}\n` : '\nHikâye bu bölümle başlıyor.\n'}${words.length ? `\nBu bölümlerde şu kelimeleri doğal biçimde kullan: ${words.join(', ')}\n` : ''}
Yalnız ${from}–${to}. bölümleri yaz (${to - from + 1} bölüm) ve plana uy. Her bölüm TAM ${size.paragraphs} paragraf olsun, her paragrafta 3–4 cümle (bölüm başına yaklaşık ${size.perChapter} kelime). Paragrafları kısa kesme.${to >= size.chapters ? ' Son bölümde hikâyeyi güzel bir sonla bitir.' : ' Hikâyeyi bitirme; sonraki bölümler gelecek.'}
Dil seviyesi: ${LEVEL_GUIDE[level] || LEVEL_GUIDE.B1}.
Dil kusursuz olsun: anadili ${L.name} olan bir yazarın kullanacağı doğru ve doğal cümleler. Listedeki her kelimeyi yalnız gerçek anlamıyla kullan; anlamına uymayan bir yere zorla koyma.

Yanıtın YALNIZCA tek bir \`\`\`json kod bloğu olsun.
Biçim: {"chapters":[{"chapter":"bölüm başlığı","blocks":["paragraf 1","paragraf 2"]}],"glossary":{"kelime":["Türkçe anlamı","tür"]}}
- glossary: bu bölümlerdeki önemli ve zor kelimeler (yukarıdaki kelimeler dahil) ve bu metindeki anlamlarının Türkçe karşılığı, 8–15 kelime.${lang === 'de' ? ' İsimleri artikelle yaz (ör. "der Bahnhof").' : ''}
- blocks içinde yalnız hikâye metni olsun; başlık, numara veya çeviri koyma.`;
}

/** Comprehension questions for a finished book (multiple choice, in the target language, with a Turkish line). */
export function questionsPrompt(lang, book, n) {
  const L = LANGS[lang];
  const text = book.chapters.map((c, i) => `${i + 1}. ${c.title}\n${c.blocks.join('\n')}`).join('\n\n').slice(0, 40000);
  return `Aşağıdaki ${L.name} hikâye için ${n} anlama sorusu hazırla (okuma kitaplarındaki gibi). Okuyucu ${book.level || 'A2'} seviyesinde.
- Sorular ve seçenekler ${L.name}, kısa ve bu seviyeye uygun olsun; hikâyenin başından sonuna dağılsın (olaylar, kişiler, nedenler).
- Her soruda 4 seçenek olsun; yalnız biri doğru ve doğru cevap hikâyede açıkça geçsin. Yanlış seçenekler akla yatkın olsun.
- "tr": sorunun kısa Türkçe çevirisi. "answer": doğru seçeneğin sırası (0'dan başlar).

Yanıtın YALNIZCA tek bir \`\`\`json kod bloğu olsun.
Biçim: {"questions":[{"q":"soru","tr":"Türkçesi","options":["a","b","c","d"],"answer":0}]}

Hikâye: ${book.title}
${text}`;
}

/** Prompt for a real picture (free image service): fixed picture-book style + the characters + the scene. */
export function imagePrompt(scene, { characters = '' } = {}) {
  const clean = t => String(t || '').replace(/\s+/g, ' ').trim();
  return clean(`Cartoon illustration for a children's picture book, flat colours, soft pastel palette, simple shapes, warm light. ${clean(scene).slice(0, 300)} ${characters ? 'Characters: ' + clean(characters).slice(0, 220) : ''} No text, no letters.`);
}

/** Fallback illustration: the text AI draws a simple SVG picture for one chapter. */
export function scenePrompt(scene, { title = '' } = {}) {
  return `Draw a warm, colourful flat-style children's book illustration as SVG code.
Scene: ${scene}${title ? `\nStory: ${title}` : ''}

Rules:
- Reply with ONLY the SVG code, starting with <svg and ending with </svg>. No explanation, no code fence.
- viewBox="0 0 800 600", width="800", height="600". Fill the whole background (sky, room or landscape).
- Simple shapes only: rect, circle, ellipse, polygon, path, line, linearGradient. Friendly simple people if needed.
- No text, no letters, no <script>, no <image>, no external links or fonts. At most about 120 elements.`;
}
