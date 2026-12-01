// Aynı 10 kademe hem dövüşçünün derecesi hem de kahramanın kendi nadirliği için kullanılır.
const R = (name, color, weight, power, price, heroPower, heroPrice) => ({ name, color, weight, power, price, heroPower, heroPrice });
export const RARITIES = [
  R('Hurda', '#8a8178', 300, 1.00, 40, 1.0, 1),
  R('Sıradan', '#e6e6e6', 250, 1.08, 70, 1.05, 1.15),
  R('Seyrek', '#5fd35f', 160, 1.17, 120, 1.1, 1.3),
  R('Nadir', '#3d9bff', 100, 1.26, 200, 1.16, 1.5),
  R('Üstün', '#2fe0d0', 75, 1.36, 320, 1.22, 1.7),
  R('Destansı', '#b463ff', 50, 1.47, 500, 1.28, 1.9),
  R('Efsanevi', '#ff9a1f', 35, 1.59, 800, 1.35, 2.15),
  R('Mitik', '#ff4d6d', 20, 1.71, 1300, 1.43, 2.4),
  R('Kadim', '#ffd84a', 8, 1.85, 2500, 1.51, 2.7),
  R('Kozmik', '#ff6bf0', 2, 2.00, 6000, 1.6, 3),
];

// Arena zinciri: her element "beats" alanındaki elementi zayıflatır.
export const ELEMENTS = [
  { id: 'ates', name: 'Ateş', icon: '🔥', color: '#ff6a2b', beats: 'su', combo: '+%20 hasar' },
  { id: 'su', name: 'Su', icon: '💧', color: '#3aa8ff', beats: 'toprak', combo: '%20 hasar azaltma' },
  { id: 'toprak', name: 'Toprak', icon: '🪨', color: '#b98a52', beats: 'hava', combo: '+%20 can' },
  { id: 'hava', name: 'Hava', icon: '🌪️', color: '#bfeee6', beats: 'ates', combo: '+%20 kritik şansı' },
];
export const ELEMENT_BY_ID = Object.fromEntries(ELEMENTS.map(e => [e.id, e]));

// id, ad, can, saldırı, hız, ana renk, ikincil renk, [yetenek id, ad, bekleme sn, açıklama]
const S = (id, name, hp, atk, speed, color, color2, [aid, aname, cd, desc]) =>
  ({ id, name, hp, atk, speed, color, color2, ability: { id: aid, name: aname, cd, desc } });

