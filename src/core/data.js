const R = (name, color, weight, power, price) => ({ name, color, weight, power, price });
export const RARITIES = [
  R('Hurda', '#8a8178', 300, 1.00, 40),
  R('Sıradan', '#e6e6e6', 250, 1.08, 70),
  R('Seyrek', '#5fd35f', 160, 1.17, 120),
  R('Nadir', '#3d9bff', 100, 1.26, 200),
  R('Üstün', '#2fe0d0', 75, 1.36, 320),
  R('Destansı', '#b463ff', 50, 1.47, 500),
  R('Efsanevi', '#ff9a1f', 35, 1.59, 800),
  R('Mitik', '#ff4d6d', 20, 1.71, 1300),
  R('Kadim', '#ffd84a', 8, 1.85, 2500),
  R('Kozmik', '#ff6bf0', 2, 2.00, 6000),
];

// id, ad, can, saldırı, hız, ana renk, ikincil renk, [yetenek id, ad, bekleme sn, açıklama]
const S = (id, name, hp, atk, speed, color, color2, [aid, aname, cd, desc]) =>
  ({ id, name, hp, atk, speed, color, color2, ability: { id: aid, name: aname, cd, desc } });

export const SPECIES = [
  S('korpence', 'Körpençe', 520, 52, 6.0, 0xe8572a, 0xffc04d, ['alevtopu', 'Alev Topu', 4, 'Çarpınca patlayan ateş topu']),
  S('dalgakabuk', 'Dalgakabuk', 640, 46, 5.0, 0x2f7fd8, 0xbfe8ff, ['gelgit', 'Gelgit Duvarı', 6, 'Geniş dalga rakibi geri iter']),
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
  S('voltatik', 'Voltatik', 470, 54, 6.6, 0xffd91f, 0x3b3b52, ['yildirim', 'Yıldırım Hattı', 6, 'İlerleyen yıldırımlar sersemletir']),
  S('firtinaci', 'Fırtınacı', 540, 50, 5.8, 0xc7d6df, 0x4f6d8a, ['hortum', 'Hortum', 7, 'Rakibi içine çeken gezgin hortum']),
  S('yuvarzirh', 'Yuvarzırh', 680, 50, 5.0, 0xc97f3f, 0x5a3b28, ['yuvarlanma', 'Dev Yuvarlanma', 6, 'Uzun ve güçlü yuvarlanma saldırısı']),
  S('sarmasik', 'Sarmaşıkkol', 600, 48, 5.2, 0x2e7d52, 0xe94f64, ['sarmasikkanca', 'Sarmaşık Kanca', 5.5, 'Rakibi yakalayıp kendine çeker']),
  S('bicerpence', 'Biçerpençe', 540, 52, 6.0, 0xc23b4e, 0xdfe6ee, ['donenbicak', 'Dönen Bıçaklar', 7, 'Etrafında dönen bıçak halkası']),
  S('boslukgoz', 'Boşlukgöz', 500, 56, 5.2, 0x17132b, 0x4af0ff, ['karadelik', 'Kara Delik', 9, 'Çeken ve sonunda patlayan girdap']),
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map(s => [s.id, s]));
