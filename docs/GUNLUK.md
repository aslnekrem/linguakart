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
