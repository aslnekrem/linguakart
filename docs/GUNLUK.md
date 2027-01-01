# Ortak değişiklik günlüğü (Claude + Codex)

En yeni kayıt en üstte. Her iş bitince bir kayıt ekle. Kısa tut: kim, ne, neden, testler, açık kalan.
Biçim:

```
## YYYY-AA-GG · Claude|Codex · sürüm (veya "sürüm yok")
- Ne değişti (dosyalar / akışlar), neden (kullanıcının isteği)
- Testler: … geçti / … başarısız / … çalıştırılmadı (telefonda denendi mi?)
- Açık kalan / dikkat
```

---

## 2027-01-01 · Codex ve Claude · 2.43.0
- Kullanıcının istediği 1.000 ek Almanca kart, Almanca 08’in yereldeki ilk 20 kartıyla birleştirildi. Bu sürüm 1.020 yeni isim ve A1–B2 seviyelerinde 5.100 özgün Türkçe çevirili örnek getiriyor. Almanca paketlerde 6.020, resimli kartlarla 6.120 hazır kart var. 10.000 arşiv kartı hedefine 3.980 kaldı.
- Çekim ve telaffuz kontrolünde yerel sözlük verisi kullanıldı. Claude Pro Opus 5.5 High kayıtlı gruplarda 1.055.699 çıktı tokenı bildirdi. Pro kotası dolunca Codex kalan kartları yazdı. İki dilde örnek tekrarı, başlık çakışmaları ve dil örnekleri denetlendi.
- 97/97 birim testi ve 39 dosyada 1.021/1.021 tarayıcı kontrolü geçti. Yedekleme testi ilk turda Python erişiminden durdu. Liste testinin hazır arşive giren sözcükleri ve görünen artikeli güncellendi. İki test yeniden 71/71 geçti. Anahtar ve kişisel bilgi taramaları temiz. Gerçek iPhone’da denenmedi.

## 2027-01-01 · Codex · Almanca 08 başlangıcı (yerel)
- Kullanıcının isteğiyle Almanca arşiv hedefi 10.000 karta çıktı. Almanca 08a’ya 20 yeni isim ve A1–B2 seviyelerinde 100 özgün Türkçe çevirili örnek eklendi.
- Arşiv paketlerinde 5.020 Almanca kart var. İlk 1.000 kartlık yayın için 980, 10.000 hedefine 4.980 kart kaldı.
- Birim testleri 95/95 ve seçili çevrimdışı tarayıcı testi 27/27 geçti. İlk tarayıcı denemesinde Chrome açılamadı. Test profiliyle yeniden çalıştırıldı. Tam tarayıcı seti çalıştırılmadı. Gerçek iPhone’da denenmedi. Yayın yapılmadı.

## 2026-12-31 · Codex ve Claude · 2.42.0 yayını
- Almanca 07 ve İngilizce 01 ile 500’er kart ve toplam 5.000 Türkçe çevirili örnek eklendi.
  5.000 yeni Almanca kart hedefi tamamlandı. Resimli kartlarla birlikte toplam 5.100 Almanca ve 600 İngilizce hazır kart var.
- Claude Pro Opus 5.5 High ve Codex taslakları gözden geçirildi. İngilizce paketteki 1.375 Tatoeba örneğinin kaynakları
  ve CMU telaffuz lisansı [İngilizce kaynaklar](INGILIZCE_KAYNAKLARI.md) belgesinde kayıtlı.
- Birim testleri 94/94, tarayıcı kontrolleri 1.020/1.020 geçti. İki dilde çevrimdışı kart ekleme doğrulandı.
  Anahtar ve kişisel bilgi taramaları temiz. Gerçek iPhone’da denenmedi.

## 2026-12-31 · Codex ve Claude · 2.41.0 yayını
- Almanca 06 tamamlandı. 1.000 isim ve A1–B2 seviyelerinde 5.000 Türkçe çevirili örnek eklendi.
  İki 500’lük dosyada tutuluyor. Toplam 4.600 Almanca ve 100 İngilizce hazır kart var.
- Birim testleri 92/92, tarayıcı 1.017/1.017 geçti. İki yeni dosyanın çevrimdışı kullanımı doğrulandı.
  Gerçek iPhone’da denenmedi. 5.000 yeni Almanca kart hedefine 500 kaldı.

## 2026-12-30 · Codex ve Claude · Almanca 06 hazırlığı
- Kullanıcının istediği büyük yayın için 1.000 yeni başlık seçildi. Claude Pro kotası dolmadan 250,
  Codex ile 25 kart hazırlandı. 275 kart tekrar ve içe aktarma denetiminden geçti. Taslaklar geçici
  dizinde, kalan 725 kart hazırlanacak. Uygulama dosyası değişmedi.
- 2.40.0 GitHub Pages yayın sırasında. Son kontrolde canlı 2.39.0. Almanca 06 için yayın yapılmadı.

## 2026-12-30 · Codex ve Claude · 2.40.0 yayını
- Almanca 05’in son 500 kelimesi ve 2.500 çevirili örneği eklendi. Toplam 3.600 çevrimdışı kart var.
  Claude Pro Opus 5.5 High taslakları hazırladı. Codex biçimleri, çevirileri ve seviyeleri seçerek denetledi.
- 90/90 birim testi ve 1.016/1.016 tarayıcı kontrolü geçti. Gerçek iPhone’da denenmedi.
  Sıradaki paket Almanca 06.

## 2026-12-21 · Codex ve Claude · 2.39.0 yayını
- Kullanıcının kararıyla Almanca 05’in hazır 500 ismi ve 2.500 çevirili örneği ayrı yayımlandı. Resimli
  kartlarla toplam 3.100. Diğer 500 kelime sonraya kaldı. Otomatik devam planlanmadı.
- Mantık 89/89 geçti. Tam tarayıcı koşusunda 1.012 kontrol geçti, t02 ve t12’de kartın arka yüzüyle
  ilgili 4 kontrol başarısız oldu. Testlerde sabit süre yerine çevirme sonucunu bekleyince iki dosyada
  80/80 geçti. Diğer 37 dosya ilk koşuda geçti. Gerçek telefonda denenmedi.

## 2026-12-21 · Codex ve Claude · Almanca 05 ilk yarı, yerel
- 500 isim ve 2.500 çevirili örnek arşive bağlandı. Seçici dil incelemesi yapıldı. Claude Pro kotası
  nedeniyle son 25 ismi Codex hazırladı. İki dilde tekrar denetimi eklendi.
- 89/89 birim testi geçti. Tarayıcı ve telefon denenmedi. 1.000 kartlık paket tamamlanmadı, yayın yok.

## 2026-12-21 · Codex ve Claude · 2.38.0 yayını
- Yereldeki 120 isme 880 isim eklendi. Almanca 04 tek yayında 1.000 kart, beş seviyede 5.000 çevirili
  örnek getiriyor. Toplam 2.600. Claude Opus 5.5 High metin taslaklarını üretti. Codex sözcükleri seçti,
  biçimleri, anlamları ve örnekleri düzenledi. Otomatik denetim ve seçici dil kontrolü yapıldı.
- Mantık 87/87 geçti. Tam tarayıcı koşusunda 1.014 geçti, t24’teki bir kontrol başarısız oldu.
  Bahnsteig arşive girdiğinden bağlantı gerekmiyordu. İlk alternatif test listesinde vardı, üç kontrol
  başarısız oldu. Arşivde ve koleksiyonda olmayan kelime seçilince t24 yeniden 59/59 geçti.
  Diğer 38 dosya ilk koşuda geçti. Gerçek telefonda denenmedi. Sırada Almanca 05.

## 2026-12-21 · Codex ve Claude · Almanca 04 ikinci grup, yerel
- Codex 50, Claude Opus 5.5 High 50 isim ekledi. Resmî işlemler, iş, alışveriş, sağlık, ulaşım ve ev işleri
  için beş seviyede 500 özgün çevirili örnek yazıldı. Kısa çapraz inceleme yapıldı. Çok anlamlı tanımlar
  eşleştirildi, benzer kalıplar çeşitlendirildi ve genel hukuk ifadeleri somut durumlarla değiştirildi.
- Yeni grupta iki dilde de 500 farklı cümle var. Mantık 86/86 ve seçili t39 çevrimdışı tarayıcı 21/21 geçti.
  Tam tarayıcı seti ve gerçek telefon denenmedi. 04 paketi 120/1.000, yerelde toplam 1.720. Yayın yok.

## 2026-12-21 · Codex ve Claude · Almanca 04 başlangıcı, yerel
- Codex ve Claude Opus 5.5 High onar isim için 100 özgün çevirili örnek hazırladı. Kaikki taslaklarındaki
  çekimler ve telaffuzlar kontrol edildi. Hazır cümleler aktarılmadı. Karşılıklı inceleme ve düzeltme yapıldı.
- tools/de-review.mjs tekrarları ve seviye şüphelerini ayırıyor. İki benzer A1 örneği çeşitlendirildi.
  Son durumda tam örnek metni yaklaşık 3.352, kısa kontrol 437 token (o200k_base). Yalnız inceleme girdisi.
- Mantık 86/86, seçili t39 çevrimdışı arşiv 21/21 geçti. Son dil düzeltmelerinden sonra mantık tekrar geçti.
  Tam tarayıcı seti ve gerçek telefon denenmedi. 20 kart yerelde eklendi. Henüz sürüm veya yayın yok.

## 2026-12-21 · Codex · Almanca isim taslağı denemesi, sürüm yok
- tools/de-draft.mjs yerel Kaikki ve Tatoeba verilerinden inceleme dosyası hazırlıyor. 20 yeni isim ve
  10 kontrol için son koşu 10,85 sn sürdü (indirme, açma ve inceleme hariç). 88 örnek adayı bulundu.
  Her yeni isim için bir anlam ve bir örnek yerel olarak seçildi. Hatalı çeviriler var, otomatik yayın yok.
- 20 taslağın sıkıştırılmış JSON metni yaklaşık 7.609, kısa inceleme metni 2.620 token (o200k_base).
  Bu yalnız giriş metni karşılaştırmasıdır. Toplam model maliyeti veya eski yöntemle fark ölçülmedi.
- 83/83 birim testi geçti. sw.js değişmedi. Uygulama değişmediği için tarayıcı ve telefon denenmedi.

## 2026-12-21 · Codex ve Claude · 2.37.0 yayını
- 04.15 görevinde yerel çalışma alanına erişilemedi. Almanca 03 bu oturumda tamamlandı. Codex 250 isim,
  Claude Opus 5.5 High 150 fiil, 75 sıfat ve 25 zarf hazırladı. Kısa çapraz incelemeden sonra 500 kart
  ve 2.500 çevirili örnek eklendi. Resimlilerle 1.600 kart var. Bazı örnekler ortak cümle kalıpları kullanıyor.
- Testin tanımadığı geçerli çekimler denetlenip teste eklendi. Mantık 81/81, tarayıcı 1.014/1.014 geçti.
  Altı dosyanın önbelleği ve bağlantısız kart ekleme sınandı. Gerçek telefonda denenmedi. Sırada Almanca 04.

## 2026-12-21 · Codex · Almanca 03 hazırlığı, sürüm yok
- Model ve kısa inceleme tercihleri devir teslim belgesine işlendi. Claude Pro beş saatlik sınıra ulaştı.
  Kullanıcı Berlin saatiyle 04.15’te bu bilgisayarda devam edilmesini istedi. Tek seferlik görev kuruldu.
