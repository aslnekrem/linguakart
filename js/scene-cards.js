// Every example keeps the two languages and their shared translation together.
function object(id, box, crop, tr, de, en, lines) {
  function card([name, plural, level, ipa, definition, usage], index) {
    const [article, word] = index === 0 ? name.split(' ') : [null, name];
    return { word, pos: article ? 'Nomen' : 'noun', grammar: { article, plural }, level, ipa, definition, usage,
      examples: lines.map(row => row[index]), other: [] };
  }
  return { id, box, crop, tr, de: card(de, 0), en: card(en, 1), translations: lines.map(row => row[2]) };
}

export const kitchen = [
  object('toaster', [3,8,32,28], [20,22,32], 'ekmek kızartma makinesi',
    ['der Toaster','Toaster','A2','ˈtoːstɐ','Ein Gerät zum Rösten von Brot.','Brot in den Toaster stecken'],
    ['toaster','toasters','A2','ˈtəʊstə','An appliance for toasting bread.','put bread in the toaster'], [
      ['Das ist ein Toaster.','This is a toaster.','Bu bir ekmek kızartma makinesi.'],
      ['Der Toaster ist heiß.','The toaster is hot.','Ekmek kızartma makinesi sıcak.'],
      ['Im Toaster sind zwei Scheiben Brot.','There are two slices of bread in the toaster.','Ekmek kızartma makinesinde iki dilim ekmek var.'],
      ['Unser Toaster hat gestern den Geist aufgegeben.','Our toaster stopped working yesterday.','Ekmek kızartma makinemiz dün bozuldu.'],
      ['Bei diesem Toaster lässt sich der Bräunungsgrad einstellen.','You can adjust how brown your toast gets with this toaster.','Bu makinede ekmeğin ne kadar kızaracağını ayarlayabilirsin.']]),
  object('kettle', [37,1,35,36], [54,19,36], 'su ısıtıcısı',
    ['der Wasserkocher','Wasserkocher','A2','ˈvasɐˌkɔxɐ','Ein elektrisches Gerät zum Kochen von Wasser.','den Wasserkocher einschalten'],
    ['kettle','kettles','A2','ˈketəl','A container used to boil water.','put the kettle on'], [
      ['Der Wasserkocher ist grün.','The kettle is green.','Su ısıtıcısı yeşil.'],
      ['Der Wasserkocher ist leer.','The kettle is empty.','Su ısıtıcısı boş.'],
      ['Ich fülle den Wasserkocher mit Wasser.','I fill the kettle with water.','Su ısıtıcısını suyla dolduruyorum.'],
      ['Schaltest du bitte den Wasserkocher ein?','Could you put the kettle on?','Su ısıtıcısını açar mısın?'],
      ['Sobald das Wasser kocht, schaltet sich der Wasserkocher automatisch ab.','The kettle switches off automatically as soon as the water boils.','Su kaynar kaynamaz su ısıtıcısı kendiliğinden kapanır.']]),
  object('bottle', [76,1,18,36], [84,19,35], 'şişe',
    ['die Flasche','Flaschen','A1','ˈflaʃə','Ein Gefäß mit einem engen Hals für Flüssigkeiten.','eine Flasche öffnen'],
    ['bottle','bottles','A1','ˈbɒtəl','A container with a narrow neck for liquids.','open a bottle'], [
      ['Die Flasche ist voll.','The bottle is full.','Şişe dolu.'],
      ['Ich kaufe eine Flasche Milch.','I buy a bottle of milk.','Bir şişe süt alıyorum.'],
      ['Die Flasche steht im Kühlschrank.','The bottle is in the fridge.','Şişe buzdolabında.'],
      ['Kannst du die Flasche für mich öffnen?','Can you open the bottle for me?','Şişeyi benim için açabilir misin?'],
      ['Wenn du die leere Flasche zurückbringst, bekommst du das Pfand zurück.','If you return the empty bottle, you get your deposit back.','Boş şişeyi iade edersen depozitonu geri alırsın.']]),
  object('plate', [1,38,39,29], [21,52,39], 'tabak',
    ['der Teller','Teller','A1','ˈtɛlɐ','Ein flaches Gefäß, von dem man isst.','den Teller abräumen'],
    ['plate','plates','A1','pleɪt','A flat dish used for serving food.','clear the plates'], [
      ['Der Teller ist blau.','The plate is blue.','Tabak mavi.'],
      ['Ich brauche zwei Teller.','I need two plates.','İki tabağa ihtiyacım var.'],
      ['Leg das Brot auf den Teller.','Put the bread on the plate.','Ekmeği tabağa koy.'],
      ['Nach dem Essen räume ich die Teller ab.','I clear the plates after the meal.','Yemekten sonra tabakları toplarım.'],
      ['Der Teller, den ich gestern fallen ließ, ist zum Glück heil geblieben.','Luckily, the plate I dropped yesterday did not break.','Dün elimden düşürdüğüm tabak neyse ki kırılmadı.']]),
  object('fork', [41,37,13,31], [47,52,19], 'çatal',
    ['die Gabel','Gabeln','A1','ˈɡaːbl̩','Ein Essgerät mit mehreren Zinken.','mit der Gabel essen'],
    ['fork','forks','A1','fɔːk','A utensil with several pointed prongs.','eat with a fork'], [
      ['Hier ist eine Gabel.','Here is a fork.','İşte bir çatal.'],
      ['Die Gabel liegt links.','The fork is on the left.','Çatal solda.'],
      ['Ich esse den Salat mit einer Gabel.','I eat the salad with a fork.','Salatayı çatalla yiyorum.'],
      ['Mit einer Gabel zerdrücke ich die Banane.','I mash the banana with a fork.','Muzu çatalla eziyorum.'],
      ['Prüfe mit einer Gabel, ob die Kartoffeln schon gar sind.','Use a fork to check whether the potatoes are cooked through.','Patateslerin iyice pişip pişmediğini bir çatalla kontrol et.']]),
  object('spoon', [55,37,14,31], [62,52,19], 'kaşık',
    ['der Löffel','Löffel','A1','ˈlœfl̩','Ein Essgerät mit einer kleinen Mulde.','mit einem Löffel umrühren'],
    ['spoon','spoons','A1','spuːn','A utensil with a small bowl and a handle.','stir with a spoon'], [
      ['Wo ist der Löffel?','Where is the spoon?','Kaşık nerede?'],
      ['Gib mir bitte einen Löffel.','Please give me a spoon.','Lütfen bana bir kaşık ver.'],
      ['Ich esse die Suppe mit einem Löffel.','I eat the soup with a spoon.','Çorbayı kaşıkla içiyorum.'],
      ['Sie rührt den Kaffee mit einem kleinen Löffel um.','She stirs her coffee with a small spoon.','Kahvesini küçük bir kaşıkla karıştırıyor.'],
      ['Die Soße ist fertig, sobald sie am Löffel haften bleibt.','The sauce is ready when it coats the spoon.','Sos kaşığa yapışmaya başladığında hazır demektir.']]),
  object('apple', [72,39,25,26], [85,52,25], 'elma',
    ['der Apfel','Äpfel','A1','ˈapfl̩','Eine runde Frucht, die an einem Baum wächst.','einen Apfel schälen'],
    ['apple','apples','A1','ˈæpəl','A round fruit with red, green or yellow skin.','peel an apple'], [
      ['Der Apfel ist rot.','The apple is red.','Elma kırmızı.'],
      ['Ich esse jeden Tag einen Apfel.','I eat an apple every day.','Her gün bir elma yerim.'],
      ['Diese Äpfel schmecken süß.','These apples taste sweet.','Bu elmaların tadı tatlı.'],
      ['Für den Kuchen schäle ich drei Äpfel.','I peel three apples for the cake.','Kek için üç elma soyuyorum.'],
      ['Obwohl der Apfel noch grün aussieht, ist er bereits reif.','Although the apple still looks green, it is already ripe.','Elma hâlâ yeşil görünse de çoktan olgunlaşmış.']]),
  object('bread', [1,68,38,28], [20,82,37], 'ekmek',
    ['das Brot','Brote','A1','bʁoːt','Ein Lebensmittel aus gebackenem Teig.','eine Scheibe Brot'],
    ['bread','—','A1','bred','Food made by baking dough.','a slice of bread'], [
      ['Das Brot ist frisch.','The bread is fresh.','Ekmek taze.'],
      ['Wir kaufen Brot beim Bäcker.','We buy bread at the bakery.','Fırından ekmek alıyoruz.'],
      ['Ich esse Brot mit Käse.','I eat bread with cheese.','Peynirle ekmek yiyorum.'],
      ['Seit einem Jahr backen wir unser Brot selbst.','We have been baking our own bread for a year.','Bir yıldır ekmeğimizi kendimiz yapıyoruz.'],
      ['Wenn du das Brot richtig lagerst, bleibt es länger frisch.','If you store the bread properly, it stays fresh longer.','Ekmeği doğru şekilde saklarsan daha uzun süre taze kalır.']]),
  object('cheese', [41,69,24,24], [54,80,25], 'peynir',
    ['der Käse','—','A1','ˈkɛːzə','Ein Lebensmittel aus Milch.','Käse reiben'],
    ['cheese','—','A1','tʃiːz','A food made from milk.','grate cheese'], [
      ['Ich mag Käse.','I like cheese.','Peyniri severim.'],
      ['Der Käse ist im Kühlschrank.','The cheese is in the fridge.','Peynir buzdolabında.'],
      ['Möchtest du ein Stück Käse?','Would you like a piece of cheese?','Bir parça peynir ister misin?'],
      ['Ich reibe etwas Käse über die Nudeln.','I grate some cheese over the pasta.','Makarnanın üzerine biraz peynir rendeliyorum.'],
      ['Je länger dieser Käse reift, desto kräftiger schmeckt er.','The longer this cheese matures, the stronger its flavour becomes.','Bu peynir olgunlaştıkça tadı keskinleşir.']]),
  object('carrot', [66,68,33,28], [82,81,33], 'havuç',
    ['die Karotte','Karotten','A1','kaˈʁɔtə','Ein meist orangefarbenes Wurzelgemüse.','Karotten schneiden'],
    ['carrot','carrots','A1','ˈkærət','A long root vegetable that is usually orange.','chop carrots'], [
      ['Die Karotte ist orange.','The carrot is orange.','Havuç turuncu.'],
      ['Ich wasche die Karotten.','I wash the carrots.','Havuçları yıkıyorum.'],
      ['Für die Suppe brauche ich eine Karotte.','I need a carrot for the soup.','Çorba için bir havuca ihtiyacım var.'],
      ['Schneide die Karotten in dünne Scheiben.','Cut the carrots into thin slices.','Havuçları ince dilimler halinde kes.'],
      ['Damit die Karotten knackig bleiben, dünste ich sie nur kurz.','I steam the carrots briefly so they stay crisp.','Havuçlar diri kalsın diye onları kısa süre buharda pişiriyorum.']]),
];

