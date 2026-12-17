// SON VAPUR — Beşinci İskele
// Bütün oyuncu metinleri, sahneler, nesneler ve sonlar burada veri olarak durur.
// Bu hikâye kurmacadır. Ada adları, Aya Yorgi ve 1453 fethi gerçektir; kırk muhafız, Kaptan Yorgos Akritas,
// Deniz'in ailesi, defterler, iskeleler ve efsane bu oyun için uydurulmuştur ve tarihî bir olayı anlatmaz.

export const TITLE = {
  name: 'SON VAPUR',
  subtitle: 'Unutulan Muhafızlar',
  blurb: 'Efsaneye göre 1453 baharında adalarda nöbet tutan kırk Bizans muhafızının adları hiçbir deftere yazılmadı. Her gece son vapurdan sonra karanlık sokaklarda dolaşıyorlar. Deniz, dağılmış kayıtlarını dört adadan toplamalı, Büyükada\'da yokuştan Aya Yorgi\'ye çıkmalı ve kaptanlarından özür dileyerek onları serbest bırakmalı. Yanlış bir adım atarsan seni de aralarına alırlar.',
  warning: 'Kovalamaca, ölüm sahneleri, karanlık mekânlar, ani korku görüntüleri (jumpscare) ve yüksek ses içerir. Düşük korkuda ani görüntüler kapalıdır, varlıklar yavaştır ve yanlış cevaplar öldürmez. Bu bir kurmacadır: ada adları, Aya Yorgi ve 1453 fethi gerçektir; kırk muhafız, Kaptan Yorgos Akritas, Deniz\'in ailesi, defterler ve efsane bu oyun için uydurulmuştur ve tarihî bir olayı anlatmaz. Kutsal mekâna saygıyla yaklaşılmıştır.',
  credits: 'Ali Özgür Çakmak · 24MISY1038 · MISY2213 Web Design and Programming LAB'
};

export const LEGEND = [
  'Anlatılana göre 1453 baharında, şehir kuşatılırken adalarda kırk kişilik küçük bir Bizans muhafız birliği gözcülük yapıyordu. Şehir düşünce silahlarını bıraktılar. Kaptanları Yorgos Akritas\'a bir aman kâğıdı verildi; ama kâğıt yarım kaldı ve adları hiçbir deftere yazılmadı.',
  'O kış adalarda unutuldular: ne yeni gelenlerin defterine girdiler ne de kendi halklarının dualarına. Derler ki adı yazılmayan ölü bırakılmaz. Her gece son vapurdan sonra sokaklarda nöbet tutar, adı olan her yaşayanı aralarına çekmeye çalışırlar. Adalılar onlara Silinmişler der.',
  'Silinmişler ışığa giremez. Sesi duyarlar ve kayıtlarına dokunulunca uyanırlar. Kaptanlarının ruhu Büyükada\'da, yokuşun tepesinde, Aya Yorgi\'nin kapısında bekliyor: biri kırk adı getirip unutulmalarının özrünü dileyene kadar.',
  'Bu efsane bu oyun için yazılmıştır; tarihî bir kayda dayanmaz.'
];

// Dört kayıt nesnesi. id benzersizdir; her biri oyunda yalnızca bir kez eklenir.
export const ITEMS = {
  ticket: { id: 'ticket', name: 'Yarım aman kâğıdı', short: 'Aman kâğıdı', digit: 2, island: 'kinali', icon: 'images/item-ticket.svg',
    text: 'Kurşun mühürlü eski bir kâğıdın yarısı. Arkasında büyük bir 2 ve silik bir satır: “...kırk muhafızın canı bağışlanmıştır, adları yazılsın...” Gerisi yırtık.' },
  ledger: { id: 'ledger', name: 'Nöbet defteri sayfası', short: 'Nöbet sayfası', digit: 4, island: 'burgaz', icon: 'images/item-ledger.svg',
    text: 'Köşede büyük bir 4. Kırk satır var; hiçbirinde isim yok, yalnızca saatler ve “nöbette” kelimesi.' },
  needle: { id: 'needle', name: 'Kaptanın pusula iğnesi', short: 'Pusula iğnesi', digit: 1, island: 'heybeli', icon: 'images/item-needle.svg',
    text: 'Kaidesinde büyük bir 1 ve kazınmış iki harf: Y. A.' },
  stamp: { id: 'stamp', name: 'Akritas mührü', short: 'Akritas mührü', digit: 3, island: 'buyuk', icon: 'images/item-stamp.svg',
    text: 'Üzerinde ΑΚΡΙΤΑΣ yazıyor: babaannenin soyadı. Sandıktan, kırk adın yazılı olduğu katlanmış bir listeyle birlikte çıktı.' }
};

export const ITEM_ORDER = ['ticket', 'ledger', 'needle', 'stamp'];
export const ISLAND_ORDER = ['kinali', 'burgaz', 'heybeli', 'buyuk'];

