# LinguaKart — Devir teslim (2.43.0, 01.01.2027)

Bu belge, işi devralan yapay zekânın (Claude veya Codex) ya da bir geliştiricinin hiçbir şey sormadan kaldığı yerden devam
edebilmesi içindir. Önce `../AGENTS.md` (ortak kurallar), sonra bu belge, sonra `GUNLUK.md` (son değişiklikler).
Bu belge herkese açık depodadır: kişisel bilgi yazma.

---

## 1. Durum özeti

| | |
|---|---|
| Uygulama | **LinguaKart 2.43.0** — İngilizce ve Almanca kelime öğrenme PWA'sı, arayüz Türkçe |
| Adres (canlı) | **https://aslnekrem.github.io/linguakart/** (GitHub Pages, `main` dalının kökü) |
| Kod | **https://github.com/aslnekrem/linguakart** (herkese açık). Yerelde `Desktop/LinguaKart/LinguaKart2/` = git deposu |
| Kullanıcılar | **Şu an kullanıcının kendisi dışında kimse kullanmıyor; birkaç gün içinde birkaç kişiye verilecek** (07.12.2026). Sonra yaklaşık 4–10 kişi; çoğu iPhone, **Android'de de her şey çalışmalı** (kullanıcının isteği, 06.12.2026). Veriler yalnız cihazda (IndexedDB), sunucu yok |
| Yapay zekâ | Herkes kendi **ücretsiz Gemini** anahtarını alır (uygulama içi tam ekran rehber). Claude/OpenAI anahtarı da olur (ücretli) |
| Geliştirenler | **Claude** (Claude Code) ve **Codex**, sırayla. Ortak hafıza: `AGENTS.md`, `docs/`, git geçmişi |
| Yayın | Her `main` push'u 1–2 dakikada canlıya çıkar; telefonlar yeni sürümü sessizce alır, sonra "Yenilikler" görür |

---

## 2. Ürün ilkeleri (kullanıcının açıkça istedikleri)

**01.01.2027, Almanca arşiv hedefi.** Kullanıcı hedefi 10.000 karta çıkardı. Almanca 08’in yereldeki
ilk 20 kartına ek olarak 1.000 kart daha istedi. 2.43.0 bu 1.020 kartı birleştiriyor. Şu an arşiv paketlerinde
6.020 Almanca kart var ve hedefe 3.980 kart kaldı. Resimli kartlarla birlikte toplam 6.120 Almanca ve
600 İngilizce hazır kart var. Önceki hedefle aynı sayım uygulanıyor. Arşiv 10.000’e geldiğinde resimli
kartlarla toplam 10.100 hazır Almanca kart olacak.

**20.12.2026, kelime arşivi.** Önce Almanca için 5.000 yeni kart hedefleniyor. İngilizceye bundan sonra geçilecek.
İlk üç pakette 500’er kart eklendi. Kullanıcı artık 1.000 kartı bir arada yayımlamak istiyor. Kullanıcı kaliteyi dosya boyutundan daha önemli buluyor,
gerekirse 100–200 MB arşiv de değerlendirilebilir. Kullanıcıdan dosya veya kelime listesi taşımasını isteme.
Arşiv için yeni menü yok. Kişinin kendi kartı öncelikli. Yeni kart gerektiğinde arşivde varsa oradan alınır.
Kitaptan seçtiği cümle kişisel kartında kalır. Arşiv kelimeleri kendiliğinden listelere, tekrara veya Quiz’e girmez.

**21.12.2026, model ve kullanım tercihi.** Kullanıcı Astra 6.3 Medium’a geçti. Kart üretimi ve kısa çapraz
kontrol için Claude Code’da Pro oturumuyla `--model claude-opus-5-5 --effort high` kullan. Yalnız hatalı veya
kuşkulu satırların ayrıntılarını iste. Tekrarları ve uzun araç çıktılarını azalt, test sonuçlarını özetle.
Geliştirirken ilgili testleri, yayından önce tam seti çalıştır. 500 kart ilk üç paketin boyutuydu. Yeni hedef aşağıda.
Kart metinlerini iletmek için Claude’un proje dosyalarına yazma yetkisi gerekmez.
Kullanıcı iş birliğini kolaylaştırmak istiyor. Ek erişim gerekirse ilgili dosya ve işle sınırlı tut.

**Önceki yayın (2.42.0).** Son 500 Almanca kartla 5.000 yeni Almanca kart hedefi tamamlandı.
Ardından İngilizce 01 için 500 kart eklendi. Resimli kartlarla birlikte toplam 5.100 Almanca ve 600 İngilizce hazır kart var.
İngilizce 01’de özgün örneklerle birlikte Tatoeba’dan seçilmiş ve gözden geçirilmiş çevirili cümleler kullanıldı.
[Kaynak ve lisans kayıtları](INGILIZCE_KAYNAKLARI.md) cümle kimliklerini ve telaffuz lisansını içerir.
Her kart için örnekler A1, A2, A2+, B1 ve B2 sırasıyla editoryal olarak seçildi.

**Önceki yayınlar.** 2.41.0 sürümünde 4.500 yeni Almanca kart ve 100 resimli Almanca kart vardı.
21.12.2026’da Claude Pro kotası dolunca kullanıcının isteğiyle ilk 500 kart 2.39.0’da yayımlandı.
30.12.2026’da kullanıcı devam edilmesini istedi. Almanca 05’in kalan 500 ismi 2.40.0 ile yayına gönderildi.
2.40.0 uzun bir GitHub Pages kuyruğunun ardından 31.12.2026’da canlıda doğrulandı (52817036204).
`de-05a.js` ve `de-05b.js` 500’er kart içerir. Örnek tekrarı iki dosya birlikte denetlenir.
05b için Claude Pro Opus 5.5 High 20 grupta 811.257 çıktı tokenı bildirdi. Codex başlıkları kontrol etti,
sözlük çekimlerini arşive aktardı, dil incelemesi ve düzeltme yaptı. Üretimde token tasarrufu görülmedi.
Kullanıcı 1.000 veya 2.000 kartlık yayınlar ve hazır sürümün bekletilmeden gönderilmesini istedi.
Almanca 06 paketi 1.000 isim ve A1–B2 seviyelerinde 5.000 Türkçe çevirili örnek içerir.
Claude Pro Opus 5.5 High taslak üretimini, Codex üç 25’lik grubu ve seçici dil denetimini üstlendi.
Kullanıcı Claude ile aynı şekilde çalışmaya devam edilebileceğini belirtti. Pro kotası dolunca
kalan işler 23.40 yenilemesinin ardından devam etti. Claude toplam 1.262.878 çıktı tokenı bildirdi.
Kullanıcı az token ve A1, A2, A2+, B1, B2 seviyelerinde doğal örnekler istiyor.
04 paketinin 120 yerel kartına 880 yeni isim eklendi. Claude Pro Opus 5.5 High yalnız metin taslakları
hazırladı. Codex sözcükleri seçti, sözlük biçimlerini işledi, örnekleri düzenledi ve projeye ekledi.
İki dosyada da ortak çalışma var. 500’lük içe aktarma sınırını koru. Yeni paketi iki grupta test et.
İnceleme metninin kısalması üretim maliyetini ölçmez. 40 grupta 880 taslak için Claude oturumlarının
bildirdiği toplam çıktı 862.925 token. Gelecek partilerde üretim tüketimini ayrıca izle.
`node tools/de-review.mjs` yeni isimlerde benzer kalıpları, basit seviyede ağır ifadeleri ve üst seviyede
zayıf ilerlemeyi işaretler. Her onuncu kartı da örnekler. Bu yalnız kısa ikinci incelemedir, seviye tespiti
veya çeviri doğrulaması yapmaz. Anlamı, doğal çeviriyi ve zorluk artışını yazarken ayrıca denetle.
Yalnız sözcük sıklığından seviye çıkarma. Almanca cümleleri ve Türkçe çevirileri özgün yaz.
Kullanıcı süreyi ve token tüketimini düşürmek istiyor. Önce mevcut kartları, artikelsiz ve “sich”siz biçimleri ve alternatif yazımları
dışarıda bırak. Yeni dosyaları arşiv dizinine ekle. Birim testinde sayıyı, çakışmaları, içeriği ve bağlantısız
hazırlamayı denetle. Her 500 kartlık paketi tek başına içe aktarma sınırında test et.
Bu iş bölümü uygulamaya abonelikle giriş eklemez. Kişisel kartları, kullanıcı metinlerini veya yedekleri paylaşma.

**19.12.2026 önceliği.** Kullanıcı önce hataların bulunup giderilmesini, ardından uygulamanın kolay anlaşılır, kolay
kullanılır ve görsel olarak özenli olmasını istiyor. Benzer uygulamalardaki güncel gelişmeleri inceleyip somut öneriler sun.
Bu istek, daha önce ertelenen özellikleri onayladığı anlamına gelmiyor.

