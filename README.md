# SON VAPUR — Unutulan Muhafızlar

**Canlı site:** https://aliozgurcakmak.github.io/son-vapur/

**Kaynak kod:** https://github.com/aliozgurcakmak/son-vapur

**Yazar:** Ali Özgür Çakmak · 24MISY1038 · MISY2213 Web Design and Programming LAB

> Bu hikâye kurmacadır. Kınalıada, Burgazada, Heybeliada ve Büyükada adları gerçektir; oyundaki iskeleler, yapılar, olaylar, sefer, saatler ve “İsimsiz Sefer” efsanesi bu oyun için uydurulmuştur. Gerçek bir tarih, tarife veya facia bilgisi sunulmaz.

## Fikir
**v6–v8 (17 Aralık):** Oyun önsözle (Deniz kim, neden ve nasıl iskeleye geldi) ve yağmurlu şehir caddesinde başlar. Sağ üstte sıralı adım listesi her zaman "şimdi ne, sonra ne" yapılacağını gösterir. Vapur iki katlı bir şehir hattı vapurudur: alt salonda kırk sandalye ve büfe, orta merdiven, üst salonda Bizans eşyaları vitrini ve eski fotoğraflar, açık kıç güverte. Deniz'in modeli ve yürüme/koşma/bekleme animasyonları gerçekçi hâle getirildi.

**v5 senaryosu (Unutulan Muhafızlar):** Efsaneye göre 1453'te adalarda nöbet tutan kırk Bizans muhafızının adları hiçbir deftere yazılmadı. Babaannesi Eleni Akritas'ı yeni kaybeden Deniz, son vapurla dört adadan muhafızların kayıtlarını toplar, Büyükada'da yokuştan Aya Yorgi'ye çıkar ve kaptanlarından özür dileyerek onları serbest bırakmaya çalışır. Yanlış söz ve iki yanlış bulmaca denemesi ölüm demektir. Ayrıntı: `docs/senaryo-v5.md`. (Kurmaca: yalnızca ada adları, Aya Yorgi ve 1453 fethi gerçektir.) Önceki sürümde: gece Adalar vapurunda uyanan Deniz, dört adada dört kaydı geri toplayarak eve dönmeye çalışıyordu. Gizem ve korku; Deniz'in iç sesinde kuru, alaycı bir mizah. **v4 (korku sürümü):** adalar evli, sokaklı, fenerli büyük köylere dönüştü. Karanlıkta **Silinmişler** dolaşır: ışığa giremezler, sesi duyarlar (koşanı uzaktan, yürüyeni yakından). Bir adanın kaydını alınca o adadakiler uyanır ve vapura kaçış başlar; yakalanırsan ani korku görüntüsü (jumpscare) çıkar ve iskelede yeniden başlarsın. Yeni senaryo: `docs/senaryo-v3.md`. 15–20 dakikada bitirilebilen, **üçüncü şahıs 3D** bir keşif oyunu: Deniz'i arkadan takip eden kamerayla yağmurlu şehir iskelesinden vapura biner, vapurda ve dört adada yürürsün. Sağ üstte dönen bir mini harita, sol üstte görev satırı ve hedefi gösteren ışık sütunu yol gösterir; sahneler arasında kısa, atlanabilir bir vapur yolculuğu ara sahnesi oynar. Her iskelede önceki bir yolcunun (S.) bıraktığı isteğe bağlı bir not saklıdır (5 not). WebGL çalışmayan cihazlarda oyun otomatik olarak illüstrasyonlu tıklamalı moda geçer. Hedef kitle: ders hocası ve korku oyunu seven sınıf arkadaşları. Ana hedef: oyuncunun oyunu baştan sona bitirmesi.

## İmza etkileşim
Üçüncü şahıs kamerayla adalarda yürüyüp nesnelerin yanına gelince **E** ile incelemek ve kayıtları toplamak. Dört adadan toplanan kayıt parçalarıyla **dönüş biletini tamamlamak**. Her parça deftere bir mühür numarası yazar (2, 4, 1, 3). Büyükada'daki kilit, defterdeki numaralar ada sırasıyla okunarak çözülür. Finalde dört delil ayrı düğmelerle dört yuvaya yerleştirilir ve dönüş satırına yazılacak isim seçilir (üç son).