// Defter kayıtları. Kategoriler defterde başlık olarak gösterilir.
export const JOURNAL = {
  name:        { cat: 'Kimlik',   text: 'Adım Deniz. Babaannem Eleni Akritas geçen hafta öldü. Bunu unutmadan yazdım.' },
  envelope:    { cat: 'Kimlik',   text: 'Babaannemin mektubu: Dört adada kırk muhafızın kayıtlarını topla. Büyükada\'da yokuştan Aya Yorgi\'ye çık. Kaptana yalan söyleme, suçu kimseye atma. Kapının ardından benim sesimi duysan bile açma.' },
  relics:      { cat: 'Vapur',    text: 'Üst salondaki vitrin: Bizans nöbetçilerinin eşyaları. Kalkanın içinde kırk çentik. Etiket: “Sahipleri bekliyor.”' },
  route:       { cat: 'Rota',     text: 'Ada sırası: Kınalıada → Burgazada → Heybeliada → Büyükada → Aya Yorgi yokuşu.' },
  callOrder:   { cat: 'Kınalıada', text: 'Tarife: “Bir uzun çağrı, iki kısa cevap. Nöbet çağrısını yanlış çalan, nöbetçiyi uyandırır.”' },
  booth:       { cat: 'Kınalıada', text: 'Gümrük camı: “Aman kâğıdı yalnızca doğru çağrıya verilir.”' },
  clockRule:   { cat: 'Burgazada', text: 'Nöbet defteri kapağı: “Gecenin olaylarını erkenden geceye diz.”' },
  clockCards:  { cat: 'Burgazada', text: 'Kartlar: 23.41 Gözcü denizde ışık gördü · 23.44 Kırk kürek sesi yaklaştı · 23.47 Çan son kez çaldı.' },
  eceNever:    { cat: 'Burgazada', text: 'Kapının ardındaki ses babaannem değil. O öldü. Ses, onların.' },
  sketch:      { cat: 'Heybeliada', text: 'Kroki: Kuzey — Orman · Doğu — Kule · Güney — Açık deniz · Batı — Şehir (geldiğin yer).' },
  plateHeybeli:{ cat: 'Heybeliada', text: 'Paslı levha: “Burada kuzey, kaptanın gittiği yerdir. Eve dönmek isteyen, geldiği yeri göstersin.”' },
  witnesses:   { cat: 'Heybeliada', text: 'Kaptanın notu: “Bizi kılıç değil, unutulmak öldürdü. Kırk adı geri getiren ve özür dileyen, bizi de kendini de kurtarır.”' },
  chestRule:   { cat: 'Büyükada', text: 'Sandık: “Mühür numaralarını vapurun uğradığı sırayla yaz.”' },
  sealBuyuk:   { cat: 'Büyükada', text: 'Masa levhası: BÜYÜKADA / MÜHÜR NUMARASI 3.' },
  letter:      { cat: 'Büyükada', text: 'Kırk adın listesi elimde. Kaptan Aya Yorgi\'nin kapısında bekliyor. Ona doğruyu söyle: kimse unutulmayı hak etmez. Suçu kimseye yükleme. Özür dile.' },
  noteChanged: { cat: 'Vapur', text: 'Masadaki not değişti: “Adları hatırlamak yetmez. Onları yüksek sesle okumalısın.”' },
  digitTicket: { cat: 'Mühür numaraları', text: 'Kınalıada mührü: 2 (aman kâğıdı).' },
  digitLedger: { cat: 'Mühür numaraları', text: 'Burgazada mührü: 4 (nöbet defteri).' },
  digitNeedle: { cat: 'Mühür numaraları', text: 'Heybeliada mührü: 1 (pusula iğnesi).' },
  digitStamp:  { cat: 'Mühür numaraları', text: 'Büyükada mührü: 3 (Akritas mührü).' },
  rules:       { cat: 'Kimlik', text: 'Silinmişler ışığa giremez. Koşarsan uzaktan duyarlar, yürürsen yakından, durursan ancak dibinde. Kayda dokunduğunda uyanırlar. Bulmacada yanılırsan da uyanırlar; iki kez yanılırsan seni bulurlar.' },
  lastCall:    { cat: 'Kimlik', text: 'Babaannemin numarasından on yedi cevapsız arama. Son mesaj: “Son vapura yetiş.” Saat 23.47. O bir hafta önce öldü.' },
  noteIskele:  { cat: 'Yolcu notları', text: 'S. (şehir iskelesi): “Üçüncü kez biniyorum. Bu kez yokuşa kadar çıkacağım.”' },
  noteKinali:  { cat: 'Yolcu notları', text: 'S. (Kınalıada): “Çağrıyı yanlış çaldım. Perde açıldı.”' },
  noteBurgaz:  { cat: 'Yolcu notları', text: 'S. (Burgazada): “Annemin sesi kapının ardından geliyordu. Açtım.”' },
  noteHeybeli: { cat: 'Yolcu notları', text: 'S. (Heybeliada): “KUZEYE GİTME. KUZEY ONUN.”' },
  noteBuyuk:   { cat: 'Yolcu notları', text: 'S. (Büyükada): “Kaptana suçu başkasına attım. Şimdi kırk birinciyim.”' }
};

export const JOURNAL_CATS = ['Kimlik', 'Rota', 'Kınalıada', 'Burgazada', 'Heybeliada', 'Büyükada', 'Vapur', 'Mühür numaraları', 'Yolcu notları'];

// Vapur salonu: ilerlemeye göre değişen metinler (toplanan nesne sayısına göre).
export const SALON_STAGES = [
  {
    text: [
      'Rampa arkandan kendiliğinden kalktı. Motor çalışıyor ama kaptan köşkünde kimse görünmüyor. Alt salonda sıra sıra kırk ahşap sandalye var; hepsi sırılsıklam, hepsinin önünde çıplak ayak izleri. İzler büfeye kadar gidiyor: tezgâhta üstünde adın yazan bir zarf duruyor. Ortadaki merdiven üst salona ve açık güverteye çıkıyor.',
      'Deniz (içinden): Kırk ıslak sandalye, soğumuş çay bardakları ve bir zarf. Cenazeden sonra tam ihtiyacım olan şey.'
    ],
    announce: 'Birinci iskele. Adı olanlar hazırlansın.'
  },
  {
    text: [
      'Vapura döndün. Sandalyelerin onu kurumuş; sanki oturanlar bir yere gitmiş.',
      'Telefonunda babaannenin numarasından yeni bir arama kaydı var. Süresi: 0 saniye.',
      'Deniz (içinden): Ölüler de cevapsız arama bırakıyor. Rahatladım. Hayır, rahatlamadım.'
    ],
    announce: 'İkinci iskele. Unutulan eşyalar sahiplerini bekler.'
  },
  {
    text: [
      'Kaptan kapısının altından ışık sızıyor. Kapının ardından babaannenin sesi geliyor: “Deniz, yavrum, üşüdüm. Kapıyı aç.”',
      'Defterinde kendi yazın duruyor: “Ses babaannem değil. O öldü.”',
      'Deniz (içinden): Sesini o kadar iyi taklit ediyorlar ki keşke yaşarken bu kadar dinleseydim.'
    ],
    announce: 'Üçüncü iskele. Yönünü kaybedenler hazırlansın.'
  },
  {
    text: [
      'Sandalyelerin otuzu kurudu. Büfedeki not değişmiş: “Adları hatırlamak yetmez. Onları yüksek sesle okumalısın.”',
      'Pencerelerde yansıman bir an geç kalıyor, sonra yetişiyor. Arkanda, cama yakın, kırk kişilik bir sıra duruyor gibi.',
      'Deniz (içinden): Arkama bakmıyorum. Bu gece arkama bakmak benim için değil.'
    ],
    announce: 'Dördüncü iskele. Son kayıt. Ardından yokuş.'
  }
];