- Yerel geçici çalışma alanında 250 isim taslağı ve Claude için 250 başlık saklandı. 500 başlığın
  benzersizliği ve arşivle çakışmadığı doğrulandı. Tam kartlar ve kısa çapraz kontrol henüz bitmedi.
- Mantık 80/80 geçti. Yalnız belgeler değişti, tarayıcı ve telefon testleri çalıştırılmadı. Yayın yapılmadı.

## 2026-12-21 · Codex ve Claude · 2.36.0 yayını
- Almanca 02 için Codex 200 isim ve 50 kalıp, Claude Opus 5.5 Extra High 150 fiil, 75 sıfat ve 25 zarf
  hazırladı. Karşılıklı dil kontrolünden sonra 500 kart ve 2.500 çevirili örnek eklendi. Resimlilerle 1.100 kart hazır.
- Eşdeğer yazımların iki kart oluşturması, eksik sayılması ve listeye eklenince kutuda kalması önlendi.
  Kitapta “sein Haus”, “das Wissen”, “mein Zuhause” ve “bitte” gibi kullanımlar için anlam kontrolü eklendi.
  Bağlantı testinde artık yerel olan Fahrplan yerine Fahrziel kullanıldı.
- Mantık 80/80, iPhone görünümünde tam tarayıcı seti 1.013/1.013 (39 dosya), Android görünümünde
  bağlantısız arşiv testi 19/19 geçti. Gemini yanıtları taklit edildi. Gerçek telefonda denenmedi.
- Sırada Almanca 03 var. Çekimli biçimler ve bağlama göre anlam ayrımı hâlâ sınırlı.

## 2026-12-20 · Codex · sürüm yok
- Claude Code üzerinden Opus 5.5 ve Extra High seçimiyle tek kelimelik deneme geçti. Dosya araçları kapalıydı.
  Sonraki kart çalışmalarının model tercihi devir teslim belgesine yazıldı. İzinler ve uygulama değişmedi.
- Mantık testleri 77/77 geçti. Yalnız belgeler değiştiği için tarayıcı ve telefon testleri tekrar çalıştırılmadı.

## 2026-12-20 · Codex ve Claude · 2.35.0 yayını
- Codex 250 isim, Claude 140 fiil, 70 sıfat ve 40 zarf hazırladı. Karşılıklı kontrol sonrasında
  500 kart eklendi. Önceki 100 resimli kartla birlikte 600 Almanca kelime hazır. Her kartta beş örnek var.
- Arşiv Kelime ekle, liste ve okuyucuda çalışır. Kişisel kart korunur. Hazır kartlar için Gemini çağrılmaz.
  Bağlantısız liste seçimi ve Türkçe cihazda Almanca büyük I ile başlayan kelimelerin işaretlenmesi düzeltildi.
- İlk taramada bağlantı testleri artık hazır olan kelimeleri kullanıyordu. Örnekleri değiştirdim. Kartın
  çevrilmesini bekleyen kontrolü ve çevrimdışı açılıştaki yerel sunucu yoklamasının kontrolünü düzelttim.
- Son testlerde mantık 77/77, iPhone görünümünde tam tarayıcı seti 1.008/1.008 (39 dosya),
  Android görünümünde t30 ve t39 45/45 geçti. Gemini bağlantısı testlerde taklit edildi.
- Sonraki grup Almanca 02. Gerçek telefonda denenmedi.

## 2026-12-20 · Codex · 2.34.0 yayını
- Kullanıcının çeşitlilik isteğiyle çiftlik, sınıf ve atölye eklendi. Önceki yedi oyun korunuyor.
  Her dilde 100 farklı resimli kart ve Türkçe çevirili 500 örnek cümle var.
- İlk kontrollerde çekicin hedef alanı boya kutusuyla, uzun anahtar etiketi penseyle kesişti.
  Dokunma alanlarını ayırdım ve uzun etiketlere daha fazla yer verdim. t38 yeni sahnelerde küçük
  ekranı, İngilizce sürüklemeyi, çevrimdışı görselleri ve kartların kaydedilmesini de denetliyor.
- Son testlerde mantık 74/74, iPhone görünümünde tam tarayıcı seti 993/993 (38 dosya),
  Android görünümünde t37 ve t38 114/114 geçti. Gerçek telefonda denenmedi.

## 2026-12-20 · Codex · 2.33.0 yayını
- Kullanıcı bundan sonra hazır sürümlerin bekletilmeden yayımlanmasını istedi. Karar devir belgesinde.
- Uygulama kodu değişmedi. Mantık 65/65, tam tarayıcı seti 963/963, Android oyun testleri 84/84 geçti.
  Gerçek telefonda denenmedi.

## 2026-12-20 · Codex · 2.33.0 (yerel, yayımlanmadı)
- Kullanıcının beğendiği çiçekçi ve oturma odasıyla aynı tarzda üretilen kamp ve fırın da oyuna eklendi.
  Dört yeni sahne Quiz'de ilk sırada. Önceki üç sahne ve eski çalışma masası bağlantısı korunuyor.
  Her dilde 40 yeni kart ve kart başına Türkçe çevirili beş örnek var. Görseller çevrimdışı çalışır.
- İlk t38 denemesinde beş yerleşim kontrolü başarısız oldu. Fırın ve oturma odası etiketleri ayrıldı.
  t38 artık yedi sahneyi, 70 kaydı ve yeni resimlerde gerçek sürükleme konumlarını sınıyor.
- Son testlerde mantık 65/65, iPhone görünümünde tam tarayıcı seti 963/963 (38 dosya), Android görünümünde
  t37 ve t38 84/84 geçti. Gerçek telefonda denenmedi. Yayında 2.32.0 var.

## 2026-12-20 · Codex · 2.32.0 yayını
- Kullanıcı üç sahnenin korunmasını ve yayını istedi. Gerçekçi çiçekçi ve oturma odası görselleri bu sürüme dahil değil.
- Mutfaktaki "kettle" artık çevrimdışı hazırlanıyor. Bu yüzden t09, t15 ve t21'in ağ gerektiren örneklerinde
  "acorn" kullanıldı. Uygulama davranışı ve test beklentileri değişmedi.
- Mantık 52/52 geçti. iPhone görünümünde tam tarayıcı setinde 919 geçti, t09'da 5 başarısız oldu.
  Örnek düzeltildikten sonra t09 60/60 geçti. Böylece 38 dosyada 924 kontrolün tamamı geçti.
  Android görünümünde oyunlar daha önce 45/45 geçti. Gerçek telefonda denenmedi.

## 2026-12-20 · Codex · 2.32.0 (yerel, yayımlanmadı)
- Kullanıcının isteğiyle oyun yönergesi kaldırıldı. Küçük kelimeler resmin içine alındı, doğru yerleştirmede
  kelime nesnenin üzerinde kalır. Quiz'de ortak kelime grubu üstte, soru ayarları yalnız Kelime testi içinde.
- Mutfak ve plaj eklendi. Üç sahnede her dilde 30 hazır kart var. t29'daki ağ hatası senaryosunda artık yerel
  hazırlanan iki kelime yerine yine ağ isteği gerektiren iki örnek kullanıldı.
- İlk denemelerde mutfakta kesişen hedef alanları ve küçük ekranda çakışan etiketler düzeltildi. Son koşularda
  mantık 52/52, iPhone görünümü t22, t24, t29, t37 ve t38 157/157, Android görünümü t37 ve t38 45/45 geçti.
  Tam tarayıcı seti çalıştırılmadı. Gerçek telefonda denenmedi.

## 2026-12-20 · Codex · 2.31.0 yayını
- Kullanıcı ilk sahneyi incelemek için yayın istedi. 2.30.1 ve 2.30.2 düzeltmeleri de bu sürümde.
- Yeni sürüme sessiz geçiş, Resimli Oyun açıkken bekler. Arka plana geçişte yerleştirilmiş kelimenin
  kaybolmaması için updates.js, t19 ve mantık testi güncellendi.
- Mantık 45/45, iPhone görünümünde tam tarayıcı seti 898/898 (37 dosya), Android görünümünde t19 ve t37
  28/28 geçti. Gerçek telefonda denenmedi. İlk sahne için kullanıcı geri bildirimi bekleniyor.

## 2026-12-19 · Codex · 2.31.0 (yerel, yayımlanmadı)
- Kullanıcının onayladığı ilk Resimli Oyun, Quiz içinde çalışma masası ve 10 nesneyle başladı. Sürükleme, dokunma,
  ses, yanlışları tekrar etme, seçili gruptan oynama ve tur sonunda kart ekleme var. Büyük arşiv ertelendi.
- Almanca ve İngilizce toplam 20 hazır kart, her birinde 5 örnek ve görsel. Kitapta mevcut kelimeye basılı tutunca
  yeni cümleleri kartta biriktirme eklendi (DEVIR_TESLIM §4 ve §7.6). ChatGPT aboneliği bağlanmadı.
- Mantık 44/44 geçti. Python ve ilk korumalı tarayıcı başlatılamadı. Yerel Node sunucusu ve ayrı Chrome test profilinde
  iPhone görünümü t27, t29, t30 (93/93) ve t37 (19/19), Android görünümü t37 (19/19) geçti. Tam tarayıcı seti
  çalıştırılmadı. Gerçek telefonda sürükleme ve telaffuz denenmedi.

## 2026-12-19 · Codex · sürüm yok
- Resimli Oyun için 10 kelimeyi sürükleyip bırakma tercihi, görsel sayısı sorusu ve kitap cümleleriyle zenginleşen
  hazır kart arşivi fikri DEVIR_TESLIM §4'e eklendi. Görsel üretilmedi, uygulama kodu değişmedi.
- Mantık 39/39 geçti. sw.js yeniden üretildi, değişmedi. Tarayıcı testleri çalıştırılmadı. Telefonda denenmedi.

## 2026-12-19 · Codex · sürüm yok
- Resimli Oyun için kendi kartlarını kullanma, görselleştirilemeyen anlamları eleme ve seçenekleri bir arada tutma
  tercihleri DEVIR_TESLIM §4'e kaydedildi. Menü yeri ve görsel yöntemi açık. Uygulama kodu değişmedi.
- Mantık 39/39 geçti. sw.js yeniden üretildi, değişmedi. Tarayıcı testleri çalıştırılmadı. Telefonda denenmedi.

## 2026-12-19 · Codex · 2.30.2 (yerel, yayımlanmadı)
- Kullanıcı bulunan hataların giderilmesini istedi. Önceki öneriler ertelendi. Resimdeki nesnelere kelimeleri yerleştiren
  oyun fikri değerlendirildi, uygulamaya eklenmedi (DEVIR_TESLIM §4).
- Yazılı Quiz'de harf değişimi artık yanlış sayılır (house / horse, schön / schon). Tek eksik veya fazla karakter için
  mevcut tolerans başka kartla eşleşiyorsa uygulanmaz (desert / dessert). Geçerli Almanca yazımlar korunur.
  İngilizce zarflar “to” almaz. Puan ve tekrar kaydı yeni cevaplarla sınandı (§7.6). Eski kayıtlara dokunulmadı.
- Mantık 39/39 geçti. İlk tarayıcı denemesi eski yerel test sunucusu nedeniyle açılamadı. Sunucu kapatıldıktan sonra
  iPhone görünümü t09 + t36 69/69, Android görünümü t36 9/9 geçti. Tam set çalıştırılmadı. Gerçek telefonda denenmedi.

