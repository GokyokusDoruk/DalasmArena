// Yetenek animasyonları: mermi ve alan nesneleri + tek seferlik parçacık patlamaları.
import * as THREE from 'three';
import { mat } from './models.js';

const G = {
  ball: new THREE.IcosahedronGeometry(1, 1),
  rock: new THREE.DodecahedronGeometry(1, 0),
  cone: new THREE.ConeGeometry(1, 2, 7),
  openCone: new THREE.ConeGeometry(1, 2, 18, 1, true),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  box: new THREE.BoxGeometry(1, 1, 1),
  crystal: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.08, 6, 40),
  thickTorus: new THREE.TorusGeometry(1, 0.22, 8, 28, Math.PI * 1.25),
  disc: new THREE.CircleGeometry(1, 40),
  ring: new THREE.RingGeometry(0.9, 1, 48),
};

/** Her çağrıda yeni malzeme: saydamlığı nesne başına değiştirilebilir. */
const light = (color, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
const soft = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });

function mesh(parent, geo, material, pos = [0, 0, 0], scale = 1, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(G[geo], material);
  m.position.set(...pos);
  m.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
  m.rotation.set(...rot);
  parent.add(m);
  return m;
}
const flat = [-Math.PI / 2, 0, 0];
const yawOf = (x, y) => Math.atan2(-y, x);

// Her tür: make(grup, nesne) → update(grup, nesne, zaman) döndürür.
const PROJECTILES = {
  fireball(g) {
    const core = mesh(g, 'ball', light(0xfff2a0), [0, 0, 0], 0.35);
    const shell = mesh(g, 'rock', light(0xff5a14, 0.75), [0, 0, 0], 0.62);
    return (grp, p, t, fx) => { shell.rotation.set(t * 9, t * 7, 0); core.scale.setScalar(0.35 + Math.sin(t * 30) * 0.05); fx.trail(grp.position, 0xff7a1a, 0.28); };
  },
  wave(g) {
    const arcs = [0, 1, 2].map(i => mesh(g, 'thickTorus', soft(i ? 0x2f8fe8 : 0xd8f4ff, 0.85 - i * 0.2), [-i * 0.45, -0.5 + i * 0.05, 0], [1.9 - i * 0.2, 1.9 - i * 0.2, 2.2], [-Math.PI / 2, 0, -Math.PI * 0.625]));
    return (grp, p, t, fx) => { arcs.forEach((a, i) => { a.position.y = -0.5 + Math.sin(t * 14 + i) * 0.18; }); fx.trail(grp.position, 0x7fd0ff, 0.3, 1.6); };
  },
  thorn(g) {
    mesh(g, 'cone', mat(0xd8e87a, { glow: 0.4 }), [0, 0, 0], [0.13, 0.4, 0.13], [0, 0, -Math.PI / 2]);
    return () => {};
  },
  boomerang(g) {
    const blade = new THREE.Group();
    g.add(blade);
    mesh(blade, 'thickTorus', light(0xfff2a8), [0, 0, 0], [0.75, 0.75, 0.6], flat);
    return (grp, p, t, fx) => { blade.rotation.y = t * 22; fx.trail(grp.position, 0xfff2a8, 0.16); };
  },
  spirit(g) {
    mesh(g, 'ball', light(0xffffff), [0, 0, 0], 0.2);
    const halo = mesh(g, 'ball', light(0x39ffd8, 0.5), [0, 0, 0], 0.42);
    return (grp, p, t, fx) => { halo.scale.setScalar(0.42 + Math.sin(t * 18 + p.id) * 0.08); fx.trail(grp.position, 0x39ffd8, 0.2); };
  },
  vine(g) {
    const rope = new THREE.Group();
    const links = Array.from({ length: 16 }, () => mesh(rope, 'ball', mat(0x3fae5a, { glow: 0.3 }), [0, 0, 0], 0.17));
    mesh(g, 'crystal', mat(0xe94f64, { glow: 0.6 }), [0, 0, 0], [0.5, 0.32, 0.32]);
    return (grp, p, t, fx) => {
      if (!rope.parent) { fx.scene.add(rope); grp.userData.extra = rope; }
      links.forEach((l, i) => {
        const k = i / links.length;
        l.position.set(p.owner.x + (p.x - p.owner.x) * k, 1 + Math.sin(k * 14 + t * 30) * 0.18, p.owner.y + (p.y - p.owner.y) * k);
      });
    };
  },
};

const fade = (m, z, base) => { m.material.opacity = base * Math.min(1, Math.max(0, z.life) * 4); };

