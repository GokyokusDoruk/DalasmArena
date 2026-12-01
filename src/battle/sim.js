// Saf dövüş simülasyonu: DOM ve Three.js bilmez. Düzlem koordinatları (x, y).
import { SPECIES_BY_ID } from '../core/data.js';
import { maxHp, attack, teamCombos, arenaFactor } from '../core/rules.js';
import { ABILITIES } from './abilities.js';

export const ARENA = { w: 13, h: 7 };
export const RADIUS = 0.85;
export const DASH = { speed: 21, duration: 0.28, cd: 1.3, miss: 0.55, dmg: 1.5 };
export const MAX_DT = 0.05;

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function norm(x, y) {
  const d = Math.hypot(x, y);
  return d > 1e-6 ? { x: x / d, y: y / d } : { x: 1, y: 0 };
}
const clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));

export const PICKUP = { every: 10, radius: 0.7, heal: 0.15, powerTime: 8, gold: 20, kinds: ['heal', 'power', 'gold'] };

function toUnit(f, side, index, combos, arena) {
  const base = maxHp(f);
  const factor = arenaFactor(arena, f.element);
  const bonus = id => combos.get(id) ?? 0;
  const max = Math.round(base * factor * (1 + bonus('toprak')));
  return {
    uid: f.uid, species: f.species, element: f.element, rarity: f.rarity, level: f.level, side, index,
    maxHp: max, hp: Math.round(max * Math.min(1, f.hp / base)),
    atk: attack(f) * factor, speed: SPECIES_BY_ID[f.species].speed * factor,
    arenaFactor: factor,
    dealt: 1 + bonus('ates'),
    taken: 1 - bonus('su'),
    crit: 0.1 + bonus('hava'),
    x: 0, y: 0, dir: { x: side ? -1 : 1, y: 0 }, moving: false,
    dash: null, dashCd: 0, skillCd: 1, stagger: 0, slow: 0, shield: 0, invuln: 0, casting: 0,
    air: 0, hidden: false, leap: null, root: 0, power: 0, giant: 0, vuln: 0, bubble: 0, frozen: 0,
    kbx: 0, kby: 0,
  };
}

function place(u) {
  u.x = u.side ? 7 : -7;
  u.y = 0;
}

/** options: { arenaElement, pickups, foeBoost: rakibin can ve hasar çarpanı } */
export function createBattle(teamA, teamB, rng = Math.random, { arenaElement = null, pickups = true, foeBoost = 1 } = {}) {
  const sides = [teamA, teamB].map((team, side) => {
    const combos = teamCombos(team);
    const roster = team.map((f, i) => toUnit(f, side, i, combos, arenaElement));
    if (side === 1 && foeBoost !== 1) {
      for (const u of roster) {
        const ratio = u.hp / u.maxHp;
        u.maxHp = Math.round(u.maxHp * foeBoost);
        u.hp = Math.round(u.maxHp * ratio);
        u.atk *= foeBoost;
      }
    }
    roster.forEach(place);
    return { roster, active: roster[0], combos };
  });
  sides.forEach(s => { s.active.invuln = 0.8; });
  return {
    sides, rng, arena: ARENA, arenaElement, time: 0, nextId: 1,
    projectiles: [], zones: [], timers: [], events: [], over: false, winner: null,
    played: new Set([sides[0].active.uid]),
    pickups: pickups ? { next: PICKUP.every, item: null } : null,
    goldCollected: 0, stats: { dashHit: 0, skill: 0, pickup: 0 },
  };
}

export const foeOf = (b, u) => b.sides[1 - u.side].active;
export const emit = (b, type, data) => b.events.push({ type, ...data });
export const later = (b, delay, owner, fn) => b.timers.push({ t: delay, owner, fn });

export function addProjectile(b, owner, p) {
  const pr = { id: b.nextId++, owner, r: 0.35, life: 2, age: 0, hit: false, vx: 0, vy: 0, ...p };
  b.projectiles.push(pr);
  return pr;
}
export function addZone(b, owner, z) {
  const zone = { id: b.nextId++, owner, r: 2, life: 1, age: 0, delay: 0, tick: 0, next: 0, done: false, vx: 0, vy: 0, ...z };
  b.zones.push(zone);
  return zone;
}