## Görsel dil
- Renkler: gece `#07131C`, kâğıt `#E7DCC4`, soluk amber `#C89B5E`, yosun `#59766F`, pas `#8A443B`.
- Yazı tipleri: başlıklar yerel serif (`Georgia, "Times New Roman"`), arayüz yerel sans-serif (`system-ui, "Segoe UI"`). Font indirilmez; Türkçe karakterler sistem fontlarıyla çalışır.
- Dil: vapur biletleri (çentikli düğmeler), ıslak ahşap, iskele levhaları, arşiv kâğıdı (defter ve bulmaca pencereleri), sis katmanları.
- **Görsellerin gerçek üretim yöntemi:** `images/` altındaki 12 görselin tamamı Claude (Anthropic) tarafından bu proje için **elle/programla yazılmış özgün SVG vektör çizimlerdir**. Bir Python betiği deterministik olarak (sabit rastgele tohumlarla) yağmur, sis, etiket ve ahşap dokularını üretti. Fotoğraf, stok görsel, internetten görsel, yapay zekâ görüntü üretim servisi veya gerçek yüz **kullanılmadı**. Bulmaca yazıları görsellere gömülmedi; erişilebilir HTML'dir.
- Örnek görsel promptu (isteğe bağlı raster sürüm için, bkz. `IMAGE_PROMPTS.md`):
  “Fictional abandoned pier watchman's room, ledger drawer, three blank cards, a stopped clock, amber lamp, window facing an empty bench; cinematic illustrated psychological horror, midnight navy, weathered amber, desaturated sea green, soft volumetric fog, fine film grain, no readable text, keep the left third dark.”

## Teknolojiler
HTML5, CSS3, vanilla JavaScript (ES modules), Web Audio API, localStorage ve **Three.js r187** (tek kütüphane, MIT lisansı). Three.js `js/vendor/` içinde yerel olarak durur; oyun internetten kütüphane indirmez. Backend, hesap veya API anahtarı yok. Kaynak kod `js/*.js` ES modülleridir; çift tıklayınca da çalışsın diye esbuild ile tek bir `js/oyun.bundle.js` dosyasına paketlenir (komut: `npx esbuild js/app.js --bundle --format=iife --outfile=js/oyun.bundle.js`). Kod değişirse bu komut yeniden çalıştırılmalıdır. 3D dünyadaki bütün nesneler (vapur, iskeleler, gişe, kulübe, pusula odası, etiketler, karakter) koddan üretilmiş geometrilerdir. Ahşap, pas, arnavut kaldırımı, kâğıt, su, sis ve gökyüzü dokuları da `js/textures.js` içinde canvas ile programla çizilir; dış 3D model, fotoğraf veya indirilen doku kullanılmadı.
Geliştirme sırasında test için Playwright (`playwright-core`) ve sistem Chrome'u kullanıldı; bunlar oyuncuya giden uygulamanın parçası değildir.

## Dosya düzeni
```
index.html          giriş, oyun, son ekranları ve diyalog
css/style.css       bütün stil, responsive ve azaltılmış hareket kuralları
js/world3d.js       3D dünya: oyuncu, takip kamerası, çarpışma, ışık, yağmur, 3D korku olayları
js/maps3d.js        3D sahne yerleşimleri
js/textures.js      programla çizilen dokular (ahşap, pas, taş, su, sis, gökyüzü)
js/minimap.js       sağ üstteki dönen mini harita ve M ile açılan büyük harita
js/vendor/          Three.js r187 (yerel, küçültülmüş) ve lisansı
js/oyun.bundle.js   index.html'in yüklediği tek dosya (aşağıdaki kaynaklardan paketlenir)
js/app.js           tek gameState, merkezi mutasyonlar, render, odak yönetimi
js/story.js         bütün metinler, sahneler, nesneler, sonlar (veri)
js/puzzles.js       dört bulmacanın doğrulaması ve arayüzü
js/scares.js        üç tek seferlik korku olayı
js/audio.js         Web Audio ile üretilen özgün sesler (varsayılan kapalı)
js/storage.js       sürümlü localStorage kaydı
images/             12 özgün SVG
docs/game-audit.md  projeye özel oyun denetimi
docs/senaryo-v2.md  senaryo güncellemesi (açılış iskelesi, yolcu notları)
tools/gen-svgs.py   SVG görsellerini üreten Python betiği (geliştirme aracı)
PROJECT.md, AGENTS.md, IMAGE_PROMPTS.md, .nojekyll
```

