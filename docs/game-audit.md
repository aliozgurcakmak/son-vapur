# son-vapur-game-audit — proje içi oyun denetimi

Bu ortam proje kapsamlı Claude skill'lerini keşfetmediği için “son-vapur-game-audit” kuralları resmî bir skill olarak kurulmadı; aynı kurallar bu belge olarak uygulanır. Bu belge resmî bir katalog ürünü değildir ve yeni özellik veya framework önermez.

## Denetim kapsamı
1. Sahne → nesne → ipucu akışı; eksik delille finalin açılmaması.
2. 2413 kodunun yalnızca oyun içi ipuçlarıyla çözülebilmesi.
3. Üç son ve “Finali yeniden dene”.
4. Nesne ve scare'lerin tekrar tetiklenmemesi.
5. Kayıt sürümü ve bozuk kayıt.
6. Ses kapalı ve azaltılmış hareketle oyunun tamamlanabilmesi.

Her bulgu: **bulgu / yeniden üretme adımları / beklenen / gözlenen / düzeltme / tekrar kontrol.** “Tarayıcı” = Playwright + gerçek Chrome'da düğmeye basılarak; “Kod” = yalnızca kod okuyarak.

## Kontroller (16 Aralık 2026)
| # | Kontrol | Yöntem | Sonuç |
|---|---|---|---|
| 1 | Zarf incelenmeden Kınalıada'ya inilemez; her ada önceki nesne alınmadan kilitli (`isUnlocked`). | Tarayıcı (ilk kilit) + Kod (diğerleri) | Geçti |
| 2 | Final ancak 4 nesne varken açılır; seçimler ancak 4 yuva doluyken görünür. | Tarayıcı | Geçti |
| 3 | 2413: Kınalıada 2, Burgazada 4, Heybeliada 1 nesneyle deftere; Büyükada 3 levhadan otomatik. Rota şeridi sırayı verir. Kod, ipucunun 2. aşaması istenmeden ekranda yazmaz. | Tarayıcı | Geçti |
| 4 | Üç son ve “Finali yeniden dene” yerleştirilmiş delilleri korur. | Tarayıcı | Geçti |
| 5 | Nesne bir kez eklenir; adaya geri dönünce ödül düğmesi yok. | Tarayıcı | Geçti |
| 6 | Scare bayrağı animasyondan önce kaydedilir; finali tekrar denemek veya yenilemek tekrar tetiklemez; sekme odakta değilken atlanır. | Tarayıcı | Geçti |
| 7 | Bozuk JSON, yanlış schemaVersion ve engelli localStorage çökme yapmaz. | Tarayıcı | Geçti |
| 8 | Ses kapalı + azaltılmış hareket + düşük korku ile Kınalıada klavyeyle çözüldü. Tam oyun ses kapalıyken baştan sona oynandı. | Tarayıcı | Geçti |
| 9 | Burgazada'da ani korku yok. | Tarayıcı | Geçti |
| 10 | Kullanıcı girdisi `innerHTML` ile basılmıyor (kodda innerHTML kullanımı yok). | Kod | Geçti |

## Bulunan ve düzeltilen sorunlar
**Bulgu 1 — Masaüstünde sahne küçük kalıyordu.**
Yeniden üretme: 1440×900'de oyunu başlat. Beklenen: sahne, anlatım paneli dışındaki alanı doldurur. Gözlenen: sahne sabit bir panel yüksekliği varsayımıyla küçük hesaplanıyordu. Düzeltme: `.stage-wrap` container query (`100cqw`/`100cqh`) ile ölçülüyor. Tekrar kontrol: Tarayıcı ekran görüntüsü — geçti.

**Bulgu 2 — Deniz'in alaycı iç sesi ödül metinlerinde ayrı görünmüyordu.**
Yeniden üretme: Kınalıada'da bileti al. Beklenen: “Deniz (içinden)” cümlesi italik, ayrı paragraf. Gözlenen: aynı paragrafın içinde. Düzeltme: `renderNarration` metni bu işarette bölüyor. Tekrar kontrol: Tarayıcı — geçti.

**Bulgu 3 — Final tabelasındaki “EV” yazısı hotspot etiketinin altında kalıyordu.**
Düzeltme: Tabela hotspot'u aşağı alındı (y=60%). Tekrar kontrol: Tarayıcı ekran görüntüsü — geçti.

**Bulgu 4 — 390 px'te durum çubuğu üç satıra taşıyordu.**
Düzeltme: konum adı ve kayıt sayacı aynı satırda; kontroller ikinci satırda. Tekrar kontrol: Tarayıcı ekran görüntüsü — geçti.

## Bilinen sınırlar
- Gerçek telefon, ekran okuyucu, Safari ve Firefox'ta test edilmedi.
- Seslerin kulakla değerlendirilmesi yapılmadı (yalnızca AudioContext/osilatör sayıları programla doğrulandı).
- Sürükle-bırak eklenmedi; kart sıralama ve delil yerleştirme düğme ve klavyeyle yapılır (Later).