export function damage(b, target, amount, { stagger = 0, knock = null, slow = 0, quiet = false } = {}) {
  if (target.hp <= 0 || target.invuln > 0 || target.air > 0 || b.sides[target.side].active !== target) return false;
  if (target.shield > 0) {
    emit(b, 'blocked', { x: target.x, y: target.y, side: target.side });
    return false;
  }
  const attacker = foeOf(b, target);
  const crit = !quiet && b.rng() < attacker.crit;
  const mods = attacker.dealt * (attacker.power > 0 ? 1.2 : 1) * (attacker.giant > 0 ? 1.25 : 1) *
    target.taken * (target.giant > 0 ? 0.7 : 1) * (target.vuln > 0 ? 1.35 : 1);
  const value = Math.max(1, Math.round(amount * mods * (0.9 + 0.2 * b.rng()) * (crit ? 1.5 : 1)));
  target.hp = Math.max(0, target.hp - value);
  target.stagger = Math.max(target.stagger, stagger);
  target.slow = Math.max(target.slow, slow);
  if (stagger > 0) target.dash = null;
  if (knock) { target.kbx += knock.x; target.kby += knock.y; }
  emit(b, 'hit', { x: target.x, y: target.y, side: target.side, amount: value, crit });
  return true;
}

export function heal(b, u, amount) {
  const value = Math.min(u.maxHp - u.hp, Math.round(amount));
  if (value <= 0 || u.hp <= 0) return;
  u.hp += value;
  emit(b, 'heal', { x: u.x, y: u.y, side: u.side, amount: value });
}

function startDash(b, u, dir, opts = {}) {
  u.dir = dir;
  u.dash = { t: opts.duration ?? DASH.duration, speed: opts.speed ?? DASH.speed, dmg: opts.dmg ?? DASH.dmg, reach: opts.reach ?? 0, miss: opts.miss ?? DASH.miss, roll: !!opts.roll, hit: false };
  emit(b, 'dash', { x: u.x, y: u.y, side: u.side, roll: !!opts.roll });
}
export { startDash };

function control(b, u, input, dt) {
  u.moving = false;
  if (u.stagger > 0 || u.casting > 0 || u.dash || u.leap || u.air > 0) return;
  const mag = Math.hypot(input.x, input.y);
  const foe = foeOf(b, u);
  if (mag > 0.1) u.dir = norm(input.x, input.y);
  if (input.skill && u.skillCd <= 0) {
    const ability = SPECIES_BY_ID[u.species].ability;
    u.skillCd = ability.cd;
    if (u.side === 0) b.stats.skill++;
    const aim = norm(foe.x - u.x, foe.y - u.y);
    u.dir = aim;
    emit(b, 'cast', { x: u.x, y: u.y, side: u.side, ability: ability.id });
    ABILITIES[ability.id](b, u, foe, aim);
    return;
  }
  if (input.dash && u.dashCd <= 0 && u.root <= 0) {
    u.dashCd = DASH.cd;
    startDash(b, u, mag > 0.1 ? norm(input.x, input.y) : norm(foe.x - u.x, foe.y - u.y));
    return;
  }
  if (mag > 0.1) {
    const v = u.speed * (u.slow > 0 ? 0.5 : 1) * Math.min(1, mag);
    u.x += u.dir.x * v * dt;
    u.y += u.dir.y * v * dt;
    u.moving = true;
  }
}

function physics(b, u, dt) {
  if (u.leap) {
    const l = u.leap;
    l.t = Math.min(l.dur, l.t + dt);
    const k = l.t / l.dur;
    u.x = clamp(l.from.x + (l.to.x - l.from.x) * k, ARENA.w - RADIUS);
    u.y = clamp(l.from.y + (l.to.y - l.from.y) * k, ARENA.h - RADIUS);
    u.kbx = u.kby = 0;
    if (l.t >= l.dur) {
      u.leap = null;
      u.air = 0;
      u.hidden = false;
      l.land?.(b, u, foeOf(b, u));
    }
    return;
  }
  if (u.dash) {
    u.x += u.dir.x * u.dash.speed * dt;
    u.y += u.dir.y * u.dash.speed * dt;
  }
  u.x += u.kbx * dt;
  u.y += u.kby * dt;
  const damp = Math.exp(-7 * dt);
  u.kbx *= damp;
  u.kby *= damp;
  u.x = clamp(u.x, ARENA.w - RADIUS);
  u.y = clamp(u.y, ARENA.h - RADIUS);
}

