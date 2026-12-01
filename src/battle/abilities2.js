// İkinci yetenek seti (20). İmza: (battle, caster, foe, aim).
import { addProjectile, addZone, damage, heal, later, emit, dist, norm, ARENA, RADIUS } from './sim.js';
import { shot, hitFor, ticking, pull, blast, rotate, clampX, clampY } from './helpers.js';

const control = (target, key, time) => {
  target[key] = Math.max(target[key], time);
  target.stagger = Math.max(target.stagger, time);
  target.dash = null;
};

/** Sahibini hedefe doğru havalandırır; havadayken vurulamaz. */
function leap(u, to, dur, land, hidden = false) {
  u.air = dur + 0.05;
  u.hidden = hidden;
  u.dash = null;
  u.leap = { from: { x: u.x, y: u.y }, to: { x: clampX(to.x), y: clampY(to.y) }, t: 0, dur, land };
}

export const ABILITIES_2 = {
  sekenkure(b, u, foe, aim) {
    shot(b, u, aim, 12, { kind: 'bouncer', r: 0.55, life: 4, pierce: true, bounce: true, onHit: hitFor(1.25) });
  },

  ikizyanilsama(b, u, foe, aim) {
    for (const s of [-1, 1]) {
      shot(b, u, rotate(aim, s * 1.35), 11, {
        kind: 'phantom', species: u.species, r: 0.6, life: 2.4, onHit: hitFor(1.05, { stagger: 0.25 }),
        update(bb, p, dt, target) {
          const want = norm(target.x - p.x, target.y - p.y);
          const turn = Math.min(1, dt * (p.age < 0.25 ? 0.5 : 4.5));
          p.vx += (want.x * 11 - p.vx) * turn;
          p.vy += (want.y * 11 - p.vy) * turn;
        },
      });
    }
  },

  zamankapani(b, u, foe) {
    addZone(b, u, {
      kind: 'timetrap', x: foe.x, y: foe.y, r: 2.3, life: 1,
      onEnd(bb, z, target) {
        emit(bb, 'blast', { x: z.x, y: z.y, r: z.r, kind: 'time' });
        if (dist(z, target) < z.r + RADIUS * 0.5 && damage(bb, target, z.owner.atk * 1.5)) control(target, 'frozen', 1.6);
      },
    });
  },

  takas(b, u, foe) {
    emit(b, 'blink', { x: u.x, y: u.y });
    emit(b, 'blink', { x: foe.x, y: foe.y });
    if (foe.air <= 0 && foe.shield <= 0) {
      [u.x, foe.x] = [foe.x, u.x];
      [u.y, foe.y] = [foe.y, u.y];
    }
    u.dir = norm(foe.x - u.x, foe.y - u.y);
    addZone(b, u, { kind: 'swaplink', x: u.x, y: u.y, tx: foe.x, ty: foe.y, life: 0.45 });
    damage(b, foe, u.atk * 1.45, { stagger: 0.7 });
  },

  kiskacduvar(b, u, foe, aim) {
    const across = { x: -aim.y, y: aim.x };
    const cx = foe.x, cy = foe.y;
    let struck = false;
    for (const s of [-1, 1]) {
      addZone(b, u, {
        kind: 'clamp', x: cx + across.x * s * 4, y: cy + across.y * s * 4, dir: aim, r: 1, life: 0.85,
        vx: -across.x * s * 5, vy: -across.y * s * 5,
        onEnd(bb, z, target) {
          if (struck || s < 0) return;
          struck = true;
          emit(bb, 'blast', { x: cx, y: cy, r: 2, kind: 'rock' });
          if (dist({ x: cx, y: cy }, target) < 2.1) damage(bb, target, z.owner.atk * 2.1, { stagger: 0.8 });
        },
      });
    }
  },

  atlayis(b, u, foe) {
    const to = { x: foe.x, y: foe.y };
    addZone(b, u, { kind: 'landing', x: to.x, y: to.y, r: 2.5, life: 0.75 });
    leap(u, to, 0.75, (bb, me) => blast(bb, me, me.x, me.y, 2.5, 2.2, { kind: 'rock', stagger: 0.5 }));
  },

  canemme(b, u, foe) {
    addZone(b, u, {
      kind: 'drain', x: u.x, y: u.y, tx: foe.x, ty: foe.y, r: 8, life: 2.8,
      update(bb, z, dt, target) {
        z.x = z.owner.x; z.y = z.owner.y; z.tx = target.x; z.ty = target.y;
        if (dist(z.owner, target) > z.r) { z.life = 0; return; }
        z.next -= dt;
        if (z.next <= 0) {
          z.next = 0.4;
          if (damage(bb, target, z.owner.atk * 0.34, { quiet: true })) heal(bb, z.owner, z.owner.atk * 0.28);
        }
      },
    });
  },

  kule(b, u, foe, aim) {
    for (const z of b.zones) if (z.kind === 'turret' && z.owner === u) z.done = true;
    addZone(b, u, {
      kind: 'turret', x: clampX(u.x + aim.x * 1.2), y: clampY(u.y + aim.y * 1.2), life: 6, aimX: aim.x, aimY: aim.y,
      update(bb, z, dt, target) {
        const d = norm(target.x - z.x, target.y - z.y);
        z.aimX = d.x; z.aimY = d.y;
        z.next -= dt;
        if (z.next <= 0 && dist(z, target) < 12) {
          z.next = 0.75;
          addProjectile(bb, z.owner, { kind: 'bolt_arrow', x: z.x, y: z.y, vx: d.x * 16, vy: d.y * 16, r: 0.25, life: 1, onHit: hitFor(0.45) });
        }
      },
    });
  },

  devlesme(b, u) {
    u.giant = 5.5;
    u.casting = 0.3;
    blast(b, u, u.x, u.y, 2.6, 0.9, { kind: 'nature', stagger: 0.3 });
    addZone(b, u, {
      kind: 'giant', x: u.x, y: u.y, r: 2.4, life: 5.5, next: 0.8,
      update(bb, z, dt, target) {
        z.x = z.owner.x; z.y = z.owner.y;
        ticking(0.8, (b3, zz, t) => damage(b3, t, zz.owner.atk * 0.4))(bb, z, dt, target);
      },
    });
  },

  lanetmuhru(b, u, foe, aim) {
    shot(b, u, aim, 18, {
      kind: 'curse', r: 0.5,
      onHit(bb, p, target) {
        if (!damage(bb, target, p.owner.atk * 1.1)) return;
        target.vuln = 5;
        addZone(bb, p.owner, {
          kind: 'sigil', x: target.x, y: target.y, life: 5,
          update: (b3, z, dt, t) => { z.x = t.x; z.y = t.y; if (t !== target) z.life = 0; },
        });
      },
    });
  },

  susturma(b, u) {
    u.casting = 0.3;
    addZone(b, u, {
      kind: 'roar', x: u.x, y: u.y, r: 0.6, life: 0.5, struck: false,
      update(bb, z, dt, target) {
        z.r += 13 * dt;
        if (!z.struck && dist(z, target) < z.r) {
          z.struck = true;
          if (damage(bb, target, z.owner.atk * 1.35, { stagger: 0.35 })) {
            target.skillCd = Math.max(target.skillCd, 0) + 3.5;
            emit(bb, 'silence', { x: target.x, y: target.y, side: target.side });
          }
        }
      },
    });
  },

  balonhapsi(b, u, foe, aim) {
    shot(b, u, aim, 7.5, {
      kind: 'bubble', r: 0.85, life: 2.4,
      update(bb, p, dt, target) {
        const want = norm(target.x - p.x, target.y - p.y);
        p.vx += (want.x * 7.5 - p.vx) * dt * 1.4;
        p.vy += (want.y * 7.5 - p.vy) * dt * 1.4;
      },
      onHit(bb, p, target) {
        if (!damage(bb, target, p.owner.atk * 1.2)) return;
        control(target, 'bubble', 1.8);
        addZone(bb, p.owner, {
          kind: 'prison', x: target.x, y: target.y, life: 1.8,
          update: (b3, z, dt, t) => { z.x = t.x; z.y = t.y; if (t !== target) z.life = 0; },
        });
      },
    });
  },

  isikyagmuru(b, u) {
    for (let i = 0; i < 14; i++) {
      later(b, 0.15 + i * 0.17, u, (bb, me, target) => {
        // Her üç damladan biri rakibi hedefler, diğerleri çevresine yağar.
        const spread = i % 3 === 0 ? 0 : 4.2;
        const x = clampX(target.x + (bb.rng() * 2 - 1) * spread);
        const y = clampY(target.y + (bb.rng() * 2 - 1) * spread);
        addZone(bb, me, { kind: 'drop', x, y, r: 1.15, life: 0.45, onEnd: (b3, z) => blast(b3, z.owner, z.x, z.y, z.r, 0.5, { kind: 'light', stagger: 0 }) });
      });
    }
  },

  kumbatakligi(b, u, foe) {
    addZone(b, u, {
      kind: 'quicksand', x: foe.x, y: foe.y, r: 3.2, life: 4.5, delay: 0.25,
      update(bb, z, dt, target) {
        if (dist(z, target) < z.r && target.air <= 0 && target.shield <= 0) {
          target.slow = Math.max(target.slow, 0.15);
          target.root = Math.max(target.root, 0.15);
          pull(z, target, 1.4, dt);
        }
        ticking(0.6, (b3, zz, t) => damage(b3, t, zz.owner.atk * 0.34, { quiet: true }))(bb, z, dt, target);
      },
    });
  },

  gerisarma(b, u) {
    const mark = { x: u.x, y: u.y, hp: u.hp };
    blast(b, u, u.x, u.y, 3, 0.8, { kind: 'time', stagger: 0.2 });
    addZone(b, u, {
      kind: 'rewind', x: mark.x, y: mark.y, r: 3, life: 2.4,
      onEnd(bb, z) {
        const me = z.owner;
        blast(bb, me, me.x, me.y, 3, 0.9, { kind: 'time' });
        emit(bb, 'blink', { x: me.x, y: me.y });
        me.x = mark.x; me.y = mark.y;
        emit(bb, 'blink', { x: me.x, y: me.y });
        heal(bb, me, Math.max(0, mark.hp - me.hp) * 0.6);
        blast(bb, me, me.x, me.y, 3, 0.9, { kind: 'time' });
      },
    });
  },

  lazercarki(b, u, foe, aim) {
    const start = Math.atan2(aim.y, aim.x) - 0.9;
    u.casting = 0.3;
    addZone(b, u, {
      kind: 'laserwheel', x: u.x, y: u.y, r: 7, angle: start, life: 2.4,
      update(bb, z, dt, target) {
        z.x = z.owner.x; z.y = z.owner.y;
        z.angle += 3.3 * dt;
        z.next -= dt;
        const rx = target.x - z.x, ry = target.y - z.y;
        const d = Math.hypot(rx, ry);
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(ry, rx) - z.angle), Math.cos(Math.atan2(ry, rx) - z.angle)));
        if (z.next <= 0 && d < z.r && off * d < 0.9) {
          z.next = 0.6;
          damage(bb, target, z.owner.atk * 1.1, { stagger: 0.2 });
        }
      },
    });
  },

  yeralti(b, u, foe) {
    emit(b, 'blast', { x: u.x, y: u.y, r: 1.4, kind: 'rock' });
    leap(u, foe, 0.9, (bb, me) => blast(bb, me, me.x, me.y, 2.3, 2.1, { kind: 'rock', stagger: 0.6 }), true);
    addZone(b, u, {
      kind: 'burrow', x: u.x, y: u.y, life: 0.9,
      update(bb, z) { z.x = z.owner.x; z.y = z.owner.y; },
    });
  },

  miknatis(b, u, foe) {
    addZone(b, u, { kind: 'repel', x: u.x, y: u.y, r: 6, life: 0.45 });
    if (dist(u, foe) < 6.2) {
      const d = norm(foe.x - u.x, foe.y - u.y);
      // Duvara yakınsa çarpma hasarı eklenir.
      const wall = Math.abs(foe.x + d.x * 3.5) > ARENA.w - RADIUS || Math.abs(foe.y + d.y * 3.5) > ARENA.h - RADIUS;
      damage(b, foe, u.atk * (wall ? 2.2 : 1.4), { stagger: wall ? 0.8 : 0.3, knock: { x: d.x * 30, y: d.y * 30 } });
    }
  },

  kristalizi(b, u, foe, aim) {
    const tip = { x: u.x + aim.x, y: u.y + aim.y };
    let hit = false;
    for (let i = 0; i < 9; i++) {
      later(b, 0.1 + i * 0.13, u, (bb, me, target) => {
        // Her kristal rakibin o anki yerine doğru bir adım yürür.
        const d = norm(target.x - tip.x, target.y - tip.y);
        const stepLength = Math.min(1.45, dist(tip, target));
        tip.x += d.x * stepLength; tip.y += d.y * stepLength;
        addZone(bb, me, { kind: 'crystal', x: tip.x, y: tip.y, r: 1, life: 0.6 });
        if (!hit && dist(tip, target) < 1.2) hit = damage(bb, target, me.atk * 1.65, { stagger: 0.5 });
      });
    }
  },

  infaz(b, u, foe, aim) {
    u.dir = aim;
    const reach = Math.min(7, Math.max(0, dist(u, foe) - 1.4));
    emit(b, 'dash', { x: u.x, y: u.y, side: u.side });
    leap(u, { x: u.x + aim.x * reach, y: u.y + aim.y * reach }, 0.22, (bb, me, target) => {
      addZone(bb, me, { kind: 'execute', x: target.x, y: target.y, life: 0.3 });
      const missing = 1 - target.hp / target.maxHp;
      if (dist(me, target) < 2.6) damage(bb, target, me.atk * (1.2 + 2.2 * missing), { stagger: 0.3 });
    });
  },
};
