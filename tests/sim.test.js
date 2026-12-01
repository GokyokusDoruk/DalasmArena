import { describe, it, expect } from 'vitest';
import { SPECIES } from '../src/core/data.js';
import { createBattle, step, DASH } from '../src/battle/sim.js';
import { createAi, aiInput } from '../src/battle/ai.js';

const seq = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const unit = (species, uid) => ({ uid, species, rarity: 1, level: 1, xp: 0, hp: 9999 });
const IDLE = { x: 0, y: 0, dash: false, skill: false };
const DT = 1 / 60;

function duel(a = 'korpence', foeX = 5, teamB = ['kayaomuz']) {
  const b = createBattle([unit(a, 1)], teamB.map((s, i) => unit(s, 10 + i)), seq(7));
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
  const close = { mayin: 1.6, donenbicak: 2.2, yersarsintisi: 4, ayazsolugu: 3.5 };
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
    for (let seed = 1; seed <= 10; seed++) {
      const rng = seq(seed * 31);
      const team = o => [0, 1, 2].map(i => unit(SPECIES[(seed * 3 + i + o) % 20].id, o * 10 + i));
      const b = createBattle(team(0), team(7), rng);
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
