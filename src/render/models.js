// Kodla kurulan, yumuşak hatlı yaratık modelleri. Hepsi +x yönüne bakar, ayakları y=0'dadır.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SPECIES_BY_ID, RARITIES } from '../core/data.js';
import { buildSet2 } from './models2.js';

const mats = new Map();
export function mat(color, { glow = 0, alpha = 1 } = {}) {
  const key = `${color}|${glow}|${alpha}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({
      color, flatShading: false, roughness: 0.62, metalness: 0.05,
      emissive: color, emissiveIntensity: glow, transparent: alpha < 1, opacity: alpha,
    }));
  }
  return mats.get(key);
}

/** Yumuşak hatlı taş: hafif engebeli, köşesiz küre. */
function pebble() {
  const geometry = new THREE.IcosahedronGeometry(0.5, 4);
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  const smooth = mergeVertices(geometry);
  const p = smooth.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const bump = 1 + 0.07 * Math.sin(v.x * 11 + 1) * Math.sin(v.y * 13 + 2) * Math.sin(v.z * 9 + 3);
    p.setXYZ(i, v.x * bump, v.y * bump, v.z * bump);
  }
  smooth.computeVertexNormals();
  return smooth;
}

const GEO = {
  box: new RoundedBoxGeometry(1, 1, 1, 4, 0.2),
  ball: new THREE.SphereGeometry(0.5, 24, 18),
  rock: pebble(),
  cone: new THREE.ConeGeometry(0.5, 1, 20),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
  torus: new THREE.TorusGeometry(0.5, 0.12, 14, 40),
  // Kristaller bilerek keskin yüzlü kalır.
  crystal: new THREE.OctahedronGeometry(0.5, 0),
};

/** parts: [geometri, malzeme, [konum], [ölçek], [dönüş]] */
function add(parent, geo, material, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(GEO[geo], material);
  m.position.set(...pos);
  m.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
  m.rotation.set(...rot);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function pivot(parent, pos) {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
}

function eyes(p, x, y, gap = 0.22, size = 0.2, iris = 0x14101c) {
  for (const s of [-1, 1]) {
    add(p, 'ball', mat(0xffffff, { glow: 0.25 }), [x, y, s * gap], size).userData.keep = true;
    add(p, 'ball', mat(iris), [x + size * 0.38, y, s * gap], size * 0.55).userData.keep = true;
  }
}
function legs(parts, root, color, { x = 0.4, z = 0.38, h = 0.45, w = 0.24, four = true } = {}) {
  const spots = four ? [[x, z], [x, -z], [-x, z], [-x, -z]] : [[0, z], [0, -z]];
  spots.forEach(([lx, lz], i) => {
    const hip = pivot(root, [lx, h, lz]);
    add(hip, 'box', mat(color), [0, -h / 2, 0], [w, h, w]);
    add(hip, 'box', mat(color), [0.08, -h + 0.07, 0], [w * 1.5, 0.14, w * 1.15]);
    hip.userData.phase = i % 3 === 0 ? 0 : Math.PI;
    parts.legs.push(hip);
  });
}
function spikes(p, material, list, scale = [0.22, 0.5, 0.22]) {
  list.forEach(([x, y, z, rx = 0, rz = 0]) => add(p, 'cone', material, [x, y, z], scale, [rx, 0, rz]));
}
function tail(parts, root, pos, build) {
  const t = pivot(root, pos);
  build(t);
  parts.tail.push(t);
}
function wings(parts, root, material, y, span = 1) {
  for (const s of [-1, 1]) {
    const w = pivot(root, [-0.1, y, s * 0.38]);
    add(w, 'cone', material, [-0.1, 0.05, s * span * 0.55], [0.55, span * 1.15, 0.1], [s * Math.PI / 2, 0, 0.25]);
    w.userData.side = s;
    parts.wings.push(w);
  }
}
const orbit = (parts, root, y, speed) => {
  const o = pivot(root, [0, y, 0]);
  o.userData.speed = speed;
  parts.spin.push(o);
  return o;
};

const BUILD = {
  korpence(g, P, a, b) { // alev yelesi olan tilki-aslan
    add(g, 'ball', a, [0, 0.8, 0], [1.4, 0.95, 0.95]);
    add(g, 'ball', a, [0.75, 1.3, 0], 0.85);
    add(g, 'box', b, [1.17, 1.17, 0], [0.3, 0.24, 0.4]);
    eyes(g, 1.07, 1.42);
    spikes(g, mat(0xff7a1a, { glow: 0.6 }), [[0.45, 1.75, 0, 0, 0.5], [0.3, 1.55, 0.35, 0.7, 0.6], [0.3, 1.55, -0.35, -0.7, 0.6], [0.2, 1.15, 0.5, 1.2, 0.6], [0.2, 1.15, -0.5, -1.2, 0.6]]);
    spikes(g, a, [[0.85, 1.8, 0.28], [0.85, 1.8, -0.28]], [0.28, 0.45, 0.18]);
    tail(P, g, [-0.65, 0.95, 0], t => {
      add(t, 'ball', a, [-0.3, 0.1, 0], [0.6, 0.3, 0.3]);
      add(t, 'cone', mat(0xffb320, { glow: 0.9 }), [-0.65, 0.45, 0], [0.42, 0.8, 0.42], [0, 0, 0.5]);
    });
    legs(P, g, a.color.getHex());
  },
  dalgakabuk(g, P, a, b) { // sarmal deniz kabuklu yengeç
    const shell = mat(0xf2d9b8);
    for (let i = 0; i < 5; i++) add(g, 'torus', i % 2 ? shell : mat(0xe07a8a), [-0.25 - i * 0.14, 1.15 + i * 0.2, 0], [1.25 - i * 0.22, 1.25 - i * 0.22, 2.6 - i * 0.35], [Math.PI / 2, 0.35, 0]);
    add(g, 'cone', shell, [-1.0, 2.25, 0], [0.3, 0.55, 0.3], [0, 0, 0.7]);
    add(g, 'ball', a, [0.25, 0.75, 0], [1.2, 0.7, 1.15]);
    for (const s of [-1, 1]) {
      add(g, 'cyl', a, [0.7, 1.25, s * 0.25], [0.12, 0.6, 0.12], [0, 0, -0.25]);
      const arm = pivot(g, [0.6, 0.8, s * 0.65]);
      add(arm, 'ball', a, [0.4, 0, s * 0.25], [0.75, 0.5, 0.45]);
      add(arm, 'cone', b, [0.9, 0.14, s * 0.25], [0.22, 0.6, 0.18], [0, 0, -1.35]);
      add(arm, 'cone', b, [0.9, -0.14, s * 0.25], [0.18, 0.5, 0.16], [0, 0, -1.8]);
      arm.userData.side = s;
      P.claws.push(arm);
    }
    eyes(g, 0.8, 1.6, 0.25, 0.25);
    legs(P, g, a.color.getHex(), { h: 0.45, w: 0.16, x: 0.3, z: 0.62 });
  },
  dikensirt(g, P, a, b) { // dikenli sürüngen
    add(g, 'ball', a, [0, 0.75, 0], [1.7, 0.85, 1.0]);
    add(g, 'box', a, [0.95, 0.95, 0], [0.75, 0.55, 0.65]);
    add(g, 'box', b, [1.05, 0.66, 0], [0.65, 0.14, 0.55]);
    eyes(g, 1.3, 1.15, 0.24, 0.18, 0xa01818);
    for (let i = 0; i < 4; i++) {
      const x = 0.4 - i * 0.38;
      spikes(g, b, [[x, 1.32, 0, 0, 0.35], [x, 1.18, 0.33, 0.6, 0.35], [x, 1.18, -0.33, -0.6, 0.35]], [0.24, 0.62, 0.24]);
    }
    tail(P, g, [-0.8, 0.7, 0], t => add(t, 'cone', a, [-0.5, 0, 0], [0.45, 1.1, 0.45], [0, 0, Math.PI / 2]));
    legs(P, g, a.color.getHex(), { z: 0.45 });
  },
  isikboynuz(g, P, a, b) { // tek boynuzlu ışık geyiği
    add(g, 'ball', a, [0, 1.15, 0], [1.35, 0.75, 0.7]);
    add(g, 'box', a, [0.6, 1.55, 0], [0.3, 0.75, 0.32], [0, 0, -0.45]);
    add(g, 'ball', a, [0.9, 1.95, 0], [0.7, 0.55, 0.52]);
    eyes(g, 1.14, 2.02, 0.2, 0.15, 0x7a2fb0);
    add(g, 'cone', mat(0xffe36b, { glow: 0.9 }), [1.18, 2.5, 0], [0.18, 0.85, 0.18], [0, 0, -0.5]);
    for (let i = 0; i < 4; i++) add(g, 'crystal', mat(b.color.getHex(), { glow: 0.5 }), [0.55 - i * 0.2, 2.15 - i * 0.24, 0], [0.35, 0.45, 0.2]);
    tail(P, g, [-0.65, 1.3, 0], t => add(t, 'cone', b, [-0.3, -0.15, 0], [0.35, 0.9, 0.25], [0, 0, 1.0]));
    legs(P, g, a.color.getHex(), { h: 0.9, w: 0.17, x: 0.42, z: 0.24 });
  },
  kayaomuz(g, P, a, b) { // taş dev
    add(g, 'rock', a, [0, 1.15, 0], [1.35, 1.35, 1.4]);
    add(g, 'rock', b, [0.45, 1.95, 0], 0.7);
    eyes(g, 0.75, 2.0, 0.17, 0.14, 0xff8800);
    for (const s of [-1, 1]) {
      add(g, 'rock', b, [0, 1.75, s * 0.85], 0.8);
      const arm = pivot(g, [0.1, 1.5, s * 0.95]);
      add(arm, 'rock', a, [0.15, -0.4, 0], [0.45, 0.8, 0.45]);
      add(arm, 'rock', b, [0.3, -0.95, 0], 0.62);
      arm.userData.phase = s > 0 ? 0 : Math.PI;
      P.legs.push(arm);
    }
    legs(P, g, a.color.getHex(), { four: false, h: 0.55, w: 0.45, z: 0.38 });
  },
  goktasi(g, P, a, b) { // yörüngesinde taşlar dönen büyücü
    add(g, 'cone', a, [0, 0.85, 0], [1.3, 1.5, 1.3]);
    add(g, 'ball', mat(0x241532), [0.1, 1.75, 0], 0.8);
    eyes(g, 0.45, 1.8, 0.16, 0.16, 0xff7a00);
    add(g, 'cone', a, [-0.05, 2.45, 0], [0.8, 0.9, 0.8], [0, 0, 0.3]);
    add(g, 'torus', b, [0.05, 2.1, 0], [1.0, 1.0, 0.8], [Math.PI / 2, 0, 0]);
    const o = orbit(P, g, 1.35, 2.2);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * Math.PI * 2;
      add(o, 'rock', mat(0xff8a3d, { glow: 0.55 }), [Math.cos(t) * 1.15, Math.sin(t * 2) * 0.2, Math.sin(t) * 1.15], 0.34);
    }
    P.float = true;
  },
  golgekuyruk(g, P, a, b) { // çift kuyruklu gölge kedisi
    add(g, 'ball', a, [0, 0.8, 0], [1.35, 0.65, 0.65]);
    add(g, 'ball', a, [0.75, 1.15, 0], [0.7, 0.65, 0.72]);
    eyes(g, 1.04, 1.2, 0.18, 0.17, 0x6a1cff);
    spikes(g, b, [[0.7, 1.65, 0.26, 0.3, 0], [0.7, 1.65, -0.26, -0.3, 0]], [0.25, 0.65, 0.12]);
    for (const s of [-1, 1]) tail(P, g, [-0.6, 0.95, s * 0.15], t => {
      add(t, 'cyl', a, [-0.35, 0.3, s * 0.18], [0.16, 0.9, 0.16], [s * 0.35, 0, 0.9]);
      add(t, 'crystal', mat(0x8a5cff, { glow: 0.9 }), [-0.75, 0.62, s * 0.36], [0.3, 0.5, 0.3]);
    });
    legs(P, g, a.color.getHex(), { h: 0.55, w: 0.18, z: 0.25 });
  },
  aykanat(g, P, a, b) { // ay işaretli baykuş
    add(g, 'ball', a, [0, 1.25, 0], [1.0, 1.35, 1.0]);
    add(g, 'ball', b, [0.3, 1.1, 0], [0.55, 0.85, 0.7]);
    eyes(g, 0.45, 1.65, 0.23, 0.32, 0x1b2a55);
    add(g, 'cone', mat(0xffb000), [0.62, 1.43, 0], [0.2, 0.35, 0.2], [0, 0, -Math.PI / 2]);
    add(g, 'torus', mat(0xfff2a8, { glow: 0.8 }), [0.1, 2.25, 0], [0.5, 0.5, 0.5], [0, Math.PI / 2, 0]);
    wings(P, g, a, 1.4, 1.25);
    legs(P, g, 0xffb000, { four: false, h: 0.55, w: 0.14, z: 0.24 });
    P.float = true;
  },
  ruhfeneri(g, P, a, b) { // fener hayaleti
    add(g, 'ball', mat(a.color.getHex(), { glow: 0.35, alpha: 0.82 }), [0, 1.45, 0], [1.15, 1.15, 1.15]);
    add(g, 'cone', mat(a.color.getHex(), { glow: 0.35, alpha: 0.7 }), [-0.15, 0.75, 0], [0.8, 0.9, 0.8], [Math.PI, 0, -0.25]);
    eyes(g, 0.52, 1.55, 0.2, 0.22, 0x063b33);
    add(g, 'cyl', mat(0x2b3a40), [0, 2.1, 0], [0.75, 0.14, 0.75]);
    add(g, 'torus', mat(0x2b3a40), [0, 2.3, 0], [0.45, 0.45, 0.45]);
    const o = orbit(P, g, 1.2, -1.8);
    for (const s of [-1, 1]) add(o, 'ball', mat(0xe4fffa, { glow: 1 }), [0, s * 0.15, s * 0.95], 0.27);
    P.float = true;
  },
  celikzirh(g, P, a, b) { // zırhlı şövalye böcek
    add(g, 'box', a, [0, 1.0, 0], [0.95, 0.95, 1.0]);
    add(g, 'box', mat(0xaab6c4), [0.05, 1.75, 0], [0.7, 0.6, 0.7]);
    add(g, 'box', mat(0x11141c), [0.42, 1.78, 0], [0.06, 0.16, 0.5]);
    eyes(g, 0.43, 1.78, 0.13, 0.1, 0xff3020);
    add(g, 'cone', b, [0.05, 2.35, 0], [0.25, 0.75, 0.12], [0, 0, 0.35]);
    for (const s of [-1, 1]) add(g, 'ball', a, [0, 1.4, s * 0.68], [0.65, 0.55, 0.55]);
    add(g, 'cyl', b, [0.55, 0.95, 0.75], [1.1, 0.14, 1.1], [0, 0, Math.PI / 2]);
    add(g, 'crystal', mat(0xffffff, { glow: 0.4 }), [0.66, 0.95, 0.75], [0.2, 0.55, 0.4]);
    legs(P, g, 0x5a6572, { four: false, h: 0.55, w: 0.34, z: 0.3 });
  },
  ciceksirin(g, P, a, b) { // çiçek başlı filiz
    add(g, 'ball', b, [0, 0.85, 0], [0.95, 1.05, 0.95]);
    add(g, 'ball', mat(0xfff0c9), [0.2, 1.55, 0], 0.85);
    eyes(g, 0.58, 1.62, 0.2, 0.2, 0x3b1d40);
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * Math.PI * 2;
      add(g, 'ball', a, [0.05, 1.65 + Math.sin(t) * 0.62, Math.cos(t) * 0.62], [0.2, 0.5, 0.5], [-t, 0, 0]);
    }
    for (const s of [-1, 1]) add(g, 'cone', b, [0, 1.0, s * 0.65], [0.4, 0.75, 0.12], [s * 1.9, 0, 0]);
    legs(P, g, 0x4f9142, { four: false, h: 0.42, w: 0.26, z: 0.24 });
  },
  barutgaga(g, P, a, b) { // bomba gövdeli kuş
    add(g, 'ball', a, [0, 1.05, 0], 1.35);
    eyes(g, 0.57, 1.3, 0.22, 0.25);
    add(g, 'cone', b, [0.82, 1.0, 0], [0.36, 0.55, 0.36], [0, 0, -Math.PI / 2]);
    add(g, 'cyl', mat(0x777d8c), [0, 1.75, 0], [0.45, 0.22, 0.45]);
    add(g, 'cyl', mat(0xc8a86a), [-0.1, 2.02, 0], [0.09, 0.45, 0.09], [0, 0, 0.5]);
    const o = orbit(P, g, 2.25, 9);
    add(o, 'crystal', mat(0xffd23f, { glow: 1 }), [0.22, 0, 0], 0.28);
    o.position.x = -0.22;
    wings(P, g, mat(0x4b5160), 1.15, 0.65);
    legs(P, g, 0xffb000, { four: false, h: 0.45, w: 0.15, z: 0.28 });
  },
  batakgoz(g, P, a, b) { // dev gözlü bataklık kurbağası
    add(g, 'ball', a, [0, 0.75, 0], [1.6, 1.0, 1.5]);
    add(g, 'box', mat(0x32240f), [0.72, 0.62, 0], [0.12, 0.1, 0.85]);
    for (const s of [-1, 1]) add(g, 'ball', a, [0.35, 1.3, s * 0.42], 0.55);
    eyes(g, 0.56, 1.38, 0.42, 0.34);
    for (const [x, y, z, r] of [[-0.35, 1.2, 0.3, 0.38], [-0.6, 1.0, -0.35, 0.3], [-0.05, 1.28, -0.15, 0.25]]) add(g, 'ball', mat(b.color.getHex(), { glow: 0.35 }), [x, y, z], r);
    legs(P, g, a.color.getHex(), { h: 0.35, w: 0.35, z: 0.62 });
  },
  buzdisi(g, P, a, b) { // buz dişli mamut-ayı
    add(g, 'ball', a, [-0.05, 1.05, 0], [1.55, 1.15, 1.2]);
    add(g, 'box', a, [0.8, 1.2, 0], [0.7, 0.7, 0.8]);
    eyes(g, 1.15, 1.4, 0.24, 0.17, 0x123a72);
    for (const s of [-1, 1]) {
      add(g, 'cone', mat(0xf4fdff, { glow: 0.3 }), [1.35, 0.9, s * 0.28], [0.18, 0.75, 0.18], [0, 0, -2.35]);
      add(g, 'ball', b, [0.65, 1.62, s * 0.38], 0.3);
    }
    for (const [x, y, z, rz] of [[-0.2, 1.75, 0, 0.1], [-0.6, 1.6, 0.25, 0.6], [-0.55, 1.6, -0.3, 0.7], [0.15, 1.7, -0.28, -0.2]]) {
      add(g, 'crystal', mat(0x8fd8ff, { glow: 0.35, alpha: 0.9 }), [x, y, z], [0.32, 0.85, 0.32], [0, 0, rz]);
    }
    legs(P, g, 0x7fb6d8, { z: 0.42, w: 0.34, h: 0.55 });
  },
  voltatik(g, P, a, b) { // kıvrık boynuzlu fırtına koçu
    const spark = mat(0x8ffcff, { glow: 0.9 });
    add(g, 'ball', a, [-0.1, 1.05, 0], [1.4, 0.95, 0.95]);
    for (const [x, y, z, r] of [[-0.45, 1.45, 0.2, 0.65], [-0.1, 1.55, -0.2, 0.7], [-0.7, 1.15, -0.2, 0.6], [0.25, 1.4, 0.25, 0.55]]) add(g, 'rock', b, [x, y, z], r);
    add(g, 'box', a, [0.8, 1.45, 0], [0.62, 0.62, 0.58], [0, 0, -0.2]);
    add(g, 'box', b, [1.12, 1.28, 0], [0.28, 0.32, 0.4]);
    eyes(g, 1.1, 1.6, 0.19, 0.15, 0x007a8a);
    for (const s of [-1, 1]) add(g, 'torus', spark, [0.65, 1.72, s * 0.44], [0.75, 0.75, 1.3], [s * 0.25, 0, 0]);
    spikes(g, spark, [[-0.3, 2.0, 0, 0, 0.45], [-0.75, 1.75, 0, 0, 0.85]], [0.14, 0.6, 0.14]);
    tail(P, g, [-0.75, 1.1, 0], t => add(t, 'crystal', spark, [-0.28, 0.1, 0], [0.45, 0.3, 0.3]));
    legs(P, g, 0x232a55, { h: 0.7, w: 0.2, z: 0.3, x: 0.4 });
  },
  firtinaci(g, P, a, b) { // bulut ruhu
    for (const [x, y, z, s] of [[0, 1.4, 0, 1.15], [-0.55, 1.25, 0.35, 0.8], [-0.5, 1.3, -0.4, 0.75], [0.1, 1.85, 0.1, 0.7], [0.2, 1.3, 0.55, 0.6], [0.2, 1.3, -0.55, 0.6]]) add(g, 'ball', a, [x, y, z], s);
    eyes(g, 0.58, 1.5, 0.2, 0.21, 0x1c3550);
    const o = orbit(P, g, 0.55, 6);
    for (let i = 0; i < 3; i++) add(o, 'torus', mat(b.color.getHex(), { alpha: 0.75 }), [0.1 * (i - 1), i * 0.24 - 0.2, 0], [0.5 + i * 0.35, 0.5 + i * 0.35, 0.5], [Math.PI / 2, 0, 0]);
    P.float = true;
  },
  yuvarzirh(g, P, a, b) { // halka zırhlı armadillo
    add(g, 'ball', a, [-0.15, 1.0, 0], [1.5, 1.3, 1.2]);
    for (let i = 0; i < 3; i++) add(g, 'torus', b, [-0.55 + i * 0.4, 1.0, 0], [1.2 - Math.abs(i - 1) * 0.18, 1.3 - Math.abs(i - 1) * 0.22, 0.9], [0, Math.PI / 2, 0]);
    add(g, 'box', mat(0xf0c58c), [0.75, 0.85, 0], [0.6, 0.5, 0.55]);
    add(g, 'cone', mat(0xf0c58c), [1.2, 0.78, 0], [0.38, 0.45, 0.38], [0, 0, -Math.PI / 2]);
    eyes(g, 1.04, 1.02, 0.22, 0.15);
    spikes(g, b, [[0.68, 1.3, 0.24, 0.3, -0.2], [0.68, 1.3, -0.24, -0.3, -0.2]], [0.2, 0.5, 0.12]);
    legs(P, g, 0x8a5428, { h: 0.4, w: 0.28, z: 0.42 });
  },
  sarmasik(g, P, a, b) { // sarmaşık kollu etçil bitki
    add(g, 'cyl', a, [0, 0.8, 0], [0.65, 1.0, 0.65]);
    add(g, 'ball', b, [0.1, 1.75, 0], [1.15, 1.05, 1.1]);
    add(g, 'box', mat(0x3d0b16), [0.62, 1.6, 0], [0.14, 0.3, 0.8]);
    for (let i = -2; i <= 2; i++) add(g, 'cone', mat(0xfff6d8), [0.7, 1.73, i * 0.17], [0.1, 0.2, 0.1], [Math.PI, 0, 0]);
    eyes(g, 0.5, 2.08, 0.27, 0.2);
    for (const s of [-1, 1]) {
      const arm = pivot(g, [0.1, 1.15, s * 0.35]);
      for (let i = 0; i < 4; i++) add(arm, 'ball', a, [i * 0.22, -i * 0.05, s * (0.2 + i * 0.22)], 0.34 - i * 0.03);
      add(arm, 'cone', b, [0.85, -0.2, s * 1.05], [0.3, 0.5, 0.15], [0, 0, -1.4]);
      arm.userData.side = s;
      P.wings.push(arm);
    }
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2;
      add(g, 'cone', a, [Math.cos(t) * 0.5, 0.2, Math.sin(t) * 0.5], [0.3, 0.85, 0.3], [Math.sin(t) * 1.45, 0, -Math.cos(t) * 1.45]);
    }
  },
  bicerpence(g, P, a, b) { // tırpan kollu peygamberdevesi
    add(g, 'ball', a, [-0.35, 0.85, 0], [1.2, 0.65, 0.65]);
    add(g, 'box', a, [0.25, 1.35, 0], [0.42, 0.95, 0.45], [0, 0, -0.3]);
    add(g, 'crystal', a, [0.6, 1.95, 0], [0.75, 0.65, 0.9]);
    eyes(g, 0.78, 2.03, 0.28, 0.23, 0xffd000);
    for (const s of [-1, 1]) {
      const arm = pivot(g, [0.4, 1.4, s * 0.42]);
      add(arm, 'box', a, [0.28, 0.05, s * 0.14], [0.65, 0.18, 0.18], [0, 0, 0.4]);
      add(arm, 'cone', mat(b.color.getHex(), { glow: 0.25 }), [0.9, -0.05, s * 0.2], [0.28, 1.25, 0.07], [0, 0, -2.1]);
      arm.userData.side = s;
      P.claws.push(arm);
      add(g, 'cone', a, [0.7, 2.45, s * 0.2], [0.08, 0.65, 0.08], [s * 0.4, 0, -0.35]);
    }
    legs(P, g, 0x7a2231, { h: 0.65, w: 0.13, x: 0.35, z: 0.42 });
  },
  boslukgoz(g, P, a, b) { // tek gözlü boşluk küresi
    add(g, 'rock', a, [0, 1.5, 0], 1.35);
    add(g, 'ball', mat(0xffffff, { glow: 0.35 }), [0.5, 1.5, 0], [0.5, 0.78, 0.78]);
    add(g, 'ball', mat(b.color.getHex(), { glow: 1 }), [0.73, 1.5, 0], [0.2, 0.42, 0.42]);
    add(g, 'ball', mat(0x000000), [0.83, 1.5, 0], [0.08, 0.22, 0.12]);
    const ring = orbit(P, g, 1.5, 1.6);
    add(ring, 'torus', mat(b.color.getHex(), { glow: 0.8 }), [0, 0, 0], [2.0, 2.0, 0.4], [Math.PI / 2 - 0.35, 0, 0]);
    const shards = orbit(P, g, 1.5, -2.6);
    for (let i = 0; i < 4; i++) {
      const t = (i / 4) * Math.PI * 2;
      add(shards, 'crystal', mat(0x6a35c8, { glow: 0.6 }), [Math.cos(t) * 1.15, Math.sin(t * 1.5) * 0.45, Math.sin(t) * 1.15], [0.22, 0.55, 0.22]);
    }
    P.float = true;
  },
};

Object.assign(BUILD, buildSet2({ add, pivot, eyes, legs, spikes, tail, wings, orbit, mat }));

const tints = new Map();
/** Rengi nadirlik rengine çevirir; parçaların açık-koyu farkı korunur. */
function tintColor(source, rarity) {
  const target = new THREE.Color(RARITIES[rarity].color).getHSL({}, THREE.SRGBColorSpace);
  const own = source.getHSL({}, THREE.SRGBColorSpace);
  const lightness = THREE.MathUtils.clamp(target.l * 0.92 + (own.l - 0.52) * 0.62, 0.1, 0.9);
  return new THREE.Color().setHSL(target.h, target.s * 0.88, lightness, THREE.SRGBColorSpace);
}
function tinted(material, rarity) {
  const key = `${material.uuid}|${rarity}`;
  if (!tints.has(key)) {
    const copy = material.clone();
    copy.color = tintColor(material.color, rarity);
    copy.emissive = copy.color.clone();
    tints.set(key, copy);
  }
  return tints.get(key);
}

export function buildModel(speciesId, rarity = 0) {
  const sp = SPECIES_BY_ID[speciesId];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const parts = { legs: [], tail: [], wings: [], claws: [], spin: [], float: false };
  BUILD[speciesId](body, parts, mat(sp.color), mat(sp.color2));
  // Gövdenin tamamı kahramanın kendi nadirlik rengini alır; gözler olduğu gibi kalır.
  // Halka ve parıltılar ise dövüşçünün derecesini (rarity) gösterir.
  const cosmic = [];
  body.traverse(o => {
    if (!o.isMesh || o.userData.keep) return;
    o.material = tinted(o.material, sp.tier);
    if (sp.tier === 9) {
      o.material = o.material.clone();
      cosmic.push({ material: o.material, offset: o.position.y * 0.13 + o.position.x * 0.07, lightness: o.material.color.getHSL({}).l });
    }
  });
  parts.cosmic = cosmic;

  const color = new THREE.Color(RARITIES[rarity].color);
  if (rarity >= 2) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.3 + rarity * 0.025, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 + rarity * 0.06, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    root.add(ring);
    parts.ring = ring;
  }
  if (rarity >= 5) {
    const aura = orbit(parts, root, 1.4, 1.2 + rarity * 0.15);
    const n = rarity - 2;
    const sparkle = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const m = new THREE.Mesh(GEO.crystal, sparkle);
      m.position.set(Math.cos(t) * 1.45, Math.sin(t * 3) * 0.7, Math.sin(t) * 1.45);
      m.scale.setScalar(0.16);
      aura.add(m);
    }
    parts.sparkle = sparkle;
  }
  root.userData = { parts, body, rarity };
  return root;
}

export function animateModel(model, time, { moving = false, dashing = false, rolling = false, stagger = false } = {}) {
  const { parts: P, body, rarity } = model.userData;
  const walk = moving ? Math.sin(time * 14) : 0;
  P.legs.forEach(l => { l.rotation.z = walk * 0.65 * (Math.cos(l.userData.phase) || 1); });
  P.tail.forEach((t, i) => { t.rotation.y = Math.sin(time * (moving ? 9 : 3) + i * 2) * 0.35; });
  P.wings.forEach(w => { w.rotation.x = w.userData.side * Math.sin(time * (moving || P.float ? 9 : 3)) * 0.35; });
  P.claws.forEach(c => { c.rotation.z = Math.sin(time * 4 + c.userData.side) * 0.2 + (dashing ? 0.7 : 0); });
  P.spin.forEach(s => { s.rotation.y = time * s.userData.speed; });
  body.position.y = P.float ? 0.25 + Math.sin(time * 3) * 0.18 : moving ? Math.abs(walk) * 0.14 : Math.sin(time * 2.5) * 0.04;
  if (rolling) {
    body.rotation.z -= 0.55;
    body.position.set(Math.sin(body.rotation.z) * 1, 1 - Math.cos(body.rotation.z) * 1, 0);
  } else {
    body.position.x = 0;
    body.rotation.z = dashing ? -0.38 : 0;
  }
  body.rotation.x = stagger ? Math.sin(time * 28) * 0.18 : 0;
  const hue = (time * 0.25) % 1;
  if (rarity === 9) {
    P.ring?.material.color.setHSL(hue, 1, 0.65);
    P.sparkle?.color.setHSL((hue + 0.3) % 1, 1, 0.7);
  }
  for (const c of P.cosmic) {
    c.material.color.setHSL((hue + c.offset) % 1, 0.85, c.lightness);
    c.material.emissive.copy(c.material.color);
  }
}