export const SALON_HOTSPOTS = [
  { id: 'envelope', label: 'Zarf', x: 66, y: 78, stage: [0, 1, 2, 3],
    text: 'Zarfın üstündeki el yazısı babaannenin. İçinde: “Deniz, bunu okuyorsan son vapur seni de çağırdı. Bizim ailemiz kırk kişiyi unuttu. Dört adada onların kayıtlarını topla. Büyükada\'da yokuştan Aya Yorgi\'ye çık ve kaptanlarından özür dile. Yalan söyleme, suçu kimseye atma. Kapının ardından benim sesimi duysan bile açma. Işıkta kal. Koşarsan seni duyarlar.”',
    journal: ['envelope', 'route', 'rules'] },
  { id: 'returnTicket', label: 'Boş dönüş bileti', x: 55, y: 86, stage: [0, 1, 2, 3],
    text: 'YOLCU: DENİZ · GİDİŞ: ŞEHİR · DÖNÜŞ: —. Defterin köşesinde kendi yazınla bir cümle beliriyor: “Adım Deniz. Babaannem Eleni Akritas geçen hafta öldü.” Deniz (içinden): En azından benim adımı doğru yazmışlar.',
    journal: ['name'] },
  { id: 'chairs', label: 'Kırk sandalye', x: 82, y: 74, stage: [0, 1, 2, 3],
    textByStage: [
      'Kırk sandalye, kırk ıslak iz. Hiçbirinde kimse oturmuyor ama hepsi pruvaya, Adalar\'a dönük. Oturakların ıslaklığı tuzlu; yağmur değil, deniz suyu.',
      'On sandalye kurumuş. Kuru sandalyelerin önündeki izler kapıya, dışarıya doğru gidiyor.',
      'Yirmi sandalye kuru. Kalan ıslak izler artık kaptan kamarasından geliyor.',
      'Otuz sandalye kuru. Son on sandalyenin önünde izler sana dönük. Deniz (içinden): Teşekkürler, ayakta durmayı tercih ederim.'
    ] },
  { id: 'phone', label: 'Telefon', x: 30, y: 82, stage: [0, 1, 2, 3],
    textByStage: [
      'Saat 23.47. Babaannenin numarasından on yedi cevapsız arama. Son mesaj: “Son vapura yetiş.” Şebeke yok.',
      'Arama listesinde on yedi satır. Hepsinde aynı isim: Babaanne. Saat hâlâ 23.47.',
      'Rehberde babaannenin adı yavaşça siliniyor, harf harf. Saat hâlâ 23.47.',
      'Rehberde yalnızca bir satır kaldı: ΑΚΡΙΤΑΣ. Saat hâlâ 23.47. Deniz (içinden): Telefon bile Rumca öğrendi.'
    ] },
  { id: 'relics', label: 'Bizans eşyaları', x: 22, y: 62, stage: [0, 1, 2, 3],
    text: 'Üst salondaki camlı vitrinde ıslak eşyalar: paslı bir mızrak ucu, burun korumalı demir bir miğfer, damla biçimli küçük bir kalkan, pişmiş topraktan bir kandil ve birkaç aşınmış bakır sikke. Etikette el yazısıyla tek satır: “Adalardan çıkarıldı. Sahipleri bekliyor.” Kalkanın iç yüzüne tırnakla kazınmış kırk çentik var. Deniz (içinden): Vapurda müze. Bilet fiyatına dahilmiş.',
    journal: ['relics'] },
  { id: 'photos', label: 'Eski fotoğraflar', x: 12, y: 40, stage: [0, 1, 2, 3],
    text: 'Duvarda sararmış fotoğraflar. Hepsinde aynı iskele, aynı sıra: yan yana dizilmiş, miğferli, yüzleri kararmış adamlar. Her fotoğrafta sıra bir kişi kısalıyor. Sonuncusunda yalnız bir figür kalmış, gözleri bembeyaz. Fotoğrafların arkasına kurşun kalemle yazılmış: “Eleni bunları saklasın. Unutmasın.” Deniz (içinden): Babaannem saklamış. Unutmamış. Kimseye de söylememiş.' },
  { id: 'deck', label: 'Kıç güverte', x: 46, y: 30, stage: [0, 1, 2, 3],
    text: 'Açık güvertedesin. Vapurun arkasında köpüklü iz uzayıp gidiyor, şehrin ışıkları küçülüyor. Adalar karanlıkta dört siyah tümsek. Rüzgârda bir an kırk kişinin aynı anda nefes verdiğini duyuyorsun, sonra yalnızca motor. Deniz (içinden): Martılar bile bu sefere binmemiş. Akıllı hayvanlar.' },
  { id: 'captainDoor', label: 'Kaptan köşkü kapısı', x: 94, y: 40, stage: [2, 3],
    text: 'Kapının ardından babaannenin sesi: “Deniz… aç.” Kapıyı açmıyorsun. Elin titriyor. Deniz (içinden): Mektubu okudum. Bu kez okudum.' }
];

// Açılış sahnesi: şehir iskelesi (kurmaca; gerçek bir iskele değildir).
export const ISKELE = {
  id: 'iskele', name: 'İskele caddesi', subtitle: 'Son çağrı', image: 'images/cover-ferry.svg',
  alt: 'Yağmurlu, boş bir şehir iskelesi; tabelada ADALAR — SON SEFER yazıyor, rampası inmiş eski bir vapur bekliyor.',
  announce: 'Adalar son seferi kalkmak üzere. Bekleyen kimse kalmasın.',
  intro: [
    'Cenazeden sonra herkes dağıldı. Saat 23.47. Babaannenin numarasından on yedi cevapsız arama; son mesaj üç kelime: “Son vapura yetiş.”',
    'Şehrin yağmurlu, boş caddesindesin. Cadde aşağıda iskeleye iniyor; yolun sonundaki ankesörlü telefonun ışığı yanıyor. İskelede tek tabela yanıyor: ADALAR — SON SEFER. Sokağın karanlık ucunda uzun boylu biri hareketsiz duruyor; yağmur onun üstüne yağmıyor.',
    'Deniz (içinden): Ölmüş babaannem mesaj atıyor, tarifede olmayan bir vapur bekliyor. Normal bir insan eve gider. Ben iskeleye yürüyorum.'
  ],
  hotspots: [
    { id: 'sign', label: 'Sefer tabelası', text: 'Tabelada tek satır: ADALAR — SON SEFER. Kalkış saati yazmıyor; yalnızca bir ok, iskelenin ucunu gösteriyor. Deniz (içinden): Saat yazmamışlar. Belki de vapur, ben gelene kadar bekliyor.' },
    { id: 'machine', label: 'Bilet makinesi', text: 'Makine kart istemeden bir kâğıt çıkarıyor. Üstünde yalnızca saat var: 23.47. Kâğıt elinde ılık. Deniz (içinden): Ücretsiz bilet. Bunun bir bedeli olduğunu hissediyorum ama fiyat etiketi yok.' },
    { id: 'phone', label: 'Ankesörlü telefon', journal: ['lastCall'], text: 'Cebindeki telefonda şebeke yok; iskeledeki eski ankesörlü telefondan babaannenin numarasını çeviriyorsun. Hat bir kez çalıyor, sonra suyun altından gelir gibi boğuk bir ses: “Kırk kişiydik.” Hat kapanıyor. Jeton geri düşmüyor. Deniz (içinden): Bir dahaki sefere mesajla yetineceğim.' },
    { id: 'booth', label: 'Karanlık gişe', text: 'Gişenin camında senin yansıman var, arkanda da vapurun ışıkları. Görevli yok. Camın iç tarafına tebeşirle yazılmış: “23.47 — 23.47 — 23.47.”' },
    { id: 'note', label: 'Eski yolcu notu', note: true, journal: ['noteIskele'], text: 'Bankın altına sıkışmış ıslak bir kâğıt: “Üçüncü kez biniyorum. Her seferinde adalardan sağ döndüm ama yokuşa çıkamadım. Bu kez çıkacağım. — S.” Deniz (içinden): S. kimse, benden azimli.' }
  ]
};