## 3D sürüm kontrolleri (16 Aralık 2026, akşam)
| # | Kontrol | Yöntem | Sonuç |
|---|---|---|---|
| 11 | Klavyeyle yürüme, duvar çarpışması, E ile inceleme ve kapıdan geçiş. | Tarayıcı | Geçti |
| 12 | Tam oynayış 3D modda; üç korku olayı bir kez işaretlendi; final ve son. | Tarayıcı | Geçti |
| 13 | WebGL kapalıyken 2D illüstrasyon moduna düşme ve tam oynayış. | Tarayıcı | Geçti |
| 14 | Mobil 390 px: ekran yön tuşu yürütür, yatay taşma yok. | Tarayıcı | Geçti |

**Bulgu 5 — Kınalıada'daki karaltı evin içinde kalıyordu.** Düzeltme: korku noktası pencerenin önüne alındı. Tekrar kontrol: ekran görüntüsü — geçti.
**Bulgu 6 — Kulübe içinde yağmur yağıyordu.** Düzeltme: oyuncu bina içindeyken yağmur gizleniyor. Tekrar kontrol: Kod + ekran görüntüsü.
**Bulgu 7 — Mobilde oyun ekranı aşağı kaymış açılıyordu.** Neden: giriş ekranındaki kaydırma konumu. Düzeltme: ekran değişince sayfa başa kayıyor. Tekrar kontrol: ekran görüntüsü — geçti.
**Bulgu 8 — WebGL yokken konsolda Three.js hataları.** Düzeltme: WebGL önceden yoklanıyor. Tekrar kontrol: Tarayıcı — konsol temiz.

## Büyük geliştirme turu kontrolleri (17 Aralık 2026)
| # | Kontrol | Yöntem | Sonuç |
|---|---|---|---|
| 15 | Yeni oyun şehir iskelesinde başlıyor; görev satırı ve hedef ışığı çıkışı gösteriyor. | Tarayıcı | Geçti |
| 16 | Mini harita çiziliyor; M büyük haritayı açıyor, Esc kapatıyor; harita açıkken oyuncu yürümüyor. | Tarayıcı | Geçti |
| 17 | Yolcu notu E ile bulunuyor, sayaç 1/5 oluyor, defterde “Yolcu notları” bölümü ve son ekranında not satırı çıkıyor. | Tarayıcı | Geçti |
| 18 | Vapur ara sahnesi oynuyor, E ile geçiliyor, ardından doğru sahne kuruluyor (iskele→salon, salon→adalar, Büyükada→final). | Tarayıcı | Geçti |
| 19 | Çözülmüş ama alınmamış kayıt, bulmaca noktasında E ile alınabiliyor. | Kod | Geçti |
| 20 | WebGL'siz yedek modda iskele, not ve “Vapura bin” çalışıyor; mini harita ve ara sahne gizli. | Tarayıcı | Geçti |

**Bulgu 9 — Ara sahne yavaş bilgisayarda uzuyordu.** Neden: süre kare başına sınırlanmış zamanla sayılıyordu. Düzeltme: süre gerçek saatle ölçülüyor. Tekrar kontrol: Tarayıcı — geçti.
**Bulgu 10 — Ara sahne sırasında klavyeyle bir düğmeye Enter basınca düğme çalışmıyordu.** Neden: Enter ara sahneyi geçmek için yakalanıyordu. Düzeltme: Enter/boşluk yalnızca oyun alanı odaktayken ara sahneyi geçer; E ve Esc her yerden geçer. Tekrar kontrol: klavye testi — geçti.
**Bulgu 11 — Mobilde mini harita 168 px kalıyordu.** Düzeltme: mobil kuralı dosya sonuna taşındı (112 px). Tekrar kontrol: ekran görüntüsü.
**Bulgu 12 — Etkileşim istemi kontrol yardım satırının üstüne biniyordu.** Düzeltme: masaüstünde istem yukarı alındı.

**Bulgu 13 — Oyun kullanıcının bilgisayarında “çalışmıyor”du.** Olası neden: `index.html` çift tıklanınca (`file://`) tarayıcı ES modüllerini engelliyor. Düzeltme: oyun tek bir klasik betiğe (`js/oyun.bundle.js`) paketlendi. Tekrar kontrol: `file://` adresiyle Chrome'da açıldı, 3D mod çalıştı, konsol temiz.
**Bulgu 14 — Karakter ve animasyonlar zayıftı.** Düzeltme: eklemli yeni model ve prosedürel animasyonlar. Tekrar kontrol: yakın ekran görüntüleri (durma, yürüme, koşma) ve tam 3D testi.

## v4 korku turu
15. Oyunda tehdit yoktu ("hiç korkunç değil"). Eklenenler:
    - Silinmişler: devriye, duyma, kovalama ve yakalanma.
    - Jumpscare, nabız sesi, tehlike çerçevesi ve dayanıklılık.
    - Gezilebilir büyük köyler.