export const SPECIES = [
  S('korpence', 'Körpençe', 520, 52, 6.0, 0xe8572a, 0xffc04d, ['alevtopu', 'Alev Topu', 4, 'Çarpınca patlayan ateş topu']),
  S('dalgakabuk', 'Dalgakabuk', 640, 46, 5.0, 0x2ba6a0, 0xffb08a, ['gelgit', 'Gelgit Duvarı', 6, 'Geniş dalga rakibi geri iter']),
  S('dikensirt', 'Dikensırt', 580, 48, 5.4, 0x4f9a3b, 0xd8e87a, ['dikenyagmuru', 'Diken Yağmuru', 4.5, 'Yelpaze halinde 7 diken']),
  S('isikboynuz', 'Işıkboynuz', 500, 56, 5.8, 0xf2e9ff, 0xff7ad9, ['isinhuzmesi', 'Işın Huzmesi', 7, 'Kısa şarjdan sonra dev ışın']),
  S('kayaomuz', 'Kayaomuz', 760, 50, 4.2, 0x8d7b66, 0xc9b79c, ['yersarsintisi', 'Yer Sarsıntısı', 7, 'Çevreye yayılan şok halkası']),
  S('goktasi', 'Göktaşçı', 520, 54, 5.4, 0x5b3a78, 0xff8a3d, ['meteor', 'Meteor Yağmuru', 8, 'Rakibin yerine 3 meteor iner']),
  S('golgekuyruk', 'Gölgekuyruk', 460, 58, 6.8, 0x2b2540, 0x8a5cff, ['golgeadimi', 'Gölge Adımı', 5.5, 'Rakibin arkasına ışınlanıp vurur']),
  S('aykanat', 'Aykanat', 500, 50, 6.4, 0x9fb4d8, 0xfff2a8, ['bumerang', 'Ay Bıçağı', 4, 'Gidip geri dönen bıçak']),
  S('ruhfeneri', 'Ruhfeneri', 480, 52, 5.6, 0x39c6b0, 0xe4fffa, ['ruhkureleri', 'Avcı Ruhlar', 6, 'Rakibi izleyen 3 küre']),
  S('celikzirh', 'Çelikzırh', 700, 46, 4.6, 0x7b8794, 0xe2574c, ['yansitma', 'Ayna Kalkan', 8, 'Hasarı keser, mermiyi geri yollar']),
  S('ciceksirin', 'Çiçekşirin', 580, 44, 5.4, 0xff9ec4, 0x72c457, ['sifacicegi', 'Şifa Çiçeği', 10, 'İyileştiren ve yakan çiçek alanı']),
  S('barutgaga', 'Barutgaga', 520, 54, 5.8, 0x333842, 0xffb000, ['mayin', 'Mayın Tuzağı', 3.5, 'Yere patlayıcı mayın bırakır']),
  S('batakgoz', 'Bataklıkgöz', 620, 48, 4.8, 0x6d8f2f, 0xb44ad1, ['zehirbulutu', 'Zehir Bulutu', 7, 'Rakibin üstüne zehir bulutu']),
  S('buzdisi', 'Buzdişi', 600, 50, 5.4, 0xa8e4f5, 0x3a78c2, ['ayazsolugu', 'Ayaz Soluğu', 5, 'Yavaşlatan buz konisi']),
  S('voltatik', 'Voltatik', 470, 54, 6.6, 0x4a55b8, 0xdfe4ff, ['yildirim', 'Yıldırım Hattı', 6, 'İlerleyen yıldırımlar sersemletir']),
  S('firtinaci', 'Fırtınacı', 540, 50, 5.8, 0xc7d6df, 0x4f6d8a, ['hortum', 'Hortum', 7, 'Rakibi içine çeken gezgin hortum']),
  S('yuvarzirh', 'Yuvarzırh', 680, 50, 5.0, 0xc97f3f, 0x5a3b28, ['yuvarlanma', 'Dev Yuvarlanma', 6, 'Uzun ve güçlü yuvarlanma saldırısı']),
  S('sarmasik', 'Sarmaşıkkol', 600, 48, 5.2, 0x2e7d52, 0xe94f64, ['sarmasikkanca', 'Sarmaşık Kanca', 5.5, 'Rakibi yakalayıp kendine çeker']),
  S('bicerpence', 'Biçerpençe', 540, 52, 6.0, 0xc23b4e, 0xdfe6ee, ['donenbicak', 'Dönen Bıçaklar', 7, 'Etrafında dönen bıçak halkası']),
  S('boslukgoz', 'Boşlukgöz', 500, 56, 5.2, 0x17132b, 0x4af0ff, ['karadelik', 'Kara Delik', 9, 'Çeken ve sonunda patlayan girdap']),
  S('sektirgen', 'Sektirgen', 540, 52, 5.6, 0xd96bff, 0x4ae0c0, ['sekenkure', 'Seken Küre', 5, 'Duvarlardan seken küre']),
  S('aynacan', 'Aynacan', 500, 52, 6.0, 0x7fd4ff, 0xffffff, ['ikizyanilsama', 'İkiz Yanılsama', 7, 'İki kopya yanlardan saldırır']),
  S('zamankurdu', 'Zamankurdu', 520, 50, 5.6, 0x6a5acd, 0xffd36b, ['zamankapani', 'Zaman Kapanı', 8, 'Kapanda kalan donar']),
  S('takasci', 'Takasçı', 500, 54, 6.2, 0x2fbf8f, 0xff5f9e, ['takas', 'Yer Takası', 6, 'Rakiple yer değiştirip sersemletir']),
  S('kiskactas', 'Kıskaçtaş', 700, 48, 4.6, 0x9a8f7a, 0xff7a3d, ['kiskacduvar', 'Kıskaç Duvar', 7, 'İki taş duvar rakibi ezer']),
  S('goksicrar', 'Göksıçrar', 580, 52, 5.8, 0x66bb44, 0xffe066, ['atlayis', 'Gök Atlayışı', 6, 'Havaya sıçrayıp tepesine iner']),
  S('sulukdis', 'Sülükdiş', 620, 46, 5.2, 0x7a1f3d, 0xff9bb0, ['canemme', 'Can Bağı', 8, 'Bağ kurup can emer']),
  S('kuleci', 'Kuleci', 560, 48, 5.0, 0xc9a227, 0x556070, ['kule', 'Nöbetçi Kule', 9, 'Ok atan bir kule kurar']),
  S('devfidan', 'Devfidan', 640, 46, 5.0, 0x5a8f3c, 0xd9a066, ['devlesme', 'Devleşme', 11, 'Büyür, güçlenir, dayanır']),
  S('muhurcu', 'Mühürcü', 500, 50, 5.8, 0x40305f, 0xff3b6b, ['lanetmuhru', 'Lanet Mührü', 7, 'Mühürlenen daha çok hasar alır']),
  S('gurleyen', 'Gürleyen', 600, 50, 5.2, 0xd9534f, 0xffd9b3, ['susturma', 'Susturan Nara', 7, 'Rakibin yeteneğini geciktirir']),
  S('kopukbas', 'Köpükbaş', 540, 50, 5.4, 0x4fb8e8, 0xffc4e8, ['balonhapsi', 'Balon Hapsi', 7, 'Rakibi balona hapseder']),
  S('piriltili', 'Pırıltılı', 490, 54, 6.0, 0xfff2b0, 0x8a7cff, ['isikyagmuru', 'Işık Yağmuru', 8, 'Geniş alana ışık damlaları']),
  S('kumyutan', 'Kumyutan', 650, 48, 4.8, 0xd8b56a, 0x7a5230, ['kumbatakligi', 'Kum Bataklığı', 7, 'Yavaşlatır, atılmayı engeller']),
  S('saatbocegi', 'Saatböceği', 560, 50, 5.8, 0xb87333, 0x7fffd4, ['gerisarma', 'Geri Sarma', 9, 'Eski yerine döner, can alır, patlar']),
  S('carkgoz', 'Çarkgöz', 520, 52, 5.2, 0x37474f, 0xff1744, ['lazercarki', 'Lazer Çarkı', 8, 'Etrafında dönen lazer']),
  S('kazici', 'Kazıcı', 620, 52, 5.4, 0x8d5a3b, 0xffcc80, ['yeralti', 'Yeraltı Pususu', 7, 'Toprağa dalıp altından çıkar']),
  S('miknatisbas', 'Mıknatısbaş', 660, 48, 5.0, 0xc62828, 0x90a4ae, ['miknatis', 'İtme Alanı', 6, 'Rakibi uzağa fırlatır']),
  S('kristalsirt', 'Kristalsırt', 580, 52, 5.0, 0x26c6da, 0xe1bee7, ['kristalizi', 'Kristal İzi', 6, 'Rakibi kovalayan kristaller']),
  S('keskintuy', 'Keskintüy', 480, 56, 6.4, 0x263238, 0xffab00, ['infaz', 'Son Pençe', 5, 'Canı azalana daha sert vurur']),
];

