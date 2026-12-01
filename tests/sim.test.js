import { describe, it, expect } from 'vitest';
import { SPECIES } from '../src/core/data.js';
import { createBattle, step, damage, DASH, PICKUP } from '../src/battle/sim.js';
import { createAi, aiInput } from '../src/battle/ai.js';

const seq = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const unit = (species, uid, element = 'ates') => ({ uid, species, element, rarity: 1, level: 1, xp: 0, hp: 9999 });
const IDLE = { x: 0, y: 0, dash: false, skill: false };
const DT = 1 / 60;

function duel(a = 'korpence', foeX = 5, teamB = ['kayaomuz']) {
  const b = createBattle([unit(a, 1)], teamB.map((s, i) => unit(s, 10 + i, ['su', 'hava', 'toprak'][i])), seq(7), { pickups: false });
  const [p, e] = b.sides.map(s => s.active);
  Object.assign(p, { x: 0, y: 0, invuln: 0, skillCd: 0 });
  Object.assign(e, { x: foeX, y: 0, invuln: 0, skillCd: 0 });
  return { b, p, e };
}
const run = (b, secs, inA = IDLE, inB = IDLE) => {
  for (let t = 0; t < secs && !b.over; t += DT) step(b, DT, inA, inB);
};

describe('dash', () => {
  it('hits an idle foe exactly once', () => {
    const { b, e } = duel('korpence', 3);
    const hits = [];
    step(b, DT, { ...IDLE, dash: true }, IDLE);
    for (let i = 0; i < 60; i++) { step(b, DT, IDLE, IDLE); }
    hits.push(...b.events.filter(ev => ev.type === 'hit' && ev.side === 1));
    expect(hits.length).toBe(1);
    expect(e.hp).toBeLessThan(e.maxHp);
  });
  it('walking into the foe does no damage', () => {
    const { b, p, e } = duel('korpence', 3);
    run(b, 1.5, { ...IDLE, x: 1 });
    expect(e.hp).toBe(e.maxHp);
    expect(p.hp).toBe(p.maxHp);
  });
  it('miss staggers the dasher', () => {
    const { b, p } = duel('korpence', 12);
    step(b, DT, { ...IDLE, x: -1, dash: true }, IDLE);
    run(b, DASH.duration + 0.02);
    expect(p.stagger).toBeGreaterThan(0);
    const x = p.x;
    run(b, 0.2, { ...IDLE, x: 1 });
    expect(p.x).toBeCloseTo(x, 5);
  });
  it('dash against dash bounces with no damage', () => {
    const { b, p, e } = duel('korpence', 4);
    step(b, DT, { ...IDLE, dash: true }, { ...IDLE, dash: true });
    run(b, 0.6);
    expect([p.hp, e.hp]).toEqual([p.maxHp, e.maxHp]);
    expect(b.events.some(ev => ev.type === 'clash')).toBe(true);
  });
});

describe('abilities', () => {
  it('cooldown blocks an immediate second cast', () => {
    const { b } = duel('korpence');
    step(b, DT, { ...IDLE, skill: true }, IDLE);
    step(b, DT, { ...IDLE, skill: true }, IDLE);
    expect(b.events.filter(ev => ev.type === 'cast').length).toBe(1);
  });
  const close = { mayin: 1.6, donenbicak: 2.2, yersarsintisi: 4, ayazsolugu: 3.5, devlesme: 2.2, gerisarma: 2.4, lazercarki: 4 };
  for (const s of SPECIES.filter(s => s.ability.id !== 'yansitma')) {
    it(`${s.ability.id} damages an idle foe`, () => {
      const { b, e } = duel(s.id, close[s.ability.id] ?? 5);
      step(b, DT, { ...IDLE, skill: true }, IDLE);
      run(b, 5);
      expect(e.hp).toBeLessThan(e.maxHp);
    });
  }
  it('yansitma blocks damage and reflects a projectile', () => {
    const { b, p, e } = duel('celikzirh', 5, ['korpence']);
    step(b, DT, { ...IDLE, skill: true }, { ...IDLE, skill: true });
    run(b, 2);
    expect(p.hp).toBe(p.maxHp);
    expect(e.hp).toBeLessThan(e.maxHp);
  });
  it('sifacicegi heals the caster', () => {
    const { b, p } = duel('ciceksirin', 12);
    p.hp = 100;
    step(b, DT, { ...IDLE, skill: true }, IDLE);
    run(b, 5);
    expect(p.hp).toBeGreaterThan(100);
    expect(p.hp).toBeLessThanOrEqual(p.maxHp);
  });
});

