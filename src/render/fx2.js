// İkinci yetenek setinin animasyonları ve saha ödülü görselleri.
import * as THREE from 'three';
import { mat, buildModel, animateModel } from './models.js';
import { light, soft, mesh, flat, fade, yawOf } from './fxkit.js';

/** Grup içinde, grubun konumuna göre (tx, ty) noktasına uzanan boncuk dizisi. */
function chain(g, count, color, size) {
  const links = Array.from({ length: count }, () => mesh(g, 'ball', light(color, 0.9), [0, 0, 0], size));
  return (dx, dz, t, wave = 0.2) => links.forEach((l, i) => {
    const k = (i + 0.5) / count;
    l.position.set(dx * k, 1.2 + Math.sin(k * 12 - t * 18) * wave, dz * k);
  });
}

export const PROJECTILES_2 = {
  bouncer(g) {
    const core = mesh(g, 'ball', light(0xffffff), [0, 0, 0], 0.28);
    const cage = [0, 1, 2].map(i => mesh(g, 'torus', light([0xd96bff, 0x4ae0c0, 0xffd23f][i], 0.9), [0, 0, 0], 0.6));
    return (grp, p, t, fx) => {
      cage.forEach((c, i) => c.rotation.set(t * (6 + i), t * (4 + i * 2), i));
      core.scale.setScalar(0.28 + Math.sin(t * 24) * 0.05);
      fx.trail(grp.position, 0xd96bff, 0.25);
    };
  },
  phantom(g, p) {
    const model = buildModel(p.species, p.owner.rarity);
    model.position.y = -1;
    model.scale.setScalar(1.1);
    g.add(model);
    return (grp, pr, t, fx) => {
      animateModel(model, t, { moving: true, dashing: true });
      model.visible = Math.sin(t * 34 + pr.id) > -0.55;
      fx.trail(grp.position, 0x9fe8ff, 0.3, 1);
    };
  },
  bolt_arrow(g) {
    mesh(g, 'box', mat(0x8d5a3b), [-0.15, 0, 0], [0.6, 0.08, 0.08]);
    mesh(g, 'cone', mat(0xffd23f, { glow: 0.8 }), [0.25, 0, 0], [0.14, 0.22, 0.14], [0, 0, -Math.PI / 2]);
    return () => {};
  },
  curse(g) {
    const seals = [0, 1].map(i => mesh(g, 'ring', light(0xff3b6b, 1), [0, 0, 0], 0.5 - i * 0.18, [0, Math.PI / 2, 0]));
    mesh(g, 'crystal', light(0xb08aff), [0, 0, 0], 0.26);
    return (grp, p, t, fx) => {
      seals.forEach((s, i) => { s.rotation.x = t * (i ? -9 : 7); });
      fx.trail(grp.position, 0xff3b6b, 0.22);
    };
  },
  bubble(g) {
    const shell = mesh(g, 'ball', light(0x9fe4ff, 0.35), [0, 0, 0], 0.85);
    mesh(g, 'ball', light(0xffffff, 0.9), [0.2, 0.35, 0.3], 0.14);
    return (grp, p, t) => shell.scale.set(0.85 + Math.sin(t * 9) * 0.07, 0.85 - Math.sin(t * 9) * 0.07, 0.85);
  },
};

