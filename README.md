# Arena Yaratıkları

Yatay oynanan 3D arena dövüşü (Three.js). 40 kahraman × 10 derece × 4 element, 4 kişilik kadro, 100 lig.

## Tarayıcıda çalıştırma
    npm install
    npm run dev
Terminalde yazan adresi aç. Aynı Wi-Fi'daki telefondan "Network" adresiyle de açılır.

Kontroller: ok tuşları / WASD, Space veya J (atıl), K veya Enter (yetenek), Esc (duraklat).

## Test
    npm test

## iOS / Android (henüz denenmedi)
`capacitor.config.json` içindeki `appId` değerini kendi paket kimliğinle değiştir.

    npm install @capacitor/core @capacitor/android @capacitor/ios
    npm install -D @capacitor/cli
    npm run build
    npx cap add android
    npx cap add ios
    npx cap sync

iOS derlemesi için macOS ve Xcode, Android için Android Studio gerekir.
Ekran yönünü yataya kilitle: Android'de `AndroidManifest.xml` içinde
`android:screenOrientation="sensorLandscape"`, iOS'ta Xcode'da yalnızca Landscape yönleri.

## Yapı
- `src/core` kurallar: nadirlik, birleştirme, mağaza, merkezler, kayıt
- `src/battle` dövüş simülasyonu, 40 yetenek, saha ödülleri, yapay zekâ
- `src/render` 3D modeller, arena, yetenek animasyonları
- `src/ui` menüler, dövüş arayüzü, kontroller, ses ve titreşim, öğretici maç