function contacts(b) {
  const [a, c] = b.sides.map(s => s.active);
  if (a.air > 0 || c.air > 0) return;
  const d = dist(a, c);
  const away = norm(c.x - a.x, c.y - a.y);
  const touching = u => d < RADIUS * 2 + (u.dash?.reach ?? 0);
  const live = u => u.dash && !u.dash.hit && touching(u);
  if (a.dash && c.dash && !a.dash.hit && !c.dash.hit && (touching(a) || touching(c))) {
    a.dash = c.dash = null;
    a.kbx -= away.x * 14; a.kby -= away.y * 14;
    c.kbx += away.x * 14; c.kby += away.y * 14;
    emit(b, 'clash', { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 });
    return;
  }
  for (const [u, v, s] of [[a, c, 1], [c, a, -1]]) {
    if (!live(u)) continue;
    u.dash.hit = true;
    const roll = u.dash.roll;
    const landed = damage(b, v, u.atk * u.dash.dmg, { stagger: 0.25, knock: { x: away.x * s * (roll ? 18 : 11), y: away.y * s * (roll ? 18 : 11) } });
    if (landed && u.side === 0) b.stats.dashHit++;
    emit(b, 'impact', { x: v.x, y: v.y, roll });
    if (!roll) { u.dash = null; u.kbx -= away.x * s * 6; u.kby -= away.y * s * 6; }
  }
  // Gövdeler iç içe geçmesin
  const overlap = RADIUS * 1.7 - dist(a, c);
  if (overlap > 0 && !a.dash && !c.dash) {
    a.x = clamp(a.x - away.x * overlap / 2, ARENA.w - RADIUS); a.y = clamp(a.y - away.y * overlap / 2, ARENA.h - RADIUS);
    c.x = clamp(c.x + away.x * overlap / 2, ARENA.w - RADIUS); c.y = clamp(c.y + away.y * overlap / 2, ARENA.h - RADIUS);
  }
}

function timersAndStatus(b, u, dt) {
  const keys = ['dashCd', 'skillCd', 'stagger', 'slow', 'shield', 'invuln', 'casting', 'root', 'power', 'giant', 'vuln', 'bubble', 'frozen'];
  for (const k of keys) u[k] = Math.max(0, u[k] - dt);
  if (u.dash) {
    u.dash.t -= dt;
    if (u.dash.t <= 0) {
      if (!u.dash.hit) {
        u.stagger = Math.max(u.stagger, u.dash.miss);
        emit(b, 'miss', { x: u.x, y: u.y, side: u.side });
      }
      u.dash = null;
    }
  }
}

function updateProjectiles(b, dt) {
  for (const p of b.projectiles) {
    p.age += dt;
    p.life -= dt;
    const foe = foeOf(b, p.owner);
    if (p.update) p.update(b, p, dt, foe);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (!p.hit && p.life > 0 && foe.air <= 0 && dist(p, foe) < p.r + RADIUS * 0.8) {
      if (foe.shield > 0 && !p.reflected) {
        p.reflected = true;
        p.owner = foe;
        p.vx = -p.vx * 1.3; p.vy = -p.vy * 1.3;
        p.update = null;
        p.life = 1.5;
        emit(b, 'reflect', { x: p.x, y: p.y });
        continue;
      }
      p.hit = true;
      p.onHit(b, p, foe);
      if (!p.pierce) p.life = 0;
    }
    if (p.bounce) {
      if (Math.abs(p.x) > ARENA.w - p.r && p.x * p.vx > 0) { p.vx = -p.vx; p.hit = false; }
      if (Math.abs(p.y) > ARENA.h - p.r && p.y * p.vy > 0) { p.vy = -p.vy; p.hit = false; }
    } else if (!p.pierce && (Math.abs(p.x) > ARENA.w + 1 || Math.abs(p.y) > ARENA.h + 1)) {
      p.onEnd?.(b, p);
      p.onEnd = null;
      p.life = 0;
    }
    if (p.life <= 0 && !p.hit) p.onEnd?.(b, p);
  }
  b.projectiles = b.projectiles.filter(p => p.life > 0);
}