// İsteğe bağlı toplanabilirler: önceki yolcunun notları (her sahnede bir tane).
export const NOTE_SCENES = ['iskele', 'kinali', 'burgaz', 'heybeli', 'buyuk'];
export const NOTES_TEXT = {
  kinali: 'Sokak bankına sıkışmış not: “Çağrıyı yanlış sırayla çaldım. Perde açıldı. Bakmamalıydım. — S.” Deniz (içinden): Not alıyorum S. Çağrı, sıra, bakmamak.',
  burgaz: 'Bankın altına bantlanmış not: “Annemin sesi kapının ardından geliyordu. Açtım. Sonrasını yazamıyorum. — S.” Deniz (içinden): Ses taklidi yapan ölüler. Yarışmalara katılsalar kazanırlar.',
  heybeli: 'Bank sırtına çakıyla kazınmış: “KUZEYE GİTME. KUZEY ONUN. — S.” Deniz (içinden): Bu adada yön bulmak bile kişisel bir mesele.',
  buyuk: 'Bankta unutulmuş bir etiketin arkasında küçük bir yazı: “Kaptana suçu başkasına attım. Şimdi kırk birinciyim. — S.” Deniz (içinden): Tamam. Suçu kimseye atmıyorum. Not aldım.'
};

// Adalar. Hotspot koordinatları sahne görselinin yüzdesi cinsindendir.
export const ISLANDS = {
  kinali: {
    id: 'kinali', name: 'Kınalıada', subtitle: 'Aman kâğıdı', image: 'images/kinaliada-pier.svg',
    alt: 'Pas lekeli, kepengi kapalı hayalî bir bilet gişesi; yanında perdesi kıpırdayan pencere, duvarda çivili tarife ve tezgâhta bir masa zili.',
    announce: 'Kınalıada. Nöbetçiler yerlerini alsın.',
    intro: [
      'Ara sokaklarda ıslak, yalınayak adımlar duyuluyor. Lambaların ışığı dışında bir şey nöbet tutuyor.',
      'Pas rengi yağmur iskeleden akıyor. Eski gümrük gişesi kapalı; yanındaki pencerenin perdesi içeriden kıpırdıyor. Efsaneye göre kaptanın aman kâğıdının yarısı burada, “doğru çağrıyı” yapana verilirmiş.',
      'Deniz (içinden): Beş yüz yıllık bürokrasi. Gişe hâlâ kapalı. Hiç şaşırmadım.'
    ],
    hotspots: [
      { id: 'glass', label: 'Gişe camı', x: 57, y: 38, text: 'Gişe camında silik bir yazı: “Aman kâğıdı yalnızca doğru çağrıya verilir.”', journal: ['booth'] },
      { id: 'timetable', label: 'Tarife', x: 41.5, y: 35, text: 'Duvara çivilenmiş eski tarife: “Bir uzun çağrı, iki kısa cevap. Nöbet çağrısını yanlış çalan, nöbetçiyi uyandırır.” Deniz (içinden): Yanlış çalarsam ne olacağını tahmin edebiliyorum.', journal: ['callOrder'] },
      { id: 'curtain', label: 'Perdeli pencere', x: 76, y: 38, text: 'Perde içeriden kıpırdıyor ama camın arkasında rüzgâr yok. Bakmaya devam etmiyorsun.' },
      { id: 'bell', label: 'Masa zili', x: 61, y: 49, puzzle: 'kinali' },
      { id: 'note', label: 'Eski yolcu notu', x: 12, y: 88, note: true, journal: ['noteKinali'], text: NOTES_TEXT.kinali }
    ],
    reward: {
      text: 'Kepenk bir karış aralanıyor. Gişenin altından kurşun mühürlü, yarısı yırtık bir kâğıt kayıyor: “...kırk muhafızın canı bağışlanmıştır, adları yazılsın...” Arkasında büyük bir 2.',
      take: 'Aman kâğıdını al',
      after: 'Kâğıt bağışlanan canlardan söz ediyor ama hiçbir ad yazılmamış. Söz verilmiş, tutulmamış. Deniz (içinden): Beş yüz yıllık bir söz. Bugün tutmaya kalkan da ben oldum.',
      item: 'ticket', journal: ['digitTicket'], scare: 'kinali'
    }
  },
  burgaz: {
    id: 'burgaz', name: 'Burgazada', subtitle: 'Nöbet defteri', image: 'images/burgazada-archive.svg',
    alt: 'Hayalî bir bekçi kulübesi; masada üç boş kayıt kartı, duvarda durmuş saat, mühürlü çekmece, amber lamba ve dışarıda boş bir banka bakan pencere.',
    announce: 'Burgazada. Babaannenin adası. Unutulanlar henüz unutmadı.',
    intro: [
      'Babaannen bu adada doğmuştu. Köyün içinden, lambaların arasından uzun bir gölge geçiyor ve duruyor. Sesini kes.',
      'İskele yakınında küçük bir nöbet kulübesi. Masada gecenin olaylarını anlatan üç kart, duvarda 23.47\'de durmuş bir saat, altta mühürlü bir çekmece. Pencerenin dışındaki boş bankta bir çöküntü var.',
      'Deniz (içinden): Babaannem bu bankta otururdu. Şimdi başkası oturuyor. Görünmeden.'
    ],
    hotspots: [
      { id: 'cover', label: 'Defter kapağı', x: 40, y: 66, text: 'Defter kapağı: “Olayları saatlerine göre, erkenden geceye diz. Kilit ancak hikâye doğru anlatılırsa açılır.”', journal: ['clockRule'] },
      { id: 'cards', label: 'Üç kayıt kartı', x: 57, y: 66, puzzle: 'burgaz', journal: ['clockCards'] },
      { id: 'clock', label: 'Duvar saati', x: 52.5, y: 22, text: 'Saat 23.47\'de durmuş. Akrep yerinden kıpırdamıyor. Deniz (içinden): Bu adada saatler de vapuru bekliyor.' },
      { id: 'window', label: 'Pencere ve bank', x: 80, y: 30, text: 'Dışarıda, sokak lambasının altında boş bir bank. Ortasında birinin oturduğu gibi bir çöküntü var. Kimse yok.' },
      { id: 'drawer', label: 'Mühürlü çekmece', x: 64, y: 82, text: 'Çekmecenin üstünde üç kart yuvası var. Kartlar doğru sıraya girmeden mühür açılmayacak.', puzzle: 'burgaz' },
      { id: 'note', label: 'Eski yolcu notu', x: 12, y: 88, note: true, journal: ['noteBurgaz'], text: NOTES_TEXT.burgaz }
    ],
    reward: {
      text: 'Duvar saati yalnızca bir kez tıklıyor. Çekmece açılıyor; içinden sararmış bir nöbet defteri sayfası çıkıyor. Kırk satır, kırk saat, kırk kez “nöbette”. Hiçbir satırda ad yok. En altta babaannenin el yazısı: “Annem bu sayfayı sakladı. Ben de sakladım. Adlarını hiç sormadık.” Köşede büyük bir 4.',
      take: 'Sayfayı al',
      after: 'Ailen bu sayfayı kuşaklar boyu saklamış ama adları hiç sormamış. Telefondaki ses babaannen değil; Silinmişler sevdiğin birinin sesini taklit ediyor. Deniz (içinden): Saklamak ile hatırlamak aynı şey değilmiş.',
      item: 'ledger', journal: ['digitLedger', 'eceNever'], scare: null
    }
  },
  heybeli: {
    id: 'heybeli', name: 'Heybeliada', subtitle: 'Yanlış kuzey', image: 'images/heybeliada-compass.svg',
    alt: 'Hayalî ahşap pusula odası; büyük pencerenin bir yanında çam silüetleri, öbür yanında kara deniz, ortada cam fanus altında pirinç pusula.',
    announce: 'Heybeliada. Yönünü kaybedenler, kuzeyi suçlamasın.',
    intro: [
      'Çamların arasında iki soluk nokta yanıp sönüyor. Göz değiller. Umarım değiller.',
      'Eski bir gözcü odası. Kaptan Yorgos Akritas\'ın pusulası hâlâ cam fanusun altında. Camın bir tarafında çam silüetleri, diğer tarafında deniz. İbre arada bir kapıyı gösteriyor.',
      'Deniz (içinden): Pusula bile kapıyı gösteriyor. Herkes beni bir yerden çıkarmak istiyor.'
    ],
    hotspots: [
      { id: 'sketch', label: 'Kroki', x: 23, y: 29, text: 'Dört yönü açıkça etiketlenmiş bir kroki: Kuzey — Orman; Doğu — Kule; Güney — Açık deniz; Batı — Şehir (geldiğin yer).', journal: ['sketch'], showSketch: true },
      { id: 'plate', label: 'Paslı levha', x: 78, y: 67, text: 'Paslı levha: “Burada kuzey, kaptanın gittiği yerdir. Eve dönmek isteyen, geldiği yeri göstersin.”', journal: ['plateHeybeli'] },
      { id: 'window', label: 'Cam', x: 75, y: 33, text: 'Camda yansıman var. Bir an senden önce kıpırdıyor gibi. Sonra yine sen.' },
      { id: 'compass', label: 'Pusula düzeneği', x: 62.5, y: 66, puzzle: 'heybeli' },
      { id: 'note', label: 'Eski yolcu notu', x: 12, y: 88, note: true, journal: ['noteHeybeli'], text: NOTES_TEXT.heybeli }
    ],
    reward: {
      text: 'Cam hazne açılıyor. İçinde kaptanın pusula iğnesi ve altında titrek bir yazı: “Bizi kılıç değil, unutulmak öldürdü. Kırk adı geri getiren ve özür dileyen, bizi de kendini de kurtarır. Seslere değil, yazılana güven. — Y. A.” İğnenin kaidesinde büyük bir 1.',
      take: 'İğneyi al',
      after: 'Kaptan özür istiyor; intikam değil. Ama yalanı ve suçu başkasına atmayı affetmiyor. Deniz (içinden): Beş yüz yıllık bir ruh benden daha iyi bir terapist.',
      item: 'needle', journal: ['digitNeedle', 'witnesses'], scare: 'heybeli'
    }
  },
  buyuk: {
    id: 'buyuk', name: 'Büyükada', subtitle: 'Kırk ad', image: 'images/buyukada-registry.svg',
    alt: 'Hayalî bir kayıt köşkü; tavandan yüzlerce boş kâğıt etiket sarkıyor, masada açık bir isim defteri ve dört haneli kilitli bir sandık var.',
    announce: 'Büyükada. Son kayıt. Yokuşa çıkacak olanlar hazırlansın.',
    intro: [
      'Köşkün çevresindeki sokaklarda en az iki karaltı dolaşıyor. Burada daha fazlası var. Köyün güney ucundan yokuş başlıyor; tepede Aya Yorgi\'nin ışığı yanıp sönüyor.',
      'Kıyıya yakın bir kayıt köşkü. Tavandan tam kırk boş etiket sarkıyor. Masada dört haneli kilitli bir sandık, bir seyir sırası çizimi ve büyük bir isim defteri var.',
      'Masadaki levha hemen gözüne çarpıyor: BÜYÜKADA / MÜHÜR NUMARASI 3. Bunu defterine yazdın.',
      'Deniz (içinden): Yüzlerce boş etiket. Birinin üstünde adım yazsa, en azından kayıp eşya bürosu derdim.'
    ],
    autoJournal: ['sealBuyuk', 'route'],
    hotspots: [
      { id: 'plate', label: 'Masa levhası', x: 68, y: 76, text: 'Masa levhası: “BÜYÜKADA / MÜHÜR NUMARASI 3.” Defterine kaydedildi.', journal: ['sealBuyuk'] },
      { id: 'route', label: 'Rota şeridi', x: 41, y: 76, text: 'Rota şeridi: Kınalıada → Burgazada → Heybeliada → Büyükada.', journal: ['route'] },
      { id: 'ledgerBook', label: 'İsim defteri', x: 54, y: 71, text: 'Büyük isim defterinin bütün satırları boş. Kenarında senin el yazınla dört ada ve dört numara: senin defterindekilerin aynısı. Deniz (içinden): Kopya çekmişim, hem de kendimden.' },
      { id: 'tags', label: 'Sarkan etiketler', x: 66, y: 14, text: 'Kırk etiket, hepsi boş. Hepsi hafifçe sana dönük sallanıyor, rüzgâr olmadığı hâlde.' },
      { id: 'chest', label: 'Kilitli sandık', x: 79.5, y: 69, puzzle: 'buyuk', text: 'Sandık yazısı: “Mühür numaralarını vapurun uğradığı sırayla yaz.”', journal: ['chestRule'] },
      { id: 'note', label: 'Eski yolcu notu', x: 12, y: 88, note: true, journal: ['noteBuyuk'], text: NOTES_TEXT.buyuk }
    ],
    reward: {
      text: 'Kilit dönüyor. Sandıktan üzerinde ΑΚΡΙΤΑΣ yazan bir mühür ve katlanmış bir liste çıkıyor. Kırk ad: Yorgos, Nikolaos, Theodoros, Manolis, İoannis… Listenin altında babaannenin yazısı: “Annemin annesi bu adları ezberden yazmış. Biz okumaya korktuk. Sen oku, Deniz. Yokuştan çık. Kaptana doğruyu söyle.”',
      take: 'Mührü ve listeyi al',
      after: 'Kırk adın listesi artık sende. Kaptan Aya Yorgi\'nin kapısında bekliyor. Yokuşun başı köyün güney ucunda. Deniz (içinden): Kırk ad, bir yokuş, bir özür. Kolay kısmı ad okumak olacak.',
      item: 'stamp', journal: ['digitStamp', 'letter'], scare: 'buyuk'
    }
  }
};