export const beach = [
  object('ball', [1,5,29,30], [16,20,30], 'top',
    ['der Ball','Bälle','A1','bal','Ein runder Gegenstand zum Spielen.','einen Ball werfen'],
    ['ball','balls','A1','bɔːl','A round object used in games.','throw a ball'], [
      ['Der Ball ist bunt.','The ball is colourful.','Top rengârenk.'],
      ['Wir spielen mit dem Ball.','We play with the ball.','Topla oynuyoruz.'],
      ['Wirf mir den Ball zu!','Throw me the ball!','Topu bana at!'],
      ['Der Wind hat unseren Ball ins Wasser geweht.','The wind blew our ball into the water.','Rüzgâr topumuzu suya uçurdu.'],
      ['Es gelang mir gerade noch, den Ball zu fangen, bevor er ins Meer fiel.','I just managed to catch the ball before it fell into the sea.','Topu denize düşmeden hemen önce yakalamayı başardım.']]),
  object('hat', [31,4,40,33], [51,21,41], 'şapka',
    ['der Hut','Hüte','A1','huːt','Eine Kopfbedeckung, oft mit einer Krempe.','einen Hut aufsetzen'],
    ['hat','hats','A1','hæt','Something worn on the head, often with a brim.','put on a hat'], [
      ['Das ist mein Hut.','This is my hat.','Bu benim şapkam.'],
      ['Ich trage einen Hut.','I am wearing a hat.','Başımda şapka var.'],
      ['Dein neuer Hut gefällt mir.','I like your new hat.','Yeni şapkanı beğendim.'],
      ['Der Hut schützt mein Gesicht vor der Sonne.','The hat protects my face from the sun.','Şapka yüzümü güneşten koruyor.'],
      ['Bei dem starken Wind musste ich meinen Hut mit beiden Händen festhalten.','The wind was so strong that I had to hold on to my hat with both hands.','Rüzgâr o kadar güçlüydü ki şapkamı iki elimle tutmak zorunda kaldım.']]),
  object('bucket', [73,7,26,27], [86,21,27], 'kova',
    ['der Eimer','Eimer','A2','ˈaɪ̯mɐ','Ein offener Behälter mit Henkel.','einen Eimer füllen'],
    ['bucket','buckets','A2','ˈbʌkɪt','An open container with a handle.','fill a bucket'], [
      ['Der Eimer ist rot.','The bucket is red.','Kova kırmızı.'],
      ['Ich hole einen Eimer Wasser.','I fetch a bucket of water.','Bir kova su getiriyorum.'],
      ['Die Kinder füllen den Eimer mit Sand.','The children fill the bucket with sand.','Çocuklar kovayı kumla dolduruyor.'],
      ['Trag den Eimer vorsichtig, damit nichts verschüttet wird.','Carry the bucket carefully so nothing spills.','Bir şey dökülmesin diye kovayı dikkatle taşı.'],
      ['Erst als ich den Eimer anhob, bemerkte ich das Loch im Boden.','Only when I lifted the bucket did I notice the hole in the bottom.','Kovanın dibindeki deliği ancak kovayı kaldırınca fark ettim.']]),
  object('towel', [1,36,29,26], [16,49,29], 'havlu',
    ['das Handtuch','Handtücher','A1','ˈhantˌtuːx','Ein Tuch zum Abtrocknen.','ein Handtuch aufhängen'],
    ['towel','towels','A1','ˈtaʊəl','A piece of cloth used for drying.','hang up a towel'], [
      ['Das Handtuch ist nass.','The towel is wet.','Havlu ıslak.'],
      ['Ich brauche ein sauberes Handtuch.','I need a clean towel.','Temiz bir havluya ihtiyacım var.'],
      ['Die Handtücher liegen im Schrank.','The towels are in the cupboard.','Havlular dolapta.'],
      ['Nach dem Schwimmen wickle ich mich in ein Handtuch.','After swimming, I wrap myself in a towel.','Yüzdükten sonra havluya sarılırım.'],
      ['Hätte ich das Handtuch draußen aufgehängt, wäre es längst trocken.','If I had hung the towel outside, it would be dry by now.','Havluyu dışarı asmış olsaydım şimdiye kadar çoktan kurumuş olurdu.']]),
  object('sunglasses', [31,39,27,15], [45,47,26], 'güneş gözlüğü',
    ['die Sonnenbrille','Sonnenbrillen','A2','ˈzɔnənˌbʁɪlə','Eine Brille mit dunklen Gläsern zum Schutz vor Sonnenlicht.','eine Sonnenbrille tragen'],
    ['sunglasses','—','A2','ˈsʌnɡlɑːsɪz','Glasses with dark lenses that protect your eyes from sunlight.','a pair of sunglasses'], [
      ['Wo ist meine Sonnenbrille?','Where are my sunglasses?','Güneş gözlüğüm nerede?'],
      ['Ich trage eine Sonnenbrille.','I am wearing sunglasses.','Güneş gözlüğü takıyorum.'],
      ['Diese Sonnenbrille steht dir gut.','These sunglasses look good on you.','Bu güneş gözlüğü sana yakışıyor.'],
      ['Ich habe meine Sonnenbrille im Auto liegen lassen.','I left my sunglasses in the car.','Güneş gözlüğümü arabada unuttum.'],
      ['Da mich die Sonne blendete, setzte ich meine Sonnenbrille auf.','As the sun was dazzling me, I put on my sunglasses.','Güneş gözümü aldığı için güneş gözlüğümü taktım.']]),
  object('shovel', [58,38,15,27], [64,49,29], 'kürek',
    ['die Schaufel','Schaufeln','A2','ˈʃaʊ̯fl̩','Ein Werkzeug zum Graben und Bewegen von Sand oder Erde.','mit einer Schaufel graben'],
    ['shovel','shovels','A2','ˈʃʌvəl','A tool with a broad blade for digging or moving material.','dig with a shovel'], [
      ['Die Schaufel ist gelb.','The shovel is yellow.','Kürek sarı.'],
      ['Gib mir bitte die Schaufel.','Please give me the shovel.','Lütfen küreği bana ver.'],
      ['Wir graben mit einer Schaufel im Sand.','We dig in the sand with a shovel.','Kumu kürekle kazıyoruz.'],
      ['Mit der kleinen Schaufel füllt sie den Eimer.','She fills the bucket with the little shovel.','Küçük kürekle kovayı dolduruyor.'],
      ['Die Schaufel, die wir im Sand vergraben hatten, war kaum noch zu finden.','The shovel we had buried in the sand was almost impossible to find.','Kuma gömdüğümüz küreği bulmak neredeyse imkânsızdı.']]),
  object('shell', [73,37,26,25], [86,50,27], 'deniz kabuğu',
    ['die Muschel','Muscheln','A2','ˈmʊʃl̩','Die harte Schale eines Meerestiers, die man am Strand findet.','Muscheln sammeln'],
    ['seashell','seashells','A2','ˈsiːʃel','The hard outer shell of a sea creature.','collect seashells'], [
      ['Die Muschel ist rosa.','The seashell is pink.','Deniz kabuğu pembe.'],
      ['Ich finde eine Muschel.','I find a seashell.','Bir deniz kabuğu buluyorum.'],
      ['Am Strand sammeln wir Muscheln.','We collect seashells on the beach.','Plajda deniz kabukları topluyoruz.'],
      ['Diese Muschel erinnert mich an unseren Urlaub.','This seashell reminds me of our holiday.','Bu deniz kabuğu bana tatilimizi hatırlatıyor.'],
      ['Als sich das Wasser zurückzog, kamen zahlreiche Muscheln zum Vorschein.','As the water receded, many seashells came into view.','Su çekilince çok sayıda deniz kabuğu ortaya çıktı.']]),
  object('sandals', [2,62,30,33], [17,78,32], 'parmak arası terlik',
    ['die Flipflops','—','A2','ˈflɪpflɔps','Offene Schuhe mit einem Steg zwischen den Zehen.','ein Paar Flipflops'],
    ['flip-flops','—','A2','ˈflɪp flɒps','Open sandals with a strap between the toes.','a pair of flip-flops'], [
      ['Meine Flipflops sind grün.','My flip-flops are green.','Parmak arası terliklerim yeşil.'],
      ['Ich trage gern Flipflops.','I like wearing flip-flops.','Parmak arası terlik giymeyi seviyorum.'],
      ['Die Flipflops liegen neben der Tür.','The flip-flops are by the door.','Parmak arası terlikler kapının yanında.'],
      ['Ich ziehe meine Flipflops aus, um barfuß zu laufen.','I take off my flip-flops to walk barefoot.','Çıplak ayakla yürümek için parmak arası terliklerimi çıkarıyorum.'],
      ['Für den steinigen Weg wären feste Schuhe besser geeignet als Flipflops.','Sturdy shoes would be more suitable than flip-flops for the rocky path.','Taşlı patikada sağlam ayakkabılar parmak arası terliklerden daha uygun olurdu.']]),
  object('starfish', [33,60,25,28], [49,74,30], 'denizyıldızı',
    ['der Seestern','Seesterne','A2','ˈzeːˌʃtɛʁn','Ein Meerestier mit sternförmig angeordneten Armen.','einen Seestern beobachten'],
    ['starfish','starfish','A2','ˈstɑːfɪʃ','A sea animal shaped like a star.','watch a starfish'], [
      ['Der Seestern ist rot.','The starfish is red.','Denizyıldızı kırmızı.'],
      ['Ich sehe einen Seestern.','I see a starfish.','Bir denizyıldızı görüyorum.'],
      ['Dieser Seestern hat fünf Arme.','This starfish has five arms.','Bu denizyıldızının beş kolu var.'],
      ['Beim Tauchen haben wir mehrere Seesterne gesehen.','We saw several starfish while diving.','Dalış sırasında birkaç denizyıldızı gördük.'],
      ['Wir beobachteten, wie sich der Seestern langsam über den Felsen bewegte.','We watched the starfish move slowly across the rock.','Denizyıldızının kayanın üzerinde yavaşça ilerleyişini izledik.']]),
  object('camera', [65,65,33,23], [82,76,33], 'fotoğraf makinesi',
    ['die Kamera','Kameras','A1','ˈkaməʁa','Ein Gerät zum Aufnehmen von Fotos oder Videos.','die Kamera einstellen'],
    ['camera','cameras','A1','ˈkæmərə','A device for taking photographs or recording video.','adjust the camera'], [
      ['Das ist meine Kamera.','This is my camera.','Bu benim fotoğraf makinem.'],
      ['Die Kamera ist neu.','The camera is new.','Fotoğraf makinesi yeni.'],
      ['Ich nehme die Kamera mit ans Meer.','I take my camera to the seaside.','Fotoğraf makinemi deniz kenarına götürüyorum.'],
      ['Mit dieser Kamera kann ich auch unter Wasser fotografieren.','I can take pictures underwater with this camera too.','Bu fotoğraf makinesiyle su altında da fotoğraf çekebiliyorum.'],
      ['Obwohl das Licht schwach war, machte die Kamera scharfe Bilder.','Although the light was dim, the camera took sharp pictures.','Işık zayıf olmasına rağmen fotoğraf makinesi net fotoğraflar çekti.']]),
];

// Offset labels for closely spaced objects so the names never obscure the adjacent target.
const positions = {
  carrot: { extensions: [[84, 65, 15, 3]] },
  fork: { tag: [46, 43] }, spoon: { tag: [62, 60] },
  towel: { tag: [16, 55] }, sunglasses: { tag: [48, 41] },
  shovel: { tag: [61, 58], extensions: [[71, 34, 6, 3], [52, 54, 6, 6], [58, 37, 15, 1]] },
  shell: { tag: [84, 46] },
  starfish: { extensions: [[58, 66, 6, 21]] },
};
for (const item of [...kitchen, ...beach]) Object.assign(item, positions[item.id]);
