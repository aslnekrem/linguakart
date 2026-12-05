# LinguaKart 2

Kendi İngilizce ve Almanca kelimelerinle kart, Quiz ve hikâye. Ücretsiz, hesapsız, reklamsız.

## Kullanmak (ücretsiz, internete yükleme yok)
1. Bilgisayarda `Desktop/LinguaKart/Baslat_Windows.bat` dosyasını çift tıkla. LinguaKart tarayıcıda kendiliğinden açılır.
2. Telefonda (iPhone veya Android, aynı Wi-Fi): siyah pencerede "Telefonda yaz" satırındaki adresi Safari/Chrome'a yaz,
   ör. `http://192.168.1.20:8765/LinguaKart2/`. İstersen paylaş › "Ana Ekrana Ekle" ile simge yap; hep oradan aç.
3. Siyah pencere açık kaldıkça telefon bağlanabilir.

Bu yerel adreste:
- ChatGPT cevabını "Yapıştır" düğmesi yerine kutuya uzun basıp yapıştırırsın (tarayıcı kuralı).
- Verilerin telefonda durur ve her değişiklikten kısa süre sonra bilgisayara da yedeklenir: `LinguaKart/Yedekler/`.
  Telefon boş açılırsa (adres değiştiyse, ana ekran simgesinden ilk kez açtıysan) bilgisayardaki yedeği geri yüklemeyi önerir.
- Bilgisayar kapalıyken veya dışarıdayken çalışmaz. Bunun için ileride bir kez internete (Netlify) yüklemek gerekir;
  yalnız senin onayınla yapılır.

## Kelime ve hikâye hazırlama
- En kolay yol: Profil › Yapay zekâ bağlantısı. Kendi anahtarını bir kez yapıştırırsın; sonra kelimeyi yazıp "Ekle"ye basman
  yeter (anlam, sıklık, örnek cümleler, çeviriler kendiliğinden eklenir; "Geri al" var). Hikâyeler de tek dokunuşla yazılır.
  - Google Gemini: ücretsiz (aistudio.google.com/apikey; faturalandırma açılmadıkça ücret yok, günlük sınır var).
  - Claude (Anthropic): önceden yüklenen krediyle; Claude Haiku 5.5 ile 100 kelime ≈ 2–3 sent.
  - OpenAI: önceden yüklenen krediyle, küçük "mini" modeller.
  ChatGPT Plus / Claude Pro abonelikleri bu anahtarı içermez. Anahtar yalnız o cihazda durur.
- Bağlantı yoksa: talimat istediğin yapay zekâya gider (ChatGPT, Claude, Gemini veya başka), gelen kod bloğunu yapıştırırsın.
- Yeni hikâye: Seviye, Uzunluk, Tür, Konu ve Resimler tek kartta; satıra dokununca seçenekler açılır.
  Konu boş bırakılırsa yapay zekâ türe uygun bir konu seçer; fikirler türe göre gelir.
- Uzunluk sayfayla: Kısa ~5, Orta ~15, Uzun ~40, Çok uzun ~100 sayfa (uzun hikâyeler bölüm bölüm yazılır, birkaç dakika sürer;
  yapay zekâ yoğunsa bekleyip devam eder; yarım kalırsa kitaplıkta kitabın menüsünden “Hikâyeyi tamamla”).
- Resimler: Resimsiz / Birkaç (kapak + 3) / Her bölüme. Ücretsiz Pollinations.ai servisi (orta kalite, köşede küçük logo,
  her resim ~30 sn; seçenekte tahmini bekleme yazar). Servise yalnız sahnenin İngilizce tarifi gider.
- Okurken bir kelimenin anlamı için üstüne basılı tut; panelde “Cümleyi çevir” cümlenin Türkçesini gösterir.
  Sağ üstteki hoparlör hikâyeyi sesli okur (sayfa sayfa).

## Güncellemeler
- Yeni sürüm çıkınca uygulama açıkken üstte "Yeni sürüm indiriliyor… %" görünür, bitince "hazır · Yenile" der.
  Yenileyince (ya da ana sekmeye geçince) uygulanır; ardından "Yenilikler" bir kez gösterilir. Veriler silinmez.