describe('match flow', () => {
  it('KO brings the next fighter, last KO ends the match', () => {
    const { b, e } = duel('korpence', 3, ['kayaomuz', 'aykanat']);
    e.hp = 1;
    step(b, DT, { ...IDLE, dash: true }, IDLE);
    run(b, 0.5);
    expect(b.sides[1].active.species).toBe('aykanat');
    expect(b.over).toBe(false);
    b.sides[1].active.hp = 0;
    step(b, DT, IDLE, IDLE);
    expect(b.over).toBe(true);
    expect(b.winner).toBe(0);
  });
  it('simultaneous final KO is a player loss', () => {
    const { b, p, e } = duel();
    p.hp = 0; e.hp = 0;
    step(b, DT, IDLE, IDLE);
    expect(b.winner).toBe(1);
  });
  it('a huge dt is clamped', () => {
    const { b, p } = duel('korpence', 12);
    step(b, 30, { ...IDLE, x: -1 }, IDLE);
    expect(Math.abs(p.x)).toBeLessThan(1);
  });
  it('injured fighters start with their remaining hp', () => {
    const b = createBattle([{ ...unit('korpence', 1), hp: 40 }], [unit('kayaomuz', 2)], seq());
    expect(b.sides[0].active.hp).toBe(40);
  });
  it('AI vs AI always terminates and stays inside the arena', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = seq(seed * 31);
      const team = o => [0, 1, 2, 3].map(i => unit(SPECIES[(seed * 3 + i + o) % 40].id, o * 10 + i, ['ates', 'su', 'toprak', 'hava'][(i * seed + o) % 4]));
      const b = createBattle(team(0), team(7), rng, { arenaElement: ['ates', 'su', 'toprak', 'hava'][seed % 4] });
      const ais = [createAi(rng), createAi(rng)];
      let t = 0;
      while (!b.over && t < 600) {
        step(b, DT, aiInput(b, 0, DT, ais[0]), aiInput(b, 1, DT, ais[1]));
        for (const s of b.sides) {
          expect(Math.abs(s.active.x)).toBeLessThanOrEqual(b.arena.w);
          expect(Math.abs(s.active.y)).toBeLessThanOrEqual(b.arena.h);
          expect(Number.isFinite(s.active.x + s.active.y + s.active.hp)).toBe(true);
        }
        b.events.length = 0;
        t += DT;
      }
      expect(b.over).toBe(true);
    }
  });
});

describe('elements and arena', () => {
  const team = (...elements) => elements.map((e, i) => unit('korpence', i + 1, e));
  const make = (a, b = team('su'), opts = {}) => createBattle(a, b, seq(3), { pickups: false, ...opts });
  const first = b => b.sides[0].active;
  const plain = first(make(team('ates', 'su', 'hava')));

  it('earth combo scales hp with the number of earth fighters and keeps the hp ratio', () => {
    for (const [elements, bonus] of [[['toprak', 'toprak', 'su', 'ates'], 0.10], [['toprak', 'toprak', 'toprak', 'su'], 0.15], [['toprak', 'toprak', 'toprak', 'toprak'], 0.20]]) {
      const u = first(make(team(...elements)));
      expect(u.maxHp).toBe(Math.round(plain.maxHp * (1 + bonus)));
      expect(u.hp).toBe(u.maxHp);
    }
  });
  it('fire, water and air combos set damage, reduction and crit', () => {
    expect(first(make(team('ates', 'ates', 'su'))).dealt).toBeCloseTo(1.1);
    expect(first(make(team('su', 'su', 'su', 'ates'))).taken).toBeCloseTo(0.85);
    expect(first(make(team('hava', 'hava', 'hava', 'hava'))).crit).toBeCloseTo(0.3);
    const both = first(make(team('ates', 'ates', 'su', 'su')));
    expect([both.dealt, both.taken]).toEqual([1.1, 0.9]);
    expect([plain.dealt, plain.taken, plain.crit]).toEqual([1, 1, 0.1]);
  });
  it('arena changes hp, attack and speed by 10% for the matched and beaten element', () => {
    const b = make(team('ates'), team('su'), { arenaElement: 'ates' });
    const [fire, water] = b.sides.map(s => s.active);
    const base = make(team('ates'), team('su')).sides.map(s => s.active);
    expect(fire.atk).toBeCloseTo(base[0].atk * 1.1);
    expect(fire.speed).toBeCloseTo(base[0].speed * 1.1);
    expect(fire.maxHp).toBe(Math.round(base[0].maxHp * 1.1));
    expect(water.atk).toBeCloseTo(base[1].atk * 0.9);
    expect(water.maxHp).toBe(Math.round(base[1].maxHp * 0.9));
  });
  it('damage modifiers apply', () => {
    const lost = (a, d) => {
      const b = createBattle(a, d, () => 0.5, { pickups: false });
      const t = b.sides[1].active; t.invuln = 0;
      damage(b, t, 100);
      return t.maxHp - t.hp;
    };
    expect(lost(team('ates'), team('su'))).toBe(100);
    expect(lost(team('ates', 'ates'), team('su'))).toBe(110);
    expect(lost(team('ates'), team('su', 'su'))).toBe(90);
  });
});

