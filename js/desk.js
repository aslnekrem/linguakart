// The same scene supplies the game and the detail on the card. Boxes are percentages of the artwork.
import { EXAMPLE_LEVELS, isNoun } from './model.js';
import { CARD_RULES_VERSION } from './prompts.js';
import { kitchen, beach, florist, room, bakery, camp, farm, school, shop } from './scene-cards.js';
function noun(name, plural, level, ipa, definition, usage, examples, other = []) {
  const [article, word] = name.includes(' ') ? name.split(' ') : [null, name];
  return { word, pos: article ? 'Nomen' : 'noun', grammar: { article, plural }, level, ipa, definition, usage, examples, other };
}

export const desk = [
  { id: 'lamp', box: [3, 4, 26, 42], crop: [16, 23, 45], tr: 'lamba',
    de: noun('die Lampe', 'Lampen', 'A1', 'ˈlampə', 'Ein Gegenstand, der Licht gibt.', 'die Lampe einschalten',
      ['Die Lampe ist gelb.', 'Ich brauche eine Lampe zum Lesen.', 'Neben dem Bett steht eine kleine Lampe.', 'Die Lampe geht aus, wenn ich den Stecker ziehe.', 'Mit dieser Lampe lässt sich die Helligkeit stufenlos einstellen.']),
    en: noun('lamp', 'lamps', 'A1', 'læmp', 'An object that gives light.', 'turn on the lamp',
      ['The lamp is yellow.', 'I need a lamp for reading.', 'There is a small lamp next to the bed.', 'The lamp goes out when I pull the plug.', 'This lamp lets you adjust the brightness continuously.']),
    translations: ['Lamba sarı.', 'Okumak için bir lambaya ihtiyacım var.', 'Yatağın yanında küçük bir lamba var.', 'Fişi çekince lamba sönüyor.', 'Bu lambanın parlaklığı kademesiz olarak ayarlanabiliyor.'] },
  { id: 'screen', box: [30, 8, 50, 39], crop: [54, 25, 50], tr: 'ekran',
    de: noun('der Bildschirm', 'Bildschirme', 'A2', 'ˈbɪltˌʃɪʁm', 'Eine Fläche, auf der man Bilder oder Text sieht.', 'auf den Bildschirm schauen',
      ['Der Bildschirm ist groß.', 'Mein Bildschirm ist zu hell.', 'Auf dem Bildschirm sehe ich Berge.', 'Kannst du deinen Bildschirm mit uns teilen?', 'Sobald die Verbindung abbricht, erscheint eine Meldung auf dem Bildschirm.']),
    en: noun('screen', 'screens', 'A2', 'skriːn', 'The surface of a device that shows pictures or text.', 'look at the screen',
      ['The screen is big.', 'My screen is too bright.', 'I can see mountains on the screen.', 'Can you share your screen with us?', 'As soon as the connection drops, a message appears on the screen.']),
    translations: ['Ekran büyük.', 'Ekranım çok parlak.', 'Ekranda dağlar görüyorum.', 'Ekranını bizimle paylaşabilir misin?', 'Bağlantı kesilir kesilmez ekranda bir mesaj beliriyor.'] },
  { id: 'binder', box: [81, 7, 17, 39], crop: [88, 26, 40], tr: 'klasör',
    de: noun('der Ordner', 'Ordner', 'A2', 'ˈɔʁdnɐ', 'Ein fester Einband, in dem man gelochte Blätter sammelt.', 'etwas in einem Ordner abheften',
      ['Der Ordner ist rot.', 'Ich brauche einen neuen Ordner.', 'Die Rechnungen sind im blauen Ordner.', 'Sie legt für jedes Projekt einen Ordner an.', 'Damit wir die Belege wiederfinden, heften wir sie nach Datum in einem Ordner ab.'], [['Ein Speicherort für Dateien.', 'bilgisayardaki klasör']]),
    en: noun('binder', 'binders', 'A2', 'ˈbaɪndə', 'A stiff cover with rings for holding sheets of paper.', 'file something in a binder',
      ['The binder is red.', 'I need a new binder.', 'The bills are in the blue binder.', 'She sets up a binder for each project.', 'We file the receipts by date in a binder so we can find them again.']),
    translations: ['Klasör kırmızı.', 'Yeni bir klasöre ihtiyacım var.', 'Faturalar mavi klasörde.', 'Her proje için bir klasör hazırlıyor.', 'Makbuzları tekrar bulabilmek için tarih sırasına göre bir klasöre takıyoruz.'] },
  { id: 'laptop', box: [2, 48, 38, 19], crop: [21, 57, 38], tr: 'dizüstü bilgisayar',
    de: noun('der Laptop', 'Laptops', 'A2', 'ˈlɛptɔp', 'Ein tragbarer Computer zum Aufklappen.', 'am Laptop arbeiten',
      ['Das ist mein Laptop.', 'Ich nehme den Laptop mit.', 'Mein Laptop ist viel leichter als deiner.', 'Ich arbeite oft im Zug am Laptop.', 'Bevor du den Laptop zur Reparatur bringst, solltest du deine Daten sichern.']),
    en: noun('laptop', 'laptops', 'A2', 'ˈlæptɒp', 'A portable computer with a screen that folds down.', 'work on a laptop',
      ['This is my laptop.', 'I am taking the laptop with me.', 'My laptop is much lighter than yours.', 'I often work on my laptop on the train.', 'You should back up your data before taking the laptop in for repair.']),
    translations: ['Bu benim dizüstü bilgisayarım.', 'Dizüstü bilgisayarı yanıma alıyorum.', 'Dizüstü bilgisayarım seninkinden çok daha hafif.', 'Trende sık sık dizüstü bilgisayarımda çalışırım.', 'Dizüstü bilgisayarı tamire götürmeden önce verilerini yedeklemelisin.'] },
  { id: 'keyboard', box: [41, 49, 39, 17], crop: [60, 57, 40], tr: 'klavye',
    de: noun('die Tastatur', 'Tastaturen', 'A2', 'tastaˈtuːɐ̯', 'Eine Reihe von Tasten zum Schreiben am Computer.', 'auf der Tastatur tippen',
      ['Die Tastatur ist weiß.', 'Wo ist meine Tastatur?', 'Ich tippe schnell auf dieser Tastatur.', 'Meine Tastatur funktioniert seit gestern nicht mehr.', 'Nachdem ich die Tastatur gereinigt hatte, ließen sich alle Tasten wieder drücken.']),
    en: noun('keyboard', 'keyboards', 'A2', 'ˈkiːbɔːd', 'A set of keys used for typing on a computer.', 'type on the keyboard',
      ['The keyboard is white.', 'Where is my keyboard?', 'I type fast on this keyboard.', 'My keyboard stopped working yesterday.', 'After I cleaned the keyboard, I could press all the keys again.']),
    translations: ['Klavye beyaz.', 'Klavyem nerede?', 'Bu klavyede hızlı yazıyorum.', 'Klavyem dünden beri çalışmıyor.', 'Klavyeyi temizledikten sonra bütün tuşlara tekrar basabildim.'] },
  { id: 'mouse', tag: [87, 57], box: [82, 49, 15, 17], crop: [88, 57, 17], tr: 'bilgisayar faresi',
    de: noun('die Maus', 'Mäuse', 'A1', 'maʊ̯s', 'Ein kleines Gerät, mit dem man den Zeiger auf dem Bildschirm bewegt.', 'mit der Maus klicken',
      ['Die Maus ist klein.', 'Die Katze sieht eine Maus.', 'Die Maus liegt neben der Tastatur.', 'Klicke mit der rechten Taste der Maus auf das Bild.', 'Obwohl die Batterien neu sind, reagiert die kabellose Maus kaum.'], [['Ein kleines Nagetier.', 'fare (hayvan)']]),
    en: noun('mouse', 'mice', 'A1', 'maʊs', 'A small device used to move the pointer on a screen.', 'click the mouse',
      ['The mouse is small.', 'The cat sees a mouse.', 'The mouse is next to the keyboard.', 'Click on the picture with the right mouse button.', 'Although the batteries are new, the wireless mouse barely responds.'], [['A small rodent.', 'fare (hayvan)']]),
    translations: ['Fare küçük.', 'Kedi bir fare görüyor.', 'Fare klavyenin yanında.', 'Farenin sağ tuşuyla resme tıkla.', 'Piller yeni olmasına rağmen kablosuz fare neredeyse hiç tepki vermiyor.'] },
  { id: 'cup', box: [2, 69, 23, 23], crop: [13, 80, 25], tr: 'fincan',
    de: noun('die Tasse', 'Tassen', 'A1', 'ˈtasə', 'Ein kleines Trinkgefäß, meist mit einem Henkel.', 'eine Tasse Kaffee',
      ['Die Tasse ist leer.', 'Ich trinke eine Tasse Tee.', 'Stell die Tasse bitte auf den Tisch.', 'Die Tasse, die du mir geschenkt hast, ist kaputt.', 'Obwohl die Tasse einen Sprung hat, möchte ich sie behalten.']),
    en: noun('cup', 'cups', 'A1', 'kʌp', 'A small container for drinking, usually with a handle.', 'a cup of coffee',
      ['The cup is empty.', 'I am drinking a cup of tea.', 'Please put the cup on the table.', 'The cup you gave me is broken.', 'Although the cup has a crack in it, I want to keep it.']),
    translations: ['Fincan boş.', 'Bir fincan çay içiyorum.', 'Lütfen fincanı masaya koy.', 'Bana hediye ettiğin fincan kırıldı.', 'Fincan çatlak olsa da onu saklamak istiyorum.'] },
  { id: 'phone', tag: [37, 75], box: [29, 69, 16, 23], crop: [37, 81, 23], tr: 'cep telefonu',
    de: noun('das Handy', 'Handys', 'A1', 'ˈhɛndi', 'Ein Telefon, das man unterwegs benutzen kann.', 'das Handy aufladen',
      ['Wo ist mein Handy?', 'Mein Handy klingelt.', 'Ich habe mein Handy zu Hause vergessen.', 'Während der Besprechung schalte ich mein Handy aus.', 'Falls du dein Handy verlierst, kannst du es aus der Ferne sperren.']),
    en: noun('smartphone', 'smartphones', 'A2', 'ˈsmɑːtfəʊn', 'A mobile phone that can run apps and access the internet.', 'charge a smartphone',
      ['Where is my smartphone?', 'My smartphone is ringing.', 'I left my smartphone at home.', 'I switch off my smartphone during the meeting.', 'If you lose your smartphone, you can lock it remotely.']),
    translations: ['Cep telefonum nerede?', 'Cep telefonum çalıyor.', 'Cep telefonumu evde unuttum.', 'Toplantı sırasında cep telefonumu kapatırım.', 'Cep telefonunu kaybedersen uzaktan kilitleyebilirsin.'] },
  { id: 'pen', tag: [57, 86], box: [47, 68, 22, 25], crop: [58, 80, 26], tr: 'kalem',
    de: noun('der Stift', 'Stifte', 'A1', 'ʃtɪft', 'Ein Gegenstand zum Schreiben oder Zeichnen.', 'mit einem Stift schreiben',
      ['Das ist ein Stift.', 'Kann ich deinen Stift haben?', 'Ich schreibe mit einem blauen Stift.', 'Leihst du mir kurz einen Stift, damit ich die Nummer aufschreiben kann?', 'Der Stift, mit dem ich den Vertrag unterschrieben habe, gehörte meinem Vater.']),
    en: noun('pen', 'pens', 'A1', 'pen', 'A tool that uses ink to write or draw.', 'write with a pen',
      ['This is a pen.', 'Can I have your pen?', 'I write with a blue pen.', 'Could you lend me a pen so I can write down the number?', 'The pen I used to sign the contract belonged to my father.']),
    translations: ['Bu bir kalem.', 'Kalemini alabilir miyim?', 'Mavi bir kalemle yazıyorum.', 'Numarayı yazabilmem için bana bir kalem ödünç verir misin?', 'Sözleşmeyi imzaladığım kalem babama aitti.'] },
  { id: 'notebook', tag: [83, 80], box: [71, 67, 27, 27], crop: [85, 80, 28], tr: 'not defteri',
    de: noun('das Notizbuch', 'Notizbücher', 'A2', 'noˈtiːtsˌbuːx', 'Ein kleines Buch mit leeren Seiten für Notizen.', 'etwas ins Notizbuch schreiben',
      ['Mein Notizbuch ist grün.', 'Ich kaufe ein Notizbuch.', 'Das Notizbuch liegt auf dem Tisch.', 'Ich schreibe neue Wörter in mein Notizbuch.', 'Beim Blättern in meinem alten Notizbuch stieß ich auf eine vergessene Idee.']),
    en: noun('notebook', 'notebooks', 'A2', 'ˈnəʊtbʊk', 'A small book with blank pages for notes.', 'write something in a notebook',
      ['My notebook is green.', 'I am buying a notebook.', 'The notebook is on the table.', 'I write new words in my notebook.', 'While flipping through my old notebook, I came across a forgotten idea.']),
    translations: ['Not defterim yeşil.', 'Bir not defteri alıyorum.', 'Not defteri masanın üzerinde.', 'Yeni kelimeleri not defterime yazıyorum.', 'Eski not defterimi karıştırırken unutulmuş bir fikre rastladım.'] },
];

