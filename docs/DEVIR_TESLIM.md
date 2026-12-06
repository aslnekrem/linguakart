# LinguaKart — Devir teslim (sürüm 2.18.0, 06.12.2026)

Bu belge, işi devralan yapay zekânın (Claude veya Codex) ya da bir geliştiricinin hiçbir şey sormadan kaldığı yerden devam
edebilmesi içindir. Önce `../AGENTS.md` (ortak kurallar), sonra bu belge, sonra `GUNLUK.md` (son değişiklikler).
Bu belge herkese açık depodadır: kişisel bilgi yazma.

---

## 1. Durum özeti

| | |
|---|---|
| Uygulama | **LinguaKart 2.18.0** — İngilizce ve Almanca kelime öğrenme PWA'sı, arayüz Türkçe |
| Adres (canlı) | **https://aslnekrem.github.io/linguakart/** (GitHub Pages, `main` dalının kökü) |
| Kod | **https://github.com/aslnekrem/linguakart** (herkese açık). Yerelde `Desktop/LinguaKart/LinguaKart2/` = git deposu |
| Kullanıcılar | Kullanıcı + yaklaşık 4–10 kişi; çoğu iPhone. Veriler yalnız cihazda (IndexedDB), sunucu yok |
| Yapay zekâ | Herkes kendi **ücretsiz Gemini** anahtarını alır (uygulama içi tam ekran rehber). Claude/OpenAI anahtarı da olur (ücretli) |
| Geliştirenler | **Claude** (Claude Code) ve **Codex**, sırayla. Ortak hafıza: `AGENTS.md`, `docs/`, git geçmişi |
| Yayın | Her `main` push'u 1–2 dakikada canlıya çıkar; telefonlar yeni sürümü sessizce alır, sonra "Yenilikler" görür |

---

## 2. Ürün ilkeleri (kullanıcının açıkça istedikleri)