const ZONES = {
  beamCharge(g) {
    const orb = mesh(g, 'ball', light(0xffffff, 0.9), [0, 1.3, 0], 0.1);
    const guide = mesh(g, 'box', light(0xff7ad9, 0.35), [13, 0.1, 0], [26, 0.03, 0.12]);
    return (grp, z, t) => { orb.position.set(1.1, 1.3, 0); orb.scale.setScalar(0.15 + z.age * 1.2); guide.visible = Math.sin(t * 40) > 0; grp.rotation.y = yawOf(z.dir.x, z.dir.y); };
  },
  beam(g) {
    const outer = mesh(g, 'cyl', light(0xff7ad9, 0.65), [14, 1.2, 0], [0.8, 26, 0.8], [0, 0, Math.PI / 2]);
    const core = mesh(g, 'cyl', light(0xffffff, 1), [14, 1.2, 0], [0.3, 26, 0.3], [0, 0, Math.PI / 2]);
    return (grp, z, t) => {
      grp.rotation.y = yawOf(z.dir.x, z.dir.y);
      const w = Math.max(0.05, Math.min(1, z.life * 4)) * (1 + Math.sin(t * 60) * 0.12);
      outer.scale.set(0.8 * w, 26, 0.8 * w); core.scale.set(0.3 * w, 26, 0.3 * w);
    };
  },
  quake(g) {
    const ring = mesh(g, 'torus', soft(0xe0b878, 0.95), [0, 0.25, 0], 1, flat);
    const rocks = Array.from({ length: 22 }, (_, i) => mesh(g, 'rock', mat(0x8d7b66), [0, 0, 0], 0.22 + (i % 3) * 0.09));
    return (grp, z, t) => {
      ring.scale.set(z.r, z.r, 2.2);
      rocks.forEach((r, i) => { const a = (i / rocks.length) * Math.PI * 2; r.position.set(Math.cos(a) * z.r, Math.sin(Math.min(1, z.age / 0.65) * Math.PI) * (0.5 + (i % 4) * 0.2), Math.sin(a) * z.r); r.rotation.set(t * 8, i, 0); });
    };
  },
  meteor(g) {
    const mark = mesh(g, 'ring', light(0xff5a14, 0.9), [0, 0.07, 0], 1.7, flat);
    const inner = mesh(g, 'disc', light(0xff5a14, 0.25), [0, 0.06, 0], 0.1, flat);
    const rock = mesh(g, 'rock', mat(0x6b2b12, { glow: 0.45 }), [0, 10, 0], 0.75);
    return (grp, z, t, fx) => {
      const k = Math.min(1, z.age / 0.65);
      mark.scale.setScalar(z.r); inner.scale.setScalar(z.r * k);
      rock.position.set((1 - k) * -5, 0.5 + (1 - k * k) * 11, 0); rock.rotation.set(t * 7, t * 5, 0);
      fx.trail(rock.getWorldPosition(new THREE.Vector3()), 0xff8a3d, 0.5);
    };
  },
  slash(g) {
    const cuts = [0.7, -0.7].map(a => mesh(g, 'box', light(0xb48aff), [0, 1.2, 0], [3.4, 0.14, 0.14], [0, a, a * 0.6]));
    return (grp, z) => cuts.forEach(c => { c.scale.x = 3.4 * Math.min(1, z.age * 9); fade(c, z, 1); });
  },
  shield(g) {
    const dome = mesh(g, 'ball', light(0x7fd8ff, 0.22), [0, 1.2, 0], 1.55);
    const cage = mesh(g, 'ball', new THREE.MeshBasicMaterial({ color: 0xd8f6ff, wireframe: true, transparent: true, opacity: 0.7 }), [0, 1.2, 0], 1.6);
    return (grp, z, t) => { cage.rotation.set(t, t * 1.7, 0); dome.scale.setScalar(1.55 + Math.sin(t * 12) * 0.05); fade(dome, z, 0.22); };
  },
  bloom(g, z) {
    const disc = mesh(g, 'disc', soft(0xff9ec4, 0.2), [0, 0.05, 0], z.r, flat);
    mesh(g, 'ring', light(0xff9ec4, 0.6), [0, 0.06, 0], z.r, flat);
    const flowers = Array.from({ length: 18 }, (_, i) => {
      const f = new THREE.Group();
      const a = i * 2.4, d = z.r * Math.sqrt((i + 0.5) / 18) * 0.9;
      f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      mesh(f, 'cyl', mat(0x4f9142), [0, 0.3, 0], [0.05, 0.6, 0.05]);
      for (let k = 0; k < 5; k++) mesh(f, 'ball', mat(i % 2 ? 0xff9ec4 : 0xfff0a8, { glow: 0.5 }), [Math.cos(k * 1.256) * 0.2, 0.65, Math.sin(k * 1.256) * 0.2], [0.17, 0.07, 0.17]);
      g.add(f);
      return f;
    });
    return (grp, zone, t) => { flowers.forEach((f, i) => { f.scale.setScalar(Math.min(1, zone.age * 3 - i * 0.04 + 0.1) * Math.min(1, zone.life * 3)); f.rotation.y = t + i; }); fade(disc, zone, 0.2); };
  },
  mine(g) {
    mesh(g, 'ball', mat(0x333842), [0, 0.28, 0], 0.4);
    const lamp = mesh(g, 'ball', light(0xff2a1a), [0, 0.72, 0], 0.15);
    for (let i = 0; i < 6; i++) mesh(g, 'cone', mat(0xffb000), [Math.cos(i * 1.05) * 0.42, 0.28, Math.sin(i * 1.05) * 0.42], [0.09, 0.14, 0.09], [Math.sin(i * 1.05) * 1.57, 0, -Math.cos(i * 1.05) * 1.57]);
    return (grp, z, t) => { lamp.visible = z.arm > 0 || Math.sin(t * 9) > 0; };
  },
  poison(g, z) {
    const disc = mesh(g, 'disc', soft(0x7a2f9a, 0.4), [0, 0.06, 0], z.r, flat);
    const puffs = Array.from({ length: 20 }, (_, i) => mesh(g, 'ball', soft(i % 3 ? 0xb44ad1 : 0x8fd13f, 0.32), [0, 0, 0], 0.6));
    return (grp, zone, t) => {
      puffs.forEach((p, i) => { const a = i * 2.4 + t * 0.7, d = zone.r * Math.sqrt((i + 0.5) / 20) * 0.85; p.position.set(Math.cos(a) * d, 0.6 + Math.sin(t * 2 + i) * 0.35, Math.sin(a) * d); p.scale.setScalar((0.55 + Math.sin(t * 3 + i * 2) * 0.15) * Math.min(1, zone.age * 3)); fade(p, zone, 0.32); });
      fade(disc, zone, 0.4);
    };
  },
  frost(g) {
    const cone = mesh(g, 'openCone', light(0xa8ecff, 0.3), [3, 1, 0], [3.8, 3, 1.2], [0, 0, Math.PI / 2]);
    const shards = Array.from({ length: 36 }, (_, i) => mesh(g, 'crystal', light(i % 2 ? 0xffffff : 0x7fd8ff, 0.9), [0, 0, 0], [0.34, 0.1, 0.1]));
    return (grp, z, t) => {
      grp.rotation.y = yawOf(z.dir.x, z.dir.y);
      shards.forEach((s, i) => { const k = (z.age * 3.2 + i / 36) % 1; const spread = ((i * 7) % 13) / 13 - 0.5; s.position.set(k * z.r, 1 + Math.sin(i * 5) * 0.7 * k, spread * k * 5.5); s.rotation.x = t * 10 + i; });
      fade(cone, z, 0.3);
    };
  },
  bolt(g) {
    const segs = Array.from({ length: 7 }, (_, i) => mesh(g, 'box', light(i % 2 ? 0xffffff : 0xffe53b), [0, 0.5 + i, 0], [0.18, 1.15, 0.18]));
    const flash = mesh(g, 'ring', light(0xffe53b), [0, 0.08, 0], 1.3, flat);
    return (grp, z) => { segs.forEach(s => { s.position.x = (Math.random() - 0.5) * 0.7; s.position.z = (Math.random() - 0.5) * 0.7; s.rotation.z = (Math.random() - 0.5) * 0.9; fade(s, z, 1); }); flash.scale.setScalar(0.4 + z.age * 5); fade(flash, z, 1); };
  },
  boltHit: () => () => {},
  tornado(g) {
    const rings = Array.from({ length: 10 }, (_, i) => mesh(g, 'torus', soft(i % 2 ? 0xffffff : 0x9fb8c8, 0.7), [0, 0.2 + i * 0.36, 0], [0.35 + i * 0.17, 0.35 + i * 0.17, 1.8], flat));
    const debris = Array.from({ length: 10 }, () => mesh(g, 'rock', mat(0x8d9aa5), [0, 0, 0], 0.13));
    return (grp, z, t) => {
      rings.forEach((r, i) => { r.position.x = Math.sin(t * 9 + i * 0.7) * 0.18 * (i / 5); r.position.z = Math.cos(t * 9 + i * 0.7) * 0.18 * (i / 5); r.rotation.z = t * 12 + i; fade(r, z, 0.7); });
      debris.forEach((d, i) => { const a = t * 7 + i, h = (t * 1.4 + i * 0.37) % 3.4; d.position.set(Math.cos(a) * (0.5 + h * 0.5), h, Math.sin(a) * (0.5 + h * 0.5)); });
    };
  },
  blades(g, z) {
    const wheel = new THREE.Group();
    wheel.position.y = 0.95;
    g.add(wheel);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const blade = new THREE.Group();
      blade.position.set(Math.cos(a) * z.r, 0, Math.sin(a) * z.r);
      blade.rotation.y = -a;
      mesh(blade, 'cone', mat(0xdfe6ee, { glow: 0.45 }), [0, 0, 0], [0.24, 0.8, 0.07], [Math.PI / 2, 0, 0]);
      wheel.add(blade);
    }
    const swirl = mesh(g, 'ring', light(0xff6a7d, 0.4), [0, 0.95, 0], z.r, flat);
    return (grp, zone, t) => { wheel.rotation.y = -t * 11; wheel.scale.setScalar(Math.min(1, zone.age * 4, zone.life * 4)); fade(swirl, zone, 0.4); };
  },
  blackhole(g, z) {
    mesh(g, 'ball', mat(0x000000), [0, 1.1, 0], 0.65);
    const disks = [0x4af0ff, 0x8a5cff, 0xff4ad9].map((c, i) => mesh(g, 'torus', light(c, 0.85), [0, 1.1, 0], 0.95 + i * 0.35, [-Math.PI / 2 + 0.25 * (i - 1), 0, 0]));
    const reach = mesh(g, 'ring', light(0x8a5cff, 0.5), [0, 0.07, 0], z.r, flat);
    const motes = Array.from({ length: 24 }, () => mesh(g, 'ball', light(0xbfa8ff), [0, 0, 0], 0.09));
    return (grp, zone, t) => {
      disks.forEach((d, i) => { d.rotation.z = t * (5 + i * 2) * (i % 2 ? -1 : 1); d.rotation.y = Math.sin(t * 2 + i) * 0.3; });
      reach.scale.setScalar(zone.r * (1 - ((zone.age * 1.6) % 1) * 0.6));
      motes.forEach((m, i) => { const k = 1 - ((zone.age * 1.3 + i / 24) % 1); const a = i * 2.4 + k * 5; m.position.set(Math.cos(a) * zone.r * k, 0.3 + (1 - k) * 0.8, Math.sin(a) * zone.r * k); });
    };
  },
};