function updateZones(b, dt) {
  for (const z of b.zones) {
    if (z.delay > 0) { z.delay -= dt; continue; }
    z.age += dt;
    z.x += z.vx * dt;
    z.y += z.vy * dt;
    z.update?.(b, z, dt, foeOf(b, z.owner));
    z.life -= dt;
    if (z.life <= 0) { z.onEnd?.(b, z, foeOf(b, z.owner)); z.done = true; }
  }
  b.zones = b.zones.filter(z => !z.done);
}

function resolveKos(b) {
  const dead = b.sides.filter(s => s.active.hp <= 0);
  if (!dead.length) return;
  const lost = [];
  for (const s of dead) {
    const u = s.active;
    emit(b, 'ko', { x: u.x, y: u.y, side: u.side, species: u.species });
    const mine = o => o.owner !== u;
    b.projectiles = b.projectiles.filter(mine);
    b.zones = b.zones.filter(mine);
    b.timers = b.timers.filter(mine);
    const next = s.roster.find(r => r.hp > 0);
    if (!next) { lost.push(u.side); continue; }
    s.active = next;
    place(next);
    next.invuln = 1.2;
    if (next.side === 0) b.played.add(next.uid);
    emit(b, 'enter', { x: next.x, y: next.y, side: next.side });
  }
  if (lost.length) {
    b.over = true;
    // Aynı anda düşerlerse oyuncu kaybeder.
    b.winner = lost.includes(0) ? 1 : 0;
  }
}

function spawnPickup(b) {
  const units = b.sides.map(s => s.active);
  let best = null;
  // Dövüşçülerin üstünde belirmesin: birkaç aday arasından ikisine de en uzak olanı seç.
  for (let i = 0; i < 12; i++) {
    const c = { x: (b.rng() * 2 - 1) * (ARENA.w - 1.5), y: (b.rng() * 2 - 1) * (ARENA.h - 1.2) };
    c.gap = Math.min(...units.map(u => dist(u, c)));
    if (!best || c.gap > best.gap) best = c;
    if (best.gap > 4) break;
  }
  const kind = PICKUP.kinds[Math.min(2, Math.floor(b.rng() * 3))];
  return { id: b.nextId++, kind, x: best.x, y: best.y };
}

function updatePickups(b, dt) {
  const p = b.pickups;
  if (!p) return;
  p.next -= dt;
  if (p.next <= 0) {
    p.next += PICKUP.every;
    p.item = spawnPickup(b);
    emit(b, 'spawn', { x: p.item.x, y: p.item.y, kind: p.item.kind });
  }
  const item = p.item;
  if (!item) return;
  const takers = b.sides.map(s => s.active)
    .filter(u => u.hp > 0 && u.air <= 0 && dist(u, item) < RADIUS + PICKUP.radius)
    .sort((a, c) => dist(a, item) - dist(c, item));
  const u = takers[0];
  if (!u) return;
  p.item = null;
  if (item.kind === 'heal') heal(b, u, u.maxHp * PICKUP.heal);
  if (item.kind === 'power') u.power = PICKUP.powerTime;
  if (item.kind === 'gold' && u.side === 0) b.goldCollected += PICKUP.gold;
  if (u.side === 0) b.stats.pickup++;
  emit(b, 'pickup', { x: item.x, y: item.y, side: u.side, kind: item.kind });
}

const NONE = { x: 0, y: 0, dash: false, skill: false };

export function step(b, dtRaw, inputA = NONE, inputB = NONE) {
  if (b.over) return;
  const dt = Math.min(MAX_DT, Math.max(0, dtRaw));
  b.time += dt;
  const units = b.sides.map(s => s.active);
  units.forEach((u, i) => control(b, u, i ? inputB : inputA, dt));
  units.forEach(u => physics(b, u, dt));
  contacts(b);
  updatePickups(b, dt);
  units.forEach(u => timersAndStatus(b, u, dt));
  for (const t of b.timers) t.t -= dt;
  const due = b.timers.filter(t => t.t <= 0);
  b.timers = b.timers.filter(t => t.t > 0);
  due.forEach(t => t.fn(b, t.owner, foeOf(b, t.owner)));
  updateProjectiles(b, dt);
  updateZones(b, dt);
  // Uzun süren maçlar bitsin: 90 sn sonra iki taraf da yavaşça erir.
  if (b.time > 90) for (const u of units) u.hp = Math.max(0, u.hp - u.maxHp * 0.02 * dt);
  resolveKos(b);
}
