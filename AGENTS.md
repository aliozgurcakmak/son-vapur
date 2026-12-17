# AGENTS.md — SON VAPUR çalışma kuralları

Bu dosya projede çalışan insan veya AI geliştiriciler içindir.

## Proje
- Türkçe, kurmaca psikolojik korku oyunu. Three.js ile üçüncü şahıs 3D keşif (kullanıcı kararı, 16 Aralık 2026). Backend, hesap veya API anahtarı yok.
- HTML5 + CSS3 + vanilla JavaScript ES modules. **Tek runtime kütüphanesi: Three.js r187**, `js/vendor/` içinde yerel ve küçültülmüş kopya (MIT lisansı `js/vendor/three-LICENSE.txt`). CDN kullanma, ikinci kütüphane ekleme. Tek derleme adımı: kaynak `js/*.js` değişince `npx esbuild js/app.js --bundle --format=iife --outfile=js/oyun.bundle.js` çalıştır (oyun çift tıklayınca da açılsın diye). Başka build sistemi yok.
- 3D geometri koddan üretilir (`js/world3d.js`, yerleşim `js/maps3d.js`); dış model/doku indirme.
- WebGL yoksa oyun otomatik olarak illüstrasyon + hotspot (2D) moduna düşer; bu yolu bozma.
- Bütün yollar göreli olmalı (GitHub Pages alt dizininde çalışır). Dosya adları küçük ASCII ve tireli.

## Mimari
- `js/story.js`: bütün metinler, sahneler, nesneler, sonlar veri olarak. Metni başka dosyaya dağıtma.
- `js/world3d.js`: 3D sahne, oyuncu, kamera, çarpışma, 3D korku olayları. `js/maps3d.js`: sahne yerleşimleri (yalnızca konum).
- `js/app.js`: tek `gameState`, merkezi mutasyonlar (`addItem`, `addJournal`, `solvePuzzle`, `goTo` …) ve render.
- `js/puzzles.js`: dört bulmacanın arayüzü ve doğrulaması. `js/storage.js`: sürümlü kayıt. `js/audio.js`: Web Audio. `js/scares.js`: tek seferlik korku olayları.
- Kullanıcı girdisini asla `innerHTML` ile basma; `textContent` kullan.
- Nesne ve defter kayıtları ID ile tekilleştirilir. Scare bayrağı animasyondan önce kaydedilir.

## Stil
- Renkler: gece `#07131C`, kâğıt `#E7DCC4`, soluk amber `#C89B5E`, yosun `#59766F`, pas `#8A443B`.
- Başlık: yerel serif (`Georgia, "Times New Roman", serif`). Arayüz: yerel sans-serif (`system-ui, "Segoe UI", Roboto, sans-serif`). Font indirme yok.
- SaaS/landing/kart ızgarası estetiği yok. Bilet, ıslak ahşap, iskele levhası, arşiv kâğıdı dili.
- Marka, logo, emoji, gerçek yüz, stok görsel yok. Bütün görseller `images/` altındaki özgün SVG'lerdir.
- Bulmaca yazıları SVG'ye gömülmez; erişilebilir HTML'dir.

## Responsive ve erişilebilirlik
- Masaüstünde defter sağda açılır panel, 760px altında alt çekmece.
- Hotspot ve düğmeler en az 44×44 px, görünür odak çerçevesi.
- `prefers-reduced-motion` ve oyundaki "Azaltılmış hareket" ayarı: parallax, sarsıntı, büyük hareket kapalı.
- Escape modal kapatır, focus trap, odak açan düğmeye döner. Anlatım `aria-live="polite"`.
- Ses varsayılan kapalı; açık kullanıcı eylemi olmadan AudioContext oluşturulmaz. Ses hiçbir bulmacanın tek ipucu değildir.
- Beyaz flaş, strobe, sahte sistem hatası, gerçek bildirim yok. Düşük korkuda ani görüntü/ses yok.
