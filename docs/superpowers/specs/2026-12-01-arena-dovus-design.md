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
