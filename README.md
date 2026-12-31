# LinguaKart

İngilizce ve Almanca kelime öğrenme uygulaması. Telefonda tarayıcıda açılır ve "Ana Ekrana Ekle" ile uygulama gibi kullanılır (iPhone ve Android).

- **Kelime ekle:** hazır kart varsa internetsiz kullan. Diğer kelimelerin anlamı, kullanım sıklığı ve 5 Türkçe çevirili örneği yapay zekâ ile hazırlanır. Uygulamada ücretsiz Google Gemini anahtarı için rehber var.
- **Tekrar:** kart çalışma ve 5 türlü Quiz; yanlış bilinen kartlar yeniden sorulur.
- **Hikâyeler:** kendi kelimelerinle, seviyene göre (A1–C1), kısa hikâyeden ~100 sayfalık hikâyeye; sesli okuma, cümle çevirisi, anlama soruları.

Veriler yalnız kullanıcının cihazında durur. Kodda hiçbir şifre veya anahtar yoktur; yapay zekâ anahtarı her kişinin kendi cihazında saklanır.

Kullanım ve geliştirici notları: [BENI_OKU.md](BENI_OKU.md).

[İngilizce hazır kartların kaynakları](docs/INGILIZCE_KAYNAKLARI.md).

## Geliştirme

- Derleme adımı yok: düz HTML, CSS ve JavaScript (ES modülleri).
- Dosya değiştikten sonra: `node tools/build-sw.mjs` (çevrimdışı önbellek listesi; `version.json` ile `js/main.js` içindeki `VERSION` aynı olmalı).
- Testler: `node --test tests/` ve `node tests/browser/run.mjs` (Chrome ile; önce bir üst klasörde `python -m http.server 18898 --bind 127.0.0.1`).
