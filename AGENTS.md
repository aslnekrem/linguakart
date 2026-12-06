# LinguaKart — ortak kurallar (Claude ve Codex)

Bu depoda iki yapay zekâ çalışır: **Claude** (Claude Code) ve **Codex**. İkisi birbirinin sohbetini görmez; ortak hafıza
bu depodaki dosyalar ve git geçmişidir. Bu yüzden:

1. **İşe başlamadan önce oku:** bu dosya, `docs/DEVIR_TESLIM.md` (durum, ürün ilkeleri, mimari, iPhone davranışları,
   yayın adımları, açık işler) ve `docs/GUNLUK.md` (son değişiklikler). Ayrıca `git status` ve `git log --oneline -15`.
2. **İş bitince yaz:** `docs/GUNLUK.md`'nin en üstüne kısa bir kayıt (tarih, kim, sürüm, ne değişti, testler: geçti /
   başarısız / çalıştırılmadı, açık kalan). Mimari, kural veya akış değiştiyse `docs/DEVIR_TESLIM.md`'yi de güncelle.
   Kullanıcının söylediği yeni bir tercih veya karar varsa onu da `docs/DEVIR_TESLIM.md`'ye işle (öbür yapay zekâ bilsin).
3. **Aynı anda ikiniz çalışmayın.** Başlarken çalışma ağacı temiz olmalı; yarım iş bırakma (commit et ya da geri al).

## Kullanıcı
- Türkçe, emojisiz, sade yaz; teknik terimi açıkla. Kullanıcı yazılımcı değil, gerçek iPhone'da dikkatle dener.
- Test sonuçlarını dürüst yaz: **geçti / başarısız / çalıştırılmadı**; telefonda denenmeyeni "denenmedi" de. Süre söylerken
  gerçekçi ol (tam tarayıcı testi ~10–12 dk). Hata yaptıysan açıkça söyle.
- Yön kararlarını kullanıcı verir. **Para gerektiren hiçbir şey** (ücretli API, sunucu, mağaza) onaysız yok.

## Ürün ilkeleri (her kararda)
- **Sadelik ve zahmetsizlik en önemlisi.** Elle kopyala-yapıştır, başka uygulamaya gidip gelme gibi yollar ekleme (2.16'da kaldırıldı).
- **Az yazı**, resimli/adım adım gösterim. **Ücretsiz** (Gemini ücretsiz anahtar, ücretsiz resim servisi).
- **Öğrenme kalitesi:** doğru anlamlar, doğru çeviriler, doğru dil; kalite için beklemek sorun değil.
- **iPhone'da uygulama gibi:** büyüme, Safari menüleri, yana kaydırınca ekran değişmesi hata sayılır. Masaüstü testleri bunları
  göstermez; her arayüz değişikliğinde `docs/DEVIR_TESLIM.md` §8'e bak.
- Güncellemeler sessiz; kullanıcıya soru sorulmaz, sonra "Yenilikler" gösterilir.

## Güvenlik (kesin)
- **Anahtar/şifre asla koda, teste, belgeye, depoya girmez.** Testlerde yalnız sahte `AQ.TESTKEY…` / `AIzaTESTKEY…`.
- Depo herkese açık: kişisel bilgi (gerçek ad, e-posta, aile) yazma. Commit kimliği depoda ayarlı (GitHub noreply).
- Her commit/push öncesi iki tarama — ikisinin de çıktısı BOŞ olmalı:
  `git add -A && git grep --cached -I -n -E "sk-ant-api0[0-9]-[A-Za-z0-9_-]{20,}|AIzaSy[A-Za-z0-9_-]{30,}|AQ\.[A-Za-z0-9_-]{30,}" | grep -v TESTKEY`
  `git grep --cached -I -n -i -F -f ../GIZLI_TARAMA.txt`
  Aranacak kişisel kelimeler (ad, e-posta) depo dışındaki `../GIZLI_TARAMA.txt` dosyasında, her satıra bir tane. Bu
  dosyayı depoya koyma, içindekileri hiçbir belgeye, teste veya commit mesajına yazma. Dosya yoksa ikinci komut hata
  verir: taramayı atlama, kullanıcıya sor.
- Bu depo dışındaki klasörlere (özellikle `../Yedekler/` = kişisel veri) dokunma, yükleme.

## Teknik
- Düz HTML/CSS/JS (ES modülleri), derleme yok. Arayüz Türkçe; öğrenilen diller İngilizce ve Almanca.
- Dosya değişince `node tools/build-sw.mjs` (sw.js ÜRETİLİR, elle düzenleme). Yeni sürümde `js/main.js` `VERSION` = `version.json`,
  `js/whatsnew.js`'e kullanıcı dilinde kısa madde.
- Testler: önce üst klasörde `python -m http.server 18898 --bind 127.0.0.1`; mantık `node --test tests/*.test.mjs`;
  tarayıcı `node tests/browser/run.mjs t17` (seçili) veya hepsi. Geliştirirken ilgili testleri, yayından önce tam seti çalıştır.
  Aynı anda iki tarayıcı test süreci çalıştırma.
- `main` dalına her push 1–2 dakikada canlı siteyi günceller (https://aslnekrem.github.io/linguakart/) ve kullanıcıların
  telefonlarına gider. Push öncesi tam test + tarama; sonra `version.json`'u canlıda doğrula.
- Kullanıcının tarayıcısını/verisini kapatma-silme; yalnız kendi test süreçlerini durdur.