// Bulmaca metinleri ve iki aşamalı ipuçları. Doğru cevaplar puzzles.js içinde.
export const PUZZLES = {
  kinali: {
    title: 'Nöbet çağrısı',
    prompt: 'UZUN ve KISA düğmeleriyle üç çağrıyı sırayla gir. Dikkat: yanlış çağrı nöbetçiyi uyandırır, ikinci yanlışta seni bulur.',
    wrong: 'Tarifedeki çağrı sırasını yeniden oku.',
    hint1: 'Duvardaki tarifeye bak: önce kaç uzun, sonra kaç kısa çağrı var?',
    hint2: 'Çözüm: UZUN → KISA → KISA.'
  },
  burgaz: {
    title: 'Üç nöbet kartı',
    prompt: 'Kartları erkenden geceye doğru sırala. Yukarı/Aşağı düğmeleriyle taşı, sonra Onayla. Yanlış sıra nöbetçiyi uyandırır.',
    wrong: 'Saatleri bir daha oku: en erken olan en üstte olmalı.',
    hint1: 'Defter kapağı “erkenden geceye” diyor. Saatleri küçükten büyüğe düşün.',
    hint2: 'Çözüm: 23.41 → 23.44 → 23.47.'
  },
  heybeli: {
    title: 'Pusula düzeneği',
    prompt: 'Bir yön seç ve Onayla. Krokiyi ve paslı levhayı dikkate al. Yanlış yön nöbetçiyi uyandırır.',
    wrong: 'Krokide geldiğin yeri bul.',
    hint1: 'Levha, eve dönmek isteyenin geldiği yeri göstermesini söylüyor. Krokide şehir hangi yönde?',
    hint2: 'Çözüm: BATI (Şehir, geldiğin yer).'
  },
  buyuk: {
    title: 'Dört haneli kilit',
    prompt: 'Mühür numaralarını vapurun uğradığı sırayla yaz. Sadece rakam. Yanlış kod nöbetçiyi uyandırır.',
    wrong: 'Ada sırasını ve defterdeki sayıları karşılaştır.',
    hint1: 'Rota şeridindeki ada sırasını al; her adanın mühür numarasını defterindeki “Mühür numaraları” bölümünden oku.',
    hint2: 'Çözüm: Kınalıada 2, Burgazada 4, Heybeliada 1, Büyükada 3 → 2413.'
  }
};

