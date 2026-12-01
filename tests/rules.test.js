import { describe, it, expect } from 'vitest';
import * as R from '../src/core/rules.js';
import { SPECIES, RARITIES } from '../src/core/data.js';
import { load, save, KEY } from '../src/core/save.js';

const seq = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mem = (init = {}) => ({ getItem: k => init[k] ?? null, setItem: (k, v) => { init[k] = String(v); } });
const add = (s, species, rarity, extra = {}) => {
  const f = R.makeFighter(s, species, rarity); Object.assign(f, extra); s.fighters.push(f); return f;
};

describe('data', () => {
  it('20 species with unique ids/abilities, 10 rarities', () => {
    expect(SPECIES.length).toBe(20);
    expect(new Set(SPECIES.map(s => s.id)).size).toBe(20);
    expect(new Set(SPECIES.map(s => s.ability.id)).size).toBe(20);
    expect(RARITIES.map(r => r.weight)).toEqual([300,250,160,100,75,50,35,20,8,2]);
  });
});

describe('rarity weights', () => {
  it('level 10 moves 100 points from junk to tiers 3..10', () => {
    const w = R.rarityWeights(10);
    expect(w[0]).toBe(200); expect(w[1]).toBe(250);
    expect(w[9]).toBeCloseTo(2 * 550 / 450, 5);
    expect(w.reduce((a, b) => a + b)).toBeCloseTo(1000, 5);
    expect(R.rarityWeights(0).reduce((a, b) => a + b)).toBeCloseTo(1000, 5);
  });
  it('roll respects boundaries', () => {
    const w = R.rarityWeights(0);
    expect(R.rollRarity(w, () => 0)).toBe(0);
    expect(R.rollRarity(w, () => 0.2999)).toBe(0);
    expect(R.rollRarity(w, () => 0.3)).toBe(1);
    expect(R.rollRarity(w, () => 0.9999)).toBe(9);
  });
});

describe('new game', () => {
  it('3 distinct common starters in team, 200 gold, 3 offers', () => {
    const s = R.newGame(seq());
    expect(s.gold).toBe(200);
    expect(s.fighters.length).toBe(3);
    expect(new Set(s.fighters.map(f => f.species)).size).toBe(3);
    expect(s.fighters.every(f => f.rarity === 1 && f.hp === R.maxHp(f))).toBe(true);
    expect(s.team.length).toBe(3);
    expect(s.shop.length).toBe(3);
  });
});

describe('merge', () => {
  it('needs 5, keeps best level, moves team slot', () => {
    const s = R.newGame(seq());
    const id = s.fighters[0].species;
    for (let i = 0; i < 3; i++) add(s, id, 1);
    expect(R.merge(s, id, 1)).toBeNull();
    add(s, id, 1, { level: 4, xp: 7 });
    const out = R.merge(s, id, 1);
    expect(out).toMatchObject({ species: id, rarity: 2, level: 4, xp: 7 });
    expect(out.hp).toBe(R.maxHp(out));
    expect(s.fighters.filter(f => f.species === id)).toEqual([out]);
    expect(s.team[0]).toBe(out.uid);
    expect(new Set(s.team).size).toBe(s.team.length);
  });
  it('several consumed team members leave one slot', () => {
    const s = R.newGame(seq());
    s.fighters = []; s.team = [];
    for (let i = 0; i < 5; i++) add(s, SPECIES[0].id, 0);
    s.team = s.fighters.slice(0, 3).map(f => f.uid);
    const out = R.merge(s, SPECIES[0].id, 0);
    expect(s.team).toEqual([out.uid]);
  });
  it('cosmic never merges', () => {
    const s = R.newGame(seq());
    for (let i = 0; i < 5; i++) add(s, SPECIES[0].id, 9);
    expect(R.merge(s, SPECIES[0].id, 9)).toBeNull();
    expect(R.mergeGroups(s)).toEqual([]);
  });
});

