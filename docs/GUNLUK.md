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

## 2026-12-06 · Codex · 2.18.0 oturum devri
- **Tamamlandı.** İlk açılış adımları korundu ve dil seçiminden sonra örnek kart eklendi. Günlük hedef aynı kartı bir kez sayıyor. Kart ve kısa test ekranları sadeleşti. Hazır hikâye ve rehber doğrudan açılıyor. Eksik kelimeler yeniden denenebiliyor ve bekleyen hikâye kelimelerinin cümlesi korunuyor.
- **Commit ve yayın.** Uygulama `303c1c5` ile `main` dalına gönderildi. [GitHub Pages yayını](https://github.com/aslnekrem/linguakart/actions/runs/47650204143) başarılı. Canlıda `version.json`, `sw.js` ve Almanca hazır kitap doğrulandı.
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
