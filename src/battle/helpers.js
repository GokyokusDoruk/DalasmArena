// Yeteneklerin ortak araçları.
import { addProjectile, damage, emit, dist, norm, ARENA, RADIUS } from './sim.js';

export const rotate = (v, a) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });
export const clampX = x => Math.max(-ARENA.w + RADIUS, Math.min(ARENA.w - RADIUS, x));
export const clampY = y => Math.max(-ARENA.h + RADIUS, Math.min(ARENA.h - RADIUS, y));

export function shot(b, u, dir, speed, extra) {
  return addProjectile(b, u, {
    x: u.x + dir.x * 1.1, y: u.y + dir.y * 1.1, vx: dir.x * speed, vy: dir.y * speed, ...extra,
  });
}
export const hitFor = (mult, opts) => (b, p, foe) => damage(b, foe, p.owner.atk * mult, typeof opts === 'function' ? opts(p) : opts);

/** Süre boyunca belli aralıklarla alan içindeki rakibe etki eder. */
export function ticking(interval, apply) {
  return (b, z, dt, foe) => {
    z.next -= dt;
    if (z.next <= 0 && dist(z, foe) < z.r + RADIUS * 0.5) {
      z.next = interval;
      apply(b, z, foe);
    }
  };
}
export const pull = (z, foe, strength, dt) => {
  if (foe.invuln > 0 || foe.shield > 0) return;
  const d = norm(z.x - foe.x, z.y - foe.y);
  const move = Math.min(strength * dt, dist(z, foe));
  foe.x = clampX(foe.x + d.x * move);
  foe.y = clampY(foe.y + d.y * move);
};
export function blast(b, owner, x, y, r, mult, opts = {}) {
  const foe = b.sides[1 - owner.side].active;
  emit(b, 'blast', { x, y, r, kind: opts.kind ?? 'fire' });
  if (dist({ x, y }, foe) < r + RADIUS * 0.5) {
    const d = norm(foe.x - x, foe.y - y);
    damage(b, foe, owner.atk * mult, { stagger: opts.stagger ?? 0.15, knock: { x: d.x * 8, y: d.y * 8 } });
  }
}