describe('shop', () => {
  it('buys once, rejects when poor', () => {
    const s = R.newGame(seq());
    s.shop[0] = { species: SPECIES[0].id, rarity: 0, sold: false };
    s.shop[1] = { species: SPECIES[1].id, rarity: 9, sold: false };
    expect(R.buy(s, 0)).toBeTruthy();
    expect(s.gold).toBe(160);
    expect(R.buy(s, 0)).toBeNull();
    expect(R.buy(s, 1)).toBeNull();
    expect(s.gold).toBe(160);
  });
});

describe('centers', () => {
  it('upgrade costs 300*target and caps at 10', () => {
    const s = R.newGame(seq()); s.gold = 100000;
    expect(R.upgrade(s, 'physio')).toBe(true);
    expect(s.gold).toBe(99700);
    for (let i = 0; i < 20; i++) R.upgrade(s, 'physio');
    expect(s.centers.physio).toBe(10);
    expect(s.gold).toBe(100000 - 300 * 55);
  });
});

describe('finishMatch', () => {
  it('heals everyone 50% (70% at lvl10), capped, benched too', () => {
    for (const [lvl, frac] of [[0, 0.5], [10, 0.7]]) {
      const s = R.newGame(seq()); s.centers.physio = lvl;
      const bench = add(s, SPECIES[5].id, 0, { hp: 0 });
      const [a, b] = s.fighters;
      R.finishMatch(s, { won: false, hp: { [a.uid]: 0, [b.uid]: 0.9 }, played: [a.uid, b.uid] }, seq());
      expect(bench.hp).toBe(Math.round(R.maxHp(bench) * frac));
      expect(a.hp / R.maxHp(a)).toBeCloseTo(frac, 1);
      expect(b.hp).toBe(R.maxHp(b));
    }
  });
  it('gives gold, free fighter, xp, refreshes shop', () => {
    const s = R.newGame(seq()); s.shop[0].sold = true;
    const r = R.finishMatch(s, { won: true, hp: {}, played: [s.team[0]] }, seq(5));
    expect(r.gold).toBe(150); expect(s.gold).toBe(350);
    expect(s.fighters).toContain(r.freeFighter);
    expect(s.shop.every(o => !o.sold)).toBe(true);
    expect(s.wins).toBe(1);
    const [p, bench] = s.fighters;
    expect(p.level * 1000 + p.xp).toBeGreaterThan(bench.level * 1000 + bench.xp);
  });
  it('level caps at 10', () => {
    const s = R.newGame(seq());
    for (let i = 0; i < 300; i++) R.finishMatch(s, { won: true, hp: {}, played: s.team }, seq(i + 1));
    expect(Math.max(...s.fighters.map(f => f.level))).toBe(10);
  });
});

describe('team', () => {
  it('not ready with 0 hp or empty team', () => {
    const s = R.newGame(seq());
    expect(R.teamReady(s)).toBe(true);
    s.fighters[0].hp = 0; expect(R.teamReady(s)).toBe(false);
    s.team = []; expect(R.teamReady(s)).toBe(false);
  });
});

describe('save', () => {
  it('round trips', () => {
    const st = mem(), s = R.newGame(seq()); s.gold = 999; save(st, s);
    expect(load(st, seq()).gold).toBe(999);
  });
  it('corrupt or old data gives a new game', () => {
    for (const bad of ['{{', 'null', '{"gold":5}', JSON.stringify({ v: 1, gold: 1, fighters: [{ species: 'yok' }], team: [], shop: [], centers: {} })])
      expect(load(mem({ [KEY]: bad }), seq()).gold).toBe(200);
  });
});

describe('enemy team', () => {
  it('3 distinct species within 1 of team average, full hp', () => {
    const s = R.newGame(seq());
    s.fighters.forEach(f => Object.assign(f, { rarity: 5, level: 6 }));
    for (let i = 1; i < 30; i++) {
      const e = R.makeEnemyTeam(s, seq(i * 13));
      expect(new Set(e.map(f => f.species)).size).toBe(3);
      expect(e.every(f => Math.abs(f.rarity - 5) <= 1 && Math.abs(f.level - 6) <= 1 && f.hp === R.maxHp(f))).toBe(true);
    }
  });
});