## 2026-12-19 · Codex · 2.30.1 (yerel, yayımlanmadı)
- Kullanıcının önceliği önce hatalar, ardından kolay anlaşılır ve güzel bir arayüz. DEVIR_TESLIM §2 ve §7.2 güncellendi.
- Kelimeler'de filtre dışındaki kart için yeniden ekleme öneriliyordu. Artık aramayı koruyarak eşleşmeleri gösterir.
  Arama dil ve grup başına ayrı. Karttan dönünce kaldırılan filtre yeniden açılmaz. Üç ana filtre yerinde kalır,
  özel filtre sonuç sayısının yanında kapanır. 375 px açık ve 320 px koyu temada ekran görüntüleri incelendi.
- Kelimeler, liste ve hikâye seçiminde ortak arama (Invoice, die Insel, Straße). Ekle'de “Tümü” eski aramaya takılmaz.
  Denemede “8 kartın hepsini gör” arşivdeki 13 karttan yalnızca o işlemde eklenen 8 kartı açtı.
- Testler geçti. Mantık 37/37, seçili tarayıcı testleri (t24, t27, t28, t34, t35) iPhone 174/174 ve Android 174/174.
  İlk iPhone turunda t27 başarısızdı. M başlığının −0,4375 px farkı yuvarlanınca −0 oldu ve ölçüm okunamadı.
  Artık aynı 3 px sınırında doğrudan ölçülüyor. t34 düğmeye dokunup açılan kartları doğruluyor. t35 yeni.
  Tam tarayıcı seti çalıştırılmadı. Gerçek telefonda ve gerçek yapay zekâ anahtarıyla denenmedi.
- Öneriler (karar bekliyor). Kelimeler'de “Seçtiklerimi çalış” ile liste oluşturmadan kısa tur (Quizlet'teki seçili kart pratiği).
  Quiz'de karışan iki kelimenin anlamlarını birlikte gösterme (Duolingo'nun cevap açıklamalarından esinle).
  Yazım toleransı house yerine horse, light yerine night ve schön yerine schon yazılınca doğru sayıyor. Quiz puanlama
  kuralı henüz değişmedi. İki kelime de kartlarda ve anlamları farklıysa yanlış sayma kullanıcıya soruldu.

## 2026-12-14 · Claude · 2.30.0
- **Kullanıcı (13.12.2026):** "o ekranda bir şey yapmışsak, kart oluşturma gibi, arka planda veya o ekranda çalıştığını bilelim"
  (başka ekrana geçip dönünce iş "hiç yapılmamış gibi"; ✓ beklerken uygulama kişiyi istemeden başka ekrana götürüyordu); "geliştirdiğin
  uygulamayı bilmiyor musun?!" (2.29'da önerdiğim 3. fikir 2.25'ten beri vardı); yeni fikirler; Ekle'de 48 kelime ekleyip uygulamayı
  kapatıp açınca "48 kelime hâlâ oradaydı" (topluca silecek küçük × ya da daha mantıklı düzen).
- **Yeni `js/tasks.js`** (DEVIR §2 madde 8, §6): süren iş kaydı. Kullananlar: Hikâye oluştur, Bugünün hikâyesi, anlama soruları,
  Ekle "Eklemeden önce göster", liste ekleme önizlemesi. Ekrana dönünce "Durdur" ve ilerleme; başka ekranda alttaki çubukta satır
  (`jobview.taskRow`, çubuk artık birden çok satır); başka yerdeyken biterse kimse taşınmaz, "hazır" satırı (dokun = aç, ×).
  Çubuktan açılan önizlemede kaydedince bulunduğun ekranda kalınır.
- **Ekle:** sonuç kutusu en çok 5 kart; fazlasında son 3 + "N kartın hepsini gör" (`#/kelimeler?yeni=1`), sürerken tek satır
  "Son eklenen: …"; önceki açılışta biten iş yüklenirken atılır (sonuç yeniden açılışta gider). Kutuda 2+ kelime varken "Hepsini sil"
  (3'ten fazlaysa onay: "Kutuyu boşalt").
- **Düzeltilen hata:** hikâye yazılırken dil değişirse kitap yeni dile kaydediliyordu (`saveBook(…, { lang })`).
- **Kendi hatam:** 2.29 sonrası 3. fikri kodda aramadan önerdim. DEVIR §3'e kural: önermeden önce kodda ve §4'te ara; cevap
  bekleyeni "yeni" diye sunma. Bu turda da Bugün'de yedek hatırlatması aklıma geldi ama §4'te "İstenmedi" yazıyor: önerilmedi.
- **Önerilen fikirler (kodda ve §4'te arandı, yok; karar bekliyor):** (1) yavaş telaffuz: hoparlöre okuma bitince bir daha dokununca
  yavaş okur (şimdi hız sabit 0,92) — önerilen; (2) kartta "Kitaplarından": kelimenin kendi kitaplarında geçtiği bir cümle (yapay
  zekâsız; okuyucudan yapılan kartta o cümle zaten "Hikâyeden" etiketiyle var, bu öbür kartlar için) — önerilen; (3) kendi cümleni
  yaz, yapay zekâ düzeltsin (Gemini ücretsiz hakkından 1 istek). Hatırlatılan, önceden önerilip cevap bekleyenler: dinleyerek
  tekrar, Bugün'de haftalık özet, kartta resim, boş ekranlara çizim, günlük hatırlatma (sunucusuz takvim yolu önce iPhone'da denenmeli).
- **Ekran görüntüsüyle bulunan (yayına çıkmadı):** başka ekrandayken hikâye bitince çubuktaki "hazır" satırının üstünde aynı şeyi
  söyleyen bildirim de çıkıyordu ("…hazır, iyi okumalar"); artık bildirim yalnız o ekrandayken ya da söylenecek bir şey varsa
  (geçmeyen kelimeler). t34'e iki kontrol.
- **Testler:** mantık 36/36 geçti. Yeni `t34_tasks230` (34 kontrol); t29 güncellendi (kısa sonuç; biten işe `endedAt`; paralel
  paketlerin yenilemeden önce bitmesi yarışı). Tarayıcı iPhone tam set (34 dosya): 847/847 geçti (bildirim düzeltmesinden önce);
  düzeltmeden sonra hikâye/Bugün akışına dokunan 14 dosya yeniden: 475/475 geçti, tam set yeniden çalıştırılmadı. Android (t01, t13,
  t22, t24, t28, t29, t31, t32, t33, t34): 298/298 geçti, düzeltmeden sonra t34 yeniden 34/34; Android tam set çalıştırılmadı.
  Geliştirirken bir kez t07 açılışta çöktü (tek başına 23/23, tam sette geçti). **Gerçek telefonda denenmedi.**
- **Açık:** gerçek iPhone'da denenmedi (DEVIR §13 madde 13). Süren iş kaydı bellekte: uygulama kapanırsa hikâye/soru işi gider.

## 2026-12-13 · Claude · 2.29.0
- **Kullanıcı:** 2.28.1 sonrası önerilen dört fikirden (1) "işi yapan düğme sonucu kendisi gösterir" ve (2) "halkalar dolarak
  artar": "ikisi birden olsun, hadi yap"; (3) ve (4) "şimdilik böyle dursun"; "hata varsa ben söylerim ama sen de araştır".
- **(1) Yeşil ✓:** `ui.doneFlash`. Ekle (kaydet, bilinen kelimeleri listeye ekle, "Alındı, hazırlanıyor"), Kelimeler (toplu
  listeye ekle, kartın listeleri, kart düzenle), Listeler (ad, Kartlarımdan ekle, Taşı/Kopyala, Yeni kelime ekle "Alındı"),
  Kart çalış "Zor kelimeler" (kalır), okuyucu "Kart hazır" / "Hazırlama listesinde", Hikâye kaydet, Yedek "Hazır".
- **(2) Halkalar:** `home.js` Bugün'e dönünce hedef halkası ve günün dairesi önceki değerden dolar, sayı artarak gelir; hedefe o an
  ulaşılırsa daire dolduktan sonra ✓ olur. Hareketi azalt'ta anında.
- **Düzeltilen hatalar:** DEVIR §13 madde 10 (Almanca „…“ tırnaklı geçerli JSON reddediliyordu; `model.extractJson` önce olduğu
  gibi dener) ve madde 11 (okuyucuda "aufgeben" kartı her "auf"/"gab"ı işaretliyordu; ayrılabilen biçim öbek olarak, ek yalnız
  cümle sonundaysa). Ana ekran uygulamasında `remeasure()`'ın 1 px dürtmesi sekme çubuğunu bir kare sıkıştırıyordu (Chrome'da
  75 → 13 px ölçüldü); `standalone`'da kaldırıldı.
- **Geliştirirken bulunan (kendi hatalarım, yayına çıkmadı):** ✓ beklerken başka ekrana geçince sonra istenmeden Kelimeler
  açılıyordu (Ekle, kart düzenle, hikâye kaydet: `location.hash` denetimi); liste › Yeni kelime ekle'de ✓ işin başlamasını da
  geciktiriyordu (art arda iki kelime tek işe girmiyordu; artık iş hemen başlar, yalnız kapanma bekler); ✓ sırasında düğme yeniden
  çizilince eski yazı geri gelebiliyordu; Taşı/Kopyala ve liste adında ✓ sırasında ikinci dokunuş (kilit eklendi).
- **Gezinti (375×667 açık, 393×852 koyu, ana ekran sınıfıyla 12 ekran):** taşma, sekme çubuğunun altında kalan öğe yok. Kelimeler'de
  "Son eklenenler" açıkken 4. filtre 375 px'e sığmıyor, yana kaydırınca görünüyor (2.23'ten beri; bilerek bırakıldı, §13 madde 12).
  Fikir (3) (sayıya dokununca kelimeler açılır) 2.25'ten beri vardı; önerirken fark etmemiştim, kullanıcıya söylendi.
- **Testler:** mantık 36/36 geçti (yeni: Almanca tırnak). Yeni `t33_done229` (17 kontrol). Tarayıcı iPhone tam set (33 dosya):
  815/815 geçti. Android (t01, t13, t22, t24, t28, t31, t32, t33): 229/229 geçti; Android tam set çalıştırılmadı. t22/t24'te ✓
  süresi için bekleme eklendi. **Gerçek telefonda denenmedi.**
- **Açık:** gerçek iPhone'da denenmedi (✓ düğmeleri, halkaların dolması, sekme çubuğu).

## 2026-12-13 · Claude · 2.28.1
- **Kullanıcı (iPhone ekran görüntüsü, sert):** son sürümde alttaki sekmelerin yalnız üst yarısı görünüyor. Ayrıca: düğmeler
  basınca tepki versin (mümkün mü, zor mu), görsel iyileştirme / sadeleştirme fikirleri.
- **Neden (benim hatam):** 2.26'da ana ekran uygulamasında alt çubukları `top: 100lvh` ile yerleştirdim; kullanıcının iPhone'unda
  `100lvh` ekrandan uzun. Test tarayıcısı `display-mode: standalone`'u taklit edemediği için kural hiç denenmemişti.