export const FINAL = {
  name: 'Aya Yorgi', image: 'images/fifth-pier.svg',
  alt: 'Sisten çıkan boş bir yol, ufukta incecik bir şafak çizgisi ve tek bir lamba.',
  intro: [
    'Büyükada\'nın en yüksek tepesine çıkan dik, taş döşeli yokuş. Yağmur taşların arasından aşağı akıyor. Yol boyunca lambalar var; aralarındaki karanlıkta nöbetçiler bekliyor.',
    'Tepede, Aya Yorgi\'nin kapısından mum ışığı sızıyor. Kapının önündeki taş masada dört boş yuva var.',
    'Deniz (içinden): Gündüz bu yokuşu dilek dileyenler çıkarmış. Benim dileğim basit: sağ çıkmak.'
  ],
  sign: 'EV',
  slots: { ticket: 'Aman yuvası', ledger: 'Nöbet yuvası', needle: 'Yön yuvası', stamp: 'Mühür yuvası' },
  bookOpen: 'Dört kayıt yerine oturduğunda kapının önündeki sis bir insan boyuna toplanıyor. Kaptan Yorgos Akritas sana bakıyor. Konuşmadan önce düşün: yanlış bir söz seni de aralarına katar.',
  choicePrompt: 'Kaptan özrünü kabul etti. Kırk adın listesi elinde. Ne yapacaksın?',
  choices: [
    { id: 'kiyi', label: 'Kırk adı yüksek sesle oku, altına kendi adını yaz: DENİZ' },
    { id: 'kaptan', label: 'Nöbeti devral: adını kırk birinci satıra yaz' },
    { id: 'sefer', label: 'Listeyi katla ve yokuştan aşağı koş' }
  ]
};

// Kaptan Yorgos Akritas ile özür konuşması. Yanlış bir söz ölüm demektir (düşük korkuda yalnızca geri itilirsin).
export const APOLOGY = {
  who: 'Kaptan Yorgos Akritas',
  steps: [
    { q: 'Kırk kişiydik. Beş yüz yıldır kimse adımızı sormadı. Sen kimsin?',
      options: [
        { t: 'Kimse. Yolumu kaybettim, yalnızca gitmek istiyorum.', ok: false, reply: 'Kimse misin? Öyleyse bizdensin.' },
        { t: 'Deniz. Eleni Akritas\'ın torunuyum. Adlarınızı getirdim.', ok: true, reply: 'Akritas… Demek kanımızdan biri kaldı. Devam et.' },
        { t: 'Sizi buradan kovmaya geldim. Bu adalar yaşayanların.', ok: false, reply: 'Beş yüz yıldır kovuluyoruz. Bir kez de sen git.' }
      ] },
    { q: 'Bizi kim unuttu?',
      options: [
        { t: 'Kuşatanlar unuttu. Benim bir suçum yok.', ok: false, reply: 'Suçu başkasına yüklemek, unutmanın ilk adımıdır.' },
        { t: 'Kimse unutmadı. Siz hiç var olmadınız ki.', ok: false, reply: 'Var olmadık mı? Öyleyse sen de olma.' },
        { t: 'Hepimiz unuttuk. Ne yazdık ne sorduk. Ailem bile adlarınızı fısıltıyla andı.', ok: true, reply: 'Doğruyu söyleyen ilk kişisin.' }
      ] },
    { q: 'Peki benden ne istiyorsun?',
      options: [
        { t: 'Hiçbir şey istemiyorum. Yalnızca özür dilerim: sizi unuttuğumuz için. Adlarınızı yazacağım ki kimse bir daha silmesin.', ok: true, reply: 'Beş yüz yıl bekledik. Bu kadarı yeter.' },
        { t: 'Kayıtları getirdim, borcumu ödedim. Artık gitmeme izin ver.', ok: false, reply: 'Borç mu? Bizi pazarlık masasına mı koydun?' },
        { t: 'Babaannemin sesini taklit etmeyi bırakın.', ok: false, reply: 'O sesi biz getirmedik. Onu sen hiç dinlemedin.' }
      ] }
  ],
  success: 'Kaptan başını eğiyor. Arkasında, sisin içinde kırk silüet sıraya giriyor. “Özrünü kabul ediyoruz. Şimdi adlarımızı oku.”',
  death: 'Kaptanın yüzü bir an seninkine dönüşüyor. Mumlar sönüyor. Karanlık. Gözlerini yokuşun dibinde açıyorsun; kayıtlar masada duruyor. Deniz (içinden): Özür dilemek bu kadar zor olmamalıydı. Bir daha. Bu kez doğruyu söyle.',
  deathLow: 'Kaptan başını çeviriyor ve seni sisle yokuşun dibine itiyor. Deniz (içinden): Bir şansım daha var. Bu kez doğruyu söyleyeceğim.'
};