1. **Sadelik ve zahmetsizlik her şeyden önce.** "Çok zahmetli olmaması ve sade olması en önemlisi." Elle kopyala-yapıştır,
   başka uygulamaya gidip gelme, çok adımlı yollar istenmiyor (2.16'da kaldırıldı).
2. **Az yazı.** Kısa cümleler; uzun açıklama yerine resimli/adım adım gösterim.
3. **Ücretsiz.** Para gerektiren hiçbir şey onaysız eklenmez. Resimler ücretsiz servisten.
4. **Öğrenme kalitesi.** Yanlış/eksik anlam, kötü çeviri, hikâyede hatalı dil kabul edilmiyor. Kalite için beklemek sorun değil.
   Kullananlar "boşuna zaman kaybetmesin": eski kartlar da yeni kurallarla yenilenir (2.17).
5. **iPhone'da uygulama gibi davranmalı** (§8). Kullanıcı gerçek iPhone'da dener; masaüstü testleri bunları göstermez.
6. **Sorusuz güncelleme.** Güncelleme zaten uygulanacağı için kullanıcıya sorulmaz; uygulandıktan sonra ne değiştiği gösterilir (2.17).
7. **Kelime kartı = kullanıcının kendi kağıt kartları (2.19, §7.7).** Ön yüz hedef dil, arka yüz Türkçe; her bölüm
   Ayarlar'dan açılıp kapanır, yazı boyutu seçilir. Kartta katlanmış "aç" bölümü yok (her seferinde basmak istenmiyor),
   gereksiz bilgi yazısı yok ("Henüz Quiz'de sorulmadı", "Hiçbir listede değil"); işlemler ⋯ menüsünde.
8. **Süren iş uygulamanındır, ekranın değil (2.30).** Kullanıcı (13.12.2026): "o ekranda bir şey yapmışsak, kart oluşturma gibi,
   arka planda veya o ekranda çalıştığını bilelim … başka bir ekrana geçip tekrar döndüğümüzde sanki o işlem hiç yapılmamış gibi
   oluyordu" ve "beklerken başka bir ekrana geçersen uygulama birazdan seni istemeden başka bir ekrana götürüyordu". Kural: uzun
   süren her iş (yapay zekâ, resim) `tasks.js` ile kaydedilir (§6). Ekrana dönünce sürdüğü görünür ("Durdur"); başka ekrandayken
   alttaki çubukta görünür. Bitince kişi başka yerdeyse uygulama onu hiçbir yere götürmez: çubukta "hazır" satırı çıkar, dokununca
   açılır, × kapatır. Yeni bir uzun iş eklerken bu kuralı uygula.

---

## 3. Kullanıcıyla çalışma kuralları

- Türkçe, **emojisiz**, sade; teknik terimi açıklayarak. Kullanıcı yazılımcı değil ama dikkatli bir deneyici.
- Test sonuçlarını dürüst yaz: **geçti / başarısız / çalıştırılmadı**. Telefonda denenmeyeni "denenmedi" de. Hata yaptıysan kabul et.
- **Süreyi gerçekçi söyle** (tam tarayıcı testi ~10–12 dk; "birkaç dakika" deme). Uzun işi başlatırken süresini söyle.
- Geliştirirken yalnız ilgili testler; tam set yayından önce (veya gezinme gibi her yeri etkileyen değişiklikte).
- Yön kararlarını kullanıcı verir; öneri isterse kısa ve öncelikli sun. Yeni tercih, karar veya mimari değişiklik olduğunda devir belgesini güncelle. Her işin sonunda `GUNLUK.md` kaydı ekle.
- **Kullanıcının eleştirisi (08.12.2026):** "bu gibi hataları nasıl göremiyorsun" (Quiz düğmesi hep "5 soru", "Baştan oku"dan sonra
  "Okundu") ve "hiçbir fikri söylemiyorsun neredeyse". Bir değişikliği bitti saymadan önce değişen ekranları bir kullanıcı gibi
  gez (ekran görüntüsüyle): ekrandaki her sayı ve yazı seçilenle uyuşuyor mu, her düğme adının söylediğini yapıyor mu. Testin
  hatayı "beklenen" diye onaylamasına dikkat (eski testte "5 soruyla başla" denetleniyordu). Kullanıcı kullanımı kolaylaştıran ve
  görünümü güzelleştiren fikirler bekliyor: her turda düşünülmüş birkaç öneri, bir tavsiyeyle.
- **Kullanıcının eleştirisi (13.12.2026):** önerdiğim bir fikir (Bugün › "Kelimelerin" sayısına dokununca kelimeler açılır) 2.25'ten
  beri uygulamadaydı; kullanıcı: "geliştirdiğin uygulamayı bilmiyor musun?!" Kural: bir fikri önermeden önce kodda ara (grep, ilgili
  ekran) ve §4'e bak: yapıldı mı, reddedildi mi ("İstenmedi"), daha önce önerilip cevap mı bekliyor. Cevap bekleyeni "yeni" diye
  sunma, "bekleyenler" diye ayrıca hatırlat. Önerdiklerini GUNLUK kaydına yaz ki sonraki tur görsün.
- Kullanıcının tarayıcısını, verisini asla kapatma/silme. Yalnız kendi test süreçlerini durdur.
- Güvenlik ve gizlilik kuralları `../AGENTS.md`'de. Eski bir Gemini anahtarı sohbette paylaşılmıştı; kullanıcı onu sildi
  (05.12.2026'da denendi: 401). Gerçek anahtarla deneme yalnız ortam değişkeniyle (`LK_GEMINI_KEY`), ekrana yazdırmadan.

---

## 4. Kararlar ve kaldırılanlar (tekrar önerme)

| Ne | Karar |
|---|---|
| Kopyala-yapıştır yolu (Claude'da aç / ChatGPT'de aç), "Kitap ekle", "Dosyadan ekle" | 2.16'da kaldırıldı (`js/bridge.js` silindi) |
| Güncelleme bandı ve "Güncelle / Sonra" sorusu | 2.17'de kaldırıldı: güncelleme sessiz, sonra "Yenilikler" |
| Uygulamayı CLI (Claude Code / Codex) üzerinden yapay zekâya bağlamak | İstenmedi (bilgisayar sunucusu gerekir, kişisel abonelik paylaşılamaz) |
| Ücretli resim anahtarı | 2.8'de kaldırıldı; resimler ücretsiz |
| iPhone'da "Panodan yapıştır" düğmeleri | 2.13'te kaldırıldı (iOS'ta çalışmıyor); kutuya basılı tut › Yapıştır |
| Seviye / "seviye atlama", bölüme kendi resmini ekleme | İstenmedi |
| App Store / Google Play | Şimdilik değil |
| Barındırma | GitHub Pages (reklamsız, ücretsiz) |
| Kartta "Diğer anlamlar ve örnekler" katlanır bölümü (2.18) | 2.19'da kaldırıldı: her şey açık, ayarlarla seçilir |
| Kart ekranında Quiz/liste bilgi kutusu, ayrı "Bu kartı çalış" / "Listeler" düğmeleri | 2.19'da kaldırıldı; ikisi ⋯ menüsünde |
| Safari'de 7 gün açılmayınca veri silinmesine karşı yedek hatırlatması | İstenmedi: kullanıcı herkese ana ekrana eklemeyi önerecek |
| Profil'de "Eski uygulamadan aktar", "Güncellemeleri kontrol et", depolama bilgisi satırı | 2.21.2'de kaldırıldı (kullanıcı onayladı); açılıştaki kendiliğinden eski veri teklifi duruyor |
| Liste satırlarında × (listeden çıkar), liste ekranında sürekli duran yazı kutusu (2.22.5) | 2.23'te kalktı (kullanıcı: "hepsinin yanında çarpı olmasına gerek yok, üç nokta içine sil özelliği"): ekleme ve çıkarma ⋯ menüsünde |
| Kelimeler'de "Tümü" ve "Son eklenenler" çipleri, "Yeni" adı | 2.23'te kalktı (satır iPhone'a sığmıyordu, "Yeni" ile "Son eklenenler" karışıyordu): çipler aç/kapa, "Yeni" = "Sorulmamış"; "Son eklenenler" yalnız kelime ekledikten sonra ilk çip olarak görünür |
| Testleri seyrek çalıştırmak | Gerek yok: testler yapay zekâ hakkı harcamaz (sahte cevaplar), yapay zekâ asistanının token'ı yalnız sonucu okurken gider. Kural aynı: geliştirirken ilgili testler, yayından önce tam set (06.12.2026) |

**19.12.2026, 2.30.1 sonrası.** Kullanıcı önce bulunan hataların giderilmesini istedi. Önceki öneriler (“Seçtiklerimi çalış”,
karıştırılan kelimeleri birlikte gösterme ve yazım farklarını renkle vurgulama) şimdilik istenmedi. Quiz puanlama düzeltmesi
2.30.2'de yapıldı (§7.6).

**20.12.2026, doğrudan yayın.** Kullanıcı hazır olan sürümlerin bundan sonra ayrıca onay beklemeden
yayımlanmasını istedi. Tam testleri ve iki güvenlik taramasını tamamla, yayımla ve canlı sürümü doğrula.
Resimli Oyun için farklı konularda yeni gerçekçi sahneler istiyor.

**20.12.2026, yeni oyunlar.** Kullanıcı fotoğraf tarzındaki çiçekçi ve oturma odasını beğendi ve aynı tarzda
yeni oyunlar istedi. Bu iki sahneye kamp ve fırın eklendi. Önceki üç sahne korunuyor.

**20.12.2026, görsel tarzı.** Kullanıcı 2.32.0'ın doğrudan yayımlanmasını, çalışma masası, mutfak ve plajın
korunmasını istedi. Yeni sahnelerde gerçekçi, fotoğraf gibi görseller tercih ediyor. Çiçekçi ve oturma odası
örnekleri 2.32.0'a dahil değil.

**20.12.2026, Resimli Oyun ve Quiz.** Kullanıcı 2.31.0'da sürüklemeyi beğendi. Sürükleme açıklaması istemiyor.
Daha küçük kelimeler resmin içine yerleşsin ve Quiz ayarlarının hangi çalışmaya ait olduğu belli olsun.
2.32.0'da iki sahne daha eklendi. Bu istekteki sadeliği yeni sahnelerde de koru.

**19.12.2026, Resimli Oyun.** Kullanıcı kendi kartlarındaki kelimeleri resimdeki nesnelerle eşleştirme oyununu istiyor.
Özellikle zorlandığı kelimelerden veya hikâyedeki gibi seçtiği listeden bir sahne oluşturulmasını önerdi.
“Tamamlamak” gibi tek bir nesneyle gösterilemeyen anlamlar elenmeli. Ekranı yeni düğmelerle doldurmadan seçenekler
bir arada sunulmalı. Ek ücret ve bilgisayara kurulum gerektirmeyen yollar tercih ediliyor. Kullanıcı görselleri önceden
hazırlayıp uygulamada kalıcı tutmayı da önerdi.

Kullanıcı 1–5. maddelerle başlamayı onayladı. Bir sahnede 10 kelime, sürükleyip bırakma ve doğru eşleşmeyi gösterme,
kalıcı hazır kart arşivi ve kitaplardan cümle biriktirme. Kullanıcı ilk örneği incelemek için 2.31.0'ın yayımlanmasını istedi (§7.6). Kullanıcı
ilk aşamada 100 sahne olasılığını sordu. Örnekleri mutfak, araba, bilgisayar, salon, ofis, toplantı odası, masa üstü,
sınıf ve kitaplık. Önce ilk sahnenin iPhone'da denenmesi önerildi. 500 sahne hedefi ileride değerlendirilecek. Kelime arşivine 2.35.0 ile başlandı. ChatGPT Plus ile doğrudan giriş konusu soruldu, bu sürümde bağlantı eklenmedi.
Kişisel kartlar ve kitaplardan biriken kullanıcı cümleleri depoya girmez.

**Bekliyor (kullanıcı isteyince):** rol yapma sohbeti, dinle ve tekrar et (önce iPhone'da ses tanıma denenmeli), FSRS.
06.12.2026'da kullanıcıya açıklandı, karar bekliyor: günlük hatırlatma bildirimi (ücretsiz küçük sunucu, örn. Cloudflare Workers;
sunucu kart sayısını bilmez → genel mesaj), gerçek Gemini ile kalite ölçümü (anahtar depo dışı dosyada), Ayarlar'da ses seçimi
(cihazın kendi sesleri, iPhone'da indirilebilir "Gelişmiş/Premium" sesler). (Simge 2.22'de seçildi: C · L kartı.)

**Kullanıcının 08.12.2026 kararları (2.23 sonrası fikir listesi):** seçti ve 2.24'te yapıldı: Bugün'de tek "Bugünkü çalışma"
düğmesi, kart çevrilirken dönme hareketi, Bugün'de haftanın 7 günü, Kelimeler'de A–Z harf şeridi. **Fotoğraftan kelime ekleme:**
"iyi fikir ama şimdilik beklesin" (sonra; Gemini resim okur, ücretsiz sınırda önce denenmeli). **Seçilmedi** (kullanıcı isterse):
hoş geldini 7 adımdan 4'e indirmek, Listeler'de ilerleme çubuğu ve renk. Quiz'de listenin %20'si, **en az 5, en çok 30** kuralını
kullanıcı onayladı ("uygun").

**Kullanıcının 08.12.2026 akşamı istekleri (2.25'te yapıldı, §7.6):** (1) kelime uygulamalarındaki gibi kart çalışma: kart çıkar,
çevrilir, "biliyorsak bir tarafa bilmiyorsak diğer tarafa kaydırsak", listede, bütün kelimelerde ve Bugün'de tekrar günü gelenler
için; (2) kelimenin ne kadar oturduğunu gösteren işaret (Yeni / Öğreniliyor / İyi / Kalıcı) Kelimeler'de, kartta ve Bugün'de bir
sayı; (3) "Biliyorum / Bilmiyorum" tekrar takvimine yazılsın; ama **"biliyorum demek o kartı öğrendiğim anlamına gelmez, bir kartı
cidden çok fazla tekrar etmek gerekli"** → aralıklar yavaşladı (1, 2, 4, 7, 12, 20, 35, 60…; "Kalıcı" için 8 doğru). Önerilen
"Quiz sonunda Sıradaki adıma geç" düğmesine kullanıcı cevap vermedi (bekliyor).

**Kullanıcının 09.12.2026 istekleri (2.26'da yapıldı, §7.2):** (1) **en önemlisi, "kalıcı çözümler":** kelime ekleme zaman alıyor;
"eklendi diye popup kaybolmasın, biz çarpıya basalım"; bazen eklenmiyor ama ilerleme kayboluyor ("10/48'di sonra kayboldu");
başka ekrana geçip dönünce süreç "hiç talep gönderilmemiş gibi" kayboluyor; o sırada üstte kırmızı bir şerit çıkıyor ("neden
orada"). (2) Kelimeyi bir listeden başka listeye kolayca aktarmak/kopyalamak. (3) Liste ⋯ "Yeni kelime ekle" sayfası klavyenin
altında kalıyordu ve tek kelime alıyordu: **"en az 5 tane"** (daha fazlası için Ekle ekranı). (4) Listede küçük bir **oynat
düğmesi**: bütün liste Biliyorum/Bilmiyorum kartlarıyla, **karışık sırada**; "Bugün sayfasında olmasına gerek yok". (5) "Yeni
fikirler bekliyorum, illa ben mi fikir üreteyim" (§3: her turda düşünülmüş öneriler, bir tavsiyeyle). Ayrıca ekran görüntüsünde
yine sekme çubuğu ekranın ortasında (2.22.4 sorunu sürüyor, §8).
**Kullanıcının 2.26 fikirlerine cevabı (09.12.2026, 2.27'de yapıldı):** okuyucudan eklenen kelimeler aynı arka plan işine: **"evet"**
(önce "bunu da denetle … düzeltilmesi gereken bir şey varsa yap"); kart çalışma sonunda "Zor kelimeler" listesine kaydet: **"yap
bakalım"**; fotoğraftan kelime ekleme: **"bu yine beklesin"** (önerme, kullanıcı isteyince). Dinleyerek tekrar ve Bugün'de
haftalık özet: cevap yok (bekliyor). Ardından: **"ekranda görünümü nasıl güzelleştirebileceğini düşün, fikir üret"** — 2.27 sonunda
önerilenler GUNLUK 2.27.0 kaydında.
**Kullanıcının 2.27 görünüm fikirlerine cevabı (09.12.2026, 2.28'de yapıldı):** kart destesi + tur sonunda bir saniyelik konfeti
("Hareketi azalt" açıksa yok): **"mantıklı, lütfen bunu yap"**; Hikâyeler'de iki sütunlu kitap rafı, büyük kapaklar, ilerleme kapağın
altında ince çizgi: **"cidden çok güzel olur"**; Bugün'deki hafta daireleri o gün ne kadar çalışıldıysa o kadar dolsun: **"bu da çok
güzel olur"**; Almanca artikel renkleri (der mavi, die kırmızı, das yeşil; kartta, Kelimeler'de, kart çalışmada) ve İngilizcede
kelime türü için ince renkli şerit: **"bunu da yap"**. Boş ekranlara çizim ve kelime kartına resim: cevap yok (önerme sırası
kullanıcının).
**Abonelik sorusu (09.12.2026):** kullanıcı "ChatGPT ve Claude Pro'm var, bunları ücretsiz bağlamanın gerçekten hiçbir yolu yok mu"
diye sordu. Cevap: abonelikler (ChatGPT Plus, Claude Pro) uygulamaların kullandığı API'yi içermez; API ayrı ve kullandıkça ücretli.
Telefondaki uygulamadan aboneliğe resmî ve ücretsiz bir yol yok. Tek yol bilgisayar üzerinden: Claude Code / Codex aboneliğiyle
bilgisayarda çalışır; küçük bir yerel sunucu uygulamanın isteğini ona iletir (bilgisayar açık olmalı, telefon aynı ağda ya da bir
tünelle; yalnız kullanıcının kendi kullanımı, başkalarına verilemez, kullanım koşulları kişisel kullanım içindir). Daha önce
"İstenmedi" (aşağıdaki tablo). Öneri: Gemini ücretsiz kalsın; kullanıcı isterse yalnız kendisi için bilgisayar köprüsü ayrıca
konuşulur. **Kullanıcı: "evet, Gemini ücretsiz kalsın"** (09.12.2026, karar).
**Ara geçiş sorusu (09.12.2026, karar bekliyor):** kullanıcı, uygulamada biriken kartları bilgisayarda Claude ile (resimli vb.)
düzenleyip sonra uygulamaya geri yüklemeyi; Claude'un bir seferde kaç kartı inceleyebileceğini ve resimli kitap yapmanın zor olup
olmadığını sordu. Cevap: uygulama değişmeden mümkün — Profil'deki yedek dosyası (`buildBackup`) bilgisayara gelir, Claude kartları
düzeltir (`updatedAt` yeni) ve yeni kitabı resimleriyle ekler, telefonda "geri yükle / birleştir" (`applyMerge`: aynı kimlikli ve
daha yeni kart güncellenir, yeni kitaplar resimleriyle eklenir). Bu canlı bağlantı değil (tablodaki "İstenmedi" o), uygulamaya yeni
adım eklenmez; yalnız kullanıcının kendi kullanımı. Kartlarda resim alanı yok: kart resmi için önce uygulama değişikliği gerekir.
Claude kendisi fotoğraf/resim üretemez; basit SVG çizimler (PNG'ye çevrilir) ya da uygulamanın kullandığı ücretsiz resim servisi.
Önerilen ilk deneme: 20 kart + kısa resimli bir kitap, önce tarayıcıda denenir. Dosya depo dışında, `Yedekler/` dışında bir
klasörde durmalı (kişisel veri).
**Deneme yapıldı (10.12.2026):** kullanıcı yedek yolunu değil, Claude'un kendisinin hazırlamasını istedi ("sen oluştur"), yalnız
bilgisayarda görmek için (~50 sayfa, hikâyeye özel 20 resim, 20 kart). Depo dışında `Desktop/LinguaKart/Deneme-kitap/` (depoya
girmez): `hikaye.json` (B1, 20 bölüm, ~4400 kelime ≈ iPhone boyunda 45 sayfa), `resimler/` (uygulamanın ücretsiz resim servisi,
45 sn arayla; servisin logosu var, karakterler resimden resme tutarsız olduğu için yer/nesne sahneleri), `kartlar.json` (20 Almanca
kart, `parseCardPack` uyarısız), `yukle.html` (uygulamanın kendi `parseStory`/`parseCardPack`/`db.write` koduyla aynı adresteki
uygulamaya yazar; sabit kimlikler, yeniden açınca çoğaltmaz), `Ac.bat` (yerel sunucuyu başlatır, sayfayı açar). Kullanıcının
değerlendirmesi bekleniyor; beğenirse sonraki adım (telefona taşıma, büyütme) konuşulur. Bulunan iki uygulama hatası §13 madde 10–11.
**13.12.2026 (2.28.1 ile):** kullanıcı düğmelerin basınca tepki vermesini istedi (2.28.1'de yapıldı) ve görsel iyileştirme /
sadeleştirme fikri sordu. Önerilenler (karar bekliyor): (1) işi yapan düğme sonucu kendisi gösterir: "Kaydet", "Kartını yap",
"Listeye ekle" bir an yeşil ✓ olur (şimdi sonuç yalnız alttaki bildirimde) — önerilen; (2) çalışmadan Bugün'e dönünce hedef halkası
ve günün dairesi dolarak artar (Hareketi azalt'ta anında); (3) Bugün › "Kelimelerin" kutusundaki sayıya dokununca o kelimeler
açılır (ör. 8 Öğreniliyor); (4) sadeleştirme: Bugün'de tekrar için iki düğme var ("Tekrara başla" = Quiz, "Kartlarla hızlı
tekrar" = kaydırmalı kartlar), hangisi kalsın ya da ikisi mi kalsın kullanıcının kararı. Titreşim: iPhone'da web uygulaması
titreştiremez (Safari izin vermiyor), Android'de olur.
**Kullanıcı (13.12.2026):** (1) düğme sonucu kendisi gösterir ve (2) halkalar dolarak artar: "ikisi birden olsun, hadi yap"; (3) ve
(4) "şimdilik böyle dursun". Ayrıca: "hata varsa ben sana söylerim ama sen de araştır lütfen hataları" → 2.29'da §13 madde 10–11
düzeltilir ve ekranlar baştan sona gezilip hata aranır. **Yapıldı: 2.29.0** (GUNLUK 13.12.2026).
**Kullanıcı (13.12.2026, 2.29 sonrası; 2.30'da yapıldı):** (1) süren işler kaybolmasın, beklerken başka ekrana geçince uygulama
kişiyi bir yere götürmesin → §2 madde 8 (genel kural). (2) Ekle ekranında 48 kelime ekleyip uygulamayı kapatıp açınca "48 kelime
hâlâ oradaydı": "topluca silecek küçük bir ×" ya da daha kolay, daha mantıklı bir düzen → sonuç kutusu kısa (en çok 5 kart;
fazlasında son 3 + "N kartın hepsini gör"), **uygulama yeniden açılınca kendiliğinden gider** (2.26'daki "× ile kapanana kadar
durur" yalnız aynı açılış için geçerli); kutuda 2+ kelime varken "Hepsini sil" (3'ten fazlaysa onay sorar). (3) "Geliştirdiğin
uygulamayı bilmiyor musun" (§3 kuralı). (4) Yeni fikir istedi: 2.30 sonunda önerilenler GUNLUK 2.30.0 kaydında (karar bekliyor).

---

## 5. Klasörler

```
Desktop/LinguaKart/
  LinguaKart2/            ← UYGULAMA = GitHub deposu (YALNIZ bu klasör yüklenir)
    AGENTS.md             ← ortak kurallar (Codex otomatik okur; Claude ../CLAUDE.md üzerinden)
    docs/DEVIR_TESLIM.md  ← bu belge
    docs/GUNLUK.md        ← ortak değişiklik günlüğü (en yeni üstte)
  CLAUDE.md               ← Claude'un otomatik okuduğu dosya: AGENTS.md'yi içe alır
  AGENTS.md               ← Codex bu klasörde açılırsa diye kısa yönlendirme
  PLAN_LinguaKart2.md     ← eski geçmiş kaydı (2.0–2.12)
  server.py, Baslat_*.bat/command ← evde Wi-Fi deneme sunucusu (port 8765) + PC'ye yedek (artık az gerekir)
  Yedekler/               ← telefonların PC yedekleri — KİŞİSEL VERİ, asla yükleme
  LinguaKart_1_14_64_Guncel/, _Arsiv_Eski_Hikaye_Gorselleri/, index.html ← eski 1.x uygulama ve arşiv (dokunma)
  LinguaKart2_Netlify_YUKLE/, LinguaKart2_Netlify_YUKLENMEDI.zip ← eski elle yükleme paketi (gereksiz; sormadan silme)
```

---

## 6. Mimari (`LinguaKart2/`)

Derleme yok: düz HTML/CSS/JS (ES modülleri), hash yönlendirme. Tek stil dosyası `app.css` (açık/koyu tema; EN mor, DE yeşil).

| Dosya | Görev |
|---|---|
| `index.html` | kabuk, alt menü (`.tabbar`), viewport (büyütme kapalı), ilk boyamadan önce tema/dil |
| `js/main.js` | `ROUTES` (`fullscreen` alt menüyü gizler), `go/back/backTo` (iPhone'da tek geçmiş kaydı, §8), açılış sırası, `VERSION`, kart yenilemeyi başlatır. **2.21 Instagram gibi sekmeler:** her sekmenin kendi ekran yığını (`tabStacks`); sekmeye dönünce son ekranı açılır (`tabTapped` sekmesiz ekranı, örn. kelime kartını, o sekmeye bağlar), açık sekmeye dokununca ilk ekranına (`restartTab`), oradaysa en üste; dil değişince yığınlar silinir. **2.22:** uygulama içi bağlantılar sekme DEĞİŞTİRMEZ (açık sekmenin yığınına eklenir; ‹ ve × hep geldiğin yere döner — kullanıcı: "Bugün'den açtığım kitap Hikâyeler'e dönüyor"); yalnız alt menü sekme değiştirir. Yanan sekme ekranın kendi sekmesi, yoksa önceki ekranın yanan sekmesi (`litTab`); okuyucunun × düğmesi `back()` |
| `js/ui.js` | `h()`, `fill()` (null yazmaz), `sheet`, `toast`, simgeler, `canReadClipboard()` (iPhone'da false), `gesturestart` engeli. **2.26:** bildirimler (`toast`) ekranın **altında** (sekmelerin üstünde; iOS 26 üstteki sabit öğeye göre durum çubuğunu boyuyordu → "kırmızı şerit"); bir pencere açıkken pencerenin içinde (`.sheet-toasts`), pencere kapanınca altta devam eder (`handOnToast`); hata en az 6 sn. `fitLayer()`: penceredeki yazı kutusu odaktayken `#layer`'a görünen alanın ölçüsü (`--vvh`, `--vvtop`, `visualViewport`) yazılır, pencere klavyenin üstünde durur. 2.29 `doneFlash(el, yazı, { ms, stay })`: düğme bir an yeşil ✓ + kısa yazı ("Kaydedildi"), bu sırada kapalı; başka biri düğmeyi yeniden çizerse yeşil hemen gider, eski yazı geri gelmez |
| `js/addjob.js` | **2.26 kelime ekleme işi**: kişi+dil başına TEK iş, ekranlardan bağımsız, `localStorage` `lk2.addJob.<dil>` + kelimeler bekleme listesinde (`pending`, listesiyle). 5'erli paket (`ai.CHUNK`), Gemini'de 2, diğerlerinde 3 paralel; her paket hazır olunca hemen kaydedilir. Geçici hata (ağ, süre, sunucu, meşgul, bozuk cevap) → "bekliyor", 20 sn / 1 dk / 3 dk sonra ve uygulama yeniden açılınca/ağ gelince kendiliğinden devam; günlük sınır → kalanlar yarına (`queueForTomorrow`); başka hata → durur, kalanlar kaybolmaz ("Devam et"). Dil değişince duraklar, o dile dönünce sürer; uygulama kapanırsa açılışta sürer (`resumeJob`). `startJob`, `stopJob`, `retryJob`, `dismissJob`, `undoJob`, `onJob`. Testte `ai.timing.scale` beklemeleri kısaltır |
| `js/tasks.js` | **2.30 süren işler** (§2 madde 8): `beginTask(key, {title, href, sub, clock})` işi kaydeder; iş nesnesinde `signal` (durdurma), `set`, `end`, `stop`, `ready({title, sub, open})`. Ayrıca `onTasks`, `getTask`, `running`, `openTask`, `dismissTask`, `onScreen(href)`. Sürerken satır yalnız başka ekranlarda `#jobbar`'da görünür (kendi ekranında ekranın düğmesi "Durdur" olur); bitince kişi o ekrandaysa sonuç orada açılır, değilse "hazır" satırı her ekranda kalır (dokununca `open`, × kapatır). Kayıt bellekte: uygulama kapanırsa bu işler gider (kelime ekleme işi gibi devam etmez). Kullananlar: Hikâye oluştur (`story`), Bugünün hikâyesi (`daily-story`), anlama soruları (`questions:<id>`), Ekle "Eklemeden önce göster" (`review-cards`), liste ekleme önizlemesi (`list:<id>`, hazır: `list-ready:<id>`) |
| `js/jobview.js` | 2.27: `jobSheet()` (aynı kutu pencerede, "Tamam" ile kapanır; okuyucu) ve `jobPill(ctx)` (tam ekran sayfa için küçük düğme: "Kartlar hazırlanıyor · n / N", sonunda × ile kapanır). İşin görünümü: Ekle ekranında üstte kutu (`#add-job`: ilerleme, eklenen kartlar, Durdur / Şimdi dene; bitince `#add-result` × ile kapanır, Geri al, Yeniden dene; 2.30: en çok 5 kart satırı, fazlası son 3 + `#add-result-all` "N kartın hepsini gör", sürerken tek satır `#add-job-newest`; uygulama yeniden açılınca kendiliğinden gider: `addjob.load` önceki açılışta biten işi atar); diğer sekmeli ekranlarda sekmelerin üstünde küçük çubuk (`#jobbar`, dokununca Ekle; tam ekran sayfalarda ve Ekle'de gizli). 2.30: çubuk birden çok satır (`jobRow` + `tasks.js` için `taskRow`; iki satırda `body.jobbar-2`) |
| `js/cardview.js` | tek kart çizimi (§7.7): `cardView` (ön `.cv-front` / arka `.cv-back`, bölümler `data-sec`), `setFlipped` (`show-tr` = yalnız arka, `flipped` = ikisi), `flipCard` (2.24: kağıt gibi döner — 150 ms çeyrek tur, yüz değişir, 150 ms; "Hareketi azalt" açıksa hemen), `cardWithToggle`, `formsOf`, `LABELS`, ayar önizlemesi için `SAMPLE_CARDS` |
| `js/state.js`, `js/db.js` | durum ve IndexedDB (profil başına `linguakart2`, `linguakart2-<id>`); `importCards` (`updateExisting` id/geçmiş/listeleri korur), `updateCard` |
| `js/model.js` | kart/hikâye biçimleri: `parseCardPack`, `fromExternal` (alanlar: …, `gen`, `edited`), `toExternal`, `parseStory`, `displayWord`, `cardKey`. 2.29 `extractJson`: önce metin olduğu gibi `JSON.parse`, olmazsa sondaki virgülsüz, sonra „“” düzeltmeli (Almanca tırnaklı geçerli JSON artık reddedilmez) |
| `js/profiles.js` | profiller, `pkey()` (profil başına localStorage anahtarı) |
| `js/ai.js` | Gemini/Claude/OpenAI. `generate` (model sırası, bekleme, `prefer`, `bestOnly`, günlük sınırı dolan modeli o gün atlar), `generateParsed`, `patiently`, `prepareCards` (8'li, `context`, `keepWords`, kartlara `gen`), `writeLongStory` (Lite önce) — hepsi `busy()` içinde |
| `js/prompts.js` | kart talimatı (çok anlam, sözlük biçimi/`asked`, cümle bağlamı, `keepWords`), `CARD_RULES_VERSION`, hikâye/plan/parça/soru/resim talimatları |
| `js/quickadd.js` | `autoAddWords` (2.27'den beri yalnız günlük sınırdan sonra sessiz hazırlama `maybeRetryPending` → `prepareWaiting`; eski sonuç penceresi `resultSheet` 2.27'de silindi), `cardFinder`, `queueForTomorrow`, **eski kartları yenileme** (`renewOldCards`, `cardsToRenew`) |
| `js/updates.js`, `js/whatsnew.js` | sessiz güncelleme (`busy`, `IN_USE`, `applyIfReady`) ve "Yenilikler" (`lk2.seenVersion`) |
| `js/pictures.js` | ücretsiz Pollinations resimleri (~30 sn/resim; servis yoksa SVG); `illustrate` `busy()` içinde |
| `js/srs.js`, `js/quizlogic.js`, `js/questions.js` | tekrar aralıkları (2.25: `STEPS` 1, 2, 4, 7, 12, 20, 35, 60, 100, 150, 180; `stageOf` = Yeni/Öğreniliyor/İyi/Kalıcı; `applyAnswer(…, via)` kayda `quizAt` / `cardAt` yazar; 2.24: `first` = ilk soruluş), Quiz kontrolü, kitap sonu anlama soruları |
| `js/plan.js` | 2.24 "Bugünkü çalışma" sırası (saf, `tests/plan.test.mjs`): `todayPlan` (tekrar → yeni kartlar: kart çalış, sonra Quiz), `dueCards` (tekrar adımı ve `#/calis?src=due` aynı liste), `nextReview` (sıradaki tekrar günü), `firstDay`, `stageCounts` (§7.6) |
| `js/screens/study.js` | 2.25 Kart çalış: kaydır/Biliyorum/Bilmiyorum, turlar, Geri al, deste ve gün başına oturum (`sessions`); cevaplar `state.setReview` ile sırayla yazılır (§7.6). 2.26: liste destesi karışık sırada (`shuffle`). 2.27: tur sonunda "Zor kelimeler listesine kaydet (N)" (`#study-save-hard`, `saveHard`, `hardList`: liste `hard: true` ile işaretli, ad değişse de bulunur; aynı adlı liste devralınır; o listenin kendi çalışmasında düğme yok) |
| `js/badge.js`, `js/settings.js`, `js/speech.js`, `js/pcsync.js`, `js/migrate.js` | simge sayısı, ayarlar, sesli okuma, PC yedeği, eski 1.x verisi |
| `js/screens/*` | home, add, words, lists, study, quiz, stories, reader, profile, prefs, ai, keyguide (`#/anahtar?geri=…`), welcome (`#/hosgeldin`), install, people, stats, backup, guide. 2.29 `home.js`: Bugün'e dönünce hedef halkası ve günün dairesi önceki değerden dolar (`lastShown`, `countUp`, CSS `@property --p`, `.grow`, `--p0`; Hareketi azalt'ta anında); `reader.js cardForms`: ayrılabilen fiil biçimi ("gab … auf") öbek olarak saklanır, kitapta ek yalnız cümle/yan cümle sonundaysa eşleşir |
| `sw.js` | **ÜRETİLİR** (`node tools/build-sw.mjs`), §7.4 |

---

## 7. Önemli akışlar

### 7.1 Yapay zekâ ve kart kalitesi
- Anahtar türü önekten: `AQ.` / `AIza` Gemini, `sk-ant-` Claude, `sk-` OpenAI.
- **Ücretsiz Gemini sınırları (Ekim 2026, kullanıcı ölçümlerine dayanan bloglar; Google sık değiştirir):** Flash ≈ 5 istek/dk ve
  **20 istek/gün**; Flash-Lite ≈ 15 istek/dk ve **500 istek/gün**. Sınır Google hesabı (proje) başına, gece yarısı (Pasifik) sıfırlanır.
- **Model kullanımı:** kartlar, kısa/orta hikâye, sorular → **Flash önce** (meşgulse 10/20/40 sn bekleyip yeniden
  dener; günlük sınırı dolarsa o gün atlanır ve Flash-Lite kullanılır). **Uzun/Çok uzun hikâye (≈10–20 istek), okuyucuda
  "Cümleyi çevir" ve resim servisi yokken yapılan SVG çizimleri → Flash-Lite önce** (`prefer: 'lite'`, 2.19), Flash'ın
  küçük günlük hakkı kartlara kalsın. Hepsi dolarsa `quota-day` → kelimeler bekleme listesine, ertesi gün hazırlanır.
- **"Gün" = Google'ın günü (2.19):** ücretsiz sınırlar Pasifik gece yarısı (Türkiye 11:00, yazın 10:00) sıfırlanır.
  `ai.quotaDay()` bunu verir; `lk2.aiDayOut` (dolan modeller), bekleme listesinin "aynı gün deneme" kuralı ve
  `bestOutToday()` (arka plan yenileme Flash doluysa hiç istek atmaz, sayacı da artırmaz) buna göre çalışır.
- Anahtar bağlarken yalnız model listesi okunur (anahtarı doğrular). 2.18'e kadarki ek "OK" deneme isteği 2.19'da kaldırıldı.
- **Hız (2.21):** kullanıcı kelime eklemenin çok uzun sürdüğünü bildirdi (2.19 kartları ~2 kat uzun; 8 kartlık istek 1–2 dk sürüp
  süre sınırına takılabiliyordu, sonra 3 kez yeniden deneniyordu). Artık `CHUNK` = 5, istekler aynı anda (ücretsiz Gemini 2,
  ücretli 3; `prepareCards` içinde), süre sınırı Gemini 3 dk / diğerleri 4 dk, süre aşımı yalnız 1 kez yeniden denenir
  (`patiently`). Ekle ekranı ilerlemede modeli ve saniyeyi yazar ("Claude Haiku hazırlıyor… 5/20 · 23 sn", `onAsk`).
  Gemini arka plan yenilemesi yine 8 kart/istek (günlük hak istek sayar).
- **Claude (2.21):** kartlar `output_config.effort: "medium"` ile (önce "low" idi, kaliteyi düşürüyordu); yalnız tek cümle çevirisi
  "low". Model seçimi Profil › Yapay zekâ bağlantısı'nda: Haiku 5.5 (varsayılan, 0,10/0,50 $), Sonnet 5.5 (2/10 $), Opus 5.5 (4/20 $)
  — `cfg.tier`, `CLAUDE_TIERS`, `cardCost` (≈500 giriş + 1500 çıkış belirteci/kart, tahmini). Aylık sayaç her isteği kendi modelinin
  fiyatıyla toplar (`usage.usd`). **Ücretli anahtarla arka plan yenileme yalnız kullanıcı açarsa** (`lk2.aiRenewPaid`, kalan kart
  ve tahmini maliyet yazılır; 10 kart/istek grubu, günde en fazla 300). Kredi yalnız anahtarın girildiği cihazda harcanır;
  "Başka telefonlara da bağla" bağlantısını açan herkes aynı krediyi kullanır (ekranda uyarı var).
- **Arka plan sınırı:** iPhone'da web uygulaması kapalıyken veya arka plandayken hiçbir kod çalışmaz (iOS PWA'lara arka plan
  eşitleme vermez). Yenileme yalnız uygulama ekrandayken olur; tamamen arka planda yapmak bir sunucu ister (ücretli, istenmedi).
- Kart talimatı: çok anlamlı kelimede en az 3 anlam (en fazla 5); Almanca ayrılabilen/ayrılamayan fiiller ayrı anlam; örnekler
  anlamlara dağılır; çekimli biçim sözlük biçimine (`asked` alanı); okuyucudan eklenen kelimenin cümlesi gider (o anlam ilk sırada).
- **2.20 (`CARD_RULES_VERSION` = 4):** kart her zaman sözlük (master) biçimiyle. **Dönüşlü fiil "sich" ile** (kullanıcının
  "verspäten" kartı yanlıştı: doğrusu "sich verspäten"); hem dönüşlü hem dönüşsüz yaygınsa (ändern / sich ändern) kelime
  dönüşsüz kalır, dönüşlü anlam ayrı anlam ("sich ändern: …"). Yenilemede tek izinli kelime değişikliği budur: "beeilen" →
  "sich beeilen" aynı kartı günceller (`renewOldCards`). Örnek cümleler kelimeyi farklı biçimlerde kullanır (çekimli, Perfekt,
  modal + mastar, sıfat gibi ortaç; isimde tekil/çoğul/hâller). `family` = kelime ailesi (der Abbruch (Nomen) …).
  Her anlamda **1–2 Türkçe karşılık** (kullanıcı gevşetmek istedi; uydurma/yanlış yazılmış yasak). Testte "sich"siz yazılan
  cevap yanlış sayılır ama nedeni söylenir (`wrong-sich`).
- **2.21 (`CARD_RULES_VERSION` = 5):** kullanıcı anlamları, cümleleri ve çevirileri kötü buldu ("auf jeden Fall" yalnız "kesinlikle";
  zorlama iş cümleleri). Deyim/kalıpta Türkçede başka karşılık gerektiren her kullanım ayrı anlam (auf jeden Fall: "kesinlikle,
  mutlaka" / "her durumda, ne olursa olsun"); cümleler anadil konuşanın doğal cümlesi, kelime uymadığı bağlama zorlanmaz (iş
  odağı yalnız kelime iş hayatına uyuyorsa); çeviriler kelimesi kelimesine değil doğal Türkçe; anlam açıklamaları 2–8 kelime.
  Gerçek kalite ölçülmedi.
- **2.22.1 (`CARD_RULES_VERSION` = 6):** kullanıcının "brühen" kartına "aufbrühen" karışmıştı (Verwendung "etwas brühen /
  aufbrühen", A1 örneği "Ich brühe … Tee auf."). Talimat: önekli fiil ayrı kelimedir (brühen ≠ aufbrühen; EN: get ≠ get up),
  yalnız aynı yazılan fiilin ayrılabilen/ayrılamayan okunuşları (übergehen) aynı kartta. Ayrıca kaydetmeden önce denetim:
  `model.keepOwnVerb` (Almanca öneksiz fiil kartında, cümle sonunda ayrılmış önek + fiilin biçimi geçen örnekleri ve önekli
  fiili anan usage/collocation parçalarını atar; family'ye dokunmaz; örnek hiç kalmayacaksa bırakır).
- **2.22.2 (`CARD_RULES_VERSION` = 7):** kullanıcı kart hatalarının hepsinin bulunmasını istedi. Talimat: anlam sayısı doldurmak için
  uydurma yok (2.16'nın "EN AZ 3" ifadesi kaldırıldı: "yaygın anlamlarının hepsi"), biçim çeşitliliği yalnız doğalsa, usage ve
  collocations kelimeyi içerir, sonda öz-denetim listesi. Kaydetmeden önce `model.tidyCard`: kelimeyi (çekimli/önekli/ge-…-t
  biçimi dahil, `mentionsWord`) içermeyen örnekler (en az 3 kalır), usage ve collocations atılır; kelimenin kendisi olan
  eş/zıt/aile girdileri ve aynı Türkçe karşılıklı anlam tekrarı atılır; "sich …" kartında reflexive = true. Gerçek Gemini ile
  ölçülmedi: kalan hataları bulmanın en iyi yolu gerçek kartları görmek (anahtar dosyada veya kullanıcının yedeği).
- **Eski kartları yenileme (2.17):** kartlar hazırlandıkları kural sürümünü taşır (`gen`; `CARD_RULES_VERSION` = 3, 2.19'dan beri:
  kağıt kart bölümleri). Daha eski kartlar uygulama öndeyken arka planda, **yalnız ücretsiz Gemini anahtarıyla** (2.19: Claude/OpenAI
  bağlıysa hiç çalışmaz), **yalnız Flash ile** (`bestOnly`), kelime aynen korunarak (`keepWords`) yenilenir:
  8 kelimelik istekler, 30 sn arayla, **günde en fazla 6 istek (48 kart)**; kullanıcının kendi işi, quiz/çalışma/okuma sırasında
  beklenir. id, oluşturma zamanı, tekrar geçmişi, listeler, "öğrenildi" korunur; **elle düzenlenen kart (`edited`) hiç değişmez**;
  iki kez başaramazsa kart olduğu gibi kalır. Profil › Yapay zekâ bağlantısı'nda "… kart kaldı" yazar.
  Flash'ın günlük hakkı bitip Flash-Lite'ın hazırladığı yeni kartlar da bir alt sürümle işaretlenir; onlar da böyle yenilenir.
  `CARD_RULES_VERSION`'ı yalnız kart içeriği gerçekten değişince artır (her artış tüm kartları yeniden hazırlatır).
- **2.22.3 (`CARD_RULES_VERSION` = 8) — ilk gerçek ölçüm (07.12.2026, kullanıcının ayrı ücretsiz anahtarıyla, gemini-3.8-flash,
  uygulamanın kendi talimatı):** 30 kelime (25 Almanca, 5 İngilizce). İngilizce kartlar iyiydi. Bulunanlar: (1) 2.22.2'nin
  `tidyCard`'ı doğru örnekleri siliyordu ("aufzufallen", "kennenzulernen", "umfuhren", "in vollen Zügen") → `mentionsWord` artık
  zu-mastarı ve bilinen biçim + ek tanır. (2) Türkçe çeviri hataları (≈ her 15–20 cümlede bir: "eigentlich" → "aslen", "doch noch
  gefunden" → "unutmuşum, yine de buldum", "erinnert mich an" → "andırıyor", "heute noch" → "henüz") → **her parçadan sonra ikinci
  bir istek çevirileri denetler** (`ai.reviewTurkish`, `prompts.reviewPrompt`, `model.applyTurkishFixes`): yalnız ücretsiz Gemini,
  **Flash-Lite, `thinkingLevel: "high"`** (Flash'ın 20/gün hakkından yemez), 90 sn sınır; hata, kota, meşgul → kartlar olduğu gibi
  kalır. Testte 7 hatanın 5'ini buldu, doğru çeviriyi bozmadı; düşünmeden (Flash-Lite yalın) yalnız 1'ini buluyordu. (3) Önekli
  fiilin ailesine başka önekli fiilin kelimesi ("auffallen" → "der Einfall", "bekommen" → "das Einkommen") → talimat + `tidyCard`
  (önekli fiilde başka önek + aynı kök olan aile girdisi atılır; öneksiz fiil önekli akrabalarını tutar: brühen → aufbrühen).
  (4) Aynı yazılan iki artikelli isim ("der / die See") artikelsiz kalıyordu → talimat: tek artikel, öbür anlamın artikeli parantezle;
  `tidyCard` ilk artikeli ve ilk çoğulu alır. (5) Talimat: çeviri cümlede olmayan bilgi eklemez, bir şey atlamaz.
  **Hız:** yoğun saatte Flash 5 kart için 108–290 sn (≈1,9 bin giriş, ≈3,4 bin çıkış + ≈3–4 bin düşünme belirteci), sık sık 503
  "high demand". Gemini süre sınırı 3 → **6 dk** (3 dk'da kartlar atılıp Flash-Lite ile yeniden yapılıyordu: kötü kartların bir nedeni).
  Ölçülmeyen: Schloss, Gericht, Strauß, anhaben, gebrühtem ve 10 İngilizce kelime (Flash meşgul / dakika sınırı).
  **2.11'den beri süren hata:** Gemini'nin her 429 cevabı (dakikalık ve günlük sınır, ücretsiz anahtarda da) "check your plan and
  billing details" der; `classify` bunu "kredi yok" (`billing`) sayıyordu → yanlış mesaj ("Gemini hesabında kullanılabilir kredi
  yok…"), bekleme ve Flash-Lite'a geçiş yok, kart hazırlama yarıda kalıyordu. Artık Gemini'de "billing" kelimesi kredi sayılmaz
  (Claude "credit balance", OpenAI "insufficient_quota" yine `billing`). Testlerdeki sahte 429 cevapları gerçek metne çevrildi.

### 7.2 Kelime ekleme
- **2.26 arka plan işi (`addjob.js`, `jobview.js`, §6):** Ekle ve liste ⋯ "Yeni kelime ekle" kelimeleri tek işe verir (`startJob`);
  "Eklemeden önce göster" açıksa eski önizleme yolu (`#add-progress`) kullanılır (2.30: `tasks.js` işi `review-cards`; başka
  ekrandayken biterse çubukta "N kelimenin kartı hazır", dokununca önizleme açılır, kaydedince bulunduğun ekranda kalırsın). İş sürerken başka ekranlara geçilebilir; sonuç
  kendiliğinden kaybolmaz. Ekle'deki çipler ilk 24 (`SHOW_CHIPS`), "+N kelime daha" hepsini açar. Bekleyen kelimeler bandı yalnız
  iş yokken; "Kartlarını yap" da işi başlatır. Hız: ücretsiz Gemini Flash 5 kelimelik paketi yoğunlukta 1–2 dk'da hazırlıyor;
  dakikalık sınır yüzünden aynı anda 2 paket. Hızlanan şey hissedilen süre: kartlar paket paket gelir, iş arka planda sürer.
- Kelimeleri yaz → "Ekle". Bağlıysa kartlar hazırlanır ve doğrudan eklenir ("Eklemeden önce göster" açıksa önizleme).
- Bağlı değilse aynı düğme "Yapay zekâyı bağla (ücretsiz)" olur, anahtar rehberini açar (`geri=ekle`); kelimeler taslakta bekler.

- **Uzun listeler (2.20):** kutuya en fazla 500 kelime (`MAX_ENTRIES`; ilk 60'ı çip, gerisi "+N"). Kartlar 40'lık turlarla
  hazırlanıp tur tur kaydedilir (yarıda kalırsa hazırlananlar kalır). **"Listeye de ekle"** seçimi (`#add-list`, kişi+dil başına
  hatırlanır, "+ Yeni liste…" küçük sayfa açar): yeni kartlar ve zaten kartı olan kelimeler o listeye girer. Günlük sınır
  dolarsa kalanlar listesiyle beklemeye alınır (`pending[].listId`); `prepareWaiting` bekleyenleri listeleriyle hazırlar
  (Bugün'deki düğme ve `maybeRetryPending`, bir seferde 80 kelime).
- **Liste ekranı (2.23, kullanıcı: "oluşturulan kelimelerden eklemeyi kastetmiştim; üç nokta içinde olabilir; hepsinin yanında
  çarpı olmasına gerek yok, üç nokta içine sil özelliği"):** ekranda yalnız başlık, üç düğme (Kart çalış · Quiz · **Hikâye yaz**,
  ikonu üstte, tek satır) ve kelimeler (× yok, satır karta gider). ⋯ menüsü: **Kartlarımdan ekle** (listede olmayan kartlar, alfabetik,
  aramalı, işaretle → "N kelimeyi ekle"; aranan kelimenin kartı yoksa "… için kart yap ve ekle", listede varsa "zaten bu listede"),
  **Yeni kelime ekle** (2.26: çok satırlı kutu, her satıra bir kelime, en fazla 40; "N kelimeyi ekle"; kartı olanlar hemen listeye,
  yeniler arka plan işine), **Kelimeleri seç (kopyala, taşı, çıkar)** (2.26; başlıkta "Seç" düğmesi de var; basılı tutmak da
  başlatır; alt çubuk: Kopyala = iki listede de durur, Taşı = bu listeden çıkar, Çıkar = kart kalır, Sil = kart kalıcı olarak,
  sorarak; Kopyala/Taşı penceresinde listeler tek dokunuşla, altta yeni liste adı), Adını değiştir, Listeyi sil.
  **Oynat (2.26):** Listeler'de dolu her listenin satırında küçük oynat düğmesi (`.list-play`) ve liste ekranındaki "Kart çalış":
  `#/calis?src=list:<id>`, bütün liste karışık sırada. Boş listede iki düğme (Kartlarımdan ekle / Yeni kelime ekle).
  Bağlı değilken yazılan kelime anahtar rehberinden dönünce **kendiliğinden** eklenir (`waitingForKey`). "Hikâye yaz" =
  `#/hikaye-yeni?liste=<id>` (form o listeyle açılır, ‹ listeye döner).
- **Listenin içinden ekleme (2.22.5, kullanıcı: "listedeyken aklıma bir kelime geldi, orada ekleyebilmeliyim"):** 2.23'ten beri
  ⋯ › "Yeni kelime ekle" sayfasındaki kutu + "Ekle" (`lists.js`, `#list-add-input`). Kartı olan kelime (`quickadd.cardFinder`, Ekle ekranı
  da bunu kullanır) hemen listeye girer, yapay zekâ gerekmez; yeni kelime `autoAddWords(…, { listId })` ile hazırlanıp listeye girer.
  Hazırlanırken yazılanlar sıraya girer ("N kelime sırada"), "Durdur" kelimeleri kutuya geri koyar, günlük sınırda liste ile bekler,
  bağlı değilse kelime kutuda kalır ve anahtar rehberi açılır (`geri=liste/<id>`). "Eklemeden önce göster" açıksa aynı önizleme
  (`add.previewCards`, liste seçili, kaydedince liste ekranında kalır). İş ve yazılan metin ekran dışında tutulur (`jobs`, `drafts`);
  liste değişince yalnız kelimeler yeniden çizilir, kutu odağını kaybetmez (iPhone'da klavye kapanmaz).
- **Sıralama ve "yeni" işareti (2.22.6, kullanıcının kararı):** listeler ve listelerin içindeki kelimeler **hep alfabetik**
  (`state.lists` ada göre, Türkçe sıralama; `cardsOfList` `state.cards` sırasıyla; listenin `cardIds` sırası veride aynen kalır;
  çalışma ve Quiz kendi sıralarını kullanır). "En yeni üstte" sıralama İSTENMEDİ: bunun yerine son 3 günde eklenen kelimenin yanında
  küçük nokta (`words.isRecent/newDot`, Kelimeler ve liste ekranı) ve sayı satırında "· ● N son eklenen".
- **Kelimeler filtreleri (2.30.1).** Tekrar zamanı, Sorulmamış (kartla veya Quiz ile hiç cevaplanmamış), Öğrenilen
  (elle işaretlenmiş). Yeniden dokununca filtre kapanır. Özel filtreler sayının yanında × ile kapanır. Son üç günün
  işareti korunur. Önizlemeden kaydetme `?yeni=1` ile son üç günü açar. Ekle'de “N kartın hepsini gör” artık
  `?eklenen=<startedAt>` ile yalnız o işte kaydedilen kartları açar. Aynı işlem bulunamazsa (ör. uygulama yeniden
  açıldığında) normal arşiv gösterilir. “Tümü” (`?tumu=1`) arama ve filtre olmadan bütün arşivi açar.
- **Arama (2.30.1).** `model.cardSearch` Kelimeler, Kartlarımdan ekle ve hikâye için seçimde ortak. Hedef dilde
  I/i, İ/i ve ß/ss, Türkçe anlamlarda Türkçe harf kuralları kullanılır. Kart kimliği ve Quiz değişmedi.
  Eşleşmeyi yalnız filtre gizliyorsa ekleme önerilmez, arama korunarak filtre kaldırılabilir. `words.wordView`
  dil ve grup başına arama/filtreyi bellekte tutar. `main.js` içinde `ctx.restoring` karttan geri gelmeyi, sekmeye
  dönmeyi ve yeniden çizimi bildirir. Bugün'den bir grubu veya Ekle'den bir sonucu yeniden açınca temiz başlar.
- Kısmi yanıtta yalnız başarıyla hazırlanmış veya zaten var olan kelimeler kutudan çıkar. Eksikler (çekimli biçimleri dâhil) aynı kutudan tekrar denenir. Önizleme açıksa eksiklerle Ekle ekranında kalınır.
- Okuyucudan eklenen ve beklemeye alınan kelimeler kaynak cümleyi taşır. İlk anlam o kullanıma göre istenir. Kartta kaynak cümle ilk örnektir. Eski bekleme kayıtları cümlesiz de çalışır.

### 7.3 Anahtar rehberi ve hoş geldin
- `#/anahtar?geri=<ekran>`: tam ekran 4 adım (AI Studio'yu aç → anahtar sayfasını bul ["Playground" açılırsa ☰ › Get API key]
  → oluştur ve kopyala [Almanca: "API-Schlüssel erstellen"] → yapıştır). Yapıştırınca kendiliğinden bağlanır. Adım 1 saat saklanır.
- İlk açılışın sırası merhaba, ad, dil, örnek kart, ana ekrana ekleme, yapay zekâ bağlantısı ve bitiş. Mevcut kurulum adımlarını korumak kullanıcının tercihidir. Örnek kartlar iki dilde de çevrimdışı çalışır. Kişi kendi kelimesini yazarsa profilin ve dilin Ekle taslağına kaydedilir.
- Bugün’de “Hikâye oku” seçili dilin hazır kitabını, “Nasıl çalışır?” mevcut rehberi açar. Almanca örnek kitap *Der verlorene Schlüssel*. Her dilin örnek kitabı ayrı gizlenebilir ve geri getirilebilir.

### 7.4 Güncelleme (2.17: sessiz)
- `tools/build-sw.mjs` `sw.js`'i üretir (dosya listesi, `VERSION`). Sayfalara mesaj göndermez.
- Yeni service worker indirir ve **bekler**. Uygulama **arka plana geçerken veya öne gelirken** (`visibilitychange`) ve açılışta,
  güvenliyse `lk-skip` gönderir → yeni sürüm devralır → sayfa bir kez yenilenir → "Yenilikler" ("LinguaKart güncellendi").
- Güvenli değil: bir yapay zekâ/resim/kart yenileme işi sürüyor (`busy`) veya çalışma, quiz, okuyucu, kart düzenleme açık (`IN_USE`).
- Uygulama tamamen kapanıp açılınca telefon bekleyen sürümü kendisi kullanır.
- Kendiliğinden devralma (`skipWaiting`) yalnız ilk kurulumda ve 2.17 öncesi sürümlerden gelirken (onlar bant gösterirdi).
- Sayfa (`index.html`) da önbellekten gelir (bekleyen sürümle karışmasın).

### 7.5 Hikâyeler ve okuyucu
- **2.30:** Hikâye oluştur, Bugünün hikâyesi ve anlama soruları `tasks.js` işi (§2 madde 8): formdan çıkıp dönünce "Durdur" ve
  ilerleme görünür; başka ekrandayken biterse "“Ad” hazır" satırı, dokununca kitap açılır. Kitap işin başladığı dile kaydedilir
  (`saveBook(…, { lang })`; önceden yazılırken dil değişirse yanlış dile giriyordu).
- Uzunluk sayfayla: Kısa 5 s/3 bölüm, Orta 15/5, Uzun 40/10 (parça parça), Çok uzun 100/18. Paragraf sayısıyla istenir.
- **Form (2.22.4, kullanıcı "Karışık"ı anlamadı; listeden, elle yazılan kelimelerden hikâye, − / + ile kelime sayısı, sabit duran
  "Başka kelimeler" ve birden çok tür istedi):** iki bölüm. **Kelimeler:** üç yol — "Kartlarımdan" (Hangi kartlar: Son eklediklerim,
  Tüm kartlarım (karışık) = eski "Karışık", Tekrar zamanı gelenler, Henüz Quiz'e girmeyenler, Yanlış yaptıklarım, her liste),
  "Kendim yazayım" (metin kutusu, `parseWordInput`, kart gerekmez, en fazla 25; yazarken form yeniden çizilmez → klavye kapanmaz),
  "Kelimesiz" (eski "Rastgele"). **Hikâye:** Seviye, Uzunluk, Tür, Konu, Resimler. Eski `?mod=karisik` / `?mod=rastgele` hâlâ çalışır.
- **Kelime seçimi (2.20; 2.22.4 sayı):** grup bütün havuzdur; hikâye varsayılan olarak uzunluğa göre 8/12/16/20 kelime alır,
  "Kelime sayısı" − / + ile 1–25 (havuzdan çok değil). Otomatik: `smartPick` (önce tekrar zamanı gelenler, sonra hiçbir hikâyede
  geçmeyenler, sonra hiç sorulmamışlar; "Son eklediklerim" en yeniden). "+" sıradaki bir kelimeyi ekler, "−" sonuncuyu çıkarır.
  "Başka kelimeler" ve "Kendin seç"/"Listeden seç" kelimelerin ÜSTÜNDE durur (önceden kelimelerle birlikte yer değiştiriyordu).
  × ile çıkarmak elle seçim sayılır.
- **Tür (2.22.4):** 15 tür (yeni: Polisiye, Gerilim, Korku, Fantastik, Dram, Tarihî), en fazla 3'ü birlikte (`MAX_GENRES`); çipli seçim
  sayfası, her dokunuş hemen uygulanır. Tür metni "Polisiye + Gizem" biçiminde tek dize kalır (ai.js ve uzun hikâyenin devamı
  değişmedi); talimatta "bu türleri tek bir hikâyede doğal biçimde birleştir" + her türün kılavuzu; konu fikirleri türlerin birleşimi.
  "Sürpriz" Korku seçmez (istemeyene korku çıkmasın).
- Talimat: "Dil kusursuz olsun… kelimeyi yalnız gerçek anlamıyla kullan"; sözlükteki Türkçe karşılık o hikâyedeki anlam.
- Resimler: Resimsiz / Birkaç / Her bölüme (ücretsiz, ~30 sn/resim). Okuyucu: basılı tut → anlam, "Cümleyi çevir", "Kartını yap".
- Bugünün hikâyesi, anlama soruları, "Hikâyeyi tamamla".
- **Kitap rafı (2.28, kullanıcının isteği):** kitaplık iki sütun (560 px üstünde en az 160 px'lik sütunlar); her kitap `.book-row`
  (sınıf ve `data-id` seçim ve testler için aynı): kapak 4:5 (resimler 800×600, ortası görünür), hemen altında 4 px ilerleme
  çizgisi, başlık en çok 2 satır, seviye · bölüm, durum ("%44 okundu", "Okundu", "Başlanmadı"); ⋯ kapağın sağ üst köşesinde.
  Seçimde işaret kapağın sol üstünde, seçilen kapak çerçeveli. Bugün'deki "Okumaya devam et" küçük kapağı değişmedi.
- **"Baştan oku" (2.23, kullanıcı: "baştan oku dediğimde neden hâlâ okundu görünüyor"):** kitaplıktaki "Baştan oku" ve okuyucu
  menüsündeki "Baştan başla" okuma yüzdesini de sıfırlar (`stories.restartReading`: `finished: false, maxPct: 0`); işaretlenen
  kelimeler kalır, bitirme sayısı `reads` alanında tutulur (şimdilik gösterilmiyor). Geri dönüp sayfa çevirmek yüzdeyi düşürmez (eskisi gibi).

---

### 7.6 Günlük hedef ve çalışma
- **Resimli Oyun (2.31–2.34).** Bugün → Quiz → Resimli Oyun. Dörtten az kartla da ulaşılır. Liste → Quiz veya Quiz'in
  seçili grubu ile açıldığında yalnız adı, türü ve Türkçe anlamı sahneyle eşleşen kartlar ve ilgili sahneler görünür.
  “Tüm kelimelerim” grubunda her sahnede 10 hazır nesne vardır. Oyun bitince eksik kartlar istenirse eklenir.
  `js/desk.js` sahne dizini ve çalışma masasını, `js/scene-cards.js` diğer dokuz sahneyi tanımlar. On sahne ve her dilde 100
  hazır kart çevrimdışı önbelleğe girer. Kart görseli kendi sahnesinden alınır. Hedef alanları ve etiket konumları yüzdeyle
  tanımlı. Uzun adlarda `tag` dizisinin üçüncü değeri en geniş etiket yüzdesidir (varsayılan 32).
  Sürükleme ve iki dokunuş korunur. Kelimeler resimle aynı çerçevede, doğru cevap resimde nesnenin üzerinde kalır.
  Eski `#/resimli-oyun` bağlantısı çalışma masasına gider. Yeni bağlantılarda `scene` ve `pool` birlikte taşınır.
  `js/screens/desk.js` ilk denemeyi puanlar, yalnız biten ilk turdaki kişisel kartları tekrar takvimine yazar.
  Düzeltme turu tekrar kaydı oluşturmaz. İlk kez eklenen kartlar geriye dönük puanlanmaz. Oyun açıkken
  `updates.js` içindeki `IN_USE` sessiz sürüm geçişini erteler. Tur sırasında arka plana geçiş t19'da sınanır.
- **Almanca 04 hazırlık denemesi (yerel).** Kullanıcı açık verilerden daha hızlı kart hazırlamayı denemek istedi.
  `node tools/de-draft.mjs VERİ_KLASÖRÜ Wüste König Birne` tek sözcüklü isimlerle çalışır. Klasörü depo dışında tut.
  Bu bilgisayardaki geçici dizin `%TEMP%/linguakart2-tests/de-pilot-04`. İlk 20 seçim `pilot04-choices.json` içinde.
  Tekrar indirmek gerekirse https://kaikki.org/dictionary/downloads/de/de-extract.jsonl.gz dosyasını
  `de.jsonl.gz` olarak sakla. https://downloads.tatoeba.org/exports/per_language/ altında deu dizininden
  deu-tur_links.tsv.bz2 ve deu_sentences_detailed.tsv.bz2, tur dizininden tur_sentences_detailed.tsv.bz2
  indir. Üç bz2 dosyasını aynı klasörde TSV olarak aç. Tüm veriler yerelde kalır.
  Çıktıda drafts yeni adayları, controls mevcut kartları ayırır. Kısa review.txt yalnız inceleme içindir.
  Kaynaklar, cümle kimlikleri ve yazarlar ayrıntılı JSON'da kalır. Dış verileri yayımlamadan önce her iki
  dilde anlam, çekim, çeviri, seviye ve kaynak lisansı ile atıfları doğrula. Adayları otomatik yayımlama.
  20 isimden 18'inde tek artikel ve çoğul çifti çıktı. Diamant ve Burg seçim gerektirdi. Kontroldeki 10
  kartın doğru artikel ve çoğulu seçeneklerdeydi. Bu adayların işlenen 20 başlığı yerel 04 paketine girdi.
- **Almanca ve İngilizce arşiv (2.43.0).** `js/archive.js` seçili dilin paketlerinde ve resimli kartlarında arar.
  Almanca 08’de `de-08a.js` ilk 20 kartı, `de-08b.js` ve `de-08c.js` ayrı ayrı 500 kartı içerir.
  Yeni Almanca başlıkların çekim ve telaffuz kontrolünde yerel Kaikki verisi kullanıldı. Örnek cümleler ve Türkçe
  çevirileri özgün yazıldı. Claude Pro kotası dolunca kalan metinler Codex ile tamamlandı.
  `de-codex-04.js`, `de-claude-04.js`, `de-05a.js`, `de-05b.js`, `de-06a.js`, `de-06b.js` ve `de-07.js` 500’er isim içerir.
  `en-01.js` 500 İngilizce isim içerir. `neighbor`/`neighbour` ve `counselor`/`counsellor` aynı karta yönlenir.
  `js/archive/de-codex-01.js`, `de-codex-02.js` ve `de-codex-03.js` isimleri, ikincisi ayrıca kalıpları (`Ausdruck`) içerir.
  `de-claude-01.js`, `de-claude-02.js` ve `de-claude-03.js` fiilleri, sıfatları ve zarfları içerir. “zu Hause” ile “zuhause” gibi
  alternatif yazımlar tek karta yönlenir. Bir kalıp eklenirken boşluklar kelimeleri ayırmaz. Satır sırası
  etiket, çekimler, seviye, sıklık, IPA, anlamlar, kalıplar, eş ve zıt anlamlılar, aile, A1–B2 beş örnek, ipucu.
  İki dil eşittir işaretiyle, liste öğeleri noktalı virgülle ayrılır. İlk kalıp kullanım, diğerleri sözcük
  birliktelikleridir. `archiveEntry` eşleşmeyi bulur, `archiveCard` yalnız istenen kartı oluşturur.
  Artikel belirtilirse doğru olması gerekir. Artikelsiz isim ve “sich” yazılmamış dönüşlü fiil de bulunur.
  Kitap bağlamında bazı belirgin yanlış eşleşmeler elenir (örn. “Ich weiß” renk değildir). Bu tam bir dilbilgisi
  çözümleyicisi değildir. Çekimli biçimlerin tümü otomatik tanınmaz. Kişisel kartlar ve kitap sözlüğü korunur.
  Okuyucu ile kart ekleme kuyruğu Almanca ve İngilizce kelime anahtarlarını cihaz dilinden bağımsız oluşturur.
  Türkçe cihazda “Innenhof” sözcüğünün “innenhof” ile eşleşmesi t30’da sınanır. Liste adları Türkçe kalır.
  `tests/archive.test.mjs` ve `tests/browser/t39_archive235.mjs` yeni arşivi, liste ve okuyucu akışını sınar.
- **Hazır kartlar ve kitap cümleleri (2.31.0).** `ai.prepareCards` önce yerel kartları ayırır. Mevcut kartı yenileme
  ayrı kalır. `addjob` hazır kelimeleri ayrı işler. Anahtarsız karışık girişte hazır kartlar eklenir, diğerleri kutuda kalır.
  Okuyucuda kelimeye basılı tutmak mevcut kartın `bookSentences` alanına benzersiz cümle ekler. Yeni kartın ilk
  `sourceSentence` değeri de korunur. İkisi de örnekler arasında Hikâyeden işaretiyle görünür ve dışa aktarılır.
- **Yazılı Quiz (2.30.2).** `checkTyped(given, card, state.cards)` önce geçerli yazımları kontrol eder (ör. schön / schoen).
  Bir harfi başka bir harfle değiştirmek yanlış sayılır (house / horse, schön / schon). En az beş karakterli kabul edilen
  yazımlarda tek eksik veya fazla karakter ancak cevap aynı dildeki başka bir kartın yazımıyla eşleşmezse doğru sayılır.
  Bu denetim Quiz dışındaki ve elle öğrenildi işaretlenmiş kartları da kapsar. Tüm dilin sözlüğüne bakılmaz.
  Önceki puanlar korunur. İngilizcede “to” ekleme kuralı artık zarfları fiil saymaz.
- Bir profilde, bir dilde ve bir yerel takvim gününde bakılan ve testlerde cevaplanan farklı kartlar birer kez sayılır. Çalışılan kart kimlikleri `studyDay:<dil>` kaydında günle birlikte tutulur ve yedeklenir.
- Kart çalışmada kartın tam ön yüzü (ayarlara göre) görünür; karta dokunmak ya da "Çevir" Türkçe arka yüzü açar (§7.7). 2.18'deki "Diğer anlamlar ve örnekler" katlanır bölümü 2.19'da kalktı.
- **Kart çalış (2.25, kullanıcının isteği; `study.js`):** kelime uygulamalarındaki gibi bir kart; **sağa kaydır = Biliyorum,
  sola = Bilmiyorum** (ya da alttaki "Bilmiyorum · Çevir · Biliyorum" düğmeleri; klavyede → / ←, boşluk çevirir). Kart parmağı
  izler, üstünde "Biliyorum"/"Bilmiyorum" damgası belirir; yeterince uzak (≈110 px) ya da hızlı fiske ise uçar, değilse geri gelir.
  Her cevap Quiz cevabı gibi takvime yazılır (`applyAnswer(…, 'card')`). Bilinmeyenler turun sonunda "Bilmediklerini tekrar et (N)"
  ile yeniden gelir (hepsi bilinene kadar); "Tebrikler" ekranında "Şimdi Quiz yap". Sağ üstte "Geri al" (↶) son cevabı ve kaydını
  geri alır. Üstte sayaçlar (kırmızı bilmiyorum, yeşil biliyorum) ve ilk 3 kaydırmaya kadar ipucu ("Biliyorsan sağa, bilmiyorsan
  sola kaydır", `lk2.swipeHint`). Kapatıp aynı gün aynı desteye dönünce kaldığı yerden sürer. Her yerde aynı ekran: Bugün'ün
  yeni kartları, "Kartlarla hızlı tekrar" (`src=due`), "Kart çalış" kutusu (`src=all`), listede "Kart çalış", kelimenin ⋯ menüsü.
  Önce: ‹ Önceki / Çevir / Sonraki ›, kartlara bakmak takvimi değiştirmiyordu.
- Dörtten az kart varsa Quiz eldeki kartları çalıştırır veya ilk kelimeyi eklemeye götürür. Kelime grubu üstte her iki çalışma için ortaktır. “Soru sayısı ve türleri” yalnız Kelime testi içindedir ve testin yönünü de içerir.
- **Quiz soru sayısı (2.23, kullanıcı: "listeden açtığım quiz 5 soruyla başla diyor; özelleştirde 20 yaptım hâlâ 5 görünüyor; default
  listenin yüzde 20'si, istersek o listenin quizini özelleştirelim"):** hata: büyük düğmede 5 sabit yazılıydı. Şimdi üstteki büyük
  düğme ile ayarların altındaki düğme aynı düğmedir, hep aynı sayıyı gösterir ("N soruyla başla"). Varsayılan
  (`quizlogic.defaultCount`): liste → %20, **en az 5, en çok 30** (10 kelimelik listede 2 soru olmasın diye; liste 5'ten küçükse
  hepsi), hikâyenin kelimeleri → hepsi (en çok 20), diğer gruplar → 10. Sayı − / + ile (1'er 10'a kadar, sonra 5'er, 50'den sonra
  10'ar; "Hepsini sor (N)"). Seçimler grup başına (her liste ayrı) bu cihazda hatırlanır (`lk2.quiz.<dil>`, profil başına);
  değiştirilmemiş sayı listenin büyüklüğünü izler. "Yeni Quiz" ve × aynı gruba döner (önceden hep "Tüm kelimelerim").
- **Bugünkü çalışma (2.24, kullanıcının seçimi; `js/plan.js`, `home.js`):** Bugün'de TEK büyük düğme (`#home-study`,
  `data-step`), sırayı uygulama seçer; üstte küçük adımlar (`#home-plan`: Tekrar · Yeni · Hikâye; biten ✓, sıradaki çerçeveli).
  (1) **Tekrar:** günü gelmiş ve BUGÜN cevaplanmamış kartlar (yanlış cevaplanan da bugünlük biter, yarın yine gelir), en çok gecikmiş
  önce, **20'şer** Quiz (`#/quiz-oyna?pool=ids:…&ad=tekrar&from=due`; başlık "Tekrar zamanı gelenler"); 2.25: altında ikinci düğme
  **"Kartlarla hızlı tekrar"** (`#home-swipe` → `#/calis?src=due`, hepsi birden, kaydırarak). (2) **Yeni kartlar:** günde
  en çok **günlük hedef kadar** (Ayarlar, başta 10) hiç sorulmamış kart, en yeni önce; bugün ilk kez sorulanlar bu sayıdan düşer
  (`first` alanı; eski kayıtlarda tek cevap ve bugün). Önce Kart çalış (`#/calis?src=ids:<cevaplanmamışlar>&quiz=ids:<hepsi>`, başlık
  "Bugünün yeni kartları"; 2.25: kart CEVAPLANINCA bakılmış sayılır, `cardAt`), sonra Quiz: bugün ilk kez cevaplanan, kartla
  bakılmış ve bugün Quiz'de sorulmamış (`quizAt`) kartlar, en çok günlük hedef kadar (bir listede 50 yeni kart kaydırılsa da Quiz ilk
  10'una). Kartlar bitince "Şimdi Quiz yap" (`#study-quiz`) Quiz'i kart ekranının YERİNE açar (Quiz'in × düğmesi
  Bugün'e döner, kartlar baştan açılmaz; listeden açılan kart çalışmada da öyle). (3) **Bugünün hikâyesi:** yalnız yapay zekâ bağlıyken;
  "Hikâyeyi yaz" (bekleme yazısı düğmede) → okuyucu; yarımsa "Hikâyeyi oku %N", sonuna kadar okununca ✓. Hikâye önce BUGÜN sorulan
  (yanlışlar önce), sonra bugün bakılan kelimeleri kullanır (`dailyWords(seen)`). Hepsi bitince "Bugünlük tamam" + sıradaki tekrar
  ("Yarın N kartın tekrar günü" — bugün yanlışlar dahil) ve "Biraz daha çalış": bekleyen yeni kart varsa bugünün sayısını bir hedef
  daha artırır (`planExtra:<dil>` meta, yalnız bugün) ve onlara götürür, yoksa 10 soruluk Quiz. **4'ten az kart:** yalnız "Kartlara bak"
  (Quiz yok), bitince "Kelime ekle". Altında **hafta** (`#home-week`, Pzt–Paz 7 yuvarlak, `activity:<dil>` olan gün dolu, bugün
  çerçeveli, dokununca İstatistik; sağda "N gün seri"), 2.25: **"Kelimelerin"** (`#home-mastery`: dört renkli çubuk ve Kalıcı · İyi ·
  Öğreniliyor · Yeni sayıları, her sayı Kelimeler'i o durumla açar `#/kelimeler?durum=strong`; "Neye göre?" penceresi
  `whySheet` aralıkları ve "8 kez üst üste doğru, yaklaşık 3 ay; tek bir Biliyorum yetmez" der), sonra yalnız 4+ kartta iki kutu:
  Kart çalış (Bütün kartlar (N), kaydırarak) ve Quiz (Kendin seç). Eski "Kart çalış", "Hikâye oluştur" kutuları ve ayrı "Bugünün hikâyesi" bandı (`#home-daily`) kalktı. "Okumaya devam
  et" bugünün hikâyesiyse ve sıradaki adım hikâyeyse gösterilmez (aynı şey büyük düğmede).
- **Öğrenme mantığı (kullanıcı sordu, 08.12.2026; 2.25'te değişti):** tekrar takvimini Quiz cevapları VE Kart çalış'taki
  "Biliyorum / Bilmiyorum" belirler (aynı kural). Doğru cevapla aralık **1 → 2 → 4 → 7 → 12 → 20 → 35 → 60 → 100 → 150 → en çok
  180 gün** (2.24'e kadar 1 → 3 → 7 → 16 → 36 → 80 → 176; kullanıcı: "bir kartı çok tekrar etmek gerekli"; eski aralıklar bir
  sonraki basamağa geçer, örn. 16 → 20). Yanlışta kart bugüne döner (Bugün'de yarın), sonraki doğruda eski aralığın yarısından devam
  eder. Günü gelmemiş kart doğru bilinirse takvim değişmez. **Durum** (`stageOf`, aralıktan): Yeni (hiç cevaplanmadı), Öğreniliyor
  (0–11 gün: ilk 4 doğru), İyi (12–59), **Kalıcı (60+: günü geldikçe 8 kez üst üste doğru, yaklaşık 3 ay)**. Kelimeler ve liste
  satırlarında üç küçük çubuk (`stageMark`; turuncu 1, mavi 2, yeşil 3), kartta adıyla, kelime ekranında altında "Sonraki tekrar:
  14 Aralık (6 gün sonra)", İstatistik'te dört kutu. "Öğrenildi" yine yalnız elle işaretlenir (kart ⋯, Kelimeler'de seçim);
  öğrenilen kart tekrar/yeni kart/Quiz havuzlarına girmez ve durum sayılarına girmez.
- **Hafta halkaları (2.28, kullanıcının isteği):** `db.recordStudy` her yeni kartta `studyDays:<dil>` = { gün: farklı kart sayısı }
  kaydını da günceller (son 60 gün). Bugün'deki her daire bir halka: o günün kartı / günlük hedef (`home.weekFill`); bugün üstteki
  hedef halkasıyla aynı sayı (`countToday`); 2.28 öncesi günler için o gün tarihli son cevaplar sayılır (alt sınır); yalnız okuma
  yapılan gün %15'lik küçük yay; hedefe ulaşılan gün dolu ve ✓; gelecek günler soluk. `.wd` sınıfları: `on` (bir şey yapıldı),
  `full`, `today`, `later`; yüzde `data-p` ve `--p`.
- **Deste ve konfeti (2.28, kullanıcının isteği; `study.js`):** kart `#study-deck` içinde; turda kalan kart sayısına göre üstte
  2 ya da 1 kart kenarı (`d2`/`d1`), son kartta yok. Tur bitince `confetti()`: 28 parça ("Tebrikler"de 48), ~1,3 sn, üst çubuğun
  altından başlayan, dokunuş almayan sabit katman (iOS durum çubuğunu boyamasın); "Hareketi azalt" açıkken yok; yalnız son
  cevaptan hemen sonra (`roundEnd(celebrate)`), ekran yeniden açılınca değil.
- **Tekrar takvimi (2.19):** günü gelmemiş bir kart testte doğru bilinirse aralığı ve günü DEĞİŞMEZ (yalnız sayaçlar artar); yanlışsa eskisi gibi bugüne döner (`srs.applyAnswer`). Önceden aynı gün 5 doğru cevap yeni kelimeyi 36 gün sonraya atıyordu. Testte sorular önce günü gelen, sonra hiç sorulmamış, sonra diğer kartlardan seçilir (`quiz.buildQuestions`).

- **Kelimeler A–Z harf şeridi (2.24, kullanıcının seçimi; `words.js`):** sağ kenarda yalnız kelimesi olan harfler (en az 6 harf
  grubu varsa; ararken gizli). Dokununca ya da parmak şeridin üstünde kayarken o harfin başlığı aramanın hemen altına gelir, harf
  ortada büyük görünür. Şerit listenin başladığı yerden başlar (aramayı ve filtreleri örtmez), kaydırınca aramanın altında durur;
  liste 26 px daralır. Harf grupları sözlükteki gibi temel harfe göre: Almanca Ä/Ö/Ü, A/O/U altında (önceden "Ärger" iki A grubunun
  arasında ayrı bir Ä açıyordu).

### 7.7 Kelime kartı düzeni (2.19, kullanıcının kağıt kartları)
- **Ön yüz (hedef dil):** kelime + dinle, okunuş, üst satır `Verb · B1 · trennbar · Häufigkeit ●●●●●`, `Formen` (çekimler: DE fiil
  `praesens · praeteritum · perfekt`, isim `der Zug · die Züge`, EN `go · went · gone`; `formsOf`), `Verwendung` (`usage`),
  `Typische Verbindungen` (`collocations`), `Wortfamilie` (`family`, 2.20), `Beispiele` (2.21'den beri solda seviye A1…B2, numara yok — kullanıcı istedi; arka yüzdeki Çeviriler aynı etiketlerle; hikâyeden eklenen cümle "Hikâyeden" etiketiyle ilk sırada),
  `Hinweis` (`note`, Türkçe ipucu). İsteğe bağlı `Erklärung` (anlamların hedef dildeki açıklaması, varsayılan kapalı).
- **Arka yüz (Türkçe):** `Bedeutung (Türkçe)` (her anlam + sıklık noktaları), `Çeviriler` (örneklerle aynı numara), `Synonyme`,
  `Gegenteile`, `Hinweis`. İngilizce kartta başlıklar İngilizce (Forms, Usage, Collocations…).
- **Ayarlar › Kart görünümü:** yazı boyutu (Küçük/Orta/Büyük, `cardSize`), "Ön yüzde göster" ve "Arka yüzde göster" düğmeleri
  (A1/A2 seçimleri gibi; anahtarlar `ipa, freq, forms, usage, colloc, family, defs, note, translations, synonyms, antonyms`), örnek
  seviyeleri, "Çevir"e basınca. Altında canlı önizleme: yeni bölümleri olan son kart, yoksa örnek kart (`SAMPLE_CARDS`: abbrechen / charge).
- **Kart ekranı:** yalnız kart (başlıkta kelime tekrar yazılmaz). ⋯ menüsü: Bu kartı çalış, Düzenle, Listelere ekle/çıkar,
  Öğrenildi, Sil. Düzenleme ekranında yeni alanlar da var; elle düzenlemede hikâye cümlesi artık korunur (önceden siliniyordu).
- Yapay zekâ talimatı bu alanları ister (eş/zıt anlamlı yoksa boş liste, not gereksizse ""). 2.20'den beri her anlamda 1–2 Türkçe
  karşılık (§7.1). Eski kartlar arka planda bu düzene yenilenir (§7.1).
- **2.22 okuyucu:** kartlar okurken görülen biçimi hatırlar (`card.seen`, `asked`'ten; yenilemede korunur) ve okuyucu kartı
  çekimli biçimlerinden de bulur (`cardForms`: seen + grammar praesens/praeteritum/perfekt/plural/past…; DE ortaç → mastar
  tahmini). Kullanıcının "gebrühtem" kartı sayfaya dönünce "Kartını yap" diyordu. **Kitabın listesi:** okurken yapılan her kart
  ve işaretli kelimeler o kitabın listesine girer (`list.bookId`, ilk kartta kitap adıyla oluşur). **İşaretli kelimeler:** okuyucu
  menüsü › "Kartlarını yap (N)" tek düğmeyle (2.27: işe verilir ve iş penceresi açılır; bağlı değilse beklemeye, listesiyle).
  Örnekler hep seviye sırasıyla (A1→B2); hikâye cümlesi kendi seviyesinde, "Hikâyeden" etiketiyle (önce en üstteydi).
  Kelime kartı ekranında ‹ ve ⋯ kartın üst satırında (`cardWithToggle(card, {lead, trail})`), başlık satırı yok.
- **Kelime renkleri (2.28, kullanıcının isteği):** Almanca isimler artikel rengiyle (der mavi, die kırmızı, das yeşil; bilinen bir
  hafıza yöntemi), İngilizcede kelime türü (isim mavi, fiil turuncu, sıfat mor, zarf yeşil-mavi; deyim, edat vb. renksiz).
  `model.toneOf` → `cardview.toneClass` ("toned tone-die"): kartın sol kenarında ince şerit ve üst satırdaki kelime türü (`.cv-pos`)
  aynı renkte; kelime satırlarında (`.word-row`: Kelimeler, liste, Ekle'deki son eklenenler, İstatistik) solda şerit ve
  `wordText` ile renkli artikel (artikel ayrı span: satırın ilk düğümü artık artikel, kelime metin düğümünde).
  "N kelime kart bekliyor" bandı Bugün'den Ekle ekranına taşındı (`#add-waiting`).
- **Okuyucuda "Kartını yap" (2.27: arka plan işi, §6 `addjob.js`):** kelime cümlesiyle (`startJob(…, { context, source: 'story' })`;
  cümle bekleme kaydında saklanır, uygulama yeniden açılınca da gider) kitabın listesine işe verilir. Panelde geçen saniye, "yapay
  zekâ yoğun, X sn sonra", bağlantı beklemesi; durursa "Durdu: <neden>" ve düğme "Devam et", hazırlanamazsa "Yeniden dene"
  (`wordJob`, `paintWordJob`). Sayfanın altında, sayfa numarasının solunda iş düğmesi (`#job-pill`; alt şerit 2.27'de 40 px);
  dokununca pencere. Kitaptan çıkınca iş sürer (sekmelerin üstündeki çubuk). Kart kaydedilince `addjob` `lk-card-made` olayını
  yollar: kelime metinde "benim kelimem" olur, açık panel "Kartı gör" der. Eski `making` / 6 sn'lik "Kart eklendi" kalktı.

## 8. iPhone'a özgü davranışlar (masaüstü testleri bunları göstermez)

| Konu | Çözüm |
|---|---|
| Büyüme (çift dokunma, iki parmak, metin kutusu) | viewport `maximum-scale=1, user-scalable=no`; `* { touch-action: pan-x pan-y }`; `gesturestart/gesturechange` engeli; giriş kutuları 16 px |
| Basılı tutunca Safari bağlantı menüsü | `body { -webkit-touch-callout: none }`; düğmelerde seçim yok; metin kutularında açık (Yapıştır menüsü) |
| Yana kaydırınca ekranlar arasında ileri geri | iPhone'da tek geçmiş kaydı (`go()` = `replaceState`, `#/` bağlantıları yakalanır, geri = kendi `stack`); `overflow-x: clip`. Android geçmişi korur |
| Pano okuma | `readText()` iPhone'da güvenilmez → düğme yok |
| Güvenli alanlar | `--safe-top/--safe-bottom`; `apple-mobile-web-app-status-bar-style: default` |
| Ana ekrana ekleme (iOS 26) | ⋯ › Paylaş › aşağı kaydır › Ana Ekrana Ekle › Ekle |
| Simge sayısı | Yalnız ana ekrandaki uygulamada, bildirim izniyle, uygulama açıkken yazılabilir |
| Uygulama simgesi değişince | Ekranlar kendiliğinden güncellenir; **ana ekran simgesi iPhone'da yalnız uygulama silinip yeniden eklenince** değişir. Ana ekrandaki uygulamanın verileri Safari'den ayrıdır; silmek kartları da silebilir → önce Profil › Yedekleme › yedek indir, yeniden ekleyince yedekten geri yükle; yapay zekâ anahtarı yedekte yoktur, yeniden yapıştırılır. Android Chrome simgeyi kendisi günceller (bir gün kadar sürebilir) |
| **Android** (Chrome) | Kurulum: Chrome ⋮ › "Uygulamayı yükle / Ana ekrana ekle"; Chrome teklif ederse uygulamada "Uygulamayı yükle" düğmesi çıkar. Tarayıcı geçmişi korunur (telefonun geri tuşu ekranlar arasında geri gider); uygulamanın ‹ geri düğmesi her iki telefonda da açık sekmenin kendi yığınını kullanır (2.21.1; önce Android'de `history.back()` başka sekmeye düşebiliyordu). Testler: `LK_DEVICE=android` (§9) |
| Sekme çubuğu ekranın ortasında, altında boş satırlar (2.22.4, kullanıcının ekran görüntüsü, "bazen"; 09.12.2026'da yine) | Klavye kapandıktan sonra iOS sayfa ölçüsünü bazen küçük bırakıyor; sabit alt çubuk eski ölçüye göre yerleşiyor, altındaki satırlar `content-visibility` yüzünden çizilmiyor. 2.22.4 `remeasure()` (1 px kaydırıp geri alma) **yetmedi**. 2.26: ana ekran uygulamasında (`display-mode: standalone`, `html.ios`) alt çubuklar `bottom: 0` yerine `top: 100lvh` + `translateY(-100%)` ile yerleşir (`100lvh` ekranın gerçek boyu, klavyeyle değişmez; iş çubuğu ve seçim çubuğu da); iPhone'da `.word-row` için `content-visibility: visible`. Masaüstünde normal ölçüde konumlar aynı çıktı; **gerçek iPhone'da denenmedi** |
| Sekme çubuğunun yalnız üst yarısı görünüyor (2.26–2.28.0, ana ekran uygulaması, kullanıcının ekran görüntüsü 13.12.2026) | 2.26'nın `top: 100lvh` kuralı: kullanıcının iPhone'unda (393×852, iOS 26) `100lvh` ekrandan uzun, çubuğun alt kısmı ekranın dışında. Test tarayıcısı `display-mode: standalone`'u taklit edemiyordu (Chrome komutu kabul ediyor ama eşleşmiyor), kural hiç denenmemişti. 2.28.1: `main.js` `html.standalone` sınıfını koyar (`isStandalone()`) ve ekran yüksekliğini ölçer (`--app-h` = `innerHeight`; yalnız büyürse ya da genişlik değişirse güncellenir: klavye ve klavye sonrası yanlış ölçü çubukları yukarı çekmez). Alt çubuklar `html.ios.standalone` ile `top: var(--app-h)` + `translateY(-100%)`. `t32` sınıfı test içinde koyar. **Gerçek iPhone'da denenmedi.** Ders: `lvh/svh/dvh`'ye iPhone'da güvenme; ölçülen yüksekliği kullan |
| Düğmeye basınca hiçbir şey olmuyor (iPhone) | iOS Safari `:active` görünümünü yalnız sayfada dokunma dinleyicisi varsa gösterir; `-webkit-tap-highlight-color: transparent` da açıktı. 2.28.1: `main.js` boş `touchstart` dinleyicisi (passive); düğmeler basınca %5 küçülür (+ %12) ve solar, satırlar/menüler açık zemin alır (kaydırırken titremesin diye küçülmez); Hareketi azalt'ta yalnız solma |
| Ana ekran uygulamasında sekme çubuğu bir an incelir (2.28.1'de olası; Chrome'da ölçüldü, iPhone'da görülmedi) | `main.js remeasure()` iOS sayfayı yeniden ölçsün diye çubuğa bir karelik `bottom: 1px` verir (2.22.4). Ana ekran uygulamasında çubuk 2.28.1'den beri `top: --app-h` ile asılı: o bir kare çubuğu sıkıştırıyordu (75 px yerine 13 px). 2.29: `html.standalone`'da bu dürtme yok. **Gerçek iPhone'da denenmedi** |
| Üstte kırmızı/renkli şerit (09.12.2026, kullanıcı: "neden orada") | iOS 26 Safari durum çubuğunu ekranın üstüne yakın sabit öğenin rengine boyar: üstte çıkan kırmızı hata bildirimi şeridi boyatıyordu. 2.26: bildirimler altta (sekmelerin üstünde) ya da açık pencerenin içinde; okuyucuda üstte kalır (orada alt çubuk var). **Gerçek iPhone'da denenmedi** |
| Klavye açılınca alttaki pencere klavyenin altında (09.12.2026, liste ⋯ "Yeni kelime ekle") | iOS klavyesi sayfanın ölçüsünü değiştirmez. 2.26 `ui.fitLayer()`: pencerede yazı kutusu odaktayken arka plan ve pencere `visualViewport` ölçüsüne sığdırılır (`--vvh`, `--vvtop`). **Gerçek iPhone'da denenmedi** |
| A–Z harf şeridi (2.24) | Şeritte `touch-action: none` ve dokunma olayları (pointer capture): parmakla kayınca sayfa kaymaz, harf değişir. **Gerçek iPhone'da denenmedi** |
| Kartı kaydırma (2.25) | Kart alanında `touch-action: pan-y` (yukarı-aşağı kaydırma tarayıcıda kalır, yana hareket uygulamaya gelir) ve pointer olayları; ilk 9 px'te yön seçilir (dikeyse kart kayar, yataysa sürüklenir). Kart alanı `overflow-x: hidden` (yana çekilen kart alanı yana kaydırmasın). Kaydırma örnek cümlenin "Dinle" düğmesinin üstünden başlayabilir; kaydırmadan sonra düğme çalışmaz. **Gerçek iPhone'da denenmedi** |
| Bildirim | Uygulama bildirim **göndermez**. Simge sayısı izin ister ama bildirim atmaz. Günlük hatırlatma için web push gerekir: iPhone'da yalnız ana ekrandaki uygulamada (iOS 16.4+), Android'de Chrome'da çalışır; ama belli saatte göndermek küçük bir sunucu ister (ücretsiz seçenekler var, yine de sunucu = karar kullanıcının) |

Gerçek iPhone'da doğrulanmamış: 2.14–2.21 düzeltmeleri (kullanıcı geri bildirimi bekleniyor).

---

## 9. Çalıştırma, test, yayın

### Test
- Üst klasörde: `python -m http.server 18898 --bind 127.0.0.1` (arka planda).
- Mantık: `node --test tests/*.test.mjs` (52, ~1 saniye).
- Tarayıcı: `node tests/browser/run.mjs t19 t21` veya hepsi — **38 dosya, önceki sürümde tam koşu yaklaşık 19 dk**. Çıktıyı dosyaya yaz
  (`> dosya 2>&1`); `grep` ile borulama çıktıyı sona kadar tutar.
- Test tarayıcısı kendini **iPhone** olarak tanıtır; `LK_DEVICE=android node tests/browser/run.mjs` aynı testleri **Android Chrome**
  olarak çalıştırır (2.21.1). Android'de t20'nin "geçmiş kaydı eklenmez" kontrolleri tersine döner (orada kayıt eklenir).
  Arayüz veya gezinme değişikliğinde iki modda da çalıştır. Harness `lk2.noRenew` koyar (arka plan kart yenileme kapalı; t21 açar).
- Yapıştırma kutusu yok: `t.paste('#add-json', paket)` / `t.paste('#story-json', dosya)` hazır paketi uygulamanın önizlemesine verir
  (`_test`); talimat içeriği `t.addPrompt()` / `t.storyPrompt()`.
- `t19` gerçek bir güncelleme yapar: `sw.js`'i kısa süre değiştirir, her durumda geri yükler.
- Windows'ta ilk sayfada yalnız alt menü görünüyorsa test tarayıcısının ağ kaydına bak. Yerel Python sunucusu eşzamanlı modül isteklerine bazen `ERR_CONNECTION_REFUSED` verdi. Sadece uygulama klasörünü sunarak yeniden denemek için depo içinde `python -c "from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler; ThreadingHTTPServer.request_queue_size=128; ThreadingHTTPServer(('127.0.0.1',18908),SimpleHTTPRequestHandler).serve_forever()"` çalıştır. Testi başlatan PowerShell oturumunda `$env:LK_BASE = 'http://127.0.0.1:18908/'` ayarla.
- Aynı anda iki tarayıcı test süreci çalıştırma. Ekran görüntüleri: `%TEMP%/linguakart2-tests/shots`.
- Bir test çökerse test tarayıcısı açık kalır ve sonraki dosyalar "EPERM" ya da yavaşlık yüzünden başarısız olabilir. Yalnız
  komut satırında `linguakart2-tests` geçen `chrome.exe` süreçlerini kapat (kullanıcının Chrome'una dokunma), sonra o dosyaları
  tek başına yeniden çalıştır.
- Gerçek Gemini (isteğe bağlı): `LK_GEMINI_KEY=… node tests/browser/real_gemini.mjs`.

### Yayın
1. `js/main.js` `VERSION` = `version.json`; `js/whatsnew.js`'e kısa, kullanıcı dilinde maddeler (en yeni üstte).
2. `node tools/build-sw.mjs`.
3. Testler; yayından önce tam set.
4. Gizli bilgi taraması (`../AGENTS.md`, iki komut) — ikisinin de çıktısı boş olmalı. Kişisel kelimeler depo dışındaki
   `../GIZLI_TARAMA.txt` dosyasında (2.19); içeriğini hiçbir yere yazma.
5. Commit (kimlik depoda ayarlı, GitHub noreply). Claude mesaj sonuna `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` ekler.
6. `git push` → `gh run watch` → canlı `version.json` ve `sw.js` yeni sürümü göstermeli. "pages build and deployment" işi
   sırada takılırsa veya "startup_failure" verirse (07.12.2026'da 45 dk bekledi): `gh api -X POST repos/aslnekrem/linguakart/pages/builds`
   yeni bir yayın başlatır (aynı kod, commit gerekmez).
7. `docs/GUNLUK.md` kaydı.

---

## 10. Ölçülmüş bilgiler

- Ücretsiz Gemini sınırları: §7.1. Flash-Lite kelime sayısına değil paragraf sayısına uyar; uzun hikâyeler hedefin %80–90'ı
  (A2 Çok uzun ≈ 87 sayfa / ~2 dk). "Tek Türkçe karşılık" istemek uydurma kelimeleri bitirdi (16/16, Flash-Lite).
- Kullanıcının bulduğu Flash-Lite sorunları: kartlarda hep tek anlam, örnekler tek anlamda; hikâyede "überging" yanlış yerde. 2.16–2.17 bunun için.
- Claude Haiku 5.5 fiyatı: 0,10 $ / 0,50 $ (milyon giriş / çıkış belirteci). Uygulamadaki kullanım sayacı bunu kullanır.
- Gemini Flash (3.8) yoğun saatte 5 kart: 108–290 sn; Flash-Lite (3.5) çeviri denetimi, düşünerek: 10–35 sn (§7.1, 2.22.3).
- Pollinations anahtarsız: "sana" modeli, köşede logo, ~30 sn/resim. GitHub Pages ~10 dk tarayıcı önbelleği → sw `{cache:'reload'}`.

---

## 11. Teknik tuzaklar

- Bash heredoc ters eğik çizgiyi bozar (Claude): düzenleme betiklerini dosyaya yaz, sonra çalıştır.
- `replaceChildren(..., null)` "null" yazar → `fill(el, …)` (2.27'de okuyucunun iş düğmesinde yine oldu; test "içeriyor mu" diye
  baktığı için kaçırdı: yazıyı tam eşitlikle denetle).
- Satır tıklamasında `stopPropagation` kullanma (`installTapGuard`). Ekran geçiş animasyonu `backwards` kalmalı.
- CSS'te `.x > span` simgeleri de yakalar → `span:not(.ico)`. Hoş geldin adımları sabit sırada (`ALL`).
- `go()` iPhone'da aynı ekrana gidişi yok sayar; testlerde `t.go()` `location.hash` kullanır (sorun değil).
- Yeni bir uzun süren iş eklersen `busy()` içine al (yoksa güncelleme ortasında sayfa yenilenebilir).
- `.md` dosyaları, `tests/`, `tools/`, `docs/` sw listesine girmez.
- Sahte yapay zekâ cevaplarını gerçek cevabın metniyle yaz: Gemini 429 "billing details" der; sade bir "quota" metni bu hatayı 2.11'den
  2.22.3'e kadar gizledi.
- **Kapanmayan test tarayıcısı (08.12.2026):** önceki bir çalıştırmadan kalan başsız Chrome (`linguakart2-tests\profile-…`) bir
  hata ayıklama kapısını tutar; sonraki tam sette başka bir test o eski tarayıcıya bağlanıp yabancı veri görür (t04 Almanca kitap
  açtı) ve t06 profil klasörünü silemez (`EPERM … profile-backup_a`). Tam setten önce `linguakart2-tests` profilli chrome.exe
  süreçlerine bak; yalnız bunları durdur (kullanıcının tarayıcısına dokunma).
- Bir pencere (`sheet`) açılınca bir kare sonra `[autofocus]` öğesine, yoksa × düğmesine odaklanır: içindeki yazı kutusuna
  `autofocus` ver, yoksa iPhone klavyesi açılıp kapanır (2.23 "Yeni kelime ekle").
- Ekran açılırken `.screen.enter` 0,24 sn `transform` ile 10 px kayar. Bu sırada ekranın içindeki `position: fixed` öğeler ekrana göre
  yerleşir ve o an ölçülen konum 10 px kayık kalır: konumu hareket bitince (`animationend`) yeniden ölç (2.24 A–Z şeridi).
- Web Animations: `fill` vermeden biten bir hareket, `onfinish` çalışmadan ÖNCE öğeden kalkar; öğe bir kare eski hâline döner ve
  `getAnimations()` boş görünür. Arkasından `onfinish` ile başka adım gelecekse `fill: 'forwards'` ver (2.25 `flipCard`: kart bir
  kare eski yüzüyle düz görünüyordu; t27 yük altında bir kez bu yüzden başarısız oldu).
- Başsız test tarayıcısında pencere odağı yoktur: `focusin` çalışmayabilir. Odağa bağlı bir ayarı (2.26 `fitLayer`) odaklama
  kodunun hemen ardından da çağır, olaya güvenme.
- Ekranın üstüne yakın `position: fixed` renkli öğe iOS 26'da durum çubuğunu boyar (2.26 kırmızı şerit). Bildirim, şerit gibi
  şeyleri altta göster.
- `Emulation.setEmulatedMedia` ile `display-mode: standalone` bu Chrome'da eşleşmedi; ana ekran kurallarını denemek için
  `@media (display-mode: standalone)` içindeki kuralları sayfaya koşulsuz ekleyip ölçüldü (2.26).
- `style: { '--p': 40 }` gibi CSS değişkenleri `Object.assign(el.style, …)` ile YAZILMAZ (sessizce yok sayılır). Bugün'deki hedef
  halkası 2.24–2.27 arasında bu yüzden hiç dolmadı; `h()` 2.28'den beri `--` ile başlayanları `setProperty` ile yazar.
- Düzenleme betiğinde bir satırın yalnız başını değiştirip sonuna `// yorum` eklerken satırın geri kalanı yoruma düşer (2.28:
  tur sonunda düğmeler gizlenmedi). Satırı bütün olarak değiştir; ekran görüntüsüne bak.
- Uzun süren bir işi bir ekranın içinde tutma: ekrandan çıkınca görünmez olur, ikinci dokunuş ikinci işi başlatır (2.26 öncesi
  kelime ekleme). Ekranlardan bağımsız modül + kalıcı kayıt + `onJob` aboneliği (ekran `ctx.onLeave` ile bırakır).
- Sonucu bir an gösterip SONRA ekran değiştiren düğme (2.29 ✓): beklerken kişi başka ekrana geçmiş olabilir; geçmeden önce
  `location.hash` hâlâ aynı mı bak (2.29'un ilk halinde Ekle'de kaydedip hemen başka sekmeye geçince 0,8 sn sonra Kelimeler
  açılıyordu; t22 yakaladı). İşin kendisini (kart hazırlama) ✓ için bekletme, yalnız pencerenin kapanması beklesin (ilk halinde
  liste › Yeni kelime ekle'de art arda yazılan iki kelime aynı işe girmiyordu; t24 yakaladı).
- Testte "hazır" diye aramak "hazırlanıyor"u da bulur: iş çubuğundaki hazır satırını `.jb-open` ile bekle (2.30 t34'te sahte
  hata). Görev satırı kendi ekranında gizlidir: çubukta görünmesini beklerken önce başka ekrana geç.
- Biten işin sonucunu sayfa yenilemesinden sonra bekleyen test, işe `endedAt: Date.now()` koymalı (2.30: önceki açılışta biten iş
  yüklenirken atılır).

---

## 12. Sürüm geçmişi (kısa)

| Sürüm | Öne çıkan |
|---|---|
| 2.8–2.10 | Sayfaya göre hikâye uzunluğu, ücretsiz resimler, bekleme listesi, anlama soruları, yumuşak tekrar, simge sayısı, Bugünün hikâyesi, anahtar rehberi |
| 2.11 | Hoş geldin, ana ekrana ekle, uygulamayı paylaş; GitHub'a ilk yükleme |
| 2.12 | Güncelleme bandı, "Yenilikler"; GitHub Pages açıldı |
| 2.13 | Anahtar rehberi tam ekran, yapıştırınca bağlanır; iOS 26 ana ekran adımları |
| 2.14 | iPhone: büyüme ve basılı tutma menüsü kapandı; "null" hataları |
| 2.15 | iPhone'da yana kaydırma ekran değiştirmez; güncelleme "Güncelle" ile |
| 2.16 | Kopyala-yapıştır kaldırıldı; Gemini Flash önce + bekleme; çok anlamlı kartlar; hikâye bağlamı kartta |
| 2.18 | Dil seçiminden sonra örnek kart, çalışmayla ilerleyen günlük hedef, kısa test, Almanca hazır kitap ve hikâye cümlesini koruyan bekleme listesi |
| 2.17 | Sessiz güncelleme + "Yenilikler"; eski kartlar arka planda yenilenir; uzun hikâyeler Flash-Lite ile; ortak çalışma dosyaları (AGENTS.md, docs/) |
| 2.43.0 | Almanca 08’den 1.020 kart ve 5.100 çevirili örnek. Resimlilerle 6.120 Almanca hazır kart |
| 2.42.0 | 500 Almanca ve 500 İngilizce isim, toplam 5.000 çevirili örnek. Resimlilerle 5.100 Almanca ve 600 İngilizce kart |
| 2.41.0 | 1.000 yeni Almanca isim ve beş seviyede 5.000 çevirili örnek. Resimlilerle 4.600 kart |
| 2.40.0 | Almanca 05’in kalan 500 ismi ve 2.500 çevirili örnek. Resimlilerle 3.600 kart |
| 2.39.0 | 500 yeni Almanca isim ve beş seviyede 2.500 çevirili örnek. Resimlilerle 3.100 kart |
| 2.38.0 | 1.000 yeni Almanca isim ve beş seviyede 5.000 çevirili örnek. Resimlilerle 2.600 kart |
| 2.37.0 | 500 yeni Almanca kart ve 2.500 çevirili örnek. Resimli kartlarla birlikte toplam 1.600 |
| 2.36.0 | 500 yeni Almanca kartın 50’si günlük konuşma kalıbı. Resimli kartlarla birlikte toplam 1.100 |
| 2.35.0 | 500 yeni Almanca kart. Hazır kelimeler için bağlantısız liste seçimi ve kitap cümlelerinin saklanması |
| 2.34.0 | Çiftlik, sınıf ve atölye. Her dilde 100 hazır kart ve 500 örnek cümle |
| 2.33.0 | Çiçekçi, kamp, fırın ve oturma odasıyla her dilde 40 yeni hazır kart |
| 2.32.0 | Mutfak ve plaj, resmin içinde kelimeler ve ayrı kelime testi ayarları |
| 2.31.0 | Quiz’de Resimli Oyun, iki dilde hazır kartlar ve kitap cümleleri |
| 2.30.2 | 2.31.0 ile birlikte. Yazılı Quiz’de harf değişimi, başka bir kartla eşleşen cevap ve İngilizce zarf denetimi |
| 2.30.1 | 2.31.0 ile birlikte. Kelimeler, liste ve hikâye araması, dar ekranlarda filtreler ve yalnız ilgili kartları açan ekleme sonucu |
| 2.30.0 | Süren işler kaybolmuyor (`tasks.js`): Hikâye oluştur, Bugünün hikâyesi, anlama soruları, "Eklemeden önce göster", liste ekleme; ekrana dönünce "Durdur", başka ekranda alttaki çubukta, başka yerdeyken biterse kimseyi taşımaz, "hazır" satırı. Ekle sonucu kısa (son 3 + "hepsini gör") ve yeniden açılışta gider; "Hepsini sil"; hikâye doğru dile kaydedilir |
| 2.29.0 | İşi yapan düğme sonucu kendisi gösterir (bir an yeşil ✓: Kaydet, Listeye ekle, Taşı/Kopyala, okuyucuda "Kart hazır"…); Bugün'e dönünce hedef halkası ve günün dairesi dolarak artar; Almanca tırnaklı yapay zekâ cevabı artık reddedilmez; okuyucuda ayrılabilen fiilin her "auf"/"gab"ı kart sanılmaz |
| 2.28.1 | Ana ekran uygulamasında sekme çubuğunun yarısı ekranın dışındaydı (2.26'daki `100lvh`, kullanıcının ekran görüntüsü): çubuklar artık `main.js`'in ölçtüğü `--app-h`'ye bağlı; düğmelerde basılı görünüm (iPhone'da ilk kez görünür) |
| 2.28.0 | Almanca artikel renkleri ve İngilizce kelime türü şeridi (kart, satırlar, kart çalışma); kart çalışmada deste ve tur sonunda kısa konfeti (Hareketi azalt'ta yok); Hikâyeler'de iki sütunlu kitap rafı; Bugün'de günün kartıyla dolan hafta halkaları (`studyDays`); hedef halkası artık doluyor (`h()` CSS değişkeni hatası) |
| 2.27.0 | Okuyucudan kart yapma da arka plan işinde (kitaptan çıkınca, uygulama kapanınca sürer; cümle saklanır; sayfanın altında iş düğmesi, sonuç penceresi "Tamam"; panelde "Durdu" + "Devam et"); kart çalışma tur sonunda "Zor kelimeler listesine kaydet" |
| 2.26.0 | Kelime ekleme arka planda tek iş: ekrandan çıkınca sürer, kartlar 5'erli hazır oldukça kaydedilir, uygulama kapanırsa açılışta, bağlantı koparsa kendiliğinden devam; sonuç × ile kapanana kadar durur; sekmelerin üstünde küçük ilerleme çubuğu; bildirimler altta (iOS 26 kırmızı şerit); listede kopyala/taşı, tek dokunuşla hedef liste; liste ⋯ "Yeni kelime ekle" çok satırlı ve klavyenin üstünde; Listeler'de oynat düğmesi (karışık); iPhone ana ekranda alt çubuk `100lvh`'ye göre |
| 2.25.0 | Kart çalış: sağa kaydır Biliyorum, sola Bilmiyorum (düğmeler, Geri al, turlar), cevaplar takvime yazılır; Bugün'de "Kartlarla hızlı tekrar" ve "Kelimelerin" (Kalıcı/İyi/Öğreniliyor/Yeni, "Neye göre?"); satırlarda durum çubukları; daha yavaş aralıklar (1, 2, 4, 7, 12, 20, 35, 60…) |
| 2.24.0 | Bugün'de tek "Bugünkü çalışma" düğmesi (tekrar → yeni kartlar: bak + Quiz → bugünün hikâyesi; günde hedef kadar yeni kart; "Bugünlük tamam", "Biraz daha çalış"), haftanın 7 günü, kart kağıt gibi döner, Kelimeler'de A–Z harf şeridi, Almanca Ä/Ö/Ü A/O/U altında; kart çalışmadan açılan Quiz kart ekranının yerine geçer |
| 2.23.0 | Liste ekranı: ekleme/çıkarma ⋯ menüsünde (Kartlarımdan ekle, Yeni kelime ekle, seçip çıkar/taşı/sil), × kalktı, "Hikâye yaz"; Quiz soru sayısı hatası (sabit 5) düzeldi, listede %20 (en az 5) ve liste başına hatırlanır; "Baştan oku" yüzdeyi sıfırlar; Kelimeler filtreleri sığar ("Sorulmamış", aç/kapa); ilk kullanım denemesinden iki düzeltme |
| 2.22.6 | Listeler ve listedeki kelimeler alfabetik; son 3 günde eklenen kelimede küçük nokta |
| 2.22.5 | Liste ekranından doğrudan kelime ekleme (var olan kart hemen, yeni kelime yapay zekâyla; sıra, Durdur, günlük sınır) |
| 2.22.4 | Hikâye formu: Kartlarımdan / Kendim yazayım / Kelimesiz, − / + kelime sayısı, sabit "Başka kelimeler", 6 yeni tür ve en fazla 3 tür birlikte; iPhone'da sekme çubuğunun ortada kalması (klavye sonrası) için yeniden ölçüm |
| 2.22.3 | Gerçek Gemini ölçümü: çeviriler Flash-Lite ile ikinci kez denetlenir, tek artikel, aile kontrolü, yanlış silinen örnekler düzeldi, Gemini süre sınırı 6 dk, kart kuralları 8 |
| 2.22.2 | Kartlar kaydedilmeden önce denetlenir (`tidyCard`), kart kuralları 7: uydurma anlam yok, doğal biçimler, öz-denetim |
| 2.22.1 | Önekli fiil ayrı kelime (talimat + kaydetmeden önce denetim), kart kuralları 6 |
| 2.22 | Okuyucuda toplu kart + kitabın listesi + çekimli biçim tanıma ("gebrühtem"), bağlantılar sekme değiştirmez (geri hep geldiğin yere), örnekler A1'den, ‹/⋯ kartın içinde, bekleyen bandı Ekle'de, "null" düzeltmesi, yeni simge (C · L kartı) |
| 2.21.2 | Daha sade Profil (eski uygulamadan aktarma, güncelleme denetimi ve depolama satırı kalktı) |
| 2.21.1 | Android: ‹ geri açık sekmenin yığınından; testlerde Android modu (`LK_DEVICE=android`) |
| 2.21 | Instagram gibi sekmeler, 5 kelimelik paralel istekler + uzun süre sınırı + ilerlemede model/saniye, Claude effort "medium" ve model seçimi, ücretli yenileme isteğe bağlı, kart kuralları 5 (deyim anlamları, doğal cümle/çeviri), örneklerde seviye etiketi |
| 2.20 | 500 kelimeye kadar ekleme (tur tur kayıt), "Listeye de ekle", bekleyen kelimeler listesini hatırlar; hikâyede akıllı / elle kelime seçimi; dönüşlü fiil "sich" ile, örneklerde farklı biçimler, kelime ailesi, 1–2 Türkçe karşılık |
| 2.19 | Kağıt kart düzeni (ön/arka yüz, bölümler ayarlardan, yazı boyutu), sade kart ekranı + ⋯ menüsü, okuyucuda kart ilerlemesi, erken testte tekrar takvimi şişmez, Google'ın günü, yenileme yalnız Gemini, çeviri Flash-Lite, kişisel tarama kelimeleri depo dışında |

---

## 13. Açık işler

0. **ÖNCELİK (kullanıcı, 07.12.2026 akşamı):** uygulama birkaç gün içinde birkaç kişiye verilecek → **önce ciddi hatalar**.
   Yeni özellik (rol yapma sohbeti / "Dinle ve tekrar et") ancak kullanıcı isterse; hangisinin önce yapılacağı hâlâ kullanıcının kararı.
   Kullanıcının verisi önemli değil (henüz kimse kullanmıyor; 07.12'de uygulamayı silip yeniden yükledi, kart kaybı sorun değil).
   Önerilen sıra: (a) 1. maddedeki ölçülmeyen 15 kelimeyi ve 2.22.3 talimatıyla birkaç kelimeyi test anahtarıyla dene (Flash günde
   ~20 istek, Pasifik gece yarısı = Türkiye 11:00 yenilenir) — araç hazır: `node tools/kart-denetim.mjs de Schloss Gericht`
   (uygulamanın kendi kart yolu + çeviri denetimi; anahtarı depo dışındaki dosyadan okur, yazdırmaz); (b) ilk kullanım 2.23'te
   tarayıcıda (iPhone 375×667) baştan sona denendi: hoş geldin 7 adım, anahtarsız Ekle, anahtarlı ilk kelime, Bugün, Kelimeler, Quiz,
   hikâye formu, kart çalışma, örnek kitap. Düzeltilenler: kelime yokken Kelimeler'de boş arama/filtre, Ekle kutusundaki gri örneklerin
   yazılmış metin sanılması ("ör."). Öneri olarak kalanlar 0b'de; gerçek telefonda ve gerçek anahtar alma adımlarıyla denenmedi; (c) Android modu tam test
   (`LK_DEVICE=android`; 2.22.4'te 586/586 geçti); (d) kullanıcı iPhone'da dener (2.22.4: sekme çubuğu düzeltmesi ve yeni hikâye formu).
0b. **Sadeleştirme (08.12.2026):** kullanıcının seçtiği dört öneri 2.23'te, sonraki dört öneri 2.24'te yapıldı (§4 "08.12.2026
   kararları"; fotoğraftan kelime ekleme bekliyor). Kullanıcı her turda kullanımı kolaylaştıran ve görünümü güzelleştiren, düşünülmüş
   fikirler bekliyor (§3). 2.24 gerçek iPhone'da denenmedi: özellikle harf şeridinde parmakla kaydırma ve kartın dönme hareketi.
   2.25 (kullanıcının üç isteği, §4) de gerçek telefonda denenmedi: kartı parmakla kaydırma, kaydırırken dikey kaydırma, Geri al.
0c. **2.26 (09.12.2026) gerçek iPhone'da denenmedi:** ekrandan çıkınca işin sürmesi, uygulama kapatılıp açılınca devam, alttaki
   bildirimler (kırmızı şerit gitti mi), klavyenin üstündeki pencere, ana ekranda sekme çubuğunun yeri. 2.27'de okuyucu da işe
   bağlandı (gerçek iPhone'da denenmedi). Kalan eski yol: günlük sınırdan sonraki sessiz hazırlama (`maybeRetryPending`; kelimeler
   bekleme listesinde kaldığı için kaybolmaz). Olası küçük iş: "Zor kelimeler" listesinde artık bilinen kartları çıkarmak (şimdi
   elle: Seç › Çıkar).
1. **Kart kalitesi gerçek Gemini ile ilk kez ölçüldü (2.22.3, §7.1).** Kullanıcı denemeler için ayrı bir ücretsiz anahtar oluşturdu:
   depo dışında `Desktop/LinguaKart/GEMINI_ANAHTAR.txt` (içeriği hiçbir yere yazılmaz, betik okur, ekrana basmaz; kullanıcının
   ücretsiz günlük hakkını harcar, çok istek atmadan önce sor). Sırada: 2.22.3 talimatıyla aynı kelimeleri yeniden üret ve karşılaştır,
   ölçülmeyen kelimeler (Schloss, Gericht, Strauß, anhaben, gebrühtem; EN: fine, mean, figure out, bank, tear, put up with, lead,
   address, went, spring). Çeviri denetiminin kaçırdıkları: "erinnert mich an" → "andırıyor", "auf jeden Fall" bir cümlede "her durumda".
2. Kullanıcıdan iPhone geri bildirimi (2.14–2.17).
3. Flash'ın günlük 20 isteği çok kelime ekleyenlere yetmeyebilir. Çözüm (2.17): Flash-Lite'ın hazırladığı kart bir alt sürümle
   işaretlenir (`gen` = `CARD_RULES_VERSION - 1`) ve sonraki günlerde arka planda Flash ile yenilenir. Gerçek kullanımda gözle.
4. Claude/OpenAI anahtarları gerçek anahtarla hiç denenmedi.
5. Eski elle yükleme paketi gereksiz; kullanıcı isterse silinir.
6. 2.19 kart düzeni gerçek iPhone'da ve gerçek Gemini ile denenmedi: yeni alanların (kullanım, kalıplar, eş/zıt anlamlılar, not)
   kalitesi ölçülmedi; kullanıcının geri bildirimini bekle.
7. 2.20'nin uzun liste akışı (500 kelime, günlük sınır, ertesi gün listeye) yalnız sahte cevaplarla denendi; gerçek Gemini ile
   uzun bir listenin süresi ve günlük sınırla davranışı ölçülmedi. Dönüşlü fiil kuralının gerçek kalitesi de ölçülmedi.
9. **Yavaşlık kısmen ölçüldü (2.22.3):** yoğun saatte Flash 5 kart için 2–5 dk ve sık 503. Kullanıcının telefonunda ölçülmedi.
   Eski not: **yavaşlığın gerçek nedeni ölçülmedi** (kullanıcının telefonunda hangi sağlayıcı/model, kaç saniye). 2.21 ilerleme satırı model ve
   saniyeyi gösteriyor; kullanıcıdan o satırı iste. Gerçek ölçüm için anahtar sohbete yazılmaz: kullanıcı depo dışındaki bir
   dosyaya koyar, betik okur, ekrana yazmaz; Claude ile ölçüm kullanıcının kredisini harcar (sent düzeyinde) — önce onay al.
8. Kişisel tarama kelimeleri eski kayıtlardan da çıkarıldı (06.12.2026, kullanıcının onayıyla, geçmiş yeniden yazıldı; GUNLUK). GitHub
   eski kayıtları tam kimlik numarasıyla bir süre gösterebilir; tamamen silmek için GitHub Destek talebi gerekir (kullanıcının kararı).
10. **Almanca tırnak hatası (10.12.2026 bulundu; 2.29.0'da düzeltildi, testler: mantık + t33):** `model.extractJson`, `JSON.parse`'tan önce „“” işaretlerini düz
   tırnağa çeviriyor; metin içinde Almanca tırnak olan geçerli JSON (`„Frau Demir?“, rief er.`) "JSON biçimi bozuk" diye reddedilir.
   Almanca hikâyelerde (ve tırnaklı örnek cümleli kartlarda) yapay zekâ cevabı boşa gidebilir. Öneri: önce olduğu gibi `JSON.parse`,
   olmazsa tırnak düzeltmeli ikinci deneme. Test: Almanca tırnaklı bir hikâye metnini `parseStory`'ye metin olarak ver.
11. **Ayrılabilen fiil yanlış eşleşmesi (10.12.2026 bulundu; 2.29.0'da düzeltildi, test: t33):** `reader.js cardForms` dilbilgisi biçimlerini boşluktan
   böler: "gab auf" / "sah wieder" → "gab", "auf", "sah", "wieder" kartın biçimi sayılır; okuyucuda kitaptaki her "auf", "gab",
   "sah" kendi kartın gibi (düz çizgi) işaretlenir ve basınca o kart açılır. Kullanıcının gerçek kartlarında da olur. Öneri: birden
   çok içerik kelimesi olan biçim (hat/ist/sich dışında) bölünmesin, öbek olarak eklensin ("gibt auf"); tek içerik kelimeli biçim
   ("hat aufgegeben" → "aufgegeben") kalsın. Test: `aufgeben` kartı + "Es gab alte Kisten auf dem Regal." cümlesinde işaret yok.
12. **2.29 gerçek iPhone'da denenmedi:** yeşil ✓ düğmeleri, Bugün'de halkaların dolması, ana ekranda sekme çubuğu. Gezintide görülen,
   bilerek bırakılan: Kelimeler'de "Son eklenenler" açıkken 4 filtre 375 px'e sığmaz, "Öğrenilen" yana kaydırınca görünür (satır
   2.23'ten beri yana kayar). **2.30.1 yerelde düzeltildi** (§7.2).
13. **2.30 gerçek iPhone'da denenmedi:** alttaki çubukta iki satır (kelime ekleme + hikâye), "hazır" satırı, Ekle'de "Hepsini sil".
   Bilerek bırakılan: `tasks.js` kaydı bellekte, uygulama kapanınca hikâye/soru işi gider (önceden de böyleydi); kalıcı yapmak
   gerekirse kelime ekleme işi gibi `localStorage` ile devam ettirilir.

14. **2.30.1 yerel.** Gerçek telefonda denenmedi. Küçük ekranda klavye açıkken arama ve filtreleri, toplu eklemeden sonra “hepsini gör”ü ve karttan geri dönüşü dene. Yayımdan önce tam test ve iki tarama gerekli.