// Kahramanın kendi nadirliği: her kademede 4 tür. Sıra, ligde açılma sırasıdır.
export const HERO_TIERS = [
  ['korpence', 'dikensirt', 'aykanat', 'barutgaga'],
  ['dalgakabuk', 'batakgoz', 'voltatik', 'yuvarzirh'],
  ['buzdisi', 'bicerpence', 'sarmasik', 'sektirgen'],
  ['kayaomuz', 'ruhfeneri', 'firtinaci', 'kopukbas'],
  ['golgekuyruk', 'celikzirh', 'goksicrar', 'kumyutan'],
  ['ciceksirin', 'aynacan', 'gurleyen', 'miknatisbas'],
  ['goktasi', 'takasci', 'sulukdis', 'kuleci'],
  ['isikboynuz', 'devfidan', 'kazici', 'kristalsirt'],
  ['kiskactas', 'muhurcu', 'piriltili', 'carkgoz'],
  ['boslukgoz', 'zamankurdu', 'saatbocegi', 'keskintuy'],
];

// Kozmik kahramanlar 49 ve 50. ligde ikişer ikişer açılır.
const LATE = [41, 42, 43, 44, 45, 46, 47, 48, 49, 49, 50, 50];
HERO_TIERS.flat().forEach((id, i) => {
  const hero = SPECIES.find(s => s.id === id);
  hero.tier = Math.floor(i / 4);
  hero.unlock = i < 8 ? 1 : i < 28 ? (i - 7) * 2 : LATE[i - 28];
});

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map(s => [s.id, s]));