// Bölüm kartları: sahne geçişlerinde siyah ekranda görünür
// v6: Önsöz — Deniz kim, neden ve nasıl iskeleye geldi (oyun başında, geçilebilir)
export const PROLOGUE = [
  'Deniz 23 yaşında, şehirde mimarlık okuyor. Çocukluğunun bütün yazları Büyükada\'da, babaannesi Eleni Akritas\'ın yokuştaki ahşap evinde geçti.',
  'Eleni geçen hafta öldü. Bugün öğleden sonra şehirdeki mezarlıkta toprağa verildi. Cenazeden sonra akrabalar dağıldı; Deniz yağmurda tek başına kaldı.',
  'Babaannesi son haftalarında hep aynı şeyi sayıklıyordu: “Kırk kişiydiler. Adlarını kimse yazmadı. Benim yerime Aya Yorgi\'ye çık, kaptandan özür dile.” Doktorlar bunu hastalığa verdi. Deniz de.',
  'Gece 23.40. Deniz\'in telefonu titriyor. Ekranda tek kelime: Babaanne. Açıyor; hatta yalnızca dalga sesi var. Sonra bir mesaj geliyor: “Son vapura yetiş.” O saatte Adalar\'a vapur yok. Tarifede yok.',
  'Deniz (içinden): Ya biri babaannemin telefonunu çaldı ya da ben aklımı kaçırıyorum. İkisini de iskelede öğreneceğim.'
];

export const CHAPTERS = {
  iskele: ['GİRİŞ', 'İskele caddesi', '“Adı yazılmayan ölü bırakılmaz.”'],
  salon: ['', 'Son vapur', '“Kırk sandalye, kırk ıslak iz.”'],
  kinali: ['BÖLÜM I', 'Kınalıada', '“Bir uzun çağrı, iki kısa cevap.”'],
  burgaz: ['BÖLÜM II', 'Burgazada', '“Saklamak ile hatırlamak aynı şey değildir.”'],
  heybeli: ['BÖLÜM III', 'Heybeliada', '“Kuzey, kaptanın gittiği yerdir.”'],
  buyuk: ['BÖLÜM IV', 'Büyükada', '“Kırk ad, bir yokuş, bir özür.”'],
  final: ['SON BÖLÜM', 'Aya Yorgi yokuşu', '“Özür, yokuşun tepesinde dilenir.”']
};

export const ENDINGS = {
  kiyi: {
    title: 'KIYI', kind: 'Gerçek son', image: 'images/fifth-pier.svg',
    text: [
      'Kırk adı tek tek, yüksek sesle okuyorsun. Her adda kilisenin içinde bir mum kendiliğinden yanıyor. Son adı okuduğunda yağmur duruyor.',
      'Kaptan başını eğiyor: “Beş yüz yıl sonra biri sordu.” Sis tepeden aşağı, denize doğru çekiliyor.',
      'Sabah ilk vapurla şehre dönüyorsun. Telefonunda babaannenin numarasından tek bir mesaj: “Teşekkür ederim.” Sonra numara rehberden siliniyor.'
    ],
    last: 'Tepede, kimsenin çalmadığı çan bir kez çalıyor.',
    extra: 'İskelede, lambanın ışığının hemen dışında, kırk kişi sana el sallıyor. Sonra hiçbiri yok.',
    summary: 'Kırk muhafıza adlarını geri verdin ve unutulmalarının özrünü diledin.'
  },
  kaptan: {
    title: 'YENİ KAPTAN', kind: 'Karanlık son', image: 'images/ferry-salon.svg',
    text: [
      'Adını kırk birinci satıra yazıyorsun. Kaptanın silüeti hafifliyor ve sisle birlikte dağılıyor. Kırk muhafız serbest.',
      'Sen ise yokuşun tepesinde kalıyorsun. Saat 23.47. Aşağıda son vapurun ışıkları yanaşıyor.',
      'Biri iskeleye iniyor. Onu yukarı çağırmak için kendi sesini kullanmayı öğreniyorsun.'
    ],
    last: 'Onları kurtardın. Seni kurtaracak kimse yok.',
    summary: 'Muhafızları kendi adınla serbest bıraktın; nöbet artık sende.'
  },
  sefer: {
    title: 'SON SEFER', kind: 'Döngü sonu', image: 'images/cover-ferry.svg',
    text: [
      'Listeyi katlayıp koşuyorsun. Arkanda kırk ses aynı anda adını söylüyor. Yokuş bitmiyor.',
      'Gözlerini şehir iskelesinde açıyorsun. Saat 23.47. Telefonda babaannenin numarasından bir arama daha.'
    ],
    last: 'Unutmak, bir sonraki vapura kadar sürer.',
    summary: 'Adları okumadın; vapur seni yine bekleyecek.'
  }
};

export const NOTES_ENDING = {
  all: 'Bütün notları buldun. S. yokuşun tepesine hiçbir zaman ulaşamadı; sen onun bıraktığı izleri takip ederek ulaştın.',
  some: (n, t) => `Eski yolcu notları: ${n}/${t}. Kalan notlar hâlâ iskelelerde bir okuru bekliyor.`
};

// Ekranda kâğıt olarak açılan yazılar (notlar, zarf, tarife...). Anahtar: sahne:nesne
export const PAPERS = {
  'iskele:note': { kind: 'Islak bir kâğıt', style: 'wet', text: 'Üçüncü kez biniyorum. Her seferinde adalardan sağ döndüm ama yokuşa çıkamadım. Bu kez çıkacağım.', sign: '— S.' },
  'kinali:note': { kind: 'Sokak bankına sıkışmış not', style: 'note', text: 'Çağrıyı yanlış sırayla çaldım. Perde açıldı. Bakmamalıydım.', sign: '— S.' },
  'burgaz:note': { kind: 'Bankın altına bantlanmış not', style: 'note', text: 'Annemin sesi kapının ardından geliyordu. Açtım. Sonrasını yazamıyorum.', sign: '— S.' },
  'heybeli:note': { kind: 'Bank sırtına çakıyla kazınmış', style: 'carved', text: 'KUZEYE GİTME. KUZEY ONUN.', sign: '— S.' },
  'buyuk:note': { kind: 'Bankta unutulmuş bir etiketin arkası', style: 'tag', text: 'Kaptana suçu başkasına attım. Şimdi kırk birinciyim.', sign: '— S.' },
  'salon:envelope': { kind: 'Zarf — üstündeki yazı babaannenin', style: 'letter', text: 'Deniz, bunu okuyorsan son vapur seni de çağırdı. Bizim ailemiz kırk kişiyi unuttu. Dört adada onların kayıtlarını topla. Büyükada\'da yokuştan Aya Yorgi\'ye çık ve kaptanlarından özür dile. Yalan söyleme, suçu kimseye atma. Kapının ardından benim sesimi duysan bile açma. IŞIKTA KAL. KOŞARSAN SENİ DUYARLAR.', sign: '— Eleni' },
  'kinali:timetable': { kind: 'Duvara çivilenmiş eski tarife', style: 'board', text: 'BİR UZUN ÇAĞRI, İKİ KISA CEVAP. Nöbet çağrısını yanlış çalan, nöbetçiyi uyandırır.', sign: '' },
  'burgaz:cover': { kind: 'Nöbet defteri kapağı', style: 'letter', text: 'Gecenin olaylarını saatlerine göre, erkenden geceye diz. Kilit ancak hikâye doğru anlatılırsa açılır.', sign: '' },
  'heybeli:plate': { kind: 'Paslı levha', style: 'board', text: 'Burada kuzey, kaptanın gittiği yerdir. Eve dönmek isteyen, geldiği yeri göstersin.', sign: '' },
  'reward:burgaz': { kind: 'Nöbet defteri sayfası', style: 'letter', text: 'Kırk satır. Kırk saat. Kırk kez “nöbette”. Hiçbir satırda ad yok. En altta: “Annem bu sayfayı sakladı. Ben de sakladım. Adlarını hiç sormadık.”', sign: '4 — Eleni' }
};