const BLAST = { fire: [0xff7a1a, 0xffe08a], void: [0x8a5cff, 0x4af0ff] };

export class Fx {
  constructor(scene) {
    this.scene = scene;
    this.live = new Map();
    this.particles = [];
    this.waves = [];
    this.shake = 0;
  }

  spawnParticle(pos, color, { size = 0.2, vel = [0, 0, 0], life = 0.4, gravity = 0 } = {}) {
    if (this.particles.length > 450) return;
    const m = mesh(this.scene, 'crystal', light(color, 1), [pos.x, pos.y, pos.z], size);
    this.particles.push({ m, vel, life, max: life, size, gravity });
  }

  trail(pos, color, size, spread = 0.2) {
    const r = () => (Math.random() - 0.5) * spread;
    this.spawnParticle({ x: pos.x + r(), y: pos.y + r() * 0.5, z: pos.z + r() }, color, { size, life: 0.22 });
  }

  burst(x, y, color, count = 14, speed = 7, size = 0.22) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.6);
      this.spawnParticle({ x, y: 1, z: y }, color, { size, vel: [Math.cos(a) * s, 2 + Math.random() * 5, Math.sin(a) * s], life: 0.35 + Math.random() * 0.3, gravity: 18 });
    }
  }

  shockwave(x, y, color, r, life = 0.35) {
    const m = mesh(this.scene, 'ring', light(color, 0.9), [x, 0.12, y], 0.1, flat);
    this.waves.push({ m, r, life, max: life });
  }

  event(e) {
    if (e.type === 'blast') {
      const [a, c] = BLAST[e.kind] ?? BLAST.fire;
      this.burst(e.x, e.y, a, 26, 10, 0.34);
      this.burst(e.x, e.y, c, 14, 6, 0.22);
      this.shockwave(e.x, e.y, a, e.r * 1.25);
      this.shake = Math.max(this.shake, 0.4);
    } else if (e.type === 'hit') {
      this.burst(e.x, e.y, e.crit ? 0xffd23f : 0xffffff, e.crit ? 14 : 6, 6, e.crit ? 0.24 : 0.16);
      this.shake = Math.max(this.shake, e.crit ? 0.35 : 0.16);
    } else if (e.type === 'impact') {
      this.shockwave(e.x, e.y, 0xffffff, e.roll ? 3.2 : 2);
      this.shake = Math.max(this.shake, e.roll ? 0.5 : 0.28);
    } else if (e.type === 'clash') {
      this.burst(e.x, e.y, 0xffd23f, 24, 11);
      this.shockwave(e.x, e.y, 0xffd23f, 3);
      this.shake = 0.5;
    } else if (e.type === 'dash') {
      this.shockwave(e.x, e.y, 0xbfd8ff, 1.4, 0.22);
    } else if (e.type === 'blink') {
      this.burst(e.x, e.y, 0x8a5cff, 20, 4, 0.26);
      this.shockwave(e.x, e.y, 0x8a5cff, 1.8);
    } else if (e.type === 'cast') {
      this.shockwave(e.x, e.y, 0xffffff, 2.2, 0.28);
    } else if (e.type === 'heal') {
      for (let i = 0; i < 8; i++) this.spawnParticle({ x: e.x + Math.random() * 1.6 - 0.8, y: 0.4, z: e.y + Math.random() * 1.6 - 0.8 }, 0x6bff8a, { size: 0.18, vel: [0, 3, 0], life: 0.6 });
    } else if (e.type === 'blocked' || e.type === 'reflect') {
      this.burst(e.x, e.y, 0xbff0ff, 10, 6, 0.16);
    } else if (e.type === 'ko') {
      this.burst(e.x, e.y, 0xff5a5a, 34, 10, 0.35);
      this.shockwave(e.x, e.y, 0xff5a5a, 4, 0.55);
      this.shake = 0.6;
    } else if (e.type === 'enter') {
      this.shockwave(e.x, e.y, 0x8affc8, 3, 0.5);
      this.burst(e.x, e.y, 0x8affc8, 18, 5, 0.2);
    }
  }

  sync(battle, time) {
    const seen = new Set();
    const apply = (item, table, y) => {
      if (item.delay > 0 || !table[item.kind]) return;
      seen.add(item.id);
      let entry = this.live.get(item.id);
      if (!entry) {
        const group = new THREE.Group();
        this.scene.add(group);
        entry = { group, update: table[item.kind](group, item) };
        this.live.set(item.id, entry);
      }
      entry.group.position.set(item.x, y, item.y);
      if (y > 0) entry.group.rotation.y = yawOf(item.vx, item.vy);
      entry.update(entry.group, item, time, this);
    };
    battle.projectiles.forEach(p => apply(p, PROJECTILES, 1));
    battle.zones.forEach(z => apply(z, ZONES, 0));
    for (const [id, entry] of this.live) {
      if (!seen.has(id)) { this.remove(entry); this.live.delete(id); }
    }
  }

  remove(entry) {
    const dispose = obj => obj.traverse(o => { if (o.material?.blending === THREE.AdditiveBlending || o.material?.transparent) o.material.dispose(); });
    if (entry.group.userData.extra) this.scene.remove(entry.group.userData.extra);
    this.scene.remove(entry.group);
    dispose(entry.group);
  }

  tick(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vel[1] -= p.gravity * dt;
      p.m.position.x += p.vel[0] * dt;
      p.m.position.y = Math.max(0.05, p.m.position.y + p.vel[1] * dt);
      p.m.position.z += p.vel[2] * dt;
      p.m.scale.setScalar(p.size * Math.max(0.05, p.life / p.max));
      if (p.life <= 0) { this.scene.remove(p.m); p.m.material.dispose(); }
    }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const w of this.waves) {
      w.life -= dt;
      const k = 1 - Math.max(0, w.life / w.max);
      w.m.scale.setScalar(0.2 + w.r * k);
      w.m.material.opacity = 0.9 * (1 - k);
      if (w.life <= 0) { this.scene.remove(w.m); w.m.material.dispose(); }
    }
    this.waves = this.waves.filter(w => w.life > 0);
    this.shake = Math.max(0, this.shake - dt * 2);
  }

  clear() {
    this.live.forEach(e => this.remove(e));
    this.live.clear();
    this.tick(99);
  }
}