## İlk açılış
- Yeni gelen kişiyi uygulama adım adım karşılar: adı, dili (İngilizce/Almanca), telefona uygulama gibi ekleme (resimli),
  ücretsiz anahtar (resimli rehber) ve ilk kelime. Her adım atlanabilir.
- Profil › "Uygulamayı paylaş": linki WhatsApp veya mesajla gönderir.

## Ücretsiz yapay zekâ anahtarı (herkes kendisi alır)
- Profil › Yapay zekâ bağlantısı › "Adım adım göster": resimli 5 adım (Google AI Studio'yu aç, Google ile gir, “Create API key”,
  kopyala, yapıştır ve Bağla). Herkes kendi Google hesabıyla kendi anahtarını alırsa herkesin günlük sınırı ayrı olur.

## Her gün
- Bugün ekranında "Bugünün hikâyesi": tek dokunuşla, tekrar zamanı gelen kelimelerinle kısa bir hikâye.
- Hikâyenin son sayfasında "Anlama soruları": 3–8 seçmeli soru (Türkçesi de görülebilir), sonunda puan.
- Tekrar: yanlış bildiğin kart aynı gün yeniden sorulur, sonra eski aralığının yarısıyla devam eder (en başa dönmez).
- Ayarlar › Görünüm › "Simgede tekrar sayısı": ana ekrana eklenmiş uygulamanın simgesinde tekrar edilecek kart sayısı.

## Günlük sınır
- Gemini'nin ücretsiz günlük sınırı dolarsa eklemek istediğin kelimeler kaybolmaz: bekleme listesine alınır ve ertesi gün
  uygulamayı açınca kendiliğinden hazırlanır (Bugün ekranında görünür, "Şimdi dene" ile elle de denenir).

## Toplu işlemler
- Kelimeler, Listeler ve Hikâyeler'de sağ üstte "Seç" (ya da bir satıra basılı tut). Seçtiklerini topluca silersin;
  kelimeleri listeye ekler veya "öğrenildi" işaretlersin. Liste silerken istersen içindeki kartları da silersin.

## Kişiler ve dil
- Bir cihazı birden çok kişi kullanıyorsa: Bugün ekranında sağ üstteki yuvarlak düğme › "Kim öğreniyor?". Her kişinin verisi ayrıdır.
- Öğrenme dili Bugün ekranının sağ üstündeki küçük düğmeyle değişir (EN veya DE yazar; dokununca diğer dile geçer).
- Profil › Ayarlar: kart görünümü (okunuş, kullanım sıklığı, hangi seviyedeki örnek cümleler, "Çevir" yalnız Türkçe mi
  yoksa alt alta mı), ne için öğrendiğin (günlük / iş / ikisi de), günlük hedef, kartı açınca sesli okuma, tema (otomatik/açık/koyu).

## Eski verilerin
İlk açılışta, aynı adreste eski LinguaKart (1.x) verisi varsa kopyalamayı önerir. Eski veriler silinmez.
iPhone'daki gerçek eski verilerin Netlify adresindeyse, LinguaKart 2 aynı adrese yüklenince oradan alır.

## Geliştirici notları
```
node --test tests/                         # mantık testleri
node tests/browser/run.mjs                 # gerçek Chrome'da, iPhone boyutunda, iki dilde (t10 server.py'yi geçici kopyada dener)
node tools/build-sw.mjs                    # dosya değişince: çevrimdışı listesi + sürüm (version.json = js/main.js VERSION)
```
Tarayıcı testleri için LinguaKart klasöründe `python -m http.server 18898` açık olmalı (`LK_BASE` ile değişir).
Yerel ağ (güvensiz bağlam) denemesi: `LK_CHROME_ARGS="--host-resolver-rules=MAP lk.test 127.0.0.1" LK_BASE=http://lk.test:18898/LinguaKart2/`.

Yapı: `index.html`, `app.css` (tek stil, renkler değişkenlerde, koyu tema dahil), `js/db.js` veri, `js/state.js` kayıt işlemleri,
`js/model.js` kart/hikâye biçimleri, `js/prompts.js` talimatlar, `js/ai.js` isteğe bağlı Gemini, `js/pcsync.js` bilgisayara yedek,
`js/quizlogic.js` cevap kontrolü, `js/migrate.js` eski veri, `js/screens/*` ekranlar. Sunucu: `../server.py`.
