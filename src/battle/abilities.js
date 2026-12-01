// 20 yetenek. İmza: (battle, caster, foe, aim). Hasarlar caster.atk katsayısıdır.
import { addProjectile, addZone, damage, heal, later, emit, startDash, dist, norm, ARENA, RADIUS } from './sim.js';

const rotate = (v, a) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });
const clampX = x => Math.max(-ARENA.w + RADIUS, Math.min(ARENA.w - RADIUS, x));
const clampY = y => Math.max(-ARENA.h + RADIUS, Math.min(ARENA.h - RADIUS, y));

function shot(b, u, dir, speed, extra) {
  return addProjectile(b, u, {
    x: u.x + dir.x * 1.1, y: u.y + dir.y * 1.1, vx: dir.x * speed, vy: dir.y * speed, ...extra,
  });
}
const hitFor = (mult, opts) => (b, p, foe) => damage(b, foe, p.owner.atk * mult, typeof opts === 'function' ? opts(p) : opts);

/** Süre boyunca belli aralıklarla alan içindeki rakibe etki eder. */
function ticking(interval, apply) {
  return (b, z, dt, foe) => {
    z.next -= dt;
    if (z.next <= 0 && dist(z, foe) < z.r + RADIUS * 0.5) {
      z.next = interval;
      apply(b, z, foe);
    }
  };
}
const pull = (z, foe, strength, dt) => {
  if (foe.invuln > 0 || foe.shield > 0) return;
  const d = norm(z.x - foe.x, z.y - foe.y);
  const move = Math.min(strength * dt, dist(z, foe));
  foe.x = clampX(foe.x + d.x * move);
  foe.y = clampY(foe.y + d.y * move);
};
function blast(b, owner, x, y, r, mult, opts = {}) {
  const foe = b.sides[1 - owner.side].active;
  emit(b, 'blast', { x, y, r, kind: opts.kind ?? 'fire' });
  if (dist({ x, y }, foe) < r + RADIUS * 0.5) {
    const d = norm(foe.x - x, foe.y - y);
    damage(b, foe, owner.atk * mult, { stagger: opts.stagger ?? 0.15, knock: { x: d.x * 8, y: d.y * 8 } });
  }
}