describe('field pickups', () => {
  const start = () => {
    const b = createBattle([unit('korpence', 1)], [unit('kayaomuz', 2, 'su')], seq(9));
    for (const s of b.sides) s.active.skillCd = 99;
    return b;
  };
  it('spawns one every 10 seconds away from both fighters', () => {
    const b = start();
    run(b, PICKUP.every - 0.2);
    expect(b.pickups.item).toBeNull();
    run(b, 0.4);
    const item = b.pickups.item;
    expect(PICKUP.kinds).toContain(item.kind);
    for (const s of b.sides) expect(Math.hypot(s.active.x - item.x, s.active.y - item.y)).toBeGreaterThan(3);
    const id = item.id;
    run(b, PICKUP.every);
    expect(b.pickups.item.id).not.toBe(id);
  });
  const touch = (b, side, kind) => {
    const u = b.sides[side].active;
    b.pickups.item = { id: 99, kind, x: u.x, y: u.y };
    step(b, DT, IDLE, IDLE);
    return u;
  };
  it('heal, power and gold go to whoever touches it', () => {
    const b = start();
    b.sides[0].active.hp = 100;
    expect(touch(b, 0, 'heal').hp).toBe(100 + Math.round(b.sides[0].active.maxHp * 0.15));
    expect(touch(b, 0, 'power').power).toBeGreaterThan(7.9);
    touch(b, 0, 'gold');
    expect(b.goldCollected).toBe(20);
    touch(b, 1, 'gold');
    expect(b.goldCollected).toBe(20);
    expect(b.pickups.item).toBeNull();
  });
});

describe('new control effects', () => {
  it('quicksand blocks dashing', () => {
    const { b, e } = duel('kumyutan', 5);
    step(b, DT, { ...IDLE, skill: true }, IDLE);
    run(b, 0.6);
    step(b, DT, IDLE, { ...IDLE, dash: true });
    expect(e.dash).toBeNull();
  });
  it('silence delays the foe ability', () => {
    const { b, e } = duel('gurleyen', 4);
    step(b, DT, { ...IDLE, skill: true }, IDLE);
    run(b, 1);
    expect(e.skillCd).toBeGreaterThan(2);
  });
  it('a leaping fighter cannot be hurt', () => {
    const { b, p } = duel('goksicrar', 5);
    step(b, DT, { ...IDLE, skill: true }, IDLE);
    expect(damage(b, p, 500)).toBe(false);
    run(b, 1.2);
    expect(p.air).toBe(0);
    expect(p.leap).toBeNull();
  });
});

describe('enemy boost', () => {
  const make = foeBoost => createBattle([unit('korpence', 1)], [unit('kayaomuz', 2, 'su')], seq(3), { pickups: false, foeBoost });
  it('raises only the enemy hp and attack by 10%', () => {
    const [p, e] = make(1).sides.map(s => s.active);
    const [bp, be] = make(1.1).sides.map(s => s.active);
    expect([bp.maxHp, bp.atk]).toEqual([p.maxHp, p.atk]);
    expect(be.maxHp).toBe(Math.round(e.maxHp * 1.1));
    expect(be.hp).toBe(be.maxHp);
    expect(be.atk).toBeCloseTo(e.atk * 1.1);
    expect(be.speed).toBe(e.speed);
  });
});