export const ZONES_2 = {
  timetrap(g, z) {
    const face = mesh(g, 'disc', soft(0x6a5acd, 0.28), [0, 0.06, 0], z.r, flat);
    mesh(g, 'ring', light(0xffd36b, 0.9), [0, 0.08, 0], z.r, flat);
    const ticks = Array.from({ length: 12 }, (_, i) => mesh(g, 'box', light(0xffd36b), [Math.cos(i * Math.PI / 6) * z.r * 0.82, 0.1, Math.sin(i * Math.PI / 6) * z.r * 0.82], [0.28, 0.05, 0.09], [0, -i * Math.PI / 6, 0]));
    const hand = new THREE.Group();
    mesh(hand, 'box', light(0xffffff), [z.r * 0.38, 0.14, 0], [z.r * 0.76, 0.06, 0.14]);
    g.add(hand);
    return (grp, zone) => {
      hand.rotation.y = -zone.age * Math.PI * 2;
      ticks.forEach((m, i) => { m.visible = i / 12 <= zone.age; });
      face.material.opacity = 0.15 + zone.age * 0.3;
    };
  },
  swaplink(g) {
    const draw = chain(g, 18, 0x5fffc0, 0.16);
    return (grp, z, t) => draw(z.tx - z.x, z.ty - z.y, t, 0.5);
  },
  clamp(g) {
    const wall = new THREE.Group();
    g.add(wall);
    for (let i = -2; i <= 2; i++) {
      mesh(wall, 'box', mat(i % 2 ? 0x9a8f7a : 0x7d7362), [i * 0.55, 1 + (i % 2) * 0.12, 0], [0.55, 1.9, 0.6]);
      mesh(wall, 'cone', mat(0xff7a3d, { glow: 0.4 }), [i * 0.55, 2.2, 0], [0.18, 0.3, 0.18]);
    }
    return (grp, z, t, fx) => {
      grp.rotation.y = yawOf(z.dir.x, z.dir.y);
      wall.position.y = Math.min(0, -2 + z.age * 12);
      fx.trail({ x: z.x, y: 0.2, z: z.y }, 0xb9a184, 0.25, 2);
    };
  },
  landing(g, z) {
    const outer = mesh(g, 'ring', light(0x9dff6b, 0.9), [0, 0.08, 0], z.r, flat);
    const inner = mesh(g, 'disc', light(0x9dff6b, 0.25), [0, 0.06, 0], 0.1, flat);
    return (grp, zone) => { inner.scale.setScalar(zone.r * Math.min(1, zone.age / 0.75)); outer.material.opacity = 0.9; };
  },
  drain(g) {
    const draw = chain(g, 20, 0xff4a7a, 0.15);
    return (grp, z, t) => draw(z.tx - z.x, z.ty - z.y, -t, 0.3);
  },
  turret(g) {
    mesh(g, 'cyl', mat(0x556070), [0, 0.2, 0], [0.65, 0.4, 0.65]);
    mesh(g, 'cyl', mat(0x8d5a3b), [0, 0.7, 0], [0.18, 0.65, 0.18]);
    const head = new THREE.Group();
    head.position.y = 1.2;
    g.add(head);
    mesh(head, 'box', mat(0xc9a227), [0, 0, 0], [0.75, 0.5, 0.55]);
    mesh(head, 'cyl', mat(0x333842), [0.55, 0, 0], [0.14, 0.6, 0.14], [0, 0, Math.PI / 2]);
    mesh(head, 'ball', light(0xff3020), [0.1, 0.33, 0], 0.13);
    return (grp, z) => {
      head.rotation.y = yawOf(z.aimX, z.aimY);
      grp.scale.setScalar(Math.min(1, z.age * 5, z.life * 4));
    };
  },
  giant(g, z) {
    const aura = mesh(g, 'ring', light(0x9dff6b, 0.5), [0, 0.1, 0], z.r, flat);
    const leaves = Array.from({ length: 10 }, () => mesh(g, 'crystal', mat(0x7fd85a, { glow: 0.4 }), [0, 0, 0], [0.22, 0.07, 0.14]));
    return (grp, zone, t) => {
      aura.scale.setScalar(zone.r * (0.85 + Math.sin(t * 6) * 0.1));
      leaves.forEach((l, i) => { const a = t * 2.4 + i * 0.63; l.position.set(Math.cos(a) * 1.8, (t * 1.3 + i * 0.4) % 3.4, Math.sin(a) * 1.8); l.rotation.set(a, a, 0); });
    };
  },
  sigil(g) {
    const marks = new THREE.Group();
    marks.position.y = 3.6;
    g.add(marks);
    mesh(marks, 'ring', light(0xff3b6b, 1), [0, 0, 0], 0.5, flat);
    for (let i = 0; i < 3; i++) mesh(marks, 'box', light(0xff3b6b), [0, 0, 0], [0.9, 0.05, 0.08], [0, i * Math.PI / 3, 0]);
    return (grp, z, t) => { marks.rotation.y = t * 3; };
  },
  roar(g) {
    const rings = [0, 1, 2].map(() => mesh(g, 'torus', light(0xffd9b3, 0.8), [0, 1.1, 0], 1, flat));
    return (grp, z) => rings.forEach((r, i) => { const s = Math.max(0.1, z.r - i * 1.1); r.scale.set(s, s, 2.5); fade(r, z, 0.8 - i * 0.2); });
  },
  prison(g) {
    const shell = mesh(g, 'ball', light(0x9fe4ff, 0.28), [0, 1.5, 0], 1.7);
    mesh(g, 'ball', light(0xffffff, 0.9), [0.6, 2.4, 0.9], 0.2);
    return (grp, z, t) => shell.scale.set(1.7 + Math.sin(t * 7) * 0.1, 1.7 - Math.sin(t * 7) * 0.1, 1.7);
  },
  drop(g, z) {
    const mark = mesh(g, 'ring', light(0xfff2a8, 0.7), [0, 0.07, 0], z.r, flat);
    const star = mesh(g, 'crystal', light(0xffffff), [0, 8, 0], [0.22, 0.7, 0.22]);
    const streak = mesh(g, 'box', light(0x8a7cff, 0.55), [0, 8, 0], [0.1, 2.4, 0.1]);
    return (grp, zone) => {
      const h = 0.4 + Math.max(0, 1 - zone.age / 0.45) * 10;
      star.position.y = h; streak.position.y = h + 1.3;
      mark.scale.setScalar(zone.r);
    };
  },
  quicksand(g, z) {
    mesh(g, 'disc', soft(0xb08a4a, 0.75), [0, 0.05, 0], z.r, flat);
    const swirls = [0.85, 0.6, 0.35].map((k, i) => mesh(g, 'torus', soft(i % 2 ? 0x7a5230 : 0xe8cf90, 0.8), [0, 0.1, 0], [z.r * k, z.r * k, 1], flat));
    const grains = Array.from({ length: 16 }, () => mesh(g, 'rock', mat(0xd8b56a), [0, 0, 0], 0.12));
    return (grp, zone, t) => {
      swirls.forEach((s, i) => { s.rotation.z = t * (1.5 + i); });
      grains.forEach((m, i) => { const k = 1 - ((zone.age * 0.5 + i / 16) % 1); const a = i * 2.4 + t * 2; m.position.set(Math.cos(a) * zone.r * k, 0.2, Math.sin(a) * zone.r * k); });
      grp.scale.setScalar(Math.min(1, zone.age * 4, zone.life * 3));
    };
  },
  rewind(g, z) {
    const ghost = new THREE.Group();
    g.add(ghost);
    const rings = [0, 1].map(i => mesh(ghost, 'torus', light(0x7fffd4, 0.85), [0, 1.2, 0], 1 + i * 0.3));
    mesh(g, 'ring', light(0x7fffd4, 0.45), [0, 0.07, 0], z.r, flat);
    const hand = mesh(ghost, 'box', light(0xffffff, 0.9), [0, 1.2, 0], [1.5, 0.08, 0.08]);
    return (grp, zone, t) => {
      rings.forEach((r, i) => r.rotation.set(t * (2 + i), -t * 3, 0));
      hand.rotation.z = zone.age * 7;
    };
  },
  laserwheel(g, z) {
    const arm = new THREE.Group();
    g.add(arm);
    const outer = mesh(arm, 'cyl', light(0xff1744, 0.75), [z.r / 2, 1.2, 0], [0.3, z.r, 0.3], [0, 0, Math.PI / 2]);
    mesh(arm, 'cyl', light(0xffffff, 1), [z.r / 2, 1.2, 0], [0.1, z.r, 0.1], [0, 0, Math.PI / 2]);
    mesh(arm, 'ball', light(0xff8aa0), [z.r, 1.2, 0], 0.4);
    mesh(g, 'ring', light(0xff1744, 0.3), [0, 0.07, 0], z.r, flat);
    return (grp, zone, t) => {
      arm.rotation.y = -zone.angle;
      outer.scale.x = outer.scale.z = 0.3 + Math.sin(t * 40) * 0.07;
    };
  },
  burrow(g) {
    const mound = mesh(g, 'cone', mat(0x7a5230), [0, 0.3, 0], [1.1, 0.35, 1.1]);
    return (grp, z, t, fx) => {
      mound.rotation.y = t * 12;
      fx.trail({ x: z.x, y: 0.4, z: z.y }, 0xc99a6a, 0.3, 1.8);
    };
  },
  repel(g, z) {
    const waves = [0, 1, 2].map(() => mesh(g, 'torus', light(0xff5a5a, 0.85), [0, 0.8, 0], 1, flat));
    return (grp, zone) => waves.forEach((w, i) => { const s = Math.max(0.1, (zone.age / 0.45) * zone.r - i * 0.9); w.scale.set(s, s, 3); w.material.color.setHex(i % 2 ? 0x7fb8ff : 0xff5a5a); fade(w, zone, 0.85); });
  },
  crystal(g) {
    const spikes = [[0, 0, 2.1, 0], [0.45, 0.25, 1.3, 0.45], [-0.4, -0.3, 1.2, -0.45]].map(([x, zz, h, tilt]) => {
      const m = mesh(g, 'crystal', mat(0x4fe8ff, { glow: 0.65, alpha: 0.9 }), [x, 0, zz], [0.3, h * 0.6, 0.3], [tilt * 0.5, 0, tilt]);
      m.userData.h = h;
      return m;
    });
    return (grp, z) => {
      const k = Math.min(1, z.age * 9, z.life * 5);
      spikes.forEach(s => { s.position.y = s.userData.h * 0.45 * k; });
      grp.scale.set(1, Math.max(0.05, k), 1);
    };
  },
  execute(g) {
    const cuts = [0.9, -0.9].map(a => mesh(g, 'box', light(0xffab00), [0, 1.5, 0], [4.2, 0.2, 0.2], [0, 0, a]));
    const flash = mesh(g, 'ring', light(0xff3020), [0, 0.1, 0], 1, flat);
    return (grp, z) => {
      cuts.forEach(c => { c.scale.x = 4.2 * Math.min(1, z.age * 10); fade(c, z, 1); });
      flash.scale.setScalar(0.5 + z.age * 8);
      fade(flash, z, 1);
    };
  },
};

