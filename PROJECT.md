# SON VAPUR — Beşinci İskele

## Idea
Gece Adalar vapurunda uyanan Deniz, dört adada kimliğine ait dört kaydı (bilet, seyir defteri, rota, isim) geri toplayarak eve dönmeye çalışır. Three.js ile üçüncü şahıs 3D keşif; kısa bulmacalı psikolojik korku hikâyesi. (Kullanıcı 16 Aralık'ta tıklamalı DOM sürümü yerine tam 3D üçüncü şahıs sürümü seçti; tıklamalı sürüm WebGL olmayan cihazlarda yedek mod olarak çalışır.) Bütün yerler, olaylar ve efsane kurmacadır.

## Who it is for
MISY2213 ders hocası ve korku oyunlarını seven sınıf arkadaşları. 12–18 dakikada, tek oturumda baştan sona bitirilebilmeli.

## Feeling
Gizem ve korku; Deniz'in iç sesinde kuru, alaycı bir mizah. Anonslar ve ipuçları ciddi kalır, alay yalnızca Deniz'in yorumlarındadır.

## Signature interaction
Deniz'i arkadan takip eden kamerayla vapurda ve adalarda yürüyerek (WASD/oklar, E ile incele) kayıtları bulmak. Dört adadan toplanan kayıt parçalarıyla dönüş biletini tamamlamak: her parça deftere bir kod hanesi yazar, Büyükada'daki 2413 kilidi defterle çözülür, final masasında dört delil yuvalara yerleştirilir ve dönüş satırına isim yazılır.

## Sections
1. Giriş: vapur kapağı, uyarı, Standart/Düşük korku, ses, Başla/Devam Et.
2. Şehir iskelesi (açılış: ADALAR — SON SEFER tabelası, bilet makinesi, ankesörlü telefon, vapura biniş).
3. Vapur salonu (açılış ve her ada dönüşünde değişen salon).
4. Kınalıada — çağrı sırası (UZUN/KISA).
5. Burgazada — saat kartlarını sıralama.
6. Heybeliada — kroki ve pusula yönü.
7. Büyükada — dört haneli mühür kilidi.
8. Final — Beşinci İskele, dört yuva ve üç son.

## Other interactions
Sağ üstte dönen GTA tarzı mini harita ve M ile büyük harita, sol üstte görev satırı ve hedef ışık sütunu, sahneler arası atlanabilir vapur yolculuğu ara sahnesi, beş isteğe bağlı eski yolcu notu, Yüksek/Düşük grafik kalitesi, takip kamerası (sürükle veya Z/X), koşma (Shift), mobil yön tuşları, çarpışma, yağmur ve fener ışığı, 3D korku olayları, ada varışında illüstrasyon kartı. Sağda açılan envanter/defter (mobilde alt çekmece), iki aşamalı ipucu, sürümlü localStorage kaydı, duraklatma, korku ve ses ayarları, "Finali yeniden dene", onaylı "Yeni oyun", kapatılabilir jenerik.

## Visual language
Karanlık sinematik arayüz; vapur biletleri, ıslak ahşap, iskele levhaları ve arşiv kâğıdı. Renkler: gece #07131C, kâğıt #E7DCC4, soluk amber #C89B5E, yosun #59766F, pas #8A443B. Başlıklar yerel serif (Georgia/"Times New Roman"), arayüz yerel sans-serif (system-ui/"Segoe UI"). Sis ve hafif tanecik dokusu; metni örtmez.

## Images to make
- images/cover-ferry.svg — giriş ekranı arka planı; karanlık iskelede bekleyen vapur.
- images/ferry-salon.svg — vapur salonu sahnesi; dört sandalye, zarf, ıslak izler.
- images/kinaliada-pier.svg — Kınalıada sahnesi; paslı gişe, zil, tarife.
- images/burgazada-archive.svg — Burgazada sahnesi; bekçi kulübesi, saat, çekmece, boş bank.
- images/heybeliada-compass.svg — Heybeliada sahnesi; ahşap pusula odası, çamlar ve deniz.
- images/buyukada-registry.svg — Büyükada sahnesi; sarkan etiketler, sandık, defter.
- images/fifth-pier.svg — final sahnesi; sisten çıkan iskele ve tek lamba.
- images/faceless-shadow.svg — korku olayları kaplaması; yüzsüz yağmurluk karaltısı.
- images/item-ticket.svg, item-ledger.svg, item-needle.svg, item-stamp.svg — envanter ikonları.

## Technologies
HTML5, CSS3, vanilla JavaScript (ES modules), Web Audio API, localStorage. 1 kütüphane: Three.js r187 (MIT), `js/vendor/` içinde yerel kopya; CDN yok.

## Build plan
1. [x] "son-vapur klasöründe index.html, css/style.css ve js/ ES modüllerini kur; story.js'e bütün sahne metinlerini veri olarak yaz; app.js'te tek gameState, merkezi mutasyon fonksiyonları ve sahne render'ı oluştur; vapur salonundan dört adaya ve finale ilerleyen akışı düğmelerle oynanabilir yap."
2. [x] "puzzles.js'te dört bulmacayı (UZUN/KISA, kart sıralama, pusula yönü, 2413 kilidi) iki aşamalı ipucu, cezasız yanlış deneme ve nesne/defter ödülleriyle uygula; nesneler benzersiz ID ile tek kez eklensin, sıradaki ada ancak önceki nesne alınınca açılsın."
3. [x] "storage.js'te sürümlü localStorage kaydı, bozuk kayıttan kurtulma ve Devam Et'i ekle; final masasında dört yuvayı ve DENİZ/ECE/boş üç sonu, Finali yeniden dene ve onaylı Yeni oyun'u tamamla. Bu adımın sonunda oyun baştan sona oynanabilir olsun."
4. [x] "Özgün SVG görsel ailesini images/ içine üret; responsive düzeni (masaüstü sağ defter, mobil alt çekmece), üç tek seferlik korku olayını, Düşük korku modunu, varsayılan kapalı Web Audio sesini, reduced-motion, focus trap ve aria-live erişilebilirliğini tamamla."
5. [x] "Gerçek tarayıcıda uçtan uca oyna (üç son, yanlış/doğru cevaplar, yenileme, bozuk kayıt, 390px/1440px, klavye, reduced motion), hataları düzelt; README.md, AGENTS.md ve IMAGE_PROMPTS.md'yi tamamla."

## Later
Gerçek karakter modeli ve animasyonları, gölgeler, ses konumlandırma, Raster (AI) görsellerle SVG'lerin değiştirilmesi, seslendirme, çoklu dil, ek sahneler, başarım/istatistik ekranı, PWA çevrimdışı kurulum.