1. **Sadelik ve zahmetsizlik her şeyden önce.** "Çok zahmetli olmaması ve sade olması en önemlisi." Elle kopyala-yapıştır,
   başka uygulamaya gidip gelme, çok adımlı yollar istenmiyor (2.16'da kaldırıldı).
2. **Az yazı.** Kısa cümleler; uzun açıklama yerine resimli/adım adım gösterim.
3. **Ücretsiz.** Para gerektiren hiçbir şey onaysız eklenmez. Resimler ücretsiz servisten.
4. **Öğrenme kalitesi.** Yanlış/eksik anlam, kötü çeviri, hikâyede hatalı dil kabul edilmiyor. Kalite için beklemek sorun değil.
   Kullananlar "boşuna zaman kaybetmesin": eski kartlar da yeni kurallarla yenilenir (2.17).
5. **iPhone'da uygulama gibi davranmalı** (§8). Kullanıcı gerçek iPhone'da dener; masaüstü testleri bunları göstermez.
6. **Sorusuz güncelleme.** Güncelleme zaten uygulanacağı için kullanıcıya sorulmaz; uygulandıktan sonra ne değiştiği gösterilir (2.17).

---

## 3. Kullanıcıyla çalışma kuralları

- Türkçe, **emojisiz**, sade; teknik terimi açıklayarak. Kullanıcı yazılımcı değil ama dikkatli bir deneyici.
- Test sonuçlarını dürüst yaz: **geçti / başarısız / çalıştırılmadı**. Telefonda denenmeyeni "denenmedi" de. Hata yaptıysan kabul et.
- **Süreyi gerçekçi söyle** (tam tarayıcı testi ~10–12 dk; "birkaç dakika" deme). Uzun işi başlatırken süresini söyle.
- Geliştirirken yalnız ilgili testler; tam set yayından önce (veya gezinme gibi her yeri etkileyen değişiklikte).
- Yön kararlarını kullanıcı verir; öneri isterse kısa ve öncelikli sun. Yeni tercih, karar veya mimari değişiklik olduğunda devir belgesini güncelle. Her işin sonunda `GUNLUK.md` kaydı ekle.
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

**Bekliyor (kullanıcı isteyince):** rol yapma sohbeti, dinle ve tekrar et (önce iPhone'da ses tanıma denenmeli), FSRS.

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
| `js/main.js` | `ROUTES` (`fullscreen` alt menüyü gizler), `go/back/backTo` (iPhone'da tek geçmiş kaydı, §8), açılış sırası, `VERSION`, kart yenilemeyi başlatır |
| `js/ui.js` | `h()`, `fill()` (null yazmaz), `sheet`, `toast`, simgeler, `canReadClipboard()` (iPhone'da false), `gesturestart` engeli |
| `js/state.js`, `js/db.js` | durum ve IndexedDB (profil başına `linguakart2`, `linguakart2-<id>`); `importCards` (`updateExisting` id/geçmiş/listeleri korur), `updateCard` |
| `js/model.js` | kart/hikâye biçimleri: `parseCardPack`, `fromExternal` (alanlar: …, `gen`, `edited`), `toExternal`, `parseStory`, `displayWord`, `cardKey` |
| `js/profiles.js` | profiller, `pkey()` (profil başına localStorage anahtarı) |
| `js/ai.js` | Gemini/Claude/OpenAI. `generate` (model sırası, bekleme, `prefer`, `bestOnly`, günlük sınırı dolan modeli o gün atlar), `generateParsed`, `patiently`, `prepareCards` (8'li, `context`, `keepWords`, kartlara `gen`), `writeLongStory` (Lite önce) — hepsi `busy()` içinde |
| `js/prompts.js` | kart talimatı (çok anlam, sözlük biçimi/`asked`, cümle bağlamı, `keepWords`), `CARD_RULES_VERSION`, hikâye/plan/parça/soru/resim talimatları |
| `js/quickadd.js` | `autoAddWords`, sonuç sayfası, günlük sınırda bekleme listesi, **eski kartları yenileme** (`renewOldCards`, `cardsToRenew`) |
| `js/updates.js`, `js/whatsnew.js` | sessiz güncelleme (`busy`, `IN_USE`, `applyIfReady`) ve "Yenilikler" (`lk2.seenVersion`) |
| `js/pictures.js` | ücretsiz Pollinations resimleri (~30 sn/resim; servis yoksa SVG); `illustrate` `busy()` içinde |
| `js/srs.js`, `js/quizlogic.js`, `js/questions.js` | tekrar aralıkları, Quiz kontrolü, kitap sonu anlama soruları |
| `js/badge.js`, `js/settings.js`, `js/speech.js`, `js/pcsync.js`, `js/migrate.js` | simge sayısı, ayarlar, sesli okuma, PC yedeği, eski 1.x verisi |
| `js/screens/*` | home, add, words, lists, study, quiz, stories, reader, profile, prefs, ai, keyguide (`#/anahtar?geri=…`), welcome (`#/hosgeldin`), install, people, stats, backup, guide |
| `sw.js` | **ÜRETİLİR** (`node tools/build-sw.mjs`), §7.4 |

---

## 7. Önemli akışlar

### 7.1 Yapay zekâ ve kart kalitesi
- Anahtar türü önekten: `AQ.` / `AIza` Gemini, `sk-ant-` Claude, `sk-` OpenAI.
- **Ücretsiz Gemini sınırları (Ekim 2026, kullanıcı ölçümlerine dayanan bloglar; Google sık değiştirir):** Flash ≈ 5 istek/dk ve
  **20 istek/gün**; Flash-Lite ≈ 15 istek/dk ve **500 istek/gün**. Sınır Google hesabı (proje) başına, gece yarısı (Pasifik) sıfırlanır.
- **Model kullanımı:** kartlar, cümle çevirisi, kısa/orta hikâye, sorular → **Flash önce** (meşgulse 10/20/40 sn bekleyip yeniden
  dener; günlük sınırı dolarsa o gün atlanır ve Flash-Lite kullanılır). **Uzun/Çok uzun hikâye (≈10–20 istek) → Flash-Lite önce**,
  Flash'ın küçük günlük hakkı kartlara kalsın. Hepsi dolarsa `quota-day` → kelimeler bekleme listesine, ertesi gün hazırlanır.
- Kart talimatı: çok anlamlı kelimede en az 3 anlam (en fazla 5); Almanca ayrılabilen/ayrılamayan fiiller ayrı anlam; örnekler
  anlamlara dağılır; çekimli biçim sözlük biçimine (`asked` alanı); okuyucudan eklenen kelimenin cümlesi gider (o anlam ilk sırada).
- **Eski kartları yenileme (2.17):** kartlar hazırlandıkları kural sürümünü taşır (`gen`; `CARD_RULES_VERSION` = 2). Daha eski
  kartlar uygulama öndeyken arka planda, **yalnız Flash ile** (`bestOnly`), kelime aynen korunarak (`keepWords`) yenilenir:
  8 kelimelik istekler, 30 sn arayla, **günde en fazla 6 istek (48 kart)**; kullanıcının kendi işi, quiz/çalışma/okuma sırasında
  beklenir. id, oluşturma zamanı, tekrar geçmişi, listeler, "öğrenildi" korunur; **elle düzenlenen kart (`edited`) hiç değişmez**;
  iki kez başaramazsa kart olduğu gibi kalır. Profil › Yapay zekâ bağlantısı'nda "… kart kaldı" yazar.
  Flash'ın günlük hakkı bitip Flash-Lite'ın hazırladığı yeni kartlar da bir alt sürümle işaretlenir; onlar da böyle yenilenir.
  `CARD_RULES_VERSION`'ı yalnız kart içeriği gerçekten değişince artır (her artış tüm kartları yeniden hazırlatır).
- **Gerçek Gemini ile kalite ölçülmedi** (anahtar yok). İlk fırsatta kullanıcının anahtarıyla karşılaştır (§13).

### 7.2 Kelime ekleme
- Kelimeleri yaz → "Ekle". Bağlıysa kartlar hazırlanır ve doğrudan eklenir ("Eklemeden önce göster" açıksa önizleme).
- Bağlı değilse aynı düğme "Yapay zekâyı bağla (ücretsiz)" olur, anahtar rehberini açar (`geri=ekle`); kelimeler taslakta bekler.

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
- Uzunluk sayfayla: Kısa 5 s/3 bölüm, Orta 15/5, Uzun 40/10 (parça parça), Çok uzun 100/18. Paragraf sayısıyla istenir.
- Talimat: "Dil kusursuz olsun… kelimeyi yalnız gerçek anlamıyla kullan"; sözlükteki Türkçe karşılık o hikâyedeki anlam.
- Resimler: Resimsiz / Birkaç / Her bölüme (ücretsiz, ~30 sn/resim). Okuyucu: basılı tut → anlam, "Cümleyi çevir", "Kartını yap".
- Bugünün hikâyesi, anlama soruları, "Hikâyeyi tamamla".

---

### 7.6 Günlük hedef ve çalışma
- Bir profilde, bir dilde ve bir yerel takvim gününde bakılan ve testlerde cevaplanan farklı kartlar birer kez sayılır. Kart çalışırken takvim değişmez. Çalışılan kart kimlikleri `studyDay:<dil>` kaydında günle birlikte tutulur ve yedeklenir.
- Kart çalışmada önce kelimeyi dinleme ve bir örnek, çevirince ilk anlam görünür. “Diğer anlamlar ve örnekler” tam içeriği açar.
- Dörtten az kart varsa Quiz eldeki kartları çalıştırır veya ilk kelimeyi eklemeye götürür. Dört ve üstünde kısa test en fazla beş uygun kartla başlar. Havuz, tür, yön ve uzunluk “Testi özelleştir” içindedir.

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

Gerçek iPhone'da doğrulanmamış: 2.14–2.18 düzeltmeleri (kullanıcı geri bildirimi bekleniyor).

---

## 9. Çalıştırma, test, yayın

### Test
- Üst klasörde: `python -m http.server 18898 --bind 127.0.0.1` (arka planda).
- Mantık: `node --test tests/*.test.mjs` (19, saniyeler).
- Tarayıcı: `node tests/browser/run.mjs t19 t21` veya hepsi — **22 dosya, ~480 kontrol, ~10–12 dk**. Çıktıyı dosyaya yaz
  (`> dosya 2>&1`); `grep` ile borulama çıktıyı sona kadar tutar.
- Test tarayıcısı kendini **iPhone** olarak tanıtır. Harness `lk2.noRenew` koyar (arka plan kart yenileme kapalı; t21 açar).
- Yapıştırma kutusu yok: `t.paste('#add-json', paket)` / `t.paste('#story-json', dosya)` hazır paketi uygulamanın önizlemesine verir
  (`_test`); talimat içeriği `t.addPrompt()` / `t.storyPrompt()`.
- `t19` gerçek bir güncelleme yapar: `sw.js`'i kısa süre değiştirir, her durumda geri yükler.
- Windows'ta ilk sayfada yalnız alt menü görünüyorsa test tarayıcısının ağ kaydına bak. Yerel Python sunucusu eşzamanlı modül isteklerine bazen `ERR_CONNECTION_REFUSED` verdi. Sadece uygulama klasörünü sunarak yeniden denemek için depo içinde `python -c "from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler; ThreadingHTTPServer.request_queue_size=128; ThreadingHTTPServer(('127.0.0.1',18908),SimpleHTTPRequestHandler).serve_forever()"` çalıştır. Testi başlatan PowerShell oturumunda `$env:LK_BASE = 'http://127.0.0.1:18908/'` ayarla.
- Aynı anda iki tarayıcı test süreci çalıştırma. Ekran görüntüleri: `%TEMP%/linguakart2-tests/shots`.
- Gerçek Gemini (isteğe bağlı): `LK_GEMINI_KEY=… node tests/browser/real_gemini.mjs`.

### Yayın
1. `js/main.js` `VERSION` = `version.json`; `js/whatsnew.js`'e kısa, kullanıcı dilinde maddeler (en yeni üstte).
2. `node tools/build-sw.mjs`.
3. Testler; yayından önce tam set.
4. Gizli bilgi taraması (`../AGENTS.md`) — çıktı boş olmalı.
5. Commit (kimlik depoda ayarlı, GitHub noreply). Claude mesaj sonuna `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` ekler.
6. `git push` → `gh run watch` → canlı `version.json` ve `sw.js` yeni sürümü göstermeli.
7. `docs/GUNLUK.md` kaydı.

---

## 10. Ölçülmüş bilgiler

- Ücretsiz Gemini sınırları: §7.1. Flash-Lite kelime sayısına değil paragraf sayısına uyar; uzun hikâyeler hedefin %80–90'ı
  (A2 Çok uzun ≈ 87 sayfa / ~2 dk). "Tek Türkçe karşılık" istemek uydurma kelimeleri bitirdi (16/16, Flash-Lite).
- Kullanıcının bulduğu Flash-Lite sorunları: kartlarda hep tek anlam, örnekler tek anlamda; hikâyede "überging" yanlış yerde. 2.16–2.17 bunun için.
- Claude Haiku 5.5 fiyatı: 0,10 $ / 0,50 $ (milyon giriş / çıkış belirteci). Uygulamadaki kullanım sayacı bunu kullanır.
- Pollinations anahtarsız: "sana" modeli, köşede logo, ~30 sn/resim. GitHub Pages ~10 dk tarayıcı önbelleği → sw `{cache:'reload'}`.

---

## 11. Teknik tuzaklar

- Bash heredoc ters eğik çizgiyi bozar (Claude): düzenleme betiklerini dosyaya yaz, sonra çalıştır.
- `replaceChildren(..., null)` "null" yazar → `fill(el, …)`.
- Satır tıklamasında `stopPropagation` kullanma (`installTapGuard`). Ekran geçiş animasyonu `backwards` kalmalı.
- CSS'te `.x > span` simgeleri de yakalar → `span:not(.ico)`. Hoş geldin adımları sabit sırada (`ALL`).
- `go()` iPhone'da aynı ekrana gidişi yok sayar; testlerde `t.go()` `location.hash` kullanır (sorun değil).
- Yeni bir uzun süren iş eklersen `busy()` içine al (yoksa güncelleme ortasında sayfa yenilenebilir).
- `.md` dosyaları, `tests/`, `tools/`, `docs/` sw listesine girmez.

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

---

## 13. Açık işler

1. **Kart kalitesini gerçek Gemini ile ölç** (kullanıcının anahtarı gerekir; anahtar sohbete yazdırılmaz — ör. kullanıcı depo dışında
   `Desktop/LinguaKart/gemini_anahtar.txt` dosyasına kaydeder, betik okur, ekrana yazmaz). Aynı kelimelerde eski/yeni karşılaştır
   (überging, übergehen, aufheben, Bank, ausmachen; EN: fair, settle). Sonuca göre talimatı ince ayarla.
2. Kullanıcıdan iPhone geri bildirimi (2.14–2.17).
3. Flash'ın günlük 20 isteği çok kelime ekleyenlere yetmeyebilir. Çözüm (2.17): Flash-Lite'ın hazırladığı kart bir alt sürümle
   işaretlenir (`gen` = `CARD_RULES_VERSION - 1`) ve sonraki günlerde arka planda Flash ile yenilenir. Gerçek kullanımda gözle.
4. Claude/OpenAI anahtarları gerçek anahtarla hiç denenmedi.
5. Eski elle yükleme paketi gereksiz; kullanıcı isterse silinir.