const PICKUP_LOOK = { heal: 0x4dff7a, power: 0xff5a3a, gold: 0xffd23f };

/** Saha ödülü: dönen simge + yerde halka. */
export function buildPickup(kind) {
  const g = new THREE.Group();
  const color = PICKUP_LOOK[kind];
  mesh(g, 'ring', light(color, 0.9), [0, 0.09, 0], 1, flat);
  mesh(g, 'cyl', light(color, 0.18), [0, 1.4, 0], [0.7, 2.8, 0.7]);
  const icon = new THREE.Group();
  icon.name = 'icon';
  g.add(icon);
  const solid = mat(color, { glow: 0.85 });
  if (kind === 'heal') {
    mesh(icon, 'box', solid, [0, 0, 0], [0.85, 0.3, 0.28]);
    mesh(icon, 'box', solid, [0, 0, 0], [0.3, 0.85, 0.28]);
  } else if (kind === 'power') {
    mesh(icon, 'cone', solid, [0, 0.22, 0], [0.45, 0.35, 0.18]);
    mesh(icon, 'box', solid, [0, -0.22, 0], [0.3, 0.5, 0.22]);
  } else {
    mesh(icon, 'cyl', solid, [0, 0, 0], [0.48, 0.18, 0.48], [Math.PI / 2, 0, 0]);
    mesh(icon, 'torus', mat(0xfff2a8, { glow: 0.9 }), [0, 0, 0], 0.48);
  }
  return g;
}