- **Yapılan:** `main.js` `html.standalone` sınıfı ve ölçülen `--app-h` (yalnız büyür ya da genişlikle değişir); `app.css` alt
  çubuklar (sekme, iş çubuğu, seçim çubuğu) `html.ios.standalone` ile `--app-h`'ye bağlı. Basılı görünüm: `touchstart` dinleyicisi
  (iPhone `:active` için şart), düğme/kutucuk/sekme/simge düğmesi/filtre çipi %5 küçülür ve solar, + %12, satırlar ve menüler açık
  zemin; Hareketi azalt'ta küçülme yok. Yeni `t32_bars2281` (13 kontrol: sınıfla ana ekran durumu, klavye gibi küçülme, yan çevirme,
  Kelimeler › Seç çubuğu, basılı görünüm `CSS.forcePseudoState` ile).
- **Testler:** mantık 35/35 geçti. Tarayıcı iPhone tam set (32 dosya): 798/798 geçti. Android (t01, t13, t24, t28, t31, t32):
  196/196 geçti; Android tam set çalıştırılmadı. **Gerçek telefonda denenmedi.**
- **Açık:** gerçek iPhone'da denenmedi (çubuğun yeri, basılı görünüm). Kullanıcıya görsel fikirler soruldu (DEVIR §4, karar bekliyor).

