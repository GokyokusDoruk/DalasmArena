// İkinci model seti (20). kit: models.js içindeki kurucu araçlar.
export function buildSet2({ add, pivot, eyes, legs, spikes, tail, wings, orbit, mat }) {
  const glow = (color, g = 0.7, alpha = 1) => mat(color, { glow: g, alpha });
  const ring = (n, fn) => { for (let i = 0; i < n; i++) fn((i / n) * Math.PI * 2, i); };

  return {
    sektirgen(g, P, a, b) { // yaylı bacaklı top
      add(g, 'ball', a, [0, 1.45, 0], 1.15);
      add(g, 'torus', b, [0, 1.45, 0], [1.2, 1.2, 1], [Math.PI / 2, 0, 0]);
      eyes(g, 0.5, 1.65, 0.22, 0.24);
      for (let i = 0; i < 4; i++) add(g, 'torus', mat(0x8a93a5), [0, 0.2 + i * 0.2, 0], [0.55, 0.55, 0.55], [Math.PI / 2, 0, 0]);
      add(g, 'cyl', b, [0, 0.07, 0], [0.9, 0.14, 0.9]);
      spikes(g, b, [[0, 2.2, 0.25, 0.4, 0], [0, 2.2, -0.25, -0.4, 0]], [0.14, 0.55, 0.14]);
      P.float = true;
    },
    aynacan(g, P, a, b) { // ayna parçalarından kuklacı
      add(g, 'crystal', a, [0, 1.3, 0], [0.9, 1.7, 0.9]);
      add(g, 'crystal', b, [0.1, 2.35, 0], [0.7, 0.75, 0.7]);
      eyes(g, 0.42, 2.38, 0.15, 0.15, 0x1a3a6a);
      const o = orbit(P, g, 1.4, 1.7);
      ring(4, t => add(o, 'box', glow(0xd8f2ff, 0.5, 0.8), [Math.cos(t) * 1.15, Math.sin(t * 2) * 0.3, Math.sin(t) * 1.15], [0.08, 0.65, 0.4], [0, -t, 0.3]));
      P.float = true;
    },
    zamankurdu(g, P, a, b) { // sırtında kum saati taşıyan kurt
      add(g, 'ball', a, [0, 0.9, 0], [1.45, 0.75, 0.75]);
      add(g, 'box', a, [0.85, 1.3, 0], [0.55, 0.55, 0.55]);
      add(g, 'box', a, [1.25, 1.18, 0], [0.4, 0.25, 0.32]);
      eyes(g, 1.13, 1.43, 0.17, 0.14, 0xffa000);
      spikes(g, a, [[0.75, 1.72, 0.2], [0.75, 1.72, -0.2]], [0.22, 0.42, 0.16]);
      add(g, 'cone', b, [-0.15, 1.62, 0], [0.62, 0.5, 0.62], [Math.PI, 0, 0]);
      add(g, 'cone', b, [-0.15, 2.1, 0], [0.62, 0.5, 0.62]);
      for (const y of [1.36, 2.36]) add(g, 'cyl', mat(0x5a3b28), [-0.15, y, 0], [0.7, 0.1, 0.7]);
      tail(P, g, [-0.7, 1.0, 0], t => add(t, 'cone', a, [-0.45, 0.15, 0], [0.34, 0.95, 0.34], [0, 0, 1.25]));
      legs(P, g, a.color.getHex(), { h: 0.6, w: 0.19, z: 0.28 });
    },
    takasci(g, P, a, b) { // iki yüzlü hokkabaz
      add(g, 'ball', a, [0, 1.0, 0.3], [0.85, 1.05, 0.62]);
      add(g, 'ball', b, [0, 1.0, -0.3], [0.85, 1.05, 0.62]);
      add(g, 'ball', mat(0xfff1dd), [0.1, 1.9, 0], 0.75);
      eyes(g, 0.43, 1.98, 0.18, 0.17);
      for (const s of [-1, 1]) {
        add(g, 'cone', s > 0 ? a : b, [-0.05, 2.45, s * 0.35], [0.32, 0.8, 0.32], [s * 0.75, 0, 0]);
        add(g, 'ball', glow(0xffe36b), [-0.05, 2.72, s * 0.68], 0.2);
      }
      const o = orbit(P, g, 1.35, 4);
      ring(3, (t, i) => add(o, 'ball', i % 2 ? a : b, [Math.cos(t) * 1.05, Math.sin(t) * 0.35, Math.sin(t) * 1.05], 0.26));
      legs(P, g, 0x2a2438, { four: false, h: 0.55, w: 0.18, z: 0.25 });
    },
    kiskactas(g, P, a, b) { // iki dev taş kıskaçlı yengeç-golem
      add(g, 'rock', a, [-0.2, 1.0, 0], [1.4, 1.0, 1.3]);
      add(g, 'box', a, [0.35, 1.45, 0], [0.55, 0.4, 0.7]);
      eyes(g, 0.65, 1.55, 0.18, 0.15, 0xff5500);
      for (const s of [-1, 1]) {
        const arm = pivot(g, [0.35, 0.95, s * 0.85]);
        add(arm, 'box', a, [0.45, 0.1, s * 0.15], [0.5, 0.28, 0.28]);
        add(arm, 'box', mat(b.color.getHex()), [0.95, 0.38, s * 0.22], [0.75, 0.28, 0.55], [0, 0, 0.22]);
        add(arm, 'box', mat(b.color.getHex()), [0.95, -0.12, s * 0.22], [0.75, 0.28, 0.55], [0, 0, -0.22]);
        arm.userData.side = s;
        P.claws.push(arm);
      }
      spikes(g, b, [[-0.4, 1.65, 0.2, 0.2, 0.5], [-0.7, 1.45, -0.25, -0.2, 0.9]], [0.35, 0.55, 0.35]);
      legs(P, g, a.color.getHex(), { h: 0.5, w: 0.26, x: 0.45, z: 0.62 });
    },
    goksicrar(g, P, a, b) { // uzun arka bacaklı çekirge
      add(g, 'ball', a, [-0.15, 1.05, 0], [1.45, 0.6, 0.65]);
      add(g, 'ball', a, [0.7, 1.35, 0], [0.65, 0.7, 0.62]);
      eyes(g, 0.97, 1.48, 0.23, 0.25, 0x3a2a00);
      add(g, 'cone', b, [-0.75, 1.3, 0], [0.4, 1.0, 0.4], [0, 0, 1.2]);
      for (const s of [-1, 1]) {
        add(g, 'box', b, [-0.45, 1.2, s * 0.55], [0.16, 1.15, 0.16], [0, 0, 0.75]);
        add(g, 'box', a, [-0.7, 0.75, s * 0.62], [0.14, 1.55, 0.14], [0, 0, -0.5]);
        add(g, 'box', a, [-0.28, 0.08, s * 0.62], [0.45, 0.14, 0.22]);
        add(g, 'cyl', b, [0.95, 2.0, s * 0.18], [0.05, 0.75, 0.05], [s * 0.35, 0, -0.45]);
      }
      wings(P, g, glow(0xffffff, 0.2, 0.55), 1.35, 0.7);
      legs(P, g, a.color.getHex(), { four: false, h: 0.7, w: 0.12, z: 0.35 });
    },
    sulukdis(g, P, a, b) { // halka halka dişli sülük
      for (let i = 0; i < 4; i++) add(g, 'ball', a, [-0.75 + i * 0.38, 0.5 + i * i * 0.1, 0], 0.7 + i * 0.12);
      add(g, 'torus', b, [0.82, 1.4, 0], [0.75, 0.75, 1.4], [0, Math.PI / 2, 0]);
      add(g, 'ball', mat(0x1d0610), [0.7, 1.4, 0], 0.6);
      ring(8, t => add(g, 'cone', mat(0xfff6d8), [0.95, 1.4 + Math.sin(t) * 0.26, Math.cos(t) * 0.26], [0.1, 0.26, 0.1], [t + Math.PI / 2, 0, 0]));
      eyes(g, 0.65, 1.98, 0.24, 0.2, 0x8a0030);
      tail(P, g, [-1.0, 0.45, 0], t => add(t, 'cone', a, [-0.3, 0, 0], [0.35, 0.7, 0.35], [0, 0, Math.PI / 2]));
    },
    kuleci(g, P, a, b) { // aletli usta kunduz
      add(g, 'ball', a, [0, 1.0, 0], [1.1, 1.15, 1.05]);
      add(g, 'ball', mat(0xc89a6a), [0.25, 1.75, 0], 0.8);
      eyes(g, 0.62, 1.85, 0.2, 0.17);
      add(g, 'box', mat(0xffffff), [0.66, 1.52, 0], [0.08, 0.26, 0.24]);
      add(g, 'cyl', b, [0.2, 2.2, 0], [0.9, 0.22, 0.9]);
      add(g, 'ball', a, [0.2, 2.3, 0], [0.7, 0.4, 0.7]);
      add(g, 'box', b, [-0.65, 1.3, 0], [0.4, 0.85, 0.75]);
      add(g, 'cyl', mat(0x777d8c), [-0.65, 1.95, 0], [0.18, 0.6, 0.18]);
      const hammer = pivot(g, [0.3, 1.05, 0.65]);
      add(hammer, 'cyl', mat(0x8d5a3b), [0.35, 0.15, 0.1], [0.1, 0.85, 0.1], [0, 0, -1.0]);
      add(hammer, 'box', b, [0.72, 0.38, 0.1], [0.3, 0.55, 0.32], [0, 0, -1.0]);
      hammer.userData.side = 1;
      P.claws.push(hammer);
      tail(P, g, [-0.55, 0.55, 0], t => add(t, 'box', mat(0x5a3b28), [-0.5, 0, 0], [0.85, 0.14, 0.55]));
      legs(P, g, 0x5a3b28, { four: false, h: 0.45, w: 0.28, z: 0.32 });
    },
    devfidan(g, P, a, b) { // yürüyen genç ağaç
      add(g, 'cyl', b, [0, 1.1, 0], [0.8, 1.2, 0.8]);
      eyes(g, 0.4, 1.35, 0.19, 0.19, 0x1f3d0a);
      add(g, 'box', mat(0x3a2212), [0.42, 1.0, 0], [0.06, 0.1, 0.4]);
      for (const [x, y, z, s] of [[0, 2.15, 0, 1.15], [-0.35, 1.95, 0.45, 0.7], [-0.3, 1.95, -0.45, 0.7], [0.1, 2.65, 0.15, 0.65]]) add(g, 'rock', a, [x, y, z], s);
      add(g, 'ball', glow(0xff5a5a, 0.35), [0.5, 2.3, 0.3], 0.2);
      for (const s of [-1, 1]) {
        const arm = pivot(g, [0, 1.25, s * 0.45]);
        add(arm, 'cyl', b, [0.15, -0.1, s * 0.3], [0.2, 0.8, 0.2], [s * -1.0, 0, 0]);
        add(arm, 'rock', a, [0.25, -0.35, s * 0.65], 0.45);
        arm.userData.phase = s > 0 ? 0 : Math.PI;
        P.legs.push(arm);
      }
      legs(P, g, b.color.getHex(), { four: false, h: 0.55, w: 0.32, z: 0.25 });
    },
    muhurcu(g, P, a, b) { // maskeli mühür ustası
      add(g, 'cone', a, [0, 0.95, 0], [1.15, 1.7, 1.15]);
      add(g, 'cyl', mat(0xf2e8d5), [0.2, 2.05, 0], [0.85, 0.22, 0.75], [0, 0, Math.PI / 2]);
      eyes(g, 0.34, 2.15, 0.18, 0.14, 0xb00030);
      add(g, 'box', glow(b.color.getHex()), [0.34, 1.9, 0], [0.04, 0.3, 0.08]);
      for (const s of [-1, 1]) spikes(g, a, [[0, 2.6, s * 0.3, s * 0.5, 0]], [0.25, 0.75, 0.25]);
      const o = orbit(P, g, 1.35, -1.5);
      ring(5, t => add(o, 'box', glow(b.color.getHex(), 0.8), [Math.cos(t) * 1.15, Math.sin(t * 2) * 0.25, Math.sin(t) * 1.15], [0.06, 0.55, 0.32], [0, -t, 0]));
      P.float = true;
    },
    gurleyen(g, P, a, b) { // yeleli, koca ağızlı gorilimsi
      add(g, 'ball', a, [-0.1, 1.15, 0], [1.2, 1.25, 1.25]);
      add(g, 'ball', a, [0.4, 1.95, 0], 0.85);
      add(g, 'box', mat(0x3a0a0a), [0.82, 1.75, 0], [0.12, 0.34, 0.52]);
      for (const s of [-1, 1]) add(g, 'cone', mat(0xfff6d8), [0.88, 1.88, s * 0.18], [0.1, 0.22, 0.1], [Math.PI, 0, 0]);
      eyes(g, 0.75, 2.15, 0.18, 0.14, 0x4a1000);
      add(g, 'torus', b, [0.22, 1.9, 0], [1.15, 1.15, 2], [0, Math.PI / 2, 0]);
      for (const s of [-1, 1]) {
        const arm = pivot(g, [0.1, 1.5, s * 0.7]);
        add(arm, 'box', a, [0.15, -0.5, s * 0.12], [0.34, 1.0, 0.34]);
        add(arm, 'ball', b, [0.22, -1.1, s * 0.14], 0.5);
        arm.userData.phase = s > 0 ? 0 : Math.PI;
        P.legs.push(arm);
      }
      legs(P, g, a.color.getHex(), { four: false, h: 0.5, w: 0.34, z: 0.35 });
    },
    kopukbas(g, P, a, b) { // baloncuk başlı balık
      add(g, 'ball', a, [0, 1.35, 0], [1.35, 0.95, 0.75]);
      add(g, 'ball', b, [0.15, 1.15, 0], [0.95, 0.55, 0.68]);
      eyes(g, 0.5, 1.6, 0.28, 0.28, 0x08305a);
      add(g, 'torus', b, [0.68, 1.22, 0], [0.28, 0.28, 0.9], [0, Math.PI / 2, 0]);
      add(g, 'ball', glow(0xdff8ff, 0.35, 0.45), [0.1, 2.25, 0], 0.7);
      spikes(g, a, [[-0.3, 1.9, 0, 0, 0.7]], [0.45, 0.55, 0.1]);
      tail(P, g, [-0.65, 1.35, 0], t => { for (const s of [-1, 1]) add(t, 'cone', a, [-0.35, s * 0.25, 0], [0.4, 0.7, 0.1], [0, 0, Math.PI / 2 - s * 0.6]); });
      wings(P, g, b, 1.2, 0.55);
      const o = orbit(P, g, 0.9, 1.3);
      ring(5, t => add(o, 'ball', glow(0xdff8ff, 0.4, 0.55), [Math.cos(t) * 1.1, Math.sin(t * 3) * 0.5, Math.sin(t) * 1.1], 0.2));
      P.float = true;
    },
    piriltili(g, P, a, b) { // yıldız gövdeli peri
      add(g, 'ball', a, [0, 1.55, 0], 0.95);
      eyes(g, 0.42, 1.65, 0.19, 0.2, 0x2a1a7a);
      ring(5, t => add(g, 'cone', glow(a.color.getHex(), 0.5), [-0.12, 1.55 + Math.cos(t) * 0.75, Math.sin(t) * 0.75], [0.35, 0.85, 0.18], [t, 0, 0]));
      wings(P, g, glow(b.color.getHex(), 0.5, 0.65), 1.75, 1.0);
      const o = orbit(P, g, 1.5, 2.6);
      ring(6, t => add(o, 'crystal', glow(0xffffff, 1), [Math.cos(t) * 1.25, Math.sin(t * 2) * 0.55, Math.sin(t) * 1.25], 0.15));
      P.float = true;
    },
    kumyutan(g, P, a, b) { // kumdan çıkan dev ağız
      add(g, 'cone', a, [0, 0.35, 0], [2.2, 0.7, 2.2]);
      add(g, 'cyl', a, [0, 0.95, 0], [1.05, 0.9, 1.05]);
      add(g, 'torus', b, [0.1, 1.55, 0], [1.05, 1.05, 1.8], [Math.PI / 2, -0.35, 0]);
      add(g, 'ball', mat(0x2a1608), [0.08, 1.45, 0], [0.8, 0.3, 0.8]);
      ring(9, t => add(g, 'cone', mat(0xfff0c9), [0.1 + Math.cos(t) * 0.42, 1.66, Math.sin(t) * 0.42], [0.12, 0.34, 0.12]));
      for (const s of [-1, 1]) add(g, 'cyl', a, [0.35, 1.9, s * 0.45], [0.14, 0.65, 0.14], [s * 0.2, 0, -0.35]);
      eyes(g, 0.52, 2.22, 0.5, 0.26, 0x3a2000);
      for (const [x, z] of [[-0.8, 0.5], [-0.6, -0.8], [0.75, 0.75]]) add(g, 'rock', b, [x, 0.3, z], 0.35);
    },
    saatbocegi(g, P, a, b) { // sırtı kadranlı bok böceği
      add(g, 'ball', a, [-0.2, 0.95, 0], [1.45, 0.85, 1.25]);
      add(g, 'cyl', mat(0xfff4d6), [-0.2, 1.38, 0], [0.95, 0.12, 0.95]);
      ring(12, t => add(g, 'box', mat(0x3a2a18), [-0.2 + Math.cos(t) * 0.38, 1.46, Math.sin(t) * 0.38], [0.08, 0.04, 0.08]));
      const hand = orbit(P, g, 1.49, 2.5);
      hand.position.x = -0.2;
      add(hand, 'box', mat(0x1a1208), [0.18, 0, 0], [0.4, 0.05, 0.08]);
      add(g, 'ball', a, [0.75, 0.95, 0], 0.65);
      eyes(g, 1.02, 1.1, 0.2, 0.19, 0x004a3a);
      add(g, 'torus', b, [0.95, 1.55, 0], [0.5, 0.5, 0.8], [0, Math.PI / 2, 0]);
      legs(P, g, 0x5a3b28, { h: 0.5, w: 0.14, x: 0.35, z: 0.62 });
    },
    carkgoz(g, P, a, b) { // dişli çark üstünde tek mercek
      const gear = orbit(P, g, 0.45, 3);
      add(gear, 'cyl', a, [0, 0, 0], [1.5, 0.28, 1.5]);
      ring(10, t => add(gear, 'box', a, [Math.cos(t) * 0.82, 0, Math.sin(t) * 0.82], [0.28, 0.26, 0.28], [0, -t, 0]));
      add(g, 'cyl', mat(0x8a93a5), [0, 0.95, 0], [0.3, 0.8, 0.3]);
      add(g, 'box', a, [0, 1.75, 0], [0.95, 0.9, 0.95]);
      add(g, 'cyl', mat(0xcfd8e3), [0.55, 1.75, 0], [0.65, 0.2, 0.65], [0, 0, Math.PI / 2]);
      add(g, 'ball', glow(b.color.getHex(), 1), [0.66, 1.75, 0], [0.18, 0.4, 0.4]);
      for (const s of [-1, 1]) add(g, 'cyl', b, [0, 2.4, s * 0.25], [0.07, 0.5, 0.07], [s * 0.4, 0, 0]);
      add(g, 'torus', glow(b.color.getHex(), 0.8), [0, 1.75, 0], [1.5, 1.5, 0.35], [Math.PI / 2, 0, 0]);
    },
    kazici(g, P, a, b) { // matkap burunlu köstebek
      add(g, 'ball', a, [-0.1, 0.85, 0], [1.4, 1.05, 1.1]);
      add(g, 'ball', b, [0.55, 0.9, 0], [0.6, 0.6, 0.7]);
      add(g, 'cone', mat(0xcfd8e3), [1.2, 0.85, 0], [0.55, 0.95, 0.55], [0, 0, -Math.PI / 2]);
      for (let i = 0; i < 3; i++) add(g, 'torus', mat(0x6a7385), [0.95 + i * 0.22, 0.85, 0], [0.5 - i * 0.13, 0.5 - i * 0.13, 0.5], [0, Math.PI / 2, 0]);
      eyes(g, 0.75, 1.32, 0.24, 0.12);
      for (const s of [-1, 1]) {
        const claw = pivot(g, [0.35, 0.65, s * 0.65]);
        add(claw, 'box', b, [0.3, -0.05, s * 0.1], [0.45, 0.22, 0.38]);
        for (let i = -1; i <= 1; i++) add(claw, 'cone', mat(0xfff6d8), [0.65, -0.1, s * 0.1 + i * 0.12], [0.1, 0.35, 0.1], [0, 0, -1.9]);
        claw.userData.side = s;
        P.claws.push(claw);
      }
      add(g, 'cyl', mat(0xffc400), [0.05, 1.45, 0], [0.75, 0.25, 0.75]);
      add(g, 'ball', glow(0xfff2a8, 1), [0.42, 1.5, 0], 0.2);
      legs(P, g, a.color.getHex(), { h: 0.35, w: 0.3, z: 0.4 });
    },
    miknatisbas(g, P, a, b) { // at nalı mıknatıs başlı robot
      add(g, 'box', b, [0, 1.0, 0], [0.85, 0.9, 0.95]);
      add(g, 'box', mat(0x2b3240), [0.1, 1.65, 0], [0.55, 0.45, 0.6]);
      eyes(g, 0.38, 1.7, 0.15, 0.17, 0x00334a);
      add(g, 'box', a, [0, 2.0, 0], [0.45, 0.32, 1.5]);
      for (const s of [-1, 1]) {
        add(g, 'box', a, [0, 2.45, s * 0.6], [0.45, 0.65, 0.32]);
        add(g, 'box', mat(0xeef2f8), [0, 2.9, s * 0.6], [0.46, 0.28, 0.33]);
        add(g, 'ball', a, [0, 1.3, s * 0.62], 0.45);
        add(g, 'box', b, [0.2, 0.9, s * 0.68], [0.28, 0.65, 0.24], [0, 0, 0.45]);
      }
      const o = orbit(P, g, 2.9, 5);
      ring(3, t => add(o, 'crystal', glow(0x7fd8ff, 1), [Math.cos(t) * 0.5, 0, Math.sin(t) * 0.5], 0.14));
      legs(P, g, 0x2b3240, { four: false, h: 0.55, w: 0.3, z: 0.28 });
    },
    kristalsirt(g, P, a, b) { // sırtı kristal ormanı kertenkele
      add(g, 'ball', a, [0, 0.7, 0], [1.75, 0.65, 0.95]);
      add(g, 'crystal', a, [1.0, 0.95, 0], [0.95, 0.6, 0.7]);
      eyes(g, 1.2, 1.15, 0.22, 0.17, 0x2a0a4a);
      for (const [x, z, h, rz] of [[0.25, 0, 1.25, -0.15], [-0.15, 0.3, 0.95, 0.2], [-0.15, -0.3, 1.05, 0.25], [-0.55, 0, 0.9, 0.55], [0.15, -0.15, 0.7, -0.45]]) {
        add(g, 'crystal', glow(b.color.getHex(), 0.45, 0.92), [x, 0.95 + h * 0.38, z], [0.32, h, 0.32], [z * 0.8, 0, rz]);
      }
      tail(P, g, [-0.8, 0.65, 0], t => {
        add(t, 'cone', a, [-0.45, 0, 0], [0.4, 1.0, 0.4], [0, 0, Math.PI / 2]);
        add(t, 'crystal', glow(b.color.getHex(), 0.6), [-1.0, 0.05, 0], [0.3, 0.55, 0.3]);
      });
      legs(P, g, a.color.getHex(), { h: 0.38, w: 0.24, x: 0.55, z: 0.52 });
    },
    keskintuy(g, P, a, b) { // bıçak kanatlı cellat kuş
      add(g, 'ball', a, [-0.1, 1.2, 0], [1.2, 0.8, 0.72]);
      add(g, 'ball', a, [0.6, 1.75, 0], [0.65, 0.6, 0.58]);
      add(g, 'cone', b, [1.1, 1.65, 0], [0.28, 0.75, 0.28], [0, 0, -1.85]);
      eyes(g, 0.85, 1.88, 0.18, 0.15, 0xd00000);
      for (let i = 0; i < 3; i++) add(g, 'cone', b, [0.35 - i * 0.18, 2.22 - i * 0.05, 0], [0.12, 0.7 - i * 0.1, 0.05], [0, 0, 0.7 + i * 0.3]);
      wings(P, g, a, 1.35, 1.35);
      for (const s of [-1, 1]) add(g, 'cone', mat(0xdfe6ee, { glow: 0.2 }), [-0.45, 1.2, s * 0.95], [0.14, 1.2, 0.05], [s * 0.35, 0, 1.75]);
      tail(P, g, [-0.65, 1.15, 0], t => { for (const s of [-1, 0, 1]) add(t, 'cone', a, [-0.45, 0, s * 0.18], [0.2, 0.95, 0.08], [s * 0.25, 0, 1.55]); });
      legs(P, g, 0xffab00, { four: false, h: 0.75, w: 0.12, z: 0.22 });
    },
  };
}
