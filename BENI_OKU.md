# LinguaKart 2

Kendi İngilizce ve Almanca kelimelerinle kart, Quiz ve hikâye. Ücretsiz, hesapsız, reklamsız.

## Kullanmak
- Adres: **https://aslnekrem.github.io/linguakart/** — iPhone'da Safari, Android'de Chrome ile aç.
- Telefona uygulama gibi ekle (ilk açılışta resimli adımlar çıkar):
  - iPhone (iOS 26): adres çubuğunun yanındaki ⋯ › Paylaş › aşağı kaydır › Ana Ekrana Ekle › Ekle.
    Eski iPhone'larda alttaki Paylaş simgesi › Ana Ekrana Ekle.
  - Android: Chrome ⋮ › Uygulamayı yükle (veya Ana ekrana ekle).
- Veriler yalnız telefonda durur (sunucu yok). Profil › Yedek ile dosyaya yedeklenir.
- Profil › "Uygulamayı paylaş": linki WhatsApp veya mesajla gönderir (anahtar gönderilmez).

## Yapay zekâ (bir kez bağlanır)
- Kartları ve hikâyeleri yapay zekâ hazırlar. Herkes kendi **ücretsiz Google Gemini** anahtarını alır:
  Ekle ekranındaki "Yapay zekâyı bağla (ücretsiz)" veya Profil › Yapay zekâ bağlantısı › "Ücretsiz anahtar al: adım adım".
  Rehber tam ekran, 4 kısa adım; anahtar kutuya yapıştırılınca kendiliğinden bağlanır. Anahtar yalnız o cihazda durur.
- Ücretli seçenekler (isteğe bağlı): Claude veya OpenAI anahtarı, önceden yüklenen krediyle.
- Kartları Gemini'nin güçlü modeli (Flash) hazırlar; yoğunsa biraz bekleyip yeniden dener. Ücretsiz Flash günde ~20 istek verir;
  bitince hafif model (Flash-Lite, ~500/gün) devralır, o kartlar sonraki günlerde Flash ile kendiliğinden yenilenir.
  Uzun hikâyeleri hafif model yazar (çok istek gerekir).
- Eski kartlar arka planda, günde en fazla 48 kart, yeni kurallarla yenilenir. Tekrar geçmişi, listeler ve "öğrenildi" korunur;
  elle düzenlenen kartlara dokunulmaz.
- Kartta: kelimenin farklı anlamları (çok anlamlıysa en az 3), kullanım sıklığı, 5 örnek cümle (anlamlara dağılmış) ve Türkçeleri.
  Hikâyeden eklenen kelimenin kartında hikâyedeki anlamı da bulunur.
- Günlük ücretsiz sınır dolarsa kelimeler kaybolmaz: bekleme listesine alınır, ertesi gün kendiliğinden hazırlanır.

İlk açılışta dili seçince örnek bir kartı dinleyip anlamını açabilirsin. “Kendi kelimeni ekle” ile yazdığın kelime kurulum bitince Ekle ekranında bekler. Birkaç kart eksik hazırlanırsa kalanları tek dokunuşla yeniden deneyebilirsin.

## Hikâyeler
- Yeni hikâye: Seviye, Uzunluk, Tür, Konu ve Resimler tek kartta; satıra dokununca seçenekler açılır.
- Uzunluk sayfayla: Kısa ~5, Orta ~15, Uzun ~40, Çok uzun ~100 sayfa (uzunlar bölüm bölüm yazılır; yarım kalırsa
  kitaplıkta kitabın menüsünden "Hikâyeyi tamamla").
- Resimler ücretsiz Pollinations.ai servisinden (köşede küçük logo, her resim ~30 sn). Servise yalnız sahnenin İngilizce tarifi gider.
- Bugün ekranındaki “Hikâye oku” ile İngilizce veya Almanca hazır kitabı açabilirsin. Hazır kitap için anahtar gerekmez.
- Okurken kelimeye basılı tut: anlamı, "Cümleyi çevir", "Kartını yap". Hoparlör hikâyeyi sesli okur.
- Bugün ekranında "Bugünün hikâyesi"; hikâyenin sonunda anlama soruları.

## Güncellemeler
- Yeni sürüm arka planda iner ve soru sormadan, fark edilmeden uygulanır: uygulama arka plana geçerken veya yeniden açılırken
  (quiz, kart çalışma, okuma veya yapay zekâ işi sürerken asla). Sonra "Yenilikler" neyin değiştiğini bir kez gösterir.
  Veriler silinmez.

## Diğer
- Günlük hedefte baktığın ve testlerde cevapladığın her farklı kart bir kez sayılır. Kartta bir örnek öndedir. “Diğer anlamlar ve örnekler” ile ayrıntılar açılır. Dört karttan başlayarak kısa test çözebilirsin.
- Tekrar: yanlış bildiğin kart aynı gün yeniden sorulur, sonra eski aralığının yarısıyla devam eder.
- Toplu işlemler: Kelimeler, Listeler ve Hikâyeler'de "Seç" (veya satıra basılı tut).
- Bir cihazı birden çok kişi kullanıyorsa: Bugün ekranında sağ üstteki yuvarlak düğme › "Kim öğreniyor?".
- Öğrenme dili: Bugün ekranının sağ üstündeki EN/DE düğmesi. Ayarlar: kart görünümü, iş/günlük odak, hedef, sesli okuma, tema, simge sayısı.

## Geliştirici notları
```
node --test tests/*.test.mjs               # mantık testleri
node tests/browser/run.mjs [t01 t17 …]     # gerçek Chrome'da, iPhone gibi; hepsi ~10–12 dk
node tools/build-sw.mjs                    # dosya değişince: çevrimdışı listesi + sürüm (version.json = js/main.js VERSION)
```
Tarayıcı testleri için LinguaKart klasöründe `python -m http.server 18898 --bind 127.0.0.1` açık olmalı (`LK_BASE` ile değişir).
Geliştirici belgeleri: `AGENTS.md` (Claude ve Codex için ortak kurallar), `docs/DEVIR_TESLIM.md`, `docs/GUNLUK.md`.