## 2026-12-10 · Claude · sürüm yok
- **Kullanıcı:** ara geçiş denemesini yedek yoluyla değil, Claude'un kendisinin hazırlamasını istedi: ~50 sayfalık kitap,
  hikâyeye özel 20 resim, 20 kart; yalnız bilgisayarda görmek için. Depo dışında `Deneme-kitap/` hazırlandı (DEVIR §4 "Deneme
  yapıldı"). Uygulama kodu değişmedi.
- **Bulunan iki hata (düzeltilmedi, DEVIR §13 madde 10–11):** Almanca tırnaklı geçerli JSON reddediliyor (`extractJson`);
  okuyucuda ayrılabilen fiil biçimleri ("gab auf") tek kelimelere bölünüp her "auf/gab/sah" kart sayılıyor.
- **Testler:** yükleme sayfası test tarayıcısında (iPhone boyu) denendi: 20 kart, 20 bölümlük kitap, kitabın listesi, resimler,
  raf ve okuyucu göründü (geçti, ekran görüntüsüyle). Uygulama testleri çalıştırılmadı (kod değişmedi). Kullanıcının
  tarayıcısında ve telefonda denenmedi.

## 2026-12-09 · Claude · sürüm yok
- **Kullanıcı:** "evet, Gemini ücretsiz kalsın" (karar, DEVIR §4). Yeni soru: biriken kartları bilgisayarda Claude ile düzenleyip
  (resimli vb.) uygulamaya geri yüklemek; bir seferde kaç kart; resimli kitap zor mu. Cevap ve öneri DEVIR §4 "Ara geçiş" (karar
  bekliyor). Kod değişmedi.
- **Testler:** çalıştırılmadı (yalnız belge).

## 2026-12-09 · Claude · 2.28.0
- **Kullanıcı (2.27 fikirlerine cevap):** deste görünümü + tur sonu konfetisi: "mantıklı, lütfen bunu yap"; Hikâyeler'de kitap
  rafı: "cidden çok güzel olur"; Bugün'deki hafta daireleri dolsun: "bu da çok güzel olur"; Almanca artikel renkleri ve İngilizce
  kelime türü şeridi: "bunu da yap". Ayrıca soru: ChatGPT ve Claude Pro aboneliklerini ücretsiz bağlamanın bir yolu var mı (cevap
  §4'te).
- **Yapılan:** (1) `model.toneOf(card)`: Almanca isim → der/die/das, İngilizce → noun/verb/adj/adv (deyim vb. yok);
  `cardview.toneClass`, `wordText` (artikel renkli span). Kartın sol kenarında ince şerit, üst satırda kelime türü aynı renkte;
  Kelimeler, liste, Ekle'deki son eklenenler ve İstatistik satırlarında soldaki şerit ve renkli artikel. Renkler `--der/--die/--das`,
  `--t-noun/--t-verb/--t-adj/--t-adv` (açık + iki koyu blok). (2) Kart çalış: kart `#study-deck` içinde; turda sonra gelecek
  kart sayısına göre `d2`/`d1` (üstte 2 ya da 1 kart kenarı, son kartta yok). Tur bitince `confetti()` (28 parça; "Tebrikler"
  48), ~1,3 sn, katman üst çubuğun altından başlar, dokunuş almaz; "Hareketi azalt" açıkken yok; yalnız son cevaptan hemen sonra
  (ekran yeniden açılınca değil). (3) Kitaplık iki sütunlu raf: büyük kapak (4:5, solda koyu sırt), hemen altında 4 px ilerleme
  çizgisi, altında başlık (en çok 2 satır), seviye/bölüm, durum; ⋯ kapağın sağ üst köşesinde; seçimde işaret kapağın üstünde,
  seçilen kapak çerçeveli. (4) `db.recordStudy` artık günlük kart sayısını da yazar (`studyDays:<dil>` = { gün: sayı }, son 60
  gün; yedekte var, birleştirmede büyük olan kalır). `home.weekFill`: halka = o günün kartı / günlük hedef; bugün üstteki halkayla
  aynı sayı; 2.28 öncesi günler için o gün tarihli cevaplar; yalnız okuma yapılan gün %15 küçük yay; hedef günü dolu + ✓.
- **Bulunan eski hata:** `h()` stil nesnesini `Object.assign` ile yazıyordu; `--p` gibi CSS değişkenleri böyle yazılmaz. Bugün'deki
  günlük hedef halkası 2.24'ten beri hiç dolmuyordu. `h()` artık `--` ile başlayanları `setProperty` ile yazar; halkanın yalnız
  kenarı boyanır (ortadaki "5/10" okunur kalsın).
- **Ekran görüntüsünde bulunup düzeltilen (benim hatam):** konfeti satırını eklerken aynı satırdaki `controls.hidden = true; …`
  yorumun içine düştü; tur sonunda alttaki düğmeler ve sayaç görünür kalıyordu. Düzeldi; t31 artık bunu denetliyor.
- **Testler:** mantık 35/35 geçti. Tarayıcı iPhone tam set (31 dosya): 785/785 geçti. Android (t04, t23, t24, t26, t28, t29, t30, t31): 282/282 geçti; Android tam set çalıştırılmadı. Yeni `t31_visual228` (25 kontrol: renkler, deste, konfeti ve Hareketi azalt, halkalar, raf ve seçim, koyu tema görüntüleri); güncellenen t24 (satırda artikel ayrı span). **Gerçek telefonda denenmedi.**
- **Açık:** gerçek iPhone'da denenmedi (özellikle konfetinin akıcılığı, raf kapaklarının kırpılması, koyu temada deste kenarları).
- **Kullanıcı (2.26 sonrası):** okuyucudaki eski yolu "denetle … düzeltilmesi gereken bir şey varsa yap"; okuyucudan eklenenler aynı
  arka plan işine: "evet"; "Zor kelimeler" listesine kaydet: "yap bakalım"; fotoğraftan ekleme: "yine beklesin"; sonra görünümü
  güzelleştirmek için fikir.
- **Denetim:** okuyucuda tek kelime (`makeCard`) ve işaretliler (`makeMarked`) hâlâ `autoAddWords` ile ekrana bağlıydı: uygulama
  kapanınca iş gidiyordu (kelime yalnız bellekteydi, bekleme listesine yazılmıyordu), günlük sınır dışındaki hatada hiçbir şey
  kalmıyordu, toplu sonuç kendiliğinden kapanan pencerede.
- **Yapılan:** `addjob.startJob(entries, { context, source })` cümleyi bekleme kaydına yazar (yeniden açılınca da isteğe gider);
  kart kaydedilince `lk-card-made`. `reader.js`: tek kelime ve işaretliler işe (kitabın listesiyle); panelde ilerleme / bekleme /
  "Durdu: …" + "Devam et" / "Yeniden dene" (`wordJob`); sayfanın altında iş düğmesi (`jobview.jobPill`, alt şerit 40 px) ve
  pencere (`jobSheet`, "Tamam"). `quickadd.resultSheet` silindi. `study.js`: tur sonunda "Zor kelimeler listesine kaydet (N)"
  (`saveHard`, liste `hard: true`; kendi listesinde düğme yok). Ekran görüntüsünde bulunup düzeltilen: iş düğmesinde "null" yazısı
  (`replaceChildren` + null; test "içeriyor mu" diye baktığı için kaçmıştı, artık tam eşitlik) ve düğmenin altının ekrandan taşması.
- **Görünüm fikirleri (kullanıcıya sunuldu, karar bekliyor):** (1) Almanca artikel renkleri (der/die/das) ve kelime türü şeridi
  kartta, satırlarda, kart çalışmada — önerilen; (2) kart çalışmada deste görünümü + tur sonunda kısa kutlama — önerilen;
  (3) Hikâyeler'de iki sütunlu raf, büyük kapaklar; (4) Bugün'deki hafta daireleri o günün çalışmasıyla dolsun; (5) boş ekranlara
  küçük çizimler; (6) kelime kartına ücretsiz resim (önce birkaç kelimede denenmeli, ~30 sn/resim).
- **Testler:** mantık 35/35 geçti. Tarayıcı iPhone tam set (30 dosya): 760/760 geçti. Android (t04, t23, t26, t28, t29, t30): 198/198 geçti; Android tam set çalıştırılmadı. Yeni `t30_reader227` (30 kontrol); güncellenen t23, t26. **Gerçek telefonda denenmedi.**
- **Açık:** gerçek iPhone'da denenmedi. Dinleyerek tekrar ve haftalık özet cevap bekliyor.

## 2026-12-09 · Claude · 2.26.0
- **Kullanıcı (2.25 sonrası, 5 iPhone ekran görüntüsüyle):** en önemlisi kelime ekleme: zaman alıyor; "eklendi" penceresi
  kendiliğinden kaybolmasın, × ile kapansın; bazen eklenmiyor ama ilerleme kayboluyor ("10/48'di sonra kayboldu"); başka ekrana
  geçip dönünce süreç "hiç talep gönderilmemiş gibi"; o sırada üstte kırmızı şerit. "Kalıcı çözümler". Ayrıca: listeler arasında
  kopyala/taşı, liste ⋯ "Yeni kelime ekle" klavyenin altında ve tek kelime ("en az 5"), listede oynat düğmesi (karışık
  Biliyorum/Bilmiyorum), yeni fikirler, ekran görüntüsünde yine ortada kalan sekme çubuğu.
- **Kök nedenler:** iş Ekle ekranının içindeydi (ekrandan çıkınca görünmez, ikinci dokunuş yeni iş; iPhone uygulamayı kapatınca
  hepsi gider); 40'lık turda bir paket hata verince turun bütün kartları atılıyordu (10/48 sonra kayboldu); sonuç kendiliğinden
  kapanan bir pencereydi. Kırmızı şerit: üstte çıkan kırmızı hata bildirimi, iOS 26 durum çubuğunu ona göre boyuyor.
- **Yapılan:** yeni `js/addjob.js` (tek, ekranlardan bağımsız, kalıcı iş; 5'erli paketler hazır oldukça kaydedilir; geçici hatada
  20 sn / 1 dk / 3 dk sonra ve uygulama açılınca/ağ gelince kendiliğinden; günlük sınırda yarına; başka hatada durur, kalanlar
  bekler) ve `js/jobview.js` (Ekle'de üst kutu, sonuç × ile kapanana kadar, Geri al, Yeniden dene; diğer ekranlarda sekmelerin
  üstünde çubuk `#jobbar`). `add.js` ve `lists.js` işi kullanır (önizleme açıksa eski yol). `ui.js`: bildirimler altta veya açık
  pencerenin içinde, `fitLayer` (pencere klavyenin üstünde). `lists.js`: "Seç" düğmesi, Kopyala/Taşı (`copyMoveSheet`, tek
  dokunuş, yeni liste), çok satırlı "Yeni kelimeler ekle" (en fazla 40), Listeler'de oynat (`.list-play`). `study.js`: liste
  destesi karışık (`shuffle`). `ai.timing.scale` (testte beklemeleri kısaltır). CSS: iPhone ana ekranda alt çubuklar `100lvh`'ye
  göre, iPhone'da `.word-row` `content-visibility: visible`; iş çubuğu varken alt boşluk (tam ekranda yok).
- **Gezinti (tarayıcıda iPhone 390×844, ekran görüntüleriyle):** hazırlanıyor kutusu, başka sekmede çubuk, sonuç, hata (eklenenler +
  bekleyenler), liste penceresi 5 kelime, seçim, kopyala penceresi, oynat düğmeleri. Ana ekran kuralları koşulsuz eklenip ölçüldü:
  çubuklar normal yerlerinde (alt çubuk 769–844 / 844). Bulunup düzeltilen: durmuş iş aynı kelimelerle yeniden başlamıyordu; iş
  çubuğu tam ekran sayfalara alt boşluk ekliyordu; kopyala penceresinin ve seçim çubuğunun üstüne bildirim biniyordu.
- **Testler:** mantık 35/35 geçti. Tarayıcı iPhone tam set (29 dosya): 729 geçti, 1 başarısız (t02 menü maddesinin eski adını arıyordu; test düzeltildi, t02 tek başına 48/48 geçti). Android (t02, t09, t20, t24, t28, t29): 247/247 geçti; Android tam set çalıştırılmadı. Yeni `t29_job226` (37 kontrol); güncellenen t02, t09, t11, t15, t22, t24, t25. **Gerçek telefonda denenmedi.**
- **Açık:** okuyucudan kart yapma hâlâ eski yolla (DEVIR §13 0c). Önerilen fikirler DEVIR §4'te (karar bekliyor).

## 2026-12-09 · Claude · 2.25.0
- **Kullanıcı (2.24 sonrası):** "hızlı bir kart çalışma … kart çıkıyor, çevir diyoruz … biliyorsak bir tarafa bilmiyorsak diğer
  tarafa kaydırsak … bütün kelimeleri hızlıca tekrar etmiş oluruz", listede, bütün kelimelerde ve Bugün'de tekrar günü gelenler
  için. Önerimden "kelimenin ne kadar oturduğunu göstermek" (Yeni/Öğreniliyor/İyi/Kalıcı, Bugün'de sayı) ve "kart çalışırken
  Biliyorum/Bilmiyorum takvime yazılsın": evet. Ama "biliyorum demek o kartı öğrendiğim anlamına gelmez, bir kartı cidden çok fazla
  tekrar etmek gerekli … tekrar sayılarını arttır". "Quiz sonunda Sıradaki adım" önerisine cevap yok.
- **Yapılan:** `study.js` yeniden: sağa kaydır = Biliyorum, sola = Bilmiyorum (pointer olayları, yön kilidi, damga, uçma; düğmeler
  `#study-no/#study-flip/#study-yes`, klavye), karta dokununca çevrilir, turlar ("Bilmediklerini tekrar et (N)" `#study-again`,
  `#study-round`), "Geri al" (`#study-undo`, kaydı da geri alır), sayaçlar ve ipucu (`#study-tally`, `lk2.swipeHint`), deste+gün
  başına oturum. `state.setReview` (tek kart, sırayla yazar). `srs.js`: `STEPS` 1, 2, 4, 7, 12, 20, 35, 60, 100, 150, 180 (önce
  1, 3, 7, 16, 36, 80, 176), `stageOf`, `STAGES`, `applyAnswer(…, via)` → `quizAt`/`cardAt`. `plan.js`: yeni kartlar kartla cevaplanınca
  bakılmış sayılır, Quiz adımı `quizAt`'e göre (en çok günlük hedef kadar), `dueCards`, `stageCounts`. `home.js`: tekrar adımında
  "Kartlarla hızlı tekrar" (`#home-swipe` → `#/calis?src=due`), "Kelimelerin" kartı (`#home-mastery`, `whySheet` "Neye göre?"),
  kutu "Kart çalış · Bütün kartlar (N)". `cardview.js` `stageMark` ve `stage` seçeneği; `words.js`/`lists.js` satırlarda durum
  çubukları (`rowSide`), `?durum=` filtresi (açıkken çip), kelime ekranında "Sonraki tekrar" (`#detail-next`). `stats.js` dört durum
  kutusu. `guide.js` metni. CSS: `.stage`, `.mastery`, `.m-bar`, `.hero-alt`, `.swipe-card/.swipe-tag`, `.tally`, `.btn.no/.yes`,
  `.study-stage { overflow-x: hidden }`.
- **Gezinti (tarayıcıda iPhone 375×667, ekran görüntüleriyle):** Kelimeler çubukları, Bugün "Kelimelerin", "Neye göre?", hızlı
  tekrar, sürüklerken damga (sağ/sol), tur sonu, Geri al, Tebrikler, koyu tema, kelime ekranı. Bulunup düzeltilen: (1) sola kaydırma
  parmak örnek cümlenin "Dinle" düğmesinden başlayınca yok sayılıyordu (artık sayılır, düğme çalmaz); (2) sürüklenen kart, kart
  alanında yatay kaydırma çubuğu açıyordu (`overflow-x: hidden`); (3) kart dönerken ilk çeyrek bitince bir kare eski yüz düz
  görünüyordu (`flipCard` ilk yarıda `fill: forwards`; t27 yük altında bir kez bu yüzden başarısızdı); (4) silinmiş karta Geri al ile
  dönülürse hata olurdu, İngilizce ve Almanca oturumları aynı anahtardaydı (kod okurken bulundu).
- **Testler:** mantık 35/35 geçti (yeni: plan 2.25, adımlar ve durum). Tarayıcı iPhone tam set: 693/693 geçti (28 dosya; son kodla ikinci tam tur). Android (t02, t07, t09,
  t16, t22, t23, t27, t28): 258/258 geçti. Android tam set çalıştırılmadı. Yeni `t28_swipe225` (35 kontrol). Güncellenen: t02, t07, t11,
  t16, t22, t27 (Sonraki/Önceki → Biliyorum/Geri al). **Gerçek telefonda denenmedi.**
- **Açık kalan:** iPhone'da parmakla kaydırma (yön kilidi, dikey kaydırma), uçma hareketi ve Geri al denenmeli. Eski aralıklar
  (3, 16, 36…) bir sonraki basamağa geçer; veri taşıması yok.

## 2026-12-08 · Claude · 2.24.0
- **Kullanıcı (2.23 sonrası fikir listesinden seçti):** "evet" Bugün'de tek "Bugünkü çalışma" düğmesi (sırayı uygulama seçer: önce
  tekrar, sonra yeni kartlar, en son hikâye); "çok güzel olur" kart çevrilirken kağıt gibi dönme; "çok iyi olur" Bugün'de haftanın
  7 günü; "mükemmel olur" Kelimeler'de A–Z harf şeridi. Fotoğraftan kelime ekleme: "iyi fikir ama şimdilik beklesin". Quiz'de en az 5,
  en çok 30: "uygun". Biliyorum/Bilmiyorum, hoş geldini kısaltma, Listeler'de ilerleme çubuğu seçilmedi. Ayrıca öğrenme mantığını
  (ne zaman öğrenilmiş sayılır, tekrar ne zaman gelir) sade anlatmamı istedi: sohbette anlatıldı, özeti DEVIR_TESLIM §7.6.
- **Yapılan:** yeni `js/plan.js` (saf: `todayPlan`, `nextReview`, `firstDay`; `tests/plan.test.mjs`). `home.js` yeniden: halka +
  "Bugünkü çalışma"/"Bugünlük tamam", adımlar (`#home-plan`), tek düğme (`#home-study`, `data-step` review/look/quiz/story/done),
  hafta kartı (`#home-week`), 4+ kartta yalnız "Kartlar" ve "Quiz" kutuları; `#home-daily`, "Kart çalış", "Hikâye oluştur" kalktı;
  "Biraz daha çalış" (`planExtra:<dil>`). `srs.js` kayda `first` (ilk soruluş). `study.js` `ids:` destesi, `?quiz=ids:…`,
  "Şimdi Quiz yap" (`#study-quiz`) Quiz'i kart ekranının yerine açar, `flipCard`. `cardview.js` `flipCard` (Web Animations, "Hareketi
  azalt"ta yok; kelime ekranındaki "Çevir" de döner). `quiz.js` `ad=tekrar|yeni` başlığı. `stories.js` `dailyWords(seen)`: bugünün
  kelimeleri önce. `words.js` A–Z şeridi (`#words-az`, pointer olayları, harf balonu), harf grupları temel harfe göre (Ä → A).
  `guide.js` metinleri. CSS: `.plan`, `.week/.wd`, `.actions.two`, `.az`; kullanılmayan `.daily`, `.hero-meta` silindi.
- **Gezinti (tarayıcıda iPhone 375×667, ekran görüntüleriyle):** 16 kartla tekrar → Quiz → yeni kartlar → dönme → Quiz → "Bugünlük
  tamam"; 3 kartla ilk gün; sahte yapay zekâyla hikâye adımı (yazılıyor, oku %50, okununca ✓); koyu tema; "Biraz daha çalış";
  Kelimeler'de şerit (üstte ve kayınca) ve M'ye atlama; Almanca Ä/Ö/Ü. **Gezintide bulunup düzeltilenler:** "Yarın 1 kartın tekrar günü"
  bugün yanlış cevaplananları saymıyordu (yarın onlar da gelir); şerit listenin en üstündeyken filtre düğmelerinin ucunu örtüyordu
  (artık listenin başından başlar); ekran açılış hareketi yüzünden şerit 10 px kayık duruyordu (§11); "Bugünün hikâyesini oku" düğmesi
  dar ekranda iki satıra taşıyordu ("Hikâyeyi oku").
- **Testler:** mantık 32/32 geçti (yeni `plan.test.mjs`: sıra, günlük yeni kart sayısı, 4'ten az kart, ilk soruluş günü).
  Tarayıcı iPhone tam set: 27 dosyada 658 geçti, 0 başarısız (yeni t27: 26 kontrol — tekrar, yeni kartlar, dönme ve "Hareketi azalt",
  Bugünlük tamam, Biraz daha çalış, hafta, A–Z şeridi, Almanca Ä; t08, t09, t16 yeni Bugün'e göre değişti). Android modu (t02, t07,
  t08, t09, t12, t16, t27): 216/216 geçti; Android tam set çalıştırılmadı. Gerçek telefonda denenmedi.
- **Açık kalan:** gerçek iPhone'da denenmedi (özellikle şeritte parmakla kaydırma, kartın dönmesi, yeni Bugün akışı). Bugün yanlış
  cevaplanan kartlar aynı gün plana yeniden girmez (Quiz sonundaki "Yanlışları tekrar et" var); yarın ilk sırada gelir.

## 2026-12-08 · Claude · 2.23.0
- **Kullanıcı:** (1) liste ekranındaki "Ekle" kutusunu kastetmemiş: var olan kartlardan eklemek istiyor; ekleme de ⋯ içinde olabilir;
  satırlardaki × gereksiz, ⋯ içine "sil": işaretleyip silmek. (2) "Hikâye yaz" düğmesi, (3) Kelimeler filtreleri, (4) ilk kullanımı
  baştan sona deneme: önerilerden seçti. (5) "Baştan oku" deyince kitap hâlâ "Okundu" görünüyordu: yüzde sıfırlanmalı. (6) Listeden
  açılan Quiz hep "5 soruyla başla", özelleştirde 20 seçince de 5: varsayılan listenin %20'si, liste başına özelleştirilebilir.
- **Yapılan:** `lists.js` liste ekranı yeniden: Kart çalış · Quiz · Hikâye yaz (tek satır), × yok; ⋯: Kartlarımdan ekle (aramalı
  işaretleme, kartı yoksa "kart yap ve ekle"), Yeni kelime ekle (2.22.5 kutusu küçük sayfada), Kelimeleri çıkar veya sil (seçim:
  Başka listeye / Listeden çıkar / Sil; basılı tutmak da başlatır). Anahtarsız yazılan kelime bağlanıp dönünce kendiliğinden eklenir.
  `stories.js` `?liste=` ve `restartReading`; `reader.js` "Baştan başla" da sıfırlar (`reads` sayacı). `quiz.js` ayar ekranı:
  tek sayı (− / +, "Hepsini sor"), iki başla düğmesi aynı sayı, grup başına hatırlama (`lk2.quiz.<dil>`), "Yeni Quiz" aynı gruba;
  `quizlogic.defaultCount/stepCount` (liste %20, en az 5, en çok 30). `words.js` filtreler: Tekrar zamanı · Sorulmamış · Öğrenilen,
  aç/kapa, "Son eklenenler" yalnız eklemeden sonra; kelime yokken arama/filtre gizli. `add.js` gri örneklerin başına "ör.".
- **Benim hatam (kullanıcıya söylendi):** Quiz'deki sabit 5'i eski test (t22) "beklenen" diye denetliyordu; "Baştan oku" için
  "yüzde hiç düşmesin" kuralını ben koymuştum, bilerek baştan başlamayı düşünmemiştim. Ayrıca bu turda kendi kodumda bir hata
  yakaladım: "Yeni kelime ekle" sayfası odağı bir kare sonra × düğmesine kaydırıyordu (iPhone'da klavye kapanırdı); `autofocus`
  ile düzeldi, t24'e kontrol eklendi.
- **İlk kullanım denemesi** (tarayıcıda iPhone 375×667, sahte yapay zekâ): hoş geldin → anahtarsız Ekle → anahtarlı ilk kelime →
  Bugün → Kelimeler → Quiz (<4 kart) → hikâye formu → kart çalışma → örnek kitap. Düzeltilen 2 takılma yukarıda. Öneri olarak kalan:
  Bugün'de aynı işi yapan düğme çiftleri, 7 adımlık hoş geldin. Gerçek telefonda ve gerçek anahtar alma adımlarıyla denenmedi.
- **Kullanıcıya verilen fikirler (karar bekliyor):** Bugün'de tek "Bugünkü çalışma" düğmesi; kart çalışırken "Biliyorum /
  Bilmiyorum" (şu an kart çalışma tekrar takvimine yazılmıyor); fotoğraftan kelime ekleme (Gemini resim okur); hoş geldini kısaltma;
  Listeler'de ilerleme çubuğu ve renk; kart çevirince dönme hareketi; Bugün'de haftanın 7 günü; Kelimeler'de A–Z harf şeridi.
- **Testler:** mantık 28/28 geçti (yeni: soru sayısı kuralı). Tarayıcı iPhone tam set: 26 dosyada 608 geçti, 3 başarısız. Üçü
  de benim önceki bir çalıştırmamdan kapanmadan kalan test tarayıcısından: t04 ona bağlanıp başka profilin Almanca kitabını açtı, t06
  profil klasörünü silemedi (DEVIR_TESLIM §11). O süreç durdurulunca t04 + t06: 66/66 geçti; kalan 24 dosya tam sette geçmişti. Yeni ve
  değişen kontroller: t24 (58 + odak kontrolü: ⋯ ile ekleme, seçim, taşıma, silme, Hikâye yaz, Quiz sayısı, 375 px'te filtreler),
  t13 (Baştan oku / Baştan başla), t01 (boş Kelimeler), t02/t03/t06 (− / + ile soru sayısı). Android modu 8 dosya (t01, t02, t03,
  t06, t13, t22, t24, t25): 236/236 geçti; Android tam set çalıştırılmadı. Telefonda denenmedi.

## 2026-12-08 · Claude · 2.22.6
- **Kullanıcı (karar):** "liste veya listenin içindeki kelimelerin sıralaması hep alfabetik olsun; ilk üç gün içinde eklenen
  kelimelerin yanında ufak bir işaret". `js/state.js` (listeler ada göre, `cardsOfList` alfabetik), `js/screens/words.js`
  (`isRecent`, `newDot`, `newCount`), liste ekranı ve Kelimeler'de nokta + "· ● N son eklenen".
- Kullanıcı sadeleştirme fikirleri istedi; öneriler sohbette verildi, karar bekleniyor (DEVIR_TESLIM §13).
- **Testler:** mantık 27/27 geçti. Tarayıcı iPhone tam set: 26 dosyada 603/603 geçti (t24: alfabetik liste ve kelimeler, ad
  değişince yer, nokta yalnız son 3 günde). Android modu listelerle ilgili dosyalar (t02, t06, t13, t24, t25): 139/139 geçti; Android
  tam set çalıştırılmadı. Telefonda denenmedi.

## 2026-12-08 · Claude · 2.22.5
- **Kullanıcı:** "bir listeye girdiğimde orada da kelime ekleme seçeneği olsun; listedeyken aklıma bir kelime geldi, o anda
  ekleyebilmeliyim". Liste ekranına kutu + "Ekle" (`js/screens/lists.js`): kartı olan kelime hemen listeye, yeni kelime yapay zekâyla
  hazırlanıp listeye; sıra, "Durdur", günlük sınırda listeyle bekleme, bağlı değilse anahtar rehberi, "önce göster" önizlemesi.
  `quickadd.cardFinder` (Ekle ekranı da kullanır), `add.previewCards`. Ayrıntı DEVIR_TESLIM §7.2.
- **Testler:** mantık 27/27 geçti. t24'e 14 yeni kontrol (ilk turda "Durdur" kontrolü başarısızdı: testin sahte yavaş cevabı durdurmayı
  dinlemiyordu, uygulama hatası değil; düzeltildi, 34/34). Tarayıcı iPhone tam set: 26 dosyada 598/598 geçti.
  Android modu yalnız listelerle ilgili dosyalar (t02, t06, t13, t24, t25): 134/134 geçti; Android tam set çalıştırılmadı. Telefonda denenmedi.

## 2026-12-08 · Claude · 2.22.4
- **Kullanıcının bulduğu hata (ekran görüntüsü, "bazen"):** Kelimeler ekranında alttaki sekme çubuğu ekranın ortasında, altında boş
  satırlar. Neden: klavye kapandıktan sonra iOS sayfa ölçüsünü bazen küçük bırakıyor. `js/main.js` `remeasure()` (yalnız iPhone):
  odak çıkınca, uygulamaya dönünce, klavye kapanınca yeniden ölçtürür (DEVIR_TESLIM §8). **Gerçek iPhone'da denenmedi.**
- **Kullanıcı:** "Karışık ne?", listeden ve kendi yazdığı kelimelerden hikâye, − / + ile kelime sayısı, yer değiştiren "Başka
  kelimeler", yeni türler (gizem, fantastik, korku, polisiye, gerilim) ve birden çok tür. Hikâye formu yeniden yazıldı
  (`js/screens/stories.js` `renderCreate`, `genreSheet`): Kelimeler (Kartlarımdan / Kendim yazayım / Kelimesiz, Hangi kartlar, Kelime
  sayısı) + Hikâye (Seviye, Uzunluk, Tür, Konu, Resimler). `js/prompts.js`: 15 tür, `MAX_GENRES = 3`, `genreLine`, `topicsFor`
  birleşim, Sürpriz Korku seçmez. Ayrıntı DEVIR_TESLIM §7.5. Rehber metinleri (`guide.js`) güncellendi.
- **Testler:** mantık 27/27 geçti (yeni: türler). Tarayıcı iPhone tam set: 26 dosyada 585/585 geçti (t09: − / +, sabit "Başka
  kelimeler", "Kendim yazayım", 3 tür sınırı, "Polisiye + Gizem" talimatta; t14: iki bölüm). Android modu (`LK_DEVICE=android`) tam set: 26 dosyada 586/586 geçti.
  Telefonda denenmedi. Gerçek Gemini ile çoklu tür hikâyesi yazdırılmadı.
- **Açık:** kullanıcı iPhone'da sekme çubuğunu ve yeni formu dener.

## 2026-12-07 · Claude · 2.22.3
- **Kullanıcı:** "kelime kartı hataları canımı sıkıyor". Kullanıcı denemeler için ayrı ücretsiz Gemini anahtarı oluşturdu (depo dışı
  `GEMINI_ANAHTAR.txt`); uygulamanın kendi talimatıyla 30 gerçek kart üretildi ve tek tek okundu (DEVIR_TESLIM §7.1 "2.22.3").
- **Düzeltilen:** 2.22.2'nin denetimi doğru örnekleri siliyordu (benim hatam: zu-mastarı, ekli biçimler) → `mentionsWord`.
  Türkçe çeviri hataları → her parçadan sonra Flash-Lite (düşünerek) çevirileri denetler (`ai.reviewTurkish`). Önekli fiil ailesine
  başka fiilin kelimesi → talimat + `tidyCard`. İki artikelli isim → tek artikel. Gemini süre sınırı 6 dk. Kart kuralları 8.
- **Gerçek anahtarla bulunan eski hata (2.11'den beri):** Gemini'nin dakikalık/günlük sınır cevabı "billing details" içerdiği için
  "kredi yok" sanılıyordu: yanlış mesaj, bekleme ve Flash-Lite'a geçiş yok (`ai.classify`). Kullanıcının "biz ücretsiz kullanmıyor
  muyuz?" sorusu büyük olasılıkla bu mesajdandı.
- **Yayın:** 2.22.2'nin Pages işi 45 dk sırada kaldı; `gh api -X POST …/pages/builds` ile yeniden başlatıldı (DEVIR_TESLIM §9).
- **Kullanıcı:** yeni simge için uygulamayı silip yeniden yükledi (07.12). Kart kaybı önemli değil: şu an kimse kullanmıyor, birkaç gün
  içinde birkaç kişiye verilecek → öncelik ciddi hatalar (DEVIR_TESLIM §13 madde 0).
- **Testler:** mantık 26/26 geçti. Tarayıcı iPhone tam set (26 dosya): ilk turda 545 geçti, 12 başarısız — t11, t22, t24 istek sayan sahte cevaplar yeni çeviri denetimini de saydı (sahte cevaplar güncellendi), t25 bilinen test ortamı çökmesi (ilk ekran yüklenmedi); bu 4 dosya yeniden 83/83. Son kod değişikliğinden önce koşan t01–t04 yeniden 152/152. t09 artık gerçek 429 metniyle ve çeviri denetimiyle sınanıyor. Android modu çalıştırılmadı (arayüz değişmedi).
  Gerçek Gemini: kart talimatı ve çeviri denetimi betikle denendi (telefonda denenmedi).

## 2026-12-07 · Claude · 2.22.2
- **Kullanıcı:** "kelime kartı hataları canımı sıkıyor, varsa hepsini düzelt". Talimatta hataya yol açabilecek yerler düzeltildi (`js/prompts.js`, kural 7: "EN AZ 3 anlam" yerine "yaygın anlamların hepsi, uydurma yok"; biçim çeşitliliği yalnız doğalsa; usage/collocations kelimeyi içerir; sonda öz-denetim). Kaydetmeden önce `model.tidyCard` (`js/ai.js` `prepareCards`): kelimeyi içermeyen örnek/usage/collocation, kelimenin kendisi olan eş/zıt/aile girdisi, tekrar eden anlam çıkar.
- **Cevaplanan:** "Dinle ve tekrar et" hiç yapay zekâ kullanmaz (telefonun ses tanıması; iPhone ana ekran uygulamasında önce denenmeli). Rol yapma sohbeti yalnız Flash-Lite ile yapılacak, Flash'a hiç geçmeyecek (kullanıcı güçlü modelin hakkını kartlara saklamak istiyor). Hangisinin önce yapılacağı kullanıcıya soruldu.
- **Testler:** mantık 25/25 geçti. Tarayıcı iPhone tam set: 26 dosyada 573/573 geçti. Android modu çalıştırılmadı (arayüz değişmedi). Gerçek Gemini ile denenmedi; kalan hatalar için gerçek kart görmek önerildi (anahtar dosyada ya da kullanıcının yedeği).

## 2026-12-07 · Claude · 2.22.1
- **Kullanıcının bulduğu hata:** "brühen" kartına "aufbrühen" karışmıştı (Verwendung "etwas brühen / aufbrühen", A1 "Ich brühe morgens immer Tee auf."). Neden: talimatta önekli fiillerin ayrı kelime olduğu yazmıyordu; 2.20'deki "ayrılabilen/ayrılamayan kullanım" kuralı genelleştirilmiş olabilir. Talimat netleşti (`js/prompts.js`, kural 6) ve kaydetmeden önce denetim eklendi (`model.keepOwnVerb`, `js/ai.js` `prepareCards`). Eski kartlar arka planda yenilenir.
- **Cevaplanan:** yeni simge için iPhone'da uygulamayı silip yeniden eklemek gerekir; önce yedek, sonra geri yükleme, anahtar yeniden (DEVIR_TESLIM §8).
- **Testler:** mantık 24/24 geçti. Tarayıcı iPhone tam set: 26 dosyada 573/573 geçti. Android modu çalıştırılmadı (arayüz değişmedi). Gerçek Gemini ile denenmedi.

## 2026-12-07 · Claude · 2.22.0 (2.21.2 yayınlanmadan buna katıldı)
- **Kullanıcının bulduğu hatalar:** Bugün'den açılan kitap × ile Hikâyeler'e dönüyordu → uygulama içi bağlantılar artık sekme değiştirmiyor, ‹/× hep geldiğin yere (`js/main.js`; hikâye kaydedilince okuyucu formun yerine geçer: `go(…, {replace})` yığından da çıkarır). Ekle'de ve tek kartlı Kelimeler'de "null" yazısı (2.20'de benim hatam: `replaceChildren(…, null)` / `append(null)`) düzeltildi. "gebrühtem" kartı sayfaya dönünce "Kartını yap" diyordu → kart görülen biçimi hatırlar (`seen`) ve okuyucu çekimli biçimleri tanır (`cardForms`). Kart çalışmada örnekler B2 ile başlıyordu (hikâye cümlesi en üstteydi) → hep A1'den.
- **İstekler:** işaretli kelimeler okuyucu menüsünden tek düğmeyle karta; okurken yapılan kartlar kitabın listesine (`list.bookId`); bekleyen bandı Bugün'den Ekle'ye; kelime kartında ‹ ve ⋯ kartın içinde; Profil sadeleşti (2.21.2); yeni simge C · L kartı (`icons/`, Android için `icon-maskable-512.png`).
- **Testler:** mantık 23/23. Tarayıcı iPhone: 26 dosyada 572 geçti, t11 (formu adresle açıyordu) güncellenip yeniden 28/28 → 574 geçti. Android modu: 26 dosyada 574/574 geçti. Yeni `t26_reader222` (17). Gerçek iPhone/Android ve gerçek Gemini ile denenmedi.
- **Not:** iPhone ana ekran simgesi yalnız uygulama yeniden eklenince değişir; ana ekrandan silmek verileri de silebilir → önce yedek (kullanıcıya söylendi).

## 2026-12-06 · Claude · 2.21.1
- **Android** (kullanıcı: "Android'de de her şey çalışmalı"): testlere Android modu eklendi (`LK_DEVICE=android`, `tests/browser/cdp.mjs`); t20 iki moda uyarlandı (Android'de geçmiş kaydı eklenir, telefonun geri tuşu sınanır). Android turunda tek gerçek sorun bulundu ve düzeltildi: ‹ geri Android'de `history.back()` kullanıyordu, 2.21 sekmeleriyle başka sekmenin ekranına düşebiliyordu → artık her iki telefonda açık sekmenin yığını (`js/main.js` `back`, `backTo`).
- **Cevaplanan:** uygulamada ödeme yok, gerekmiyor (ücretsiz Gemini); ücretli bir sağlayıcıya kredi yalnız onun sitesinde yüklenir. Uygulama bildirim göndermez; günlük hatırlatma küçük bir push sunucusu ister (karar kullanıcıda). Simge için 3 yeni seçenek hazırlandı (kart yığını / iki dil balonu / L kartı), kullanıcının seçimi bekleniyor. Önceki kayıttaki "kullanıcı Claude kredisi yükledi" yanlıştı (örnek olarak sormuştu), düzeltildi.
- **Testler:** mantık 23/23. Tarayıcı iPhone: 25 dosyada 538 geçti, t22 yerel sunucu yüzünden başlayamadı, tek başına 16/16 → 554 kontrol geçti. Android modu: 25 dosyada 551 geçti, t20'nin 3 iPhone'a özel kontrolü uyarlandı, t20+t25 yeniden 26/26 → 555 kontrol geçti. Gerçek Android telefonda denenmedi.

## 2026-12-06 · Claude · sürüm yok (geçmiş yeniden yazıldı)
- **Kullanıcının onayıyla** depo geçmişi yeniden yazıldı: 2.17–2.18 kayıtlarındaki `AGENTS.md` tarama satırında duran kişisel kelimeler çıkarıldı (`git filter-branch --tree-filter`, kelimeler depo dışındaki `../GIZLI_TARAMA.txt`'den okundu). Değişen tek şey o satır; son kaydın içeriği birebir aynı. 2.17 ve sonrası kayıtların kimlik numaraları değişti (örn. 2.21.0 = `7b7a12c`, 2.18.0 = `77904f4`); 2.16 ve öncesi aynı. `git push --force-with-lease` ile gönderildi, GitHub Pages yeniden yayınlandı (2.21.0 doğrulandı).
- **Kontrol:** yerel ve GitHub'daki 13 kaydın hiçbirinde kişisel kelime yok; kayıt mesajlarında ve yazar kimliklerinde hiç yoktu. Yerel eski nesneler silindi (`reflog expire`, `gc --prune=now`); tam yedek geçici klasörde bir bundle dosyası.
- **Kalan:** GitHub eski kayıtları tam kimlik numarasıyla bir süre gösterebiliyor (depo "Activity" sayfasındaki zorla gönderim kaydından ulaşılabilir). Tamamen silmek için GitHub Destek'e hassas veri kaldırma talebi gerekir (kullanıcı karar verir). Codex için: yerel depo zaten yeni geçmişte; başka bir kopyada çalışılıyorsa `git fetch` + `git reset --hard origin/main` gerekir.

## 2026-12-06 · Claude · 2.21.0
- **Sekmeler Instagram gibi** (`js/main.js`): kullanıcı Kelimeler › kart › Profil › Kelimeler'de kartın kaybolmasını sordu. Her sekmenin kendi ekran yığını var; dönünce son ekran, açık sekmeye dokununca ilk ekran.
- **Hız** (`js/ai.js`, `js/screens/add.js`, `js/quickadd.js`): kullanıcı eklemenin çok uzun sürdüğünü ve bitmediğini bildirdi. 5 kelime/istek, 2–3 istek aynı anda, süre sınırı 3/4 dk, süre aşımı tek yeniden deneme; ilerleme satırı model ve saniyeyi gösterir. Gerçek neden ölçülmedi (telefonda hangi model/kaç saniye bilinmiyor).
- **Claude** (`js/ai.js`, `js/screens/ai.js`): kullanıcı Claude kredisinin başkalarınca kullanılıp kullanılmadığını örnek olarak sordu (kredi yüklemedi; uygulama ücretsiz Gemini ile çalışıyor). Kart isteklerinde effort "low" → "medium"; model seçimi Haiku/Sonnet/Opus (tahmini 100 kart maliyetiyle); aylık sayaç model fiyatıyla; ücretli anahtarla eski kart yenileme yalnız kullanıcı açarsa (maliyet yazılır). Kredi yalnız o cihazda; "Başka telefonlara da bağla" bağlantısı krediyi paylaştırır.
- **Kart kalitesi** (`js/prompts.js`, kural 5): deyim anlamlarının hepsi (auf jeden Fall), doğal cümleler (iş bağlamına zorlama yok), doğal Türkçe çeviri, kısa açıklama. **Örneklerde numara yerine seviye** (`js/cardview.js`, kullanıcı istedi).
- **Sorulan:** uygulama kapalı/arka plandayken yenileme olur mu? Hayır; iPhone web uygulamasında kod yalnız uygulama ekrandayken çalışır (DEVIR_TESLIM §7.1).
- **Testler:** mantık 23/23 geçti. Tarayıcı tam set: 25 dosyada 552 kontrol geçti; t09'da 2 kontrol bilinçli değişen cümle ve effort ayarı yüzünden başarısızdı, test güncellenip t09 yeniden çalıştırıldı (51/51). Sonuçta 554 kontrol geçti; yeni `t25_tabs221` (18) dahil. Gerçek iPhone, gerçek Gemini ve gerçek Claude ile denenmedi.
- **Açık kalan:** yavaşlığın gerçek nedeni (kullanıcıdan ilerleme satırını iste); Claude ile gerçek kalite/süre ölçümü (kullanıcının onayı ve kredisiyle); geçmişi yeniden yazma kararı (bekliyor).

## 2026-12-06 · Claude · 2.20.0
- **Uzun listeler** (`js/screens/add.js`, `js/input.js`, `js/quickadd.js`, `js/state.js`): kutuya 500 kelime; 40'lık turlarla hazırlanıp tur tur kaydedilir; "Listeye de ekle" (+ Yeni liste sayfası) yeni kartları ve zaten var olan kelimeleri listeye koyar; günlük sınırda kalanlar listesiyle bekler (`pending[].listId`, `prepareWaiting`). Kullanıcı bir oyun/dizi için 500 kelimelik liste istiyordu.
- **Hikâyede kelime seçimi** (`js/screens/stories.js`): grup bütün havuz; uzunluğa göre 8–20 kelime; `smartPick` (önce tekrar zamanı gelenler, hikâyede geçmeyenler), "Başka kelimeler", aramalı "Listeden seç" (en fazla 25).
- **Kart kuralları 4** (`js/prompts.js`): kullanıcının "verspäten" kartı "sich verspäten" olmalıydı → dönüşlü fiil "sich" ile; yenilemede "beeilen" → "sich beeilen" aynı kartı düzeltir; örnekler farklı biçimlerde (Perfekt, ortaç, isim hali…); `family` (Wortfamilie) bölümü ve ayarı; anlam başına 1–2 Türkçe karşılık (kullanıcı onayladı). Testte "sich"siz cevap: `wrong-sich`.
- **Testler:** mantık 23/23 geçti. Tarayıcı tam set: 20 dosyada 454 kontrol geçti; t15 bildirim cümlesi değiştiği için başarısızdı (cümle eskisine döndürüldü); t04 yerel sunucu yüzünden çöktü, açık kalan test tarayıcıları yüzünden t06 ve t08 de başarısız oldu. Test tarayıcıları kapatılıp beşi (t24 dahil) yeniden çalıştırıldı: 100/100. Sonuçta 24 dosyada 554 kontrol geçti. Gerçek iPhone ve gerçek Gemini ile denenmedi.
- **Açık kalan:** gerçek Gemini ile uzun liste süresi ve "sich" kuralının kalitesi; eski commit'lerdeki kişisel kelimeler için geçmişi yeniden yazma kararı (kullanıcı henüz cevaplamadı).

## 2026-12-06 · Claude · 2.19.0
- **İnceleme.** Uygulama baştan sona okundu; bulgular kullanıcıya sunuldu, onayladıkları bu sürümde yapıldı. "Testler token harcıyor mu?" sorusu cevaplandı: yapay zekâ hakkı harcamaz (sahte cevaplar), asistanın token'ı yalnız sonucu okurken gider; kullanıcı testlerin sürmesine karar verdi.
- **Kelime kartı = kullanıcının kağıt kartları** (`js/cardview.js` yeniden yazıldı, `app.css`, DEVIR_TESLIM §7.7): ön yüz Formen / Verwendung / Typische Verbindungen / Beispiele / Hinweis, arka yüz Bedeutung (Türkçe) + sıklık / Çeviriler / Synonyme / Gegenteile / Hinweis. Yeni kart alanları `usage, collocations, synonyms, antonyms, note`, DE fiilde `grammar.praesens` (`js/model.js`, `js/prompts.js`; `CARD_RULES_VERSION` 3 → eski kartlar arka planda yenilenir). Katlanır "Diğer anlamlar ve örnekler" kalktı.
- **Ayarlar › Kart görünümü** (`js/settings.js`, `js/screens/prefs.js`): yazı boyutu, ön/arka yüz bölümleri (A1/A2 gibi düğmeler), örnek kartla canlı önizleme.
- **Kart ekranı sade** (`js/screens/words.js`): Quiz/liste yazıları ve ayrı düğmeler kalktı; "Bu kartı çalış" ve listeler ⋯ menüsünde. Düzenleme ekranında yeni alanlar; elle düzenlemede hikâye cümlesinin silinmesi düzeltildi; anlam sınırı 3 → 5.
- **Okuyucuda "Kartını yap"** (`js/screens/reader.js`): kullanıcı ~2 dk bekleyip sonuç görmemişti (Flash yoğunken sessiz bekleme). Artık geçen saniye ve bekleme görünür, panel kapanıp açılsa da sürer, bitince 6 sn'lik bildirim ve kelime metinde "benim kelimem" olur.
- **Arka plan:** erken testte doğru cevap tekrar aralığını büyütmez, test önce günü gelen kartları sorar (`js/srs.js`, `js/screens/quiz.js`); günlük ücretsiz sınır Google'ın gününe göre (`ai.quotaDay`, `bestOutToday`); eski kart yenileme yalnız Gemini anahtarıyla; "Cümleyi çevir" ve yedek SVG çizimleri Flash-Lite önce; bağlanırken gereksiz deneme isteği kaldırıldı (`js/ai.js`, `js/quickadd.js`).
- **Gizlilik:** tarama komutundaki kişisel kelimeler `AGENTS.md`'den çıktı; depo dışındaki `../GIZLI_TARAMA.txt`'den okunur (içeriği hiçbir yere yazılmaz).
- **Testler:** mantık 22/22 geçti. Tarayıcı tam set: 22 dosyada 493 kontrol geçti; t07 yerel sunucu yüzünden başlayamadı (bilinen Windows sorunu), tek başına yeniden çalıştırıldı ve geçti. Yeni `t23_cards219` (29 kontrol) dahil sonuçta 23 dosyada 515 kontrol geçti. t02, t12, t21, t22 yeni düzene uyarlandı. Gerçek iPhone ve gerçek Gemini ile denenmedi.
- **Açık kalan:** yeni kart alanlarının gerçek Gemini kalitesi; kullanıcının iPhone geri bildirimi; hikâyede listeden kelime seçimi ve 500 kelimelik liste kolaylığı (kullanıcının sorusu, DEVIR_TESLIM §13); eski commit'lerdeki kişisel kelimeler için geçmişi yeniden yazma kararı (kullanıcıya sorulacak).

## 2026-12-06 · Codex · 2.18.0 oturum devri
- **Tamamlandı.** İlk açılış adımları korundu ve dil seçiminden sonra örnek kart eklendi. Günlük hedef aynı kartı bir kez sayıyor. Kart ve kısa test ekranları sadeleşti. Hazır hikâye ve rehber doğrudan açılıyor. Eksik kelimeler yeniden denenebiliyor ve bekleyen hikâye kelimelerinin cümlesi korunuyor.
- **Commit ve yayın.** Uygulama `303c1c5` (geçmiş 06.12.2026'da yeniden yazıldı; bugünkü karşılığı `77904f4`) ile `main` dalına gönderildi. [GitHub Pages yayını](https://github.com/aslnekrem/linguakart/actions/runs/47650204143) başarılı. Canlıda `version.json`, `sw.js` ve Almanca hazır kitap doğrulandı.
- **Testler.** Devir sırasında mantık testleri yeniden çalıştırıldı, 19/19 geçti. Tam tarayıcı paketi 22 dosyada tek turda tamamlandı, 479/479 geçti. Gerçek iPhone ve gerçek Gemini ile denenmedi.
- **Sıradaki adım.** Gerçek iPhone’da yeni bir profille örnek kartı ve eski kurulum adımlarını dene. Aynı karta bakıp testte cevap verdikten sonra günlük hedefe yalnız bir kez eklendiğini kontrol et. Ardından gerçek Gemini ile, örneğin parkta geçen *Bank* kelimesinin kartında ilk anlamın ve kaynak cümlenin doğru olduğunu doğrula. Rol yapma sohbeti kullanıcı öncelik verdiğinde ele alınacak.
- **İlk incelemeden açık kalanlar.** Arka planda kart yenileme, ücretli bir sağlayıcı bağlıyken de istek gönderebiliyor. Gizli bilgi tarama komutunun kendisinde kişisel ifadeler var. İsteğe bağlı gerçek Gemini testi de çok uzun hikâye için uygulamanın 18 bölümlük hedefi yerine en az 25 bölüm bekliyor. Üçü de sonraki bakım için kayıtlı.

## 2026-12-06 · Codex · 2.18.0
- İlk açılışın mevcut adımları korundu. Dil seçiminden sonra çevrimdışı örnek kart denenebilir ve kişinin kendi kelimesi Ekle ekranına taşınır. Kartlarda önce bir örnek, isteğe bağlı ayrıntılar ve sade bir kısa test ekranı var.
- Günlük hedef aynı dilde, aynı gün bakılan ve testlerde cevaplanan farklı kartları birer kez sayar. Yedekleme bu ilerlemeyi taşır. Tekrar takvimini test cevapları belirler.
- “Hikâye oku” hazır kitaba, “Nasıl çalışır?” rehbere gider. Almanca örnek kitap eklendi. Bekleyen hikâye kelimesinin kaynak cümlesi kart hazırlanırken kullanılır. Kısmi yanıtta eksik kelimeler kutuda kalır ve yeniden denenebilir.
- Testler: mantık 19/19 geçti. İlk tarayıcı turunda 476 geçti, 2 başarısız. Eski kitap/adım sayıları ile kaynak cümleyi arayan test düzeltildi. Son tam turda 20 dosyada 415 kontrol geçti, 2 dosya yerel sunucu bağlantıyı reddettiği için başlayamadı. Bu iki dosya ayrı sunucuda yeniden çalıştırıldı ve 64/64 geçti. Sonuçta 22 dosyanın 479 kontrolü geçti.
- Açık kalan: gerçek iPhone ve gerçek Gemini ile deneme. Rol yapma sohbeti, dinle ve tekrar et ve FSRS önceki devirde bekleyen fikirler olarak kayıtlı.

## 2026-12-05 · Claude · 2.17.0
- Güncellemeler sessiz: bant ve "Güncelle/Sonra" sorusu kaldırıldı. Yeni sürüm arka plana geçerken/öne gelirken, iş yokken
  uygulanır; sonra "Yenilikler" (`js/updates.js`, `tools/build-sw.mjs`). Kullanıcı: "nasılsa güncellenecek, sormasın, ne değiştiğini söylesin".
- Eski kartlar arka planda Flash ile yenilenir (günde en fazla 48; geçmiş/listeler/öğrenildi korunur; elle düzenlenen kart değişmez)
  (`js/quickadd.js` `renewOldCards`, `gen`/`edited` alanları, `CARD_RULES_VERSION`). Flash-Lite'ın hazırladığı kart da sonra yenilenir.
- Ücretsiz Flash günde ~20 istek (Ekim 2026): uzun hikâyeler Flash-Lite önce; günlük sınırı dolan model o gün atlanır.
- Ortak çalışma: `AGENTS.md`, `docs/DEVIR_TESLIM.md` (depoya taşındı), bu günlük. Codex de geliştirmeye başlıyor.
- Testler: tam set 458/458 geçti (21 dosya; t19 gerçek sessiz güncelleme, t21 kart yenileme dahil); mantık 19/19. Telefonda denenmedi.

## 2026-12-05 · Claude · 2.16.0
- Kopyala-yapıştır yolu, "Kitap ekle", "Dosyadan ekle" kaldırıldı; bağlı değilken düğme anahtar rehberini açar.
- Gemini Flash önce + bekleme; kart talimatı: en az 3 anlam, örnekler anlamlara dağılır, sözlük biçimi, hikâye cümlesi bağlamı.
- Testler: tam set 444/447, kalan 3 test kaynaklıydı, düzeltildi (t02, t09 yeniden geçti). Gerçek Gemini ile ölçülmedi (anahtar yok).

## 2026-12-05 · Claude · 2.12–2.15
- 2.15: iPhone'da tek geçmiş kaydı (yana kaydırma ekran değiştirmez). 2.14: iPhone büyüme/basılı tutma menüsü kapandı.
  2.13: anahtar rehberi tam ekran, iOS 26 ana ekran adımları. 2.12: güncelleme bandı, GitHub Pages.