export const ABILITIES = {
  alevtopu(b, u, foe, aim) {
    const boom = (bb, p) => blast(bb, p.owner, p.x, p.y, 2, 1.9);
    shot(b, u, aim, 13, { kind: 'fireball', r: 0.55, onHit: boom, onEnd: boom });
  },

  gelgit(b, u, foe, aim) {
    shot(b, u, aim, 10, {
      kind: 'wave', r: 1.9, life: 1.3, pierce: true,
      onHit: hitFor(1.6, p => { const d = norm(p.vx, p.vy); return { stagger: 0.35, knock: { x: d.x * 24, y: d.y * 24 } }; }),
    });
  },

  dikenyagmuru(b, u, foe, aim) {
    for (let i = -3; i <= 3; i++) shot(b, u, rotate(aim, i * 0.13), 17, { kind: 'thorn', r: 0.22, life: 1.1, onHit: hitFor(0.65) });
  },

  isinhuzmesi(b, u, foe, aim) {
    u.casting = 0.6;
    addZone(b, u, { kind: 'beamCharge', x: u.x, y: u.y, dir: aim, life: 0.55 });
    later(b, 0.55, u, (bb, me, target) => {
      addZone(bb, me, { kind: 'beam', x: me.x, y: me.y, dir: aim, life: 0.35 });
      const rx = target.x - me.x, ry = target.y - me.y;
      const along = rx * aim.x + ry * aim.y;
      const side = Math.abs(rx * aim.y - ry * aim.x);
      if (along > 0 && side < 0.8 + RADIUS * 0.6) damage(bb, target, me.atk * 2.8, { stagger: 0.4, knock: { x: aim.x * 10, y: aim.y * 10 } });
    });
  },

  yersarsintisi(b, u) {
    u.casting = 0.35;
    addZone(b, u, {
      kind: 'quake', x: u.x, y: u.y, r: 0.5, life: 0.65, struck: false,
      update(bb, z, dt, foe) {
        z.r += 10 * dt;
        if (!z.struck && Math.abs(dist(z, foe) - z.r) < 0.9) {
          z.struck = true;
          const d = norm(foe.x - z.x, foe.y - z.y);
          damage(bb, foe, z.owner.atk * 2, { stagger: 0.7, knock: { x: d.x * 12, y: d.y * 12 } });
        }
      },
    });
  },

  meteor(b, u) {
    for (let i = 0; i < 3; i++) {
      later(b, i * 0.45, u, (bb, me, target) => {
        const x = target.x, y = target.y;
        addZone(bb, me, { kind: 'meteor', x, y, r: 1.7, life: 0.65, onEnd: (b3, z) => blast(b3, z.owner, z.x, z.y, z.r, 1.15) });
      });
    }
  },

  golgeadimi(b, u, foe) {
    const behind = norm(foe.x - u.x, foe.y - u.y);
    emit(b, 'blink', { x: u.x, y: u.y });
    u.x = clampX(foe.x + behind.x * 2);
    u.y = clampY(foe.y + behind.y * 2);
    u.dir = norm(foe.x - u.x, foe.y - u.y);
    u.casting = 0.18;
    emit(b, 'blink', { x: u.x, y: u.y });
    later(b, 0.18, u, (bb, me, target) => {
      addZone(bb, me, { kind: 'slash', x: target.x, y: target.y, life: 0.25 });
      if (dist(me, target) < 3.2) damage(bb, target, me.atk * 2.1, { stagger: 0.3 });
    });
  },

  bumerang(b, u, foe, aim) {
    shot(b, u, aim, 16, {
      kind: 'boomerang', r: 0.7, life: 2.2, pierce: true, onHit: hitFor(1.15),
      update(bb, p, dt) {
        if (p.age < 0.5) { p.vx -= aim.x * 24 * dt; p.vy -= aim.y * 24 * dt; return; }
        if (!p.returning) { p.returning = true; p.hit = false; }
        const d = norm(p.owner.x - p.x, p.owner.y - p.y);
        p.vx = d.x * 15; p.vy = d.y * 15;
        if (dist(p, p.owner) < 0.8) p.life = 0;
      },
    });
  },

  ruhkureleri(b, u, foe, aim) {
    for (let i = -1; i <= 1; i++) {
      shot(b, u, rotate(aim, i * 1.1), 7, {
        kind: 'spirit', r: 0.35, life: 3, onHit: hitFor(0.85),
        update(bb, p, dt, target) {
          const want = norm(target.x - p.x, target.y - p.y);
          const turn = Math.min(1, dt * 3.2);
          p.vx += (want.x * 9 - p.vx) * turn;
          p.vy += (want.y * 9 - p.vy) * turn;
        },
      });
    }
  },

  yansitma(b, u) {
    u.shield = 2.4;
    addZone(b, u, { kind: 'shield', x: u.x, y: u.y, r: 1.4, life: 2.4, update: (bb, z) => { z.x = z.owner.x; z.y = z.owner.y; } });
  },

  sifacicegi(b, u) {
    addZone(b, u, {
      kind: 'bloom', x: u.x, y: u.y, r: 5.5, life: 3.5, healNext: 0,
      update(bb, z, dt, foe) {
        z.healNext -= dt;
        if (z.healNext <= 0) {
          z.healNext = 0.5;
          if (dist(z, z.owner) < z.r) heal(bb, z.owner, z.owner.maxHp * 0.028);
        }
        z.next -= dt;
        if (z.next <= 0 && dist(z, foe) < z.r) {
          z.next = 0.5;
          damage(bb, foe, z.owner.atk * 0.28, { quiet: true });
        }
      },
    });
  },

  mayin(b, u) {
    addZone(b, u, {
      kind: 'mine', x: u.x, y: u.y, r: 1.15, life: 12, arm: 0.5,
      update(bb, z, dt, foe) {
        z.arm -= dt;
        if (z.arm <= 0 && dist(z, foe) < z.r + RADIUS * 0.6) {
          z.life = 0;
          blast(bb, z.owner, z.x, z.y, 2.2, 2.1, { stagger: 0.45 });
        }
      },
    });
    const mines = b.zones.filter(z => z.kind === 'mine' && z.owner === u);
    if (mines.length > 3) mines[0].done = true;
  },

  zehirbulutu(b, u, foe) {
    addZone(b, u, {
      kind: 'poison', x: foe.x, y: foe.y, r: 2.7, life: 4, delay: 0.35,
      update: ticking(0.4, (bb, z, target) => damage(bb, target, z.owner.atk * 0.35, { slow: 0.5, quiet: true })),
    });
  },

  ayazsolugu(b, u, foe, aim) {
    u.casting = 0.3;
    addZone(b, u, { kind: 'frost', x: u.x, y: u.y, dir: aim, r: 6, life: 0.5 });
    later(b, 0.15, u, (bb, me, target) => {
      const to = norm(target.x - me.x, target.y - me.y);
      if (dist(me, target) < 6.2 && to.x * aim.x + to.y * aim.y > Math.cos(0.6)) {
        damage(bb, target, me.atk * 1.55, { stagger: 0.2, slow: 2.5 });
      }
    });
  },

  yildirim(b, u, foe, aim) {
    const x = u.x, y = u.y;
    for (let i = 1; i <= 6; i++) {
      later(b, i * 0.09, u, (bb, me) => {
        const zx = x + aim.x * i * 2, zy = y + aim.y * i * 2;
        addZone(bb, me, { kind: 'bolt', x: zx, y: zy, r: 1.3, life: 0.28 });
        const target = bb.sides[1 - me.side].active;
        if (!bb.zones.some(z => z.kind === 'boltHit' && z.owner === me) && dist({ x: zx, y: zy }, target) < 1.7) {
          addZone(bb, me, { kind: 'boltHit', x: zx, y: zy, life: 1 });
          damage(bb, target, me.atk * 1.7, { stagger: 0.8 });
        }
      });
    }
  },

  hortum(b, u, foe, aim) {
    addZone(b, u, {
      kind: 'tornado', x: u.x + aim.x * 1.5, y: u.y + aim.y * 1.5, r: 1.5, vx: aim.x * 4.5, vy: aim.y * 4.5, life: 3.2,
      update(bb, z, dt, target) {
        if (dist(z, target) < 4) pull(z, target, 4.5, dt);
        ticking(0.35, (b3, zz, t) => damage(b3, t, zz.owner.atk * 0.42, { quiet: true }))(bb, z, dt, target);
      },
    });
  },

  yuvarlanma(b, u, foe, aim) {
    u.casting = 0.25;
    later(b, 0.25, u, (bb, me) => {
      startDash(bb, me, aim, { duration: 0.8, speed: 18, dmg: 2.3, reach: 0.5, miss: 0.35, roll: true });
    });
  },

  sarmasikkanca(b, u, foe, aim) {
    shot(b, u, aim, 24, {
      kind: 'vine', r: 0.5, life: 0.5,
      onHit(bb, p, target) {
        if (!damage(bb, target, p.owner.atk * 1.35, { stagger: 0.6 })) return;
        const d = norm(p.owner.x - target.x, p.owner.y - target.y);
        const gap = Math.max(0, dist(p.owner, target) - 2);
        target.x = clampX(target.x + d.x * gap);
        target.y = clampY(target.y + d.y * gap);
      },
    });
  },

  donenbicak(b, u) {
    addZone(b, u, {
      kind: 'blades', x: u.x, y: u.y, r: 2.4, life: 3.5,
      update(bb, z, dt, target) {
        z.x = z.owner.x; z.y = z.owner.y;
        ticking(0.55, (b3, zz, t) => damage(b3, t, zz.owner.atk * 0.5))(bb, z, dt, target);
      },
    });
  },

  karadelik(b, u, foe) {
    addZone(b, u, {
      kind: 'blackhole', x: foe.x, y: foe.y, r: 4.5, life: 2.2, delay: 0.3,
      update: (bb, z, dt, target) => { if (dist(z, target) < z.r) pull(z, target, 4, dt); },
      onEnd: (bb, z) => blast(bb, z.owner, z.x, z.y, 2.4, 2.4, { kind: 'void', stagger: 0.4 }),
    });
  },
};