## Yerel çalıştırma
En kolayı: `index.html` dosyasına **çift tıkla**. Oyun tek dosyalık `js/oyun.bundle.js` betiğinden yüklendiği için sunucu gerekmez. İstersen yerel sunucuyla da açabilirsin:
```bash
cd son-vapur
python -m http.server 8000      # veya: npx serve .
```
Sonra tarayıcıda `http://localhost:8000` adresini aç.

## GitHub Pages'te yayımlama
1. `son-vapur` klasörünün içeriğini yeni bir GitHub deposuna yükle (`index.html` deponun kökünde olmalı).
2. Depo → **Settings → Pages → Build and deployment → Source: Deploy from a branch**, dal `main`, klasör `/ (root)`.
3. Birkaç dakika sonra `https://<kullanıcı-adı>.github.io/<depo-adı>/` adresinde yayımlanır. Bütün yollar göreli olduğu için alt dizinde çalışır; `.nojekyll` dosyası Jekyll işlemesini kapatır.
4. HTTPS linkini açıp oyunu kontrol et ve bu README'nin en üstüne ekle.

## Kontroller
- **G:** görevi yeniden göster · **N:** anlatımın tamamı ve seçenekler · **Q:** altyazıyı geç · ekrandaki sarı işaret, yerdeki sarı halka ve haritadaki sarı GPS rotası hedefe götürür.
- **W A S D / ok tuşları:** yürü · **Shift:** koş (dayanıklılık çubuğu biter, koşmak Silinmişler'e sesini duyurur) · **J:** defter · **P:** duraklat · **fareyle sürükle veya Z / X:** kamerayı çevir · **E:** incele / kapıdan geç · **M:** büyük harita (mini haritaya tıklamak da açar) · **E / Esc:** vapur ara sahnesini geç.
- Ayarlar'da **Grafik kalitesi: Yüksek / Düşük** (düşükte gölgeler ve sis kapanır, zayıf bilgisayar ve telefonlar için).
- Notlar ve belgeler ekrana kâğıt olarak açılır (**E** kapatır). Kınalıada'da gişe camı açılır ve görevli konuşur (**E** sonraki satır, **Esc** bitir).
- **Sunum/test modu:** adresin sonuna `?sakin=1` eklenirse (`index.html?sakin=1`) Silinmişler kapanır; hikâye ve bulmacalar aynıdır.
- Mobilde ekrandaki yön tuşları, kamera tuşları ve **E** düğmesi.
- Aynı nesneler anlatım panelindeki **İncele** listesinde de düğme olarak durur; yürümeden de oynanabilir.

## Oynanış ve erişilebilirlik
- Başlangıçta kurmaca/korku uyarısı ve **Standart / Düşük korku** seçimi. Ayarlar oyun sırasında her an değiştirilebilir.
- Ses varsayılan kapalı; “Sesi aç” denmeden AudioContext oluşturulmaz. Sekme gizlenince ve duraklatınca ses durur. Ses hiçbir bulmacanın tek ipucu değildir; bütün anonslar yazılıdır.
- Üç korku olayı yalnızca ilgili nesne ilk alındığında ve bir kez çalışır; bayrak animasyondan önce kaydedilir. Sekme odakta değilse atlanır. Beyaz flaş, strobe, sahte sistem hatası yok.
- Her bulmacada iki aşamalı ipucu (yönlendirme → açık çözüm). Yanlış deneme ceza vermez.
- Klavye ile tamamen oynanabilir; Escape diyalogu/defteri kapatır, focus trap ve odağın açan düğmeye dönmesi var. `aria-live` anlatım. Hotspotlar 48×48 px ve aynı nesneler anlatım panelinde düğme olarak da listelenir.
- `prefers-reduced-motion` veya oyun içi “Azaltılmış hareket”: sis, parallax ve yaklaşma hareketleri kapalı.
- Kayıt bozuksa veya depolama engelliyse oyun bellekte devam eder. Oyun bitince kayıt silinmez; “Finali yeniden dene” ile diğer sonlar görülebilir.

## Test durumu (gerçekte yapılanlar)
Gerçek Chrome (headless, yazılımsal WebGL) üzerinde Playwright ile test edildi:
- **3D mod (17 Aralık turu, 43 kontrol geçti):** şehir iskelesinden başlama, görev satırı ve hedef ışığı, mini haritanın çizilmesi, M ile büyük haritanın açılıp Esc ile kapanması, yolcu notunun bulunup sayılması, rampaya yürüyüp E ile vapura binme, vapur ara sahnesinin oynayıp E ile geçilmesi; mobilde mini haritanın görünmesi. Ayrıca Deniz gerçek klavye tuşlarıyla (W/A/S/D) yürütüldü; duvar çarpışması, masaya yürüyüp **E** ile zarfı inceleme, kapıya yürüyüp **E** ile Kınalıada'ya geçme, dört adanın içine yürüme, bulmacalar, üç 3D korku olayı, finale ulaşma, son, yenileyip “Finali yeniden dene”. Mobilde ekran yön tuşuyla yürüme. Konsol hatası yok.
- **WebGL'siz yedek mod** (WebGL kapatılarak) ve aşağıdaki maddeler:
- Baştan sona tam oynayış, dört bulmacada yanlış ve doğru cevaplar, ipuçları.
- Üç son (KIYI, YENİ KAPTAN, SON SEFER), “Finali yeniden dene”, “Yeni oyun” onayı ve vazgeçme.
- Sayfayı yenileyip Devam Et; bozuk JSON ve yanlış sürümlü kayıt; localStorage tamamen engelli.
- Nesnelerin bir kez eklenmesi, adaya geri dönüşte tekrar alınamaması, üç scare'in yalnızca bir kez işaretlenmesi; sekme odakta değilken scare'in atlanması.
- Ses: açılmadan AudioContext oluşmaması, aç/kapa/aç döngüsünde yeni drone oluşmaması, duraklatma.
- 390×844 mobil (azaltılmış hareket + düşük korku, klavyeyle Kınalıada bulmacası, alt çekmece defter, yatay taşma yok, hotspot ≥ 44 px) ve 1440×900 masaüstü ekran görüntüleri.
- Konsol hatası ve başarısız ağ isteği görülmedi.

- **Karakter turu (16 Aralık gece):** Deniz yeni eklemli modelle yeniden çizildi (yüz, saç, kapüşon, atkı, sırt çantası, diz/dirsek eklemleri, dik asılı fener); yürüme, koşma, nefes, bakınma, göz kırpma, dönüşte yatma, incelerken uzanma ve korkuda irkilme animasyonları eklendi. Oyun `file://` ile çift tıklayarak açıldı, konsol temiz. Bütün testler yeniden geçti (3D 43, yedek mod 41, kayıt/erişilebilirlik 33).

- **Korku sürümü turu (v4, 16 Aralık gece):** yeni senaryo, büyük köyler, Silinmişler (devriye, duyma, kovalama, yakalama), jumpscare, nabız sesi, tehlike çerçevesi, dayanıklılık, kâğıt notlar, gişe görevlisi, yeni düğmeler. Testler yeniden geçti: 3D 45 kontrol (kâğıdın açılması ve E ile kapanması, M haritası dahil), yedek mod 41, kayıt/erişilebilirlik 33. Ayrı bir kovalama testinde varlık oyuncuyu buldu, kovaladı, yakaladı; jumpscare göründü, oyuncu iskelede yeniden başladı, konsol temiz. Bu turda bulunan hata: E ile kâğıt kapanınca aynı tuş nesneyi yeniden açıyordu (gişe konuşması da bu yüzden kapanmıyordu); düzeltildi.

- **v5 turu (17 Aralık gece):** GTA tarzı yönlendirme, yazı panelleri yerine altyazı, el feneri ve korku olayları, büyük köyler, mezarlık, Aya Yorgi yokuşu, yeni senaryo, özür konuşması, yanlış hamlede ölüm. Testler: 3D tam oynayış 47 kontrol (özür konuşması ve KIYI sonu dahil), WebGL'siz yedek mod 42, kayıt/erişilebilirlik/mobil 33; ayrıca bulmacada iki yanlışta "ÖLDÜN" ekranı ve yeniden doğma, özürde yanlış sözde ölüm denendi. Konsol temiz.

**Test edilmeyenler:** kovalamanın zorluk dengesi gerçek bir oyuncuyla (yazılımsal WebGL saniyede ~5 kare verdiği için testlerde her şey ağır çekimde),  “Düşük” grafik kalitesinin gözle karşılaştırılması, gerçek ekran kartıyla performans (testler yazılımsal WebGL ile yapıldı), gerçek telefon cihazı ve ekran okuyucu (NVDA/VoiceOver) ile deneme, Safari/Firefox, sesin kulakla dinlenmesi (ses düğümleri yalnızca programla doğrulandı), GitHub Pages üzerindeki canlı sürüm.

## AI çalışma süreci
Proje Claude (Anthropic) ile, kısa bir keşif akışıyla başladı: hedef kitle, baskın his, ziyaretçi hedefi, görsel tercih ve tek zorunlu özellik (oynanabilirlik) soruldu. Ardından PROJECT.md planı, özgün SVG görsel ailesi, oyun kodu ve tarayıcı testleri Claude tarafından üretildi; testlerde bulunan sorunlar düzeltildi (bkz. `docs/game-audit.md`).

- Kişisel deneyimim: [KULLANICI DOLDURACAK]
- En sevdiğim üç prompt: [KULLANICI DOLDURACAK]
- AI'ın yaptığı bir hatayı düzeltme deneyimim: [KULLANICI DOLDURACAK]
- Kabul etmediğim bir öneri: [KULLANICI DOLDURACAK]

## Öğrendiklerim
[KULLANICI DOLDURACAK]

> Not: Bu raporun doğru biçimde tamamlanması teslim için zorunludur. Köşeli parantezli alanları kendi deneyiminle doldur.

## Kaynaklar ve lisanslar
- Bütün metinler, kurmaca efsane ve senaryo: yazara aittir.
- Bütün görseller: bu proje için üretilmiş özgün SVG'ler (yukarıdaki yöntem). Dış görsel kaynağı yok.
- Sesler: Web Audio API osilatörleri ve gürültü ile tarayıcıda üretilir; ses dosyası yok.
- Fontlar: kullanıcının sistem fontları; font dosyası yok.
- Three.js r187 — MIT lisansı (`js/vendor/three-LICENSE.txt`), https://threejs.org

## Sunum akışı (5 dakika)
1. **30 sn — Fikir:** İsimsiz Sefer efsanesi; dört kayıt, dört ada, beşinci iskele.
2. **60 sn — Görsel dil:** palet, bilet/levha/arşiv kâğıdı dili, Python ile üretilen özgün SVG ailesi.
3. **60 sn — Sistem:** tek `gameState`, sahne verisi (`story.js`), defter/envanter, sürümlü localStorage.
4. **120 sn — Canlı oynayış:** Kınalıada'da gişe görevlisi, UZUN/KISA bulmacası, bileti alınca Silinmişler'in uyanması ve vapura kaçış (gerekirse `?sakin=1` ile sakin mod).
5. **30 sn — Öğrendiklerim.**
Kod açıklaması için: `goTo()` (sahne geçişi), `storage.saveGame/loadGame` (kayıt) ve `takeReward()` içindeki “bayrak animasyondan önce” satırı (scare'in bir kez çalışması).

## Sergi metni
**SON VAPUR — Unutulan Muhafızlar.** Son vapurla dört adadan kırk Bizans muhafızının kayıtlarını toplayıp Büyükada'da Aya Yorgi yokuşuna çıktığın, üçüncü şahıs 3D korku oyunu (kurmaca).

**Sergi sorusu:** Pusula odası hangi adadadır? **Cevap:** Heybeliada.
