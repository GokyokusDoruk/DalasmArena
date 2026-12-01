import * as THREE from 'three';
import { buildModel, animateModel, mat } from './models.js';
import { Fx } from './fx.js';
import { ARENA } from '../battle/sim.js';
import { ELEMENT_BY_ID } from '../core/data.js';
import { ArenaTheme } from './theme.js';

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = 1040; c.height = 560;
  const g = c.getContext('2d');
  g.fillStyle = '#2f4a4f';
  g.fillRect(0, 0, c.width, c.height);
  for (let x = 0; x < 13; x++) {
    for (let y = 0; y < 7; y++) {
      g.fillStyle = `hsl(${178 + ((x * 7 + y * 13) % 12)}, 22%, ${27 + ((x * 5 + y * 11) % 7)}%)`;
      g.fillRect(x * 80 + 2, y * 80 + 2, 76, 76);
    }
  }
  g.strokeStyle = 'rgba(255, 214, 140, 0.55)';
  g.lineWidth = 6;
  g.strokeRect(14, 14, 1012, 532);
  for (const r of [110, 60]) { g.beginPath(); g.arc(520, 280, r, 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.moveTo(520, 14); g.lineTo(520, 170); g.moveTo(520, 390); g.lineTo(520, 546); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function lights(scene) {
  scene.add(new THREE.HemisphereLight(0xdff2ff, 0x4a3a50, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
  sun.position.set(-8, 18, 9);
  scene.add(sun);
  return sun;
}

function arena(scene) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA.w * 2, ARENA.h * 2), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  scene.userData.floor = floor;
  const base = new THREE.Mesh(new THREE.BoxGeometry(ARENA.w * 2 + 1.6, 1.6, ARENA.h * 2 + 1.6), mat(0x1d2c36));
  base.position.y = -0.82;
  scene.add(base);
  const pillarGeo = new THREE.CylinderGeometry(0.42, 0.55, 1, 6);
  const gemGeo = new THREE.OctahedronGeometry(0.34);
  const gems = [];
  for (const x of [-1, -0.5, 0, 0.5, 1]) {
    for (const z of [-1, 1]) {
      const h = z < 0 ? 2.2 : 0.55;
      const p = new THREE.Mesh(pillarGeo, mat(0x53606e));
      p.scale.y = h;
      p.position.set(x * (ARENA.w + 0.8), h / 2, z * (ARENA.h + 0.8));
      scene.add(p);
      const gem = new THREE.Mesh(gemGeo, mat(x === 0 ? 0xffd68c : x < 0 ? 0x5ae0ff : 0xff6a7d, { glow: 0.85 }));
      gem.position.set(p.position.x, h + 0.45, p.position.z);
      scene.add(gem);
      gems.push(gem);
    }
  }
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const rock = new THREE.Mesh(rockGeo, mat(i % 3 ? 0x24343f : 0x2f4250));
    rock.position.set(Math.cos(a) * (19 + (i % 5)), -1.2 + (i % 4) * 0.35, Math.sin(a) * (13 + (i % 3)));
    rock.scale.setScalar(0.9 + (i % 6) * 0.35);
    rock.rotation.set(i, i * 2, 0);
    scene.add(rock);
  }
  return gems;
}

export class BattleView {
  constructor(container, { zoom = 1 } = {}) {
    this.container = container;
    this.zoom = zoom;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x131c28);
    this.scene.fog = new THREE.Fog(0x131c28, 40, 75);
    this.camera = new THREE.PerspectiveCamera(38, 2, 0.1, 200);
    const sun = lights(this.scene);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14 });
    this.gems = arena(this.scene);
    this.fx = new Fx(this.scene);
    this.theme = new ArenaTheme(this.scene, floorTexture);
    this.actors = [null, null];
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // Arena her yatay oranda tamamen görünsün.
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.distance = this.zoom * Math.max((ARENA.w + 1.6) / (half * this.camera.aspect), (ARENA.h + 1.8) / half * 0.86);
    this.camera.updateProjectionMatrix();
  }

  setActor(side, unit) {
    const old = this.actors[side];
    if (old?.uid === unit.uid) return old;
    if (old) this.scene.remove(old.model);
    const model = buildModel(unit.species, unit.rarity);
    model.scale.setScalar(1.3);
    const marker = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.45, 4), new THREE.MeshBasicMaterial({ color: side ? 0xff5a6a : 0x5ae0ff }));
    marker.rotation.x = Math.PI;
    this.scene.add(model);
    model.add(marker);
    marker.position.y = 3.3;
    this.actors[side] = { uid: unit.uid, model, yaw: side ? Math.PI : 0 };
    return this.actors[side];
  }

  render(battle, dt, time) {
    for (const e of battle.events) this.fx.event(e);
    battle.sides.forEach((s, side) => {
      const u = s.active;
      const actor = this.setActor(side, u);
      const m = actor.model;
      m.visible = u.hp > 0 && !u.hidden && !(u.invuln > 0 && Math.sin(time * 30) < -0.4);
      const arc = u.leap && !u.hidden ? Math.sin((u.leap.t / u.leap.dur) * Math.PI) * (u.leap.dur > 0.4 ? 5 : 0.8) : 0;
      m.position.set(u.x, arc + (u.bubble > 0 ? 0.8 + Math.sin(time * 5) * 0.15 : 0), u.y);
      const size = 1.3 * (u.giant > 0 ? 1.55 : 1);
      m.scale.setScalar(m.scale.x + (size - m.scale.x) * Math.min(1, dt * 10));
      const target = Math.atan2(-u.dir.y, u.dir.x);
      const diff = Math.atan2(Math.sin(target - actor.yaw), Math.cos(target - actor.yaw));
      actor.yaw += diff * Math.min(1, dt * 18);
      m.rotation.y = actor.yaw;
      if (u.frozen <= 0) animateModel(m, time, { moving: u.moving, dashing: !!u.dash, rolling: !!u.dash?.roll, stagger: u.stagger > 0 });
      if (u.frozen > 0 && Math.random() < 0.5) this.fx.trail({ x: u.x, y: 1.4, z: u.y }, 0xbfeaff, 0.3, 2);
      if (u.power > 0 && Math.random() < 0.4) this.fx.trail({ x: u.x, y: 1, z: u.y }, 0xff5a3a, 0.24, 1.8);
      if (u.dash) this.fx.trail({ x: u.x, y: 1, z: u.y }, u.dash.roll ? 0xffb35a : 0xbfd8ff, 0.4, 1);
      if (u.slow > 0 && Math.random() < 0.25) this.fx.trail({ x: u.x, y: 1.4, z: u.y }, 0x7fd8ff, 0.22, 1.5);
      if (u.stagger > 0 && Math.random() < 0.2) this.fx.trail({ x: u.x, y: 2.5, z: u.y }, 0xffe53b, 0.2, 1);
    });
    this.fx.sync(battle, time);
    this.fx.syncPickup(battle.pickups?.item, time);
    this.theme.tick(dt, time);
    this.fx.tick(dt);
    this.gems.forEach((g, i) => { g.rotation.y = time + i; });

    const [a, c] = battle.sides.map(s => s.active);
    const fx = ((a.x + c.x) / 2) * 0.08;
    const k = this.fx.shake;
    const jx = (Math.random() - 0.5) * k, jy = (Math.random() - 0.5) * k;
    const d = this.distance;
    this.camera.position.set(fx + jx, d * 0.84 + jy, d * 0.56 + 0.8);
    this.camera.lookAt(fx + jx, 0, 0.9);
    this.renderer.render(this.scene, this.camera);
  }

  project(x, y, height = 2.6) {
    const v = new THREE.Vector3(x, height, y).project(this.camera);
    return { x: (v.x + 1) / 2 * this.container.clientWidth, y: (1 - v.y) / 2 * this.container.clientHeight };
  }

  /** element: null ise sade arena, aksi halde element arenası. */
  setArena(element) {
    this.theme.set(element ? ELEMENT_BY_ID[element] : null);
  }

  reset() {
    this.fx.clear();
    this.actors.forEach(a => a && this.scene.remove(a.model));
    this.actors = [null, null];
  }
}

/** Kartlarda kullanılan portreler: tek bir küçük çizici, sonuçlar önbellekte. */
let studio = null;
const portraits = new Map();
export function portrait(speciesId, rarity) {
  const key = `${speciesId}:${rarity}`;
  if (portraits.has(key)) return portraits.get(key);
  if (!studio) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(220, 220);
    const scene = new THREE.Scene();
    lights(scene);
    const camera = new THREE.PerspectiveCamera(23, 1, 0.1, 50);
    camera.position.set(6.2, 3.5, 4.4);
    camera.lookAt(0, 1.2, 0);
    studio = { renderer, scene, camera };
  }
  const model = buildModel(speciesId, rarity);
  animateModel(model, 0.4);
  studio.scene.add(model);
  studio.renderer.render(studio.scene, studio.camera);
  const url = studio.renderer.domElement.toDataURL();
  studio.scene.remove(model);
  portraits.set(key, url);
  return url;
}