export const labelOf = (item, lang) => [item[lang].grammar.article, item[lang].word].filter(Boolean).join(' ');
export const scenes = [
  { id: 'farm', title: 'Çiftlik', items: farm },
  { id: 'school', title: 'Sınıf', items: school },
  { id: 'shop', title: 'Atölye', items: shop },
  { id: 'florist', title: 'Çiçekçi', items: florist },
  { id: 'camp', title: 'Kamp', items: camp },
  { id: 'bakery', title: 'Fırın', items: bakery },
  { id: 'room', title: 'Oturma odası', items: room },
  { id: 'desk', title: 'Çalışma masası', items: desk },
  { id: 'kitchen', title: 'Mutfak', items: kitchen },
  { id: 'beach', title: 'Plaj', items: beach },
];

// Use the same artwork for the game, the scene selector and each card.
const vocabulary = { en: new Map(), de: new Map() };
for (const scene of scenes) {
  scene.image = './games/' + scene.id + '.jpg';
  for (const item of scene.items) {
    item.image = scene.image;
    for (const lang of ['en', 'de']) {
      vocabulary[lang].set(item[lang].word.toLowerCase(), item);
      vocabulary[lang].set(labelOf(item, lang).toLowerCase(), item);
    }
  }
}

export function deskItem(lang, word) {
  if (!['de', 'en'].includes(lang) || !word) return;
  return vocabulary[lang].get(word.trim().toLowerCase());
}