// Kınalıada gişe camı: kepenk açılır, içeride biri konuşur.
export const BOOTH_TALK = {
  standard: [
    { who: '', text: 'Kepenk kendiliğinden bir karış kalkıyor. Camın arkasında, lambanın ulaşmadığı yerde biri oturuyor. Yüzü yok; başında eski bir miğferin gölgesi var.' },
    { who: 'Nöbetçi', text: 'Kaptanın kâğıdını mı istiyorsun? Aman kâğıdı yalnızca doğru çağrıya verilir.' },
    { who: 'Nöbetçi', text: 'Beş yüz yıldır bu çağrıyı bekliyorum. Tarifede yazanı çalan kâğıdı alır. Yazmayanı çalan… perdeye bakar. İkinci kez yanılan, bize katılır.' },
    { who: 'Deniz (içinden)', text: 'Yüzü yok ama müşteri ilişkileri benimkinden iyi. Tehditleri de.' },
    { who: '', text: 'Kepenk sessizce iniyor. Camda yalnızca kendi yansıman kalıyor.' }
  ],
  low: [
    { who: '', text: 'Kepenk bir karış kalkıyor. İçerisi karanlık; kimseyi görmüyorsun ama içeriden bir ses konuşuyor.' },
    { who: 'Gişeden bir ses', text: 'Aman kâğıdı yalnızca doğru çağrıya verilir. Tarifede yazanı çal.' },
    { who: 'Deniz (içinden)', text: 'Görünmeyen görevli. En azından sıra beklemedim.' },
    { who: '', text: 'Kepenk yavaşça iniyor.' }
  ]
};

export const HOWTO = [
  ['W A S D / ok tuşları', 'Yürü (Shift ile koş)'],
  ['Fareyle sürükle / Z X', 'Kamerayı çevir'],
  ['E', 'Yakındaki nesneyi incele, kapıdan geç, konuşmayı ilerlet'],
  ['M', 'Büyük harita'],
  ['J', 'Defter ve kayıtlar'],
  ['P', 'Duraklat'],
  ['Esc', 'Açık pencereyi kapat, vapur ara sahnesini geç'],
  ['G', 'Görevi yeniden göster (ekrandaki sarı işaret ve haritadaki sarı rota hedefe götürür)'],
  ['N', 'Anlatımın tamamını ve seçenekleri aç'],
  ['Q', 'Altyazıyı geç'],
  ['Mobil', 'Ekrandaki yön tuşları, kamera tuşları ve E düğmesi']
];

// Silinmişler: uyanma, yakalanma, fark edilme metinleri
export const DANGER = {
  wake: 'Arkandan ıslak, yalınayak adımlar. Kayda dokundun: bu adadaki bütün nöbetçiler uyandı. Koş! Lambaların ışığında güvendesin.',
  wakeLow: 'Uzaktan ıslak adımlar duyuluyor. Silinmişler uyandı; vapura dön. Lambaların ışığında güvendesin.',
  caught: [
    'Soğuk, ıslak bir el ensene değdi. Paslı bir kılıcın sesi. Her şey karardı. Gözlerini iskelenin başında açıyorsun; kayıtlar cebinde. Deniz (içinden): Harika. Ölmek bile beni bu geceden kurtarmıyor.',
    'Yüzü olmayan bir şey yüzüne eğildi. Bir an adının ilk harfini unuttun. Sonra iskeledesin. Deniz (içinden): D... Deniz. Tamam. Hâlâ buradayım.',
    'Kollar seni karanlığa çekti, sonra bıraktı. İskelenin başındasın, yağmur yüzüne vuruyor. Deniz (içinden): Bir dahaki sefere koşmadan önce düşüneceğim. Belki.'
  ],
  caughtLow: 'Karanlık bir şey seni geri itti. İskelenin başındasın. Deniz (içinden): Kibar bir hayalet. Nadir bulunur.',
  alert: 'Seni fark etti! Işığa koş.'
};

// Bulmacada yanılınca
export const WRONG = {
  warn: 'Yanlış. Karanlıkta bir şey uyandı ve sana doğru geliyor. Bir kez daha yanılırsan seni bulur.',
  warnLow: 'Yanlış. Uzakta bir şey kıpırdadı. Yeniden dene.',
  death: 'Arkandan bir nefes. Bir el ağzını kapatıyor. Karanlık. Gözlerini iskelenin başında açıyorsun. Deniz (içinden): İki yanlış, bir ölüm. Nöbetçiler matematiği iyi biliyor.'
};

export const UI = {
  newGameConfirm: 'Kayıt silinip oyun baştan başlayacak. Korku ve ses ayarların korunur. Emin misin?',
  storageBlocked: 'Tarayıcı kaydı kullanılamıyor; oyun bu sekmede bellekte devam edecek.',
  saveCorrupt: 'Eski kayıt okunamadı; yeni bir oyun başlatabilirsin.',
  travelLocked: 'Önce bu adanın kaydını al.',
  needEnvelope: 'Önce büfedeki zarfı incele.',
  rewardHere: 'Burası açık. Kaydı almak için aşağıdaki düğmeyi kullan ya da E ile tekrar etkileş.',
  paused: 'Oyun duraklatıldı. Ses durdu, hiçbir şey seni beklemeden ilerlemeyecek.'
};

// Korku olaylarının yazılı karşılığı (ekran okuyucu ve sesi kapalı oyuncular için).
export const SCARE_TEXT = {
  kinali: {
    standard: 'Pencereyi kapatırken boş camın arkasında yağmurluk biçiminde, yüzsüz bir karaltı beliriyor. Bir an. Sonra yok.',
    low: 'Pencereyi kapatırken camın arkasında yağmurluk biçiminde bir gölge yavaşça beliriyor ve yavaşça siliniyor.'
  },
  heybeli: {
    standard: 'Camdaki yansıman artık seninle birlikte kıpırdamıyor. Yüzsüz bir silüet bir anlığına sana yaklaşıyor; sonra cam boşalıyor.',
    low: 'Camda bir an sabit bir gölge duruyor; sonra yavaşça kayboluyor.'
  },
  buyuk: {
    standard: 'Tavandaki bütün boş etiketler aynı anda sana dönüyor. Masanın arkasında yüzsüz bir görevli silüeti beliriyor. Uzakta kısık bir düdük.',
    low: 'Tavandaki boş etiketler yavaşça sana doğru dönüyor.'
  }
};
