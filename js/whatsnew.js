// "Yenilikler": the highlights shown once after an update (newest first). Plain, short Turkish; only what users notice.
// For a new release: add an entry here, raise VERSION in js/main.js and version.json, run node tools/build-sw.mjs.
export const NOTES = [
  { version: '2.43.0', title: 'Almancada 6.120 hazır kart', items: [
    '1.020 yeni Almanca kelimeyi internetsiz ekleyebilirsin. Her kartta A1’den B2’ye beş örnek ve Türkçe çevirileri var.'] },
  { version: '2.42.0', title: '1.000 yeni hazır kart', items: [
    '500 Almanca ve 500 İngilizce kelimeyi internetsiz ekleyebilirsin. Her kartta A1’den B2’ye beş örnek ve Türkçe çevirileri var.'] },
  { version: '2.41.0', title: 'Almancada 4.600 hazır kart', items: [
    '1.000 yeni Almanca kelimeyi internetsiz ekleyebilirsin. Her kartta A1’den B2’ye beş örnek ve Türkçe çevirileri var.'] },
  { version: '2.40.0', title: 'Almancada 3.600 hazır kart', items: [
    '500 yeni kelimeyi internetsiz ekleyebilirsin. Her kartta A1’den B2’ye beş örnek ve Türkçe çevirileri var.'] },
  { version: '2.39.0', title: 'Almancada 3.100 hazır kart', items: [
    '500 yeni kelimeyi internetsiz ekleyebilirsin. Her kartta A1’den B2’ye beş örnek ve Türkçe çevirileri var.'] },
  { version: '2.38.0', title: '1.000 yeni Almanca kart', items: [
    'Artık 2.600 Almanca kartı çevrimdışı ekleyebilirsin. Yeni kartlarda A1’den B2’ye beş örnek ve Türkçe çevirileri var.'] },
  { version: '2.37.0', title: 'Almancada 1.600 hazır kart', items: [
    'Alışveriş, yolculuk, meslekler ve doğa gibi konularda 500 yeni kartı internetsiz ekleyebilirsin.'] },
  { version: '2.36.0', title: '500 yeni Almanca kart', items: [
    'Artık “Bescheid sagen” ve “sich Zeit nehmen” gibi 50 günlük konuşma kalıbını da internetsiz ekleyebilirsin.'] },
  { version: '2.35.0', title: '500 yeni Almanca kart', items: [
    'Kelime eklerken, listende veya kitap okurken hazır kartları internetsiz de kullanabilirsin. Yalnızca seçtiklerin koleksiyonuna eklenir.'] },
  { version: '2.34.0', title: 'Resimli Oyun’da 100 kelime', items: [
    'Çiftlikte hayvanları, sınıfta okul eşyalarını, atölyede aletleri bul. Her dilde 10 sahne ve 100 hazır kart var.'] },
  { version: '2.33.0', title: 'Dört yeni resimli oyun', items: [
    'Çiçekçi, kamp, fırın ve oturma odasında 40 yeni kelime keşfet. Resimli kartları internetsiz de ekleyebilirsin.'] },
  { version: '2.32.0', title: 'Mutfak ve plaj', items: [
    'Resimli Oyun’da iki yeni sahne ve her dilde 20 yeni hazır kart var.',
    'Kelimeler artık resmin içinde. Quiz’de soru ayarlarını Kelime testi bölümünde bulabilirsin.'] },
  { version: '2.31.0', title: 'Resimli Oyun', items: [
    'Quiz’de çalışma masasındaki 10 nesneyi bul. Kelimeyi sürükle veya önce kelimeye, sonra nesneye dokun.',
    'Bu kelimelerin resimli kartları hazır. Eklerken yapay zekâya gerek yok.',
    'Kitapta kartı olan bir kelimeye basılı tuttuğunda cümlesi de kartında saklanır.'] },
  { version: '2.30.2', title: 'Yazılı Quiz cevapları', items: [
    'Bir harf değişince kelime de değişebilir. “house” yerine “horse” veya “schön” yerine “schon” artık yanlış sayılır. “schön” için “schoen” yazabilirsin.'] },
  { version: '2.30.1', title: 'Kelimelerini daha kolay bul', items: [
    'Bir filtre aradığın kelimeyi gizliyorsa eşleşen kartları tek dokunuşla görebilirsin.',
    'Aramada “Invoice” için “invoice”, “Straße” için “strasse” yazabilirsin.',
    '“Hepsini gör” artık yalnızca o sefer eklediğin kartları açıyor. Filtreler de küçük ekranlara sığıyor.'] },
  { version: '2.30.0', title: 'Süren işler artık kaybolmuyor', items: [
    'Hikâye yazdırırken, “Bugünün hikâyesi”nde, anlama sorularında ve kartlara kaydetmeden önce bakarken başka ekrana geçebilirsin. İş arkada sürer; alttaki çubukta görünür, ekrana dönünce de “Durdur” ile bekler.',
    'İş sen başka ekrandayken biterse uygulama seni bir yere götürmez. Alttaki çubukta “hazır” yazar; dokununca açılır, × ile kapatırsın.',
    'Çok kelime ekleyince sonuç kısa: son eklenen birkaç kart ve “hepsini gör”. Uygulamayı kapatıp açınca bu sonuç kendiliğinden gider.',
    'Ekle ekranında kutuda birden fazla kelime varken “Hepsini sil” ile kutuyu tek dokunuşta boşaltırsın. Kartların etkilenmez.',
    'Hikâye yazılırken dil değiştirilirse kitap yanlış dile kaydedilebiliyordu. Düzeldi.'] },
  { version: '2.29.0', title: 'Düğme sonucu kendisi söylüyor', items: [
    'Kaydet, Listeye ekle, Kopyala gibi düğmeler işi bitirince bir an yeşil olur ve ✓ gösterir; pencere ondan sonra kapanır. Okurken “Kartını yap” dediğin kelimenin kartı hazır olunca da “Kart hazır” yazar.',
    'Çalışıp Bugün’e dönünce günlük hedef halkası ve günün dairesi gözünün önünde dolar, sayı artarak gelir. Hedefe ulaştığın an daire ✓ olur.',
    'Almanca hikâyelerde konuşma tırnakları („…“) bazen hikâyenin “bozuk” sayılmasına yol açıyordu. Düzeldi.',
    'Okurken “aufgeben” gibi ayrılabilen bir fiilin kartı varsa, kitaptaki her “auf” ve “gab” o kart sanılıyordu. Artık yalnız gerçekten o fiil olduğunda işaretlenir (“Elif gab nicht auf.”).'] },
  { version: '2.28.1', title: 'Alttaki düğmeler yine tam görünüyor', items: [
    'Ana ekrandan açılan uygulamada alttaki sekmelerin (Bugün, Kelimeler, Ekle…) yalnız üst yarısı görünüyordu. Düzeldi.',
    'Düğmeler basınca tepki verir: hafifçe küçülür ve solar, ortadaki + daha belirgin. Satırlara ve menülere basınca açık renkli bir zemin belirir.'] },
  { version: '2.28.0', title: 'Daha renkli ve daha keyifli', items: [
    'Almanca isimler artikel rengiyle: der mavi, die kırmızı, das yeşil. Kartın sol kenarında ve Kelimeler listesinde ince bir renkli şerit var; artikeli akılda tutmaya yardım eder. İngilizcede şeridin rengi kelime türünü gösterir: isim mavi, fiil turuncu, sıfat mor, zarf yeşil.',
    'Kart çalışırken sıradaki kartların kenarı arkada görünür, deste gibi. Tur bitince kısa bir konfeti olur (telefonda “Hareketi azalt” açıksa olmaz).',
    'Hikâyeler’de kitaplar artık bir raf gibi: iki sütunda büyük kapaklar, okuma ilerlemesi kapağın altında ince bir çizgi.',
    'Bugün ekranında haftanın daireleri o gün ne kadar çalıştığına göre dolar; günlük hedefe ulaştığın gün tam dolu ve işaretli olur. Bugünkü hedef halkası da artık doğru doluyor.'] },
  { version: '2.27.0', title: 'Kitaptan kart yapmak da yarıda kalmıyor', items: [
    'Okurken “Kartını yap” dediğin kelimeler de Kelime ekle’deki gibi arka planda hazırlanır: okumaya devam edebilir, kitaptan çıkabilir, uygulamayı kapatabilirsin. Sayfanın altındaki küçük düğme durumu gösterir; dokununca ayrıntılar açılır, sonuç sen kapatana kadar kalır.',
    'Kart çalışırken tur sonunda “Zor kelimeler listesine kaydet”: bilmediğin kartlar tek dokunuşla bu listeye girer. Listeler’de oynat düğmesiyle yalnız onları çalışabilirsin.'] },
  { version: '2.26.0', title: 'Kelime ekleme artık yarıda kaybolmuyor', items: [
    'Kelime eklerken başka ekranlara geçebilirsin; kartlar arka planda hazırlanmaya devam eder. Sekmelerin üstündeki küçük çubuk ne kadarının bittiğini gösterir; dokununca ayrıntılar açılır.',
    'Her 5 kelime hazır olunca hemen kaydedilir. Bir sorun çıkarsa hazır olanlar gitmez, kalan kelimeler bekler; internet koparsa kendiliğinden yeniden denenir, uygulama kapanırsa açınca devam eder.',
    'Sonuç (kaç kart eklendi, hangileri olmadı) sen × ile kapatana kadar ekranda kalır. Bildirimler artık ekranın altında.',
    'Bir listede “Seç” ile kelimeleri işaretleyip başka bir listeye kopyalayabilir ya da taşıyabilirsin. ⋯ › “Yeni kelime ekle” birkaç kelimeyi birden alır (her satıra bir tane) ve klavyenin üstünde açılır.',
    'Listeler ekranında her listenin yanında yuvarlak oynat düğmesi: bütün listeyi karışık sırayla “Biliyorum / Bilmiyorum” diye çalışırsın.'] },
  { version: '2.25.0', title: 'Kaydırarak kart çalış', items: [
    'Kart çalışırken karta dokununca çevrilir. Biliyorsan sağa, bilmiyorsan sola kaydır (ya da alttaki düğmeler). Bilmediklerin turun sonunda yine gelir; “Geri al” son cevabı geri alır.',
    'Bu cevaplar da Quiz gibi tekrar takvimine yazılır. Bugün ekranında tekrar günü gelen kartlar için yeni “Kartlarla hızlı tekrar” düğmesi var; bir listede “Kart çalış” da aynı şekilde çalışır.',
    'Her kelimenin yanında üç küçük çubuk: ne kadar oturduğunu gösterir (Yeni, Öğreniliyor, İyi, Kalıcı). Bugün ekranında kaç kelimenin hangi durumda olduğunu görürsün; “Neye göre?” nasıl hesaplandığını anlatır.',
    'Kelimeler daha çok tekrar edilir: aralar artık 1, 2, 4, 7, 12, 20, 35, 60 gün… diye uzar. Bir kelimenin “Kalıcı” olması için 8 kez üst üste doğru bilmen gerekir.'] },
  { version: '2.24.0', title: 'Bugünkü çalışma', items: [
    'Bugün ekranında tek büyük düğme var; sırayı uygulama seçer: önce tekrar günü gelen kartlar, sonra yeni kartlar (önce bakarsın, sonra kısa bir Quiz), en son bugünün hikâyesi. Üstteki küçük adımlarda nerede olduğunu görürsün.',
    'Günde en çok günlük hedefin kadar yeni kart gelir (Ayarlar’da, başta 10). Hepsi bitince “Biraz daha çalış” ile devam edebilirsin.',
    'Haftanın 7 günü: çalıştığın günler dolu yuvarlak.',
    'Kartı çevirince kağıt gibi döner.',
    'Kelimeler ekranının sağında A–Z harf şeridi: bir harfe dokun ya da parmağını şeridin üstünde kaydır. Almanca Ä, Ö, Ü artık A, O, U altında.'] },
  { version: '2.23.0', title: 'Daha sade listeler, düzgün Quiz', items: [
    'Bir listede kelime eklemek ve çıkarmak sağ üstteki ⋯ menüsünde: “Kartlarımdan ekle” ile var olan kartlarını işaretleyip eklersin; “Yeni kelime ekle” ile yazarsın. Satırlardaki × işaretleri kalktı; “Kelimeleri çıkar veya sil” ile istediğin kelimeleri işaretleyip listeden çıkarır, başka listeye taşır ya da silersin.',
    'Listede yeni “Hikâye yaz” düğmesi: hikâye ekranı o liste seçili açılır, “Hikâye oluştur”a basman yeter.',
    'Quiz’deki büyük düğme artık seçtiğin soru sayısını gösterir. Bir listenin Quiz’i kendiliğinden listenin yaklaşık beşte biri kadar sorar (en az 5); sayıyı − ve + ile değiştirirsen o liste için hatırlanır.',
    'Hikâyede “Baştan oku” deyince okuma yüzdesi de sıfırdan başlar.',
    'Kelimeler’deki filtreler ekrana sığıyor: “Yeni” artık “Sorulmamış” (Quiz’de hiç sorulmamış kelimeler); açık filtreye tekrar dokununca bütün kelimeler görünür.'] },
  { version: '2.22.6', title: 'Alfabetik listeler', items: [
    'Listeler ve listelerin içindeki kelimeler hep alfabetik sırada.',
    'Son 3 günde eklediğin kelimelerin yanında küçük bir nokta var; böylece yeni kelimeyi listede hemen bulursun.'] },
  { version: '2.22.5', title: 'Listeden kelime ekle', items: [
    'Bir listenin içindeyken aklına gelen kelimeyi oradaki kutuya yazıp “Ekle”ye basman yeter. Kartı varsa hemen listeye girer; yoksa kartı hazırlanır ve yine bu listeye eklenir.'] },
  { version: '2.22.4', title: 'Daha anlaşılır hikâye oluşturma', items: [
    'Kelimeler üç yoldan gelir: “Kartlarımdan” (son eklediklerin, tüm kartların, tekrar zamanı gelenler ya da bir listen), “Kendim yazayım” (istediğin kelimeleri yazarsın) ya da “Kelimesiz”.',
    'Hikâyede kaç kelime geçeceğini − ve + ile seçersin. “Başka kelimeler” düğmesi artık yerinde durur.',
    'Yeni türler: Polisiye, Gerilim, Korku, Fantastik, Dram, Tarihî. En fazla üç türü birleştirebilirsin (ör. Polisiye + Gizem).',
    'iPhone’da klavye kapandıktan sonra alttaki sekme çubuğunun ekranın ortasında kalması düzeltildi.'] },
  { version: '2.22.3', title: 'Daha doğru çeviriler', items: [
    'Yeni kartların Türkçe çevirileri hazırlandıktan sonra bir kez daha denetlenir ve yanlışlar düzeltilir. Bu denetim ücretsiz Gemini’nin günlük kart hakkından yemez.',
    'Almanca isimler hep tek artikelle gelir (der See); aile kelimelerine başka fiillerin kelimeleri karışmaz; doğru örnek cümleler yanlışlıkla silinmez.',
    'Ücretsiz Gemini’nin dakikalık veya günlük sınırı dolunca yanlışlıkla “kredi yok” yazıyor ve kartları yarıda bırakıyordu. Artık bekler ya da hızlı modelle devam eder.',
    'Yapay zekâ yoğunken kartlar daha uzun beklenir; acele edip daha zayıf modele geçilmez. Eski kartların arka planda yenilenir.'] },
  { version: '2.22.2', title: 'Daha dikkatli kartlar', items: [
    'Yapay zekâ kartı göndermeden önce kendini denetler; uygulama da kaydetmeden önce kontrol eder: kelimeyi içermeyen örnekler, başka kelimeye ait kalıplar ve tekrar eden anlamlar çıkarılır.',
    'Anlam sayısını doldurmak için anlam uydurulmaz; cümleler zorlama biçimlerle kurulmaz. Eski kartların arka planda yenilenir.'] },
  { version: '2.22.1', title: 'Daha doğru fiil kartları', items: [
    'Önekli fiiller artık karışmaz: “brühen” kartında “aufbrühen” örneği olmaz (stehen / aufstehen, kaufen / einkaufen gibi). Eski kartların arka planda bu kurala göre yenilenir.'] },
  { version: '2.22.0', title: 'Okurken daha kolay', items: [
    'Okurken işaretlediğin kelimelerin kartlarını tek düğmeyle yaptırırsın (okuyucu menüsü › Kartlarını yap). Okurken yaptığın kartlar kendiliğinden kitabın listesine girer.',
    'Okuyucuda bir kelimenin kartı varsa çekimli hâli de tanınır (örneğin “gebrühtem”); sayfaya geri dönünce artık “Kartını yap” demez.',
    'Geri ve kapat düğmeleri her zaman geldiğin ekrana döner (örneğin Bugün’den açtığın kitap Bugün’e).',
    'Örnek cümleler hep A1’den başlar; kelime kartında geri ve ⋯ düğmeleri kartın içinde.',
    'Bekleyen kelimeler Bugün yerine Ekle ekranında görünür. Yeni uygulama simgesi.',
    'Ekranda yanlışlıkla görünen “null” yazısı düzeltildi.'] },
  { version: '2.21.2', title: 'Daha sade Profil', items: [
    'Profil ekranındaki az kullanılan seçenekler kalktı (eski uygulamadan aktarma, güncelleme denetimi, depolama bilgisi).'] },
  { version: '2.21.1', title: 'Android düzeltmesi', items: [
    'Android’de ‹ geri düğmesi artık her zaman aynı sekmenin önceki ekranına döner.'] },
  { version: '2.21.0', title: 'Daha hızlı, daha iyi kartlar', items: [
    'Her sekme son açtığın ekranı hatırlar (Instagram gibi). Açık sekmeye bir daha dokununca sekmenin başına dönersin.',
    'Kartlar daha hızlı hazırlanır: istekler küçük parçalarla ve aynı anda gider. Hazırlanırken hangi modelin çalıştığı ve geçen süre görünür.',
    'Kart kalitesi: deyimlerin bütün anlamları, daha doğal örnek cümleler ve doğal Türkçe çeviriler. Eski kartların arka planda yeniden hazırlanır.',
    'Örnek cümlelerin yanında yine seviyesi yazar (A1, B1 …).',
    'Claude bağlıysa: kartları hangi modelin hazırlayacağını seçebilir, eski kartların arka planda yenilenmesini açabilirsin (maliyeti yazar).'] },
  { version: '2.20.0', title: 'Uzun listeler', items: [
    'Bir seferde 500 kelimeye kadar ekleyebilirsin; “Listeye de ekle” ile hepsi doğrudan bir listeye girer. Günlük sınır dolarsa kalanlar ertesi gün aynı listeye eklenir.',
    'Hikâye oluştururken kelimeleri uygulama akıllıca seçer (önce tekrar zamanı gelenler); “Başka kelimeler” ya da “Listeden seç” ile kendin de seçebilirsin.',
    'Dönüşlü fiiller artık “sich” ile gelir (sich verspäten). Örnek cümleler kelimeyi farklı biçimlerde gösterir; kartta kelime ailesi de var.',
    'Bir anlam için iki yaygın Türkçe karşılık gelebilir (yarıda kesmek, sonlandırmak).'] },
  { version: '2.19.0', title: 'Yeni kelime kartları', items: [
    'Kartlar yeni düzende: ön yüzde biçimler, kullanım, sık kalıplar, örnekler ve not; arka yüzde Türkçe anlamlar, çeviriler, eş ve zıt anlamlılar. Her şey açık, ayrıca dokunman gerekmez.',
    'Ayarlar › Kart görünümü: istediğin bölümleri aç veya kapat, yazı boyutunu seç.',
    'Eski kartların arka planda yavaş yavaş yeni düzene göre yenilenir; tekrar geçmişin ve listelerin korunur.',
    'Okurken kart yaptırınca geçen süre görünür; bitince haber verilir.',
    'Testte günü gelmemiş bir kartı doğru bilmek tekrar tarihini artık ileri atmaz. Kısa test önce günü gelen kartları sorar.',
    'Cümle çevirisi hızlı modelle yapılıyor; güçlü modelin günlük hakkı kartlarına kalıyor.'] },
  { version: '2.18.0', title: 'Kartlarla başla', items: [
    'İlk açılışta bir kart deneyebilir, İngilizce ve Almanca hazır hikâyeleri hemen okuyabilirsin.',
    'Baktığın ve testte cevapladığın kartlar günlük hedefine birer kez sayılır.',
    'Kartlarda bir örnek önde. Diğer anlamları açabilir, kısa teste tek dokunuşla başlayabilirsin.',
    'Eksik kalan kelimeleri yeniden deneyebilirsin. Hikâyeden beklemeye aldığın kelimenin cümlesi de saklanır.'] },
  { version: '2.17.0', title: 'Kendiliğinden', items: [
    'Güncellemeler artık soru sormadan, sen fark etmeden yükleniyor; sonra bu ekran neyin değiştiğini gösteriyor.',
    'Eski kartların da arka planda yavaş yavaş yeni kurallarla yenileniyor (birden çok anlam, her anlama örnek). Tekrar geçmişin ve listelerin korunur; elle düzenlediğin kartlara dokunulmaz.',
    'Uzun hikâyeleri hafif model yazıyor; güçlü modelin günlük ücretsiz hakkı kartlarına kalıyor.'] },
  { version: '2.16.0', title: 'Daha iyi kartlar', items: [
    'Kartları artık Gemini’nin daha güçlü modeli hazırlıyor; yoğunsa biraz bekleyip yeniden dener.',
    'Birden çok anlamı olan kelimelerde farklı anlamlar ve her anlam için örnek cümle gelir.',
    'Hikâyeden eklediğin kelimenin kartında, hikâyedeki anlamı da bulunur.',
    'Kopyala-yapıştır yolu kaldırıldı: yapay zekâ bir kez bağlanır, gerisi kendiliğinden.'] },
  { version: '2.15.0', title: 'Güncelleme senin elinde', items: [
    'Yeni sürüm artık kendiliğinden uygulanmaz: hazır olunca “Güncelle”ye basarsın ya da “Sonra” dersin.',
    'iPhone’da yana kaydırınca ekranlar arasında ileri geri gidilmez; geri dönmek için ‹ düğmesini kullan.'] },
  { version: '2.14.0', title: 'iPhone düzeltmeleri', items: [
    'Ekran artık kendiliğinden büyümüyor (çift dokunma, iki parmak).',
    'Basılı tutunca Safari menüsü açılmıyor.',
    'Güncelleme bandı uygulama açılırken de görünüyor.'] },
  { version: '2.13.0', title: 'Daha kolay kurulum', items: [
    'Ücretsiz anahtar rehberi artık ayrı ekranda ve daha kısa.',
    'Anahtarı kutuya yapıştırınca kendiliğinden bağlanır.',
    'iPhone’da ana ekrana ekleme adımları yeni Safari’ye göre düzeltildi.'] },
  { version: '2.12.0', title: 'Güncellemeler', items: [
    'Yeni sürüm çıkınca uygulama haber verir: inerken yüzde gösterir, bitince “Yenile” der.',
    'Güncellemeden sonra yenilikler bu ekranda görünür.'] },
  { version: '2.11.0', title: 'Kolay başlangıç', items: [
    'İlk açılışta adım adım karşılama: ad, dil, telefona ekleme, ücretsiz yapay zekâ anahtarı.',
    'Ücretsiz anahtar için resimli rehber (Profil › Yapay zekâ bağlantısı).',
    'Profil › Uygulamayı paylaş: linki WhatsApp’tan gönder.'] },
  { version: '2.9.0', title: 'Her gün', items: [
    'Bugünün hikâyesi: tekrar kelimelerinle tek dokunuşla kısa bir hikâye.',
    'Hikâyenin sonunda anlama soruları.',
    'Yanlış bildiğin kart artık en başa dönmez.'] },
];