// Recognise common Turkish equivalents on the learner's own cards.
const alternatives = {
  barn: /ambar|samanlık|ahır/, horse: /(?:^|[^\p{L}])at(?!\p{L})/u,
  board: /(?:yazı tahtası|kara ?tahta|^tahta$)/, globe: /(?:yer ?küre|dünya küresi)/,
  case: /kalem kutusu|kalemlik/, saw: /testere/, wrench: /ingiliz anahtarı|ayarlı anahtar/,
  toolbox: /alet (çanta|kutu)/, brush: /fırça/,
  camera: /fotoğraf makine|kamera/, starfish: /deniz ?yıldızı/, ball: /(?:^|\s)top(?:$|[\s(,;])/,
  mouse: /bilgisayar fare|fare .*bilgisayar/, notebook: /defter/, phone: /telefon/,
  binder: /klasör|telli dosya/, laptop: /dizüstü|laptop/,
  bouquet: /buket/, twine: /sicim|kınnap/, painting: /tablo|yağlı boya resim/,
  sofa: /kanepe|sofa/, cushion: /kırlent|minder|yastık/, armchair: /koltuk|berjer/,
  table: /sehpa/, mixer: /mikser|mutfak robotu/, scale: /terazi|mutfak tartısı/,
  flour: /(?:^|[^\p{L}])un(?!\p{L})/u, lake: /(?:^|[^\p{L}])göl(?!\p{L})/u,
  tart: /tart\b/, boots: /yürüyüş (bot|ayakkabı)|dağ bot/,
};

// Never show a computer mouse for a card that only means the animal.
export function pictureFor(card) {
  const item = deskItem(card.lang, card.word);
  if (!item || !isNoun(card) || (card.grammar?.article && item.de.grammar.article !== card.grammar.article)) return;
  const meanings = card.meanings.map(m => (m.tr || '').toLocaleLowerCase('tr').trim());
  const matches = alternatives[item.id];
  if (meanings.some(tr => matches ? matches.test(tr) : tr.includes(item.tr))) return item;
}

export function readyCard(lang, asked, sourceSentence) {
  const item = deskItem(lang, asked);
  if (!item) return;
  const { word, pos, grammar, ipa, level, definition, usage, examples, other } = item[lang];
  return { word, asked, pos, grammar, ipa, level, frequency: 4, usage, gen: CARD_RULES_VERSION, sourceSentence,
    meanings: [[definition, item.tr], ...other].map(([t, tr]) => ({ [lang]: t, tr, frequency: 4 })),
    examples: examples.map((t, i) => ({ [lang]: t, tr: item.translations[i], level: EXAMPLE_LEVELS[i] })) };
}