16. Hata: E ile kâğıt kapanınca aynı tuşa basış, oyun alanında nesneyi yeniden açıyordu. Gişe konuşması da bu yüzden kapanmıyordu. Düzeltme: oyun alanı `defaultPrevented` olan tuşları yok sayıyor.
17. Jumpscare yüzü çizgi film gibiydi. Yeni yüz: dalgalı ve ıslak kenarlar, çukur göz yuvaları, uzamış ağız, saç telleri, kumlanma. Görüntü tam ekranı kaplıyor.
18. Kâğıt kapandıktan sonra odak kayboluyordu. Artık oyun alanına dönüyor.

## v5 turu (17 Aralık gece)
19. Kullanıcının itirazı: sağdaki görev ekranı kötüydü.
    - Görev kutusu ve anlatım paneli kaldırıldı.
    - Yerlerine GTA tarzı geçici görev yazısı (G ile yeniden gösterilir), sinematik altyazılar, bölge adı ve "KAYIT ALINDI" bandı geldi.
    - Yönlendirme: yerde görev halkası, ekranda yön oku ve mesafe, haritada GPS rotası (ızgarada en kısa yol).
20. Oyun korkutucu değildi. Eklenenler:
    - el feneri ve daha koyu, sisli adalar
    - yeni varlık modeli: uzun kollar, takılan hareket, kırmızı gözler
    - rastgele olaylar: beliren figür, sönen lamba (güvenli ışık da kaybolur), şimşekte görünen figürler, fısıltı
    - kovalama müziği, kamera sarsıntısı, film greni
21. Adalar küçüktü. Köyler 72×58 m'ye büyütüldü: dört sokak ve sisli bir mezarlık. Uzak evler performans için gizleniyor. Kamera duvar çarpışması eklendi.
22. Yeni senaryo (`docs/senaryo-v5.md`):
    - Aya Yorgi yokuşu eğimli zeminle eklendi.
    - Özür konuşması eklendi.
    - Yanlış hamlede ölüm ve "ÖLDÜN" ekranı eklendi.
23. Hata: yokuş haritasında oyuncu doğma noktası ile varlık doğma listesi aynı anahtarı kullanıyordu ve sayfa donuyordu. Liste `spawnPts` olarak ayrıldı ve rota hesabına koruma eklendi.

## v6 (17 Ara gece) — giriş ve görev sırası
24. Oyun artık denizdeki platformda değil, şehrin yağmurlu caddesinde (iskeleye inen yokuş, apartman blokları, sokak lambaları) başlıyor; oyuncu caddeden iskeleye iniyor.
25. Her sahnede mini haritanın altında sıralı adım listesi var (ör. KINALIADA · 2/5): bitenler ✓, şimdiki adım sarı ve numaralı, sıradakiler soluk. Hedef işareti ve GPS rotası her zaman listedeki ilk bitmemiş adımı gösteriyor; görev yazısı "1/2 · ..." biçiminde.

## v7 (17 Ara öğlen) — vapur, önsöz, sade ekran, yokuş
26. Vapur artık iki katlı bir İstanbul şehir hattı vapuru: alt salonda sıra sıra 40 ahşap sandalye ve çay büfesi, ortada merdiven, üst salonda Bizans eşyaları vitrini (mızrak ucu, miğfer, kalkan, kandil, sikkeler), duvarda kalkan ve mızraklar, sararmış yüzsüz fotoğraflar, kaptan köşkü kapısı; açık kıç güverte (korkuluk, can simidi, banklar, baca). Pencerelerden deniz ve geride kalan ışıklar akıyor.
27. Oyun başında geçilebilir 5 sayfalık önsöz: Deniz kim, babaannesi Eleni, cenaze, gece gelen "Son vapura yetiş" mesajı.
28. Ekran sadeleşti: görev yalnızca sağ üstteki adım listesinde (yeni adımda yanıp söner), alttaki görev yazısı ve bölge adı kaldırıldı, nesne etiketi yalnızca yakındaki nesnede ve "E" ile birlikte; altyazı bölüm kartı ya da önsöz açıkken bekler.
29. Yokuş: zemin 1,2 m yukarıda kuruluyordu (oyuncu zeminin içinde yürüyordu) — düzeltildi. Yaratık 2'den 1'e, lamba 7'den 10'a çıktı.

## v8 (17 Ara öğleden sonra) — Deniz'in modeli ve animasyonları
30. Model: 1,72 m insan oranları; konik uzuvlar, belde daralan yün palto ve etek, yaka, sırtta inik kapüşon, düğmeler; saçlı kafa (tepe, ense, yan tutamlar, perçem), kulak, çene, yanak, göz kapağı, dudak; parmaklı eller, topuk ve burunlu botlar; daha küçük sırt çantası.
31. Animasyon: adım döngüsü kat edilen yola bağlı (ayak kaymaz); topukla basıp parmakla itme, salınımda diz bükülmesi, kalçanın iki kez inip kalkması, duruş bacağına kayma, omuzların kalçaya ters dönmesi, kafanın sabit kalması; koşuda öne eğilme, yumruk ve bükük dirsek; merdiven ve yokuşta diz kaldırma; beklerken ağırlık aktarma ve nefes; tehlikede hızlanan nefes, kambur duruş, sık göz kırpma ve etrafa bakınma; göz kapakları iner.
32. Vapurda kamera kat döşemesinin içinden bakmıyor.
