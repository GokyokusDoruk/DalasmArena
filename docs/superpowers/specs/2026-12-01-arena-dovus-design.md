# Arena Dövüş: Tasarım

## Amaç
Yatay tutulan telefonda oynanan, 3D, gerçek zamanlı bir yaratık arena dövüşü (iOS/Android). Referans videodan yalnızca dövüş tarzı alınır; tüm yaratık, isim, yetenek ve görseller özgündür. Test tarayıcıda yapılır.

**Hedef olmayanlar:** online PvP, gerçek para, sunucu/hesap, hazır (dışarıdan) 3D model.
**Başarısızlık sayılır:** dövüşün telefonda kontrol edilemez olması; yeteneklerin birbirinin renk değiştirmiş hali gibi hissettirmesi.

## Yaklaşım (seçilenler)
| Konu | Seçenekler | Karar |
|---|---|---|
| Görsel | Phaser 2D · 3D'den sprite · **Three.js tam 3D** | Three.js; modeller kodla low-poly. Phaser kararının yerine geçti. |
| Paketleme | **Capacitor** | iOS/Android |
| Rakip | **Yapay zekâ** · online · aynı cihaz | Yapay zekâ |
| Nadirlik | sabit nadirlik (2'şer) · **her yaratık 10 nadirlikte** | 20 × 10 = 200 |

## Dövüş
- 3 kişilik takım. Sahada taraf başına 1 dövüşçü; düşen yerine sıradaki girer. Rakibin 3'ü de düşerse kazanılır.
- Kontrol: yön (telefonda yön pedi, tarayıcıda ok tuşları/WASD) + **Atıl** (Space/J) + **Yetenek** (K).
- Çarpışma: yalnızca **atılan** hasar verir. Iskalayan kısa süre sersemler (savunmasız, hareketsiz). İki atılma çarpışırsa ikisi de seker, hasar yok.
- Her yaratığın tek yeteneği ve kendine özgü animasyonu var; bekleme süreli.

## Dövüşçüler
- Dövüşçü örneği = (tür, nadirlik, seviye, XP, can).
- Güç çarpanı (can ve hasar), nadirlik 1→10: 1.0, 1.08, 1.17, 1.26, 1.36, 1.47, 1.59, 1.71, 1.85, 2.0.
- Nadirlik görünümü: aynı model, artan parıltı/hale/zemin halkası ve nadirlik rengi.
- Seviye 1–10, her seviye +%4 güç. XP maçtan kazanılır (sahaya çıkan daha çok).
- **Birleştirme:** aynı tür + aynı nadirlikten 5 adet → bir üst nadirlikte 1 adet. Kozmik birleşmez. Oyuncu butonla yapar; sonuç 5'in en yüksek seviyesini ve XP'sini alır, canı doludur. Takımdaki biri harcanırsa takım yeri sonuca geçer.

## Nadirlik ağırlıkları (1000 üzerinden)
Hurda 300, Sıradan 250, Seyrek 160, Nadir 100, Üstün 75, Destansı 50, Efsanevi 35, Mitik 20, Kadim 8, Kozmik 2. Tür her zaman eşit olasılıkla seçilir.

## Ekonomi
- Altın yalnızca oyun içi. Galibiyet 150, mağlubiyet 50.
- Başlangıç: 3 farklı yaratık (Sıradan), 200 altın.
- **Mağaza:** 3 teklif, temel ağırlıklarla; her maçtan sonra yenilenir. Satın alınan teklif tükenir. Fiyat (nadirlik 1→10): 40, 70, 120, 200, 320, 500, 800, 1300, 2500, 6000.
- **Dövüşçü Merkezi (seviye 0–10):** her maçtan sonra (galibiyet/mağlubiyet) 1 bedava rastgele dövüşçü. Seviye L: Hurda ağırlığından 10·L düşülür ve Seyrek..Kozmik'e ağırlıklarıyla orantılı dağıtılır (Sıradan değişmez). Mağazayı etkilemez.
- **Fizyoterapi Merkezi (seviye 0–10):** her maçtan sonra tüm dövüşçüler azami canın %(50 + 2·L)'si kadar iyileşir (en fazla tam can).
- Merkez yükseltme bedeli: 300 · hedef seviye.
- 0 canlı dövüşçü takıma alınamaz; yaralı olan kalan canıyla girer. Her maç sonu iyileşme olduğundan takılma olmaz.

## Rakip
3 rastgele tür; nadirlik ve seviyesi oyuncu takımının ortalamasına yakın (±1). Yapay zekâ: mesafe ayarlar, yeteneği menzildeyken kullanır, fırsatta atılır, atılmadan/mermiden kaçmaya çalışır; tepki gecikmesi vardır.

## Ekranlar
Ana menü → Takım · Koleksiyon (birleştirme) · Mağaza · Merkezler · Dövüş → Sonuç (altın, XP, bedava dövüşçü, iyileşme). Kayıt cihazda (localStorage).

## Yapım sırası
1. Kurallar + 3 yaratıkla oynanabilir dövüş.
2. Takım, koleksiyon/birleştirme, mağaza, iki merkez.
3. Kalan 17 yaratık, yetenek ve animasyonlar.

## Yapımcıya bırakılan
Yaratık adları/şekilleri, yetenek tasarımları, arena görseli, ses (ilk sürümde zorunlu değil), denge sayıları.

## Sürüm 2 (2026-12-01): elementler ve ligler
Bu bölüm yukarıdakilerle çeliştiğinde geçerlidir.

### Dövüşçüler
- 40 tür × 10 nadirlik × 4 element = 1600 kombinasyon. Tür ve element eşit olasılıklı; nadirlik tablosu değişmedi. Tür sınıfı/yıldız yok.
- Görünüm: tüm gövde nadirlik rengini alır (Kozmik renk değiştirir). Adı "Nadir Dikensırt" biçiminde, yanında element simgesi. Kalkan istatistiği yok.
- Güç (nadirlik 1→10): 1.0, 1.12, 1.26, 1.43, 1.62, 1.84, 2.1, 2.4, 2.77, 3.2.
- Fiyat: 40, 80, 160, 300, 550, 1000, 1800, 3500, 7500, 18000.
- Birleştirme: aynı tür + element + nadirlikten 3 adet → aynı tür ve element, bir üst nadirlik.
- Yeni 20 türün yetenekleri mevcut 20'den ve birbirinden farklıdır.

### Elementler
- Takımda aynı elementten en az 2 dövüşçü varsa bonus tüm takıma işler: Ateş +%20 hasar, Su %20 hasar azaltma, Toprak +%20 can, Hava +20 puan kritik şansı. Rakip de aynı kurala uyar.
- Arena (11. ligden itibaren, her maç rastgele element): arenanın elementi can, hasar (yetenek dahil) ve hızda +%10; zincirde onun zayıflattığı element -%10; diğer ikisi etkilenmez. Zincir: Ateş→Su→Toprak→Hava→Ateş. Sıradaki arena menüde önceden görünür.

### Ligler
- 100 lig, her ligde art arda 10 galibiyet. Mağlubiyet/pes etme o ligin sayacını sıfırlar (lig düşmez). Maç sırasında uygulama kapatılırsa sayaç sıfırlanır (yapımcı kararı).
- Rakip gücü ligden belirlenir (oyuncu takımından değil): ortalama derece 0 → ~5,4, seviye 1 → 10; yapay zekâ tepki süresi ve saldırganlığı artar.

### Saha ödülleri
- 10 saniyede bir, iki dövüşçüden de uzak rastgele bir noktada tek ödül: can (azami canın %15'i), güç (8 sn +%20 hasar) veya altın (20). İlk dokunan alır. Yenisi çıkınca eskisi kaybolur. Rakibin aldığı altın yok olur. Maç kaybedilse de toplanan altın kalır.

### Diğer
- Ses (WebAudio ile üretilir) ve titreşim (Vibration API; Capacitor Haptics varsa o), menüden kapatılabilir.
- İlk açılışta "Oyunda yeniyim" işaretliyse öğretici maç; "Nasıl oynanır"dan tekrar oynanır. Öğretici ödül ve lig etkisi vermez.
- Günlük görevler: cihaz tarihine göre günde 3 görev, altın ödüllü.
- Koleksiyon ödülleri: açılan tür sayısı (5,10,20,30,40) ve ulaşılan nadirlik (Nadir…Kozmik) için bir kerelik altın.
- Eski kayıt (sürüm 1) sıfırlanır.

## Sürüm 3: kahraman nadirliği, 4'lü kadro, yeni merkezler
Bu bölüm yukarıdakilerle çeliştiğinde geçerlidir.

### İki nadirlik
- Derece (dövüşçü örneği): birleştirme ve gelişimle yükselir. Güç 1.0→2.0: 1.0, 1.08, 1.17, 1.26, 1.36, 1.47, 1.59, 1.71, 1.85, 2.0. Fiyat: 40, 70, 120, 200, 320, 500, 800, 1300, 2500, 6000.
- Kahraman nadirliği (türe sabit, her kademede 4 tür): güç çarpanı 1.0→1.6 (1.0, 1.05, 1.1, 1.16, 1.22, 1.28, 1.35, 1.43, 1.51, 1.6), fiyat çarpanı 1→3 (1, 1.15, 1.3, 1.5, 1.7, 1.9, 2.15, 2.4, 2.7, 3).
- Düşme: önce kahraman nadirliği (açık türü olan kademeler arasından ağırlıkla), sonra o kademedeki açık türlerden eşit; derece ayrıca ağırlıkla; element eşit.
- Görünüm: derece sözcüğü derece rengi, tür adı kahraman nadirliği rengi, gövde kahraman nadirliği rengi, zemin halkası ve parıltılar derece rengi, element simgesi sol üstte.

### Kilitler
- Lig 1: Hurda ve Sıradan (8 tür). Lig 2–40 çift ligler: Seyrek→Efsanevi birer tür. 41–48 birer tür (Mitik, Kadim), 49 ve 50'de ikişer Kozmik.
- Kilitli tür mağazada, bedava ödülde, başlangıçta ve rakipte çıkmaz. Albümde yeteneği izlenebilir.

### Takım ve kombo
- 4 kişilik kadro, sahada bire bir; rakip de 4. Aynı elementten 2/3/4 → %10/%15/%20 (Hava: kritik şansına puan olarak). Birden fazla kombo birlikte işler.

### Merkezler (bedel: 300 × hedef seviye)
- Kahraman Altyapısı (10): sayılan her maç sonu 1 bedava dövüşçü; seviye başına 20/1000 puan Hurda'dan üst kademelere (Sıradan sabit), hem kahraman nadirliği hem derece için. Mağazayı etkilemez.
- Pazarlık (10): seviye başına mağaza fiyatı -%5.
- Geliştirme (5): seviye = yuva. Yuvadaki dövüşçü takıma giremez, birleştirmede sayılmaz. Sayılan her maçta (mağlubiyet dahil) derece atlama şansı: %4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5. Çıkarılana kadar kalır; Kozmik'e şans yok.
- Fizyoterapi (10): değişmedi; yuvadakiler de iyileşir.
- 20 saniyeden önce pes edilen maç "sayılmaz": bedava dövüşçü ve gelişim şansı yoktur.

### Koleksiyon ve detay
- Sekmeler: Element, Derece, Kahraman Nadirliği. Aynı tür+element+derece tek kart, xN; 3 ve üstü yanıp söner.
- Her karta dokunmak detay penceresini açar: dövüş motoruyla dönen 3D yetenek önizlemesi, tekrar izle, bilgiler ve bağlama göre eylem düğmeleri.
- Eski kayıt sıfırlanır.

## Sürüm 4: denge ve görünüm
- Erken pes (20 sn altı) yalnızca lig serisini sıfırlar: altın (sahadan toplanan dahil), can yenileme, XP, bedava dövüşçü, gelişim, görev ilerlemesi, mağaza ve arena yenilemesi yok; canlar maç öncesindeki gibi kalır (yapımcı kararı: kilitlenmeyi önler).
- Rakibin canı ve hasarı her ligde x1,10 (öğretici hariç).
- Temel nadirlik oranlarına +%5: 50/1000 puan Hurda'dan Seyrek ve üstüne orantılı (Sıradan değişmez); mağaza ve bedava dövüşçü, hem derece hem kahraman nadirliği. Altyapı bonusu bunun üstüne eklenir.
- Karakterler yumuşak gölgeli, yuvarlatılmış geometriyle çizilir; kristaller keskin kalır.
