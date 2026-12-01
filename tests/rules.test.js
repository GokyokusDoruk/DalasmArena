import { describe, it, expect } from 'vitest';
import * as R from '../src/core/rules.js';
import { SPECIES, RARITIES, ELEMENTS } from '../src/core/data.js';
import { load, save, KEY } from '../src/core/save.js';

const seq = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mem = (init = {}) => ({ getItem: k => init[k] ?? null, setItem: (k, v) => { init[k] = String(v); } });
const add = (s, species, rarity, extra = {}) => {
  const f = R.makeFighter(s, species, rarity, extra.element ?? 'ates'); Object.assign(f, extra); s.fighters.push(f); return f;
};

describe('data', () => {
  it('40 species with unique ids/abilities, 10 rarities', () => {
    expect(SPECIES.length).toBe(40);
    expect(new Set(SPECIES.map(s => s.id)).size).toBe(40);
    expect(new Set(SPECIES.map(s => s.ability.id)).size).toBe(40);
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
    expect(s.fighters.every(f => f.rarity === 1 && f.element && f.hp === R.maxHp(f))).toBe(true);
    expect([s.league, s.leagueWins, s.nextArena]).toEqual([1, 0, null]);
    expect(s.team.length).toBe(3);
    expect(s.shop.length).toBe(3);
  });
});

describe('merge', () => {
  const clear = s => { s.fighters = []; s.team = []; };
  it('needs 3 of same species+element+rarity, keeps best level, moves team slot', () => {
    const s = R.newGame(seq()); clear(s);
    const id = SPECIES[0].id;
    const a = add(s, id, 3); s.team = [a.uid];
    add(s, id, 3);
    add(s, id, 3, { element: 'su' });
    add(s, id, 2);
    expect(R.merge(s, id, 'ates', 3)).toBeNull();
    add(s, id, 3, { level: 4, xp: 7 });
    const out = R.merge(s, id, 'ates', 3);
    expect(out).toMatchObject({ species: id, element: 'ates', rarity: 4, level: 4, xp: 7 });
    expect(out.hp).toBe(R.maxHp(out));
    expect(s.fighters.length).toBe(3);
    expect(s.team).toEqual([out.uid]);
  });
  it('several consumed team members leave one slot', () => {
    const s = R.newGame(seq()); clear(s);
    for (let i = 0; i < 3; i++) add(s, SPECIES[0].id, 0);
    s.team = s.fighters.map(f => f.uid);
    const out = R.merge(s, SPECIES[0].id, 'ates', 0);
    expect(s.team).toEqual([out.uid]);
  });
  it('cosmic never merges', () => {
    const s = R.newGame(seq()); clear(s);
    for (let i = 0; i < 3; i++) add(s, SPECIES[0].id, 9);
    expect(R.merge(s, SPECIES[0].id, 'ates', 9)).toBeNull();
    expect(R.mergeGroups(s)).toEqual([]);
  });
});

describe('shop', () => {
  it('buys once, rejects when poor', () => {
    const s = R.newGame(seq());
    s.shop[0] = { species: SPECIES[0].id, element: 'su', rarity: 0, sold: false };
    s.shop[1] = { species: SPECIES[1].id, element: 'su', rarity: 9, sold: false };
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
  it('a version 1 save is reset', () => {
    const s = R.newGame(seq()); s.v = 1; s.gold = 999;
    expect(load(mem({ [KEY]: JSON.stringify(s) }), seq()).gold).toBe(200);
  });
  it('closing mid match restarts the league counter', () => {
    const st = mem(), s = R.newGame(seq()); s.leagueWins = 7; s.inMatch = true; save(st, s);
    expect(load(st, seq())).toMatchObject({ leagueWins: 0, inMatch: false });
  });
  it('corrupt or old data gives a new game', () => {
    for (const bad of ['{{', 'null', '{"gold":5}', JSON.stringify({ v: 2, gold: 1, fighters: [{ species: 'yok' }], team: [], shop: [], centers: {} })])
      expect(load(mem({ [KEY]: bad }), seq()).gold).toBe(200);
  });
});

describe('leagues', () => {
  const end = (s, won, i = 1) => R.finishMatch(s, { won, hp: {}, played: [] }, seq(i));
  it('10 straight wins promote, a loss restarts the league without demotion', () => {
    const s = R.newGame(seq());
    for (let i = 0; i < 9; i++) end(s, true, i + 1);
    expect([s.league, s.leagueWins]).toEqual([1, 9]);
    end(s, false);
    expect([s.league, s.leagueWins]).toEqual([1, 0]);
    for (let i = 0; i < 10; i++) end(s, true, i + 3);
    expect([s.league, s.leagueWins]).toEqual([2, 0]);
    end(s, false);
    expect(s.league).toBe(2);
  });
  it('arena element appears only from league 11', () => {
    const s = R.newGame(seq());
    s.league = 10; end(s, true);
    expect(s.nextArena).toBeNull();
    s.leagueWins = 9; end(s, true);
    expect(s.league).toBe(11);
    expect(ELEMENTS.map(e => e.id)).toContain(s.nextArena);
  });
  it('league 100 caps and marks champion', () => {
    const s = R.newGame(seq()); s.league = 100; s.leagueWins = 9; end(s, true);
    expect([s.league, s.champion]).toEqual([100, true]);
  });
});

describe('enemy team', () => {
  it('strength depends on league only and rises', () => {
    const s = R.newGame(seq());
    const avg = league => {
      s.league = league; let r = 0, l = 0, n = 0;
      for (let i = 1; i < 40; i++) {
        const e = R.makeEnemyTeam(s, seq(i * 13));
        expect(new Set(e.map(f => f.species)).size).toBe(3);
        for (const f of e) { r += f.rarity; l += f.level; n++; expect(f.hp).toBe(R.maxHp(f)); expect(f.element).toBeTruthy(); }
      }
      return [r / n, l / n];
    };
    const [r1, l1] = avg(1), [r50, l50] = avg(50), [r100, l100] = avg(100);
    expect(r1).toBeLessThan(0.6); expect(l1).toBeLessThan(1.6);
    expect(r50).toBeGreaterThan(r1 + 2); expect(r100).toBeGreaterThan(r50 + 2);
    expect(r100).toBeLessThan(7.8); expect(l100).toBeGreaterThan(9); expect(l50).toBeLessThan(l100);
  });
});

describe('combos and arena', () => {
  it('combo needs two of an element', () => {
    expect([...R.teamCombos([{ element: 'ates' }, { element: 'su' }, { element: 'hava' }])]).toEqual([]);
    expect([...R.teamCombos([{ element: 'su' }, { element: 'su' }, { element: 'hava' }])]).toEqual(['su']);
  });
  it('arena buffs its element and debuffs the next in the chain', () => {
    expect(R.arenaFactor('ates', 'ates')).toBeCloseTo(1.1);
    expect(R.arenaFactor('ates', 'su')).toBeCloseTo(0.9);
    expect(R.arenaFactor('ates', 'toprak')).toBe(1);
    expect(R.arenaFactor('su', 'toprak')).toBeCloseTo(0.9);
    expect(R.arenaFactor('toprak', 'hava')).toBeCloseTo(0.9);
    expect(R.arenaFactor('hava', 'ates')).toBeCloseTo(0.9);
    expect(R.arenaFactor(null, 'ates')).toBe(1);
  });
});

describe('pickup gold, quests, rewards', () => {
  it('collected gold is paid even on a loss', () => {
    const s = R.newGame(seq());
    R.finishMatch(s, { won: false, hp: {}, played: [], pickupGold: 40 }, seq());
    expect(s.gold).toBe(200 + 50 + 40);
  });
  it('3 stable quests per day, new set next day, claim once', () => {
    const s = R.newGame(seq());
    R.refreshQuests(s, '2026-12-01');
    const ids = s.quests.list.map(q => q.id);
    expect(new Set(ids).size).toBe(3);
    const q = s.quests.list[0];
    expect(R.claimQuest(s, 0)).toBe(false);
    R.progress(s, q.id, 999);
    const before = s.gold;
    expect(R.claimQuest(s, 0)).toBe(true);
    expect(R.claimQuest(s, 0)).toBe(false);
    expect(s.gold).toBe(before + R.QUESTS[q.id].reward);
    R.refreshQuests(s, '2026-12-01');
    expect(s.quests.list[0].claimed).toBe(true);
    R.refreshQuests(s, '2026-12-02');
    expect(s.quests.list.every(x => !x.claimed && x.count === 0)).toBe(true);
  });
  it('collection reward survives merging and pays once', () => {
    const s = R.newGame(seq());
    expect(R.claimReward(s, 'tur5')).toBe(false);
    for (let i = 0; i < 5; i++) R.gain(s, R.makeFighter(s, SPECIES[i].id, 0, 'su'));
    expect(R.collectionRewards(s).find(r => r.id === 'tur5').done).toBe(true);
    s.fighters = s.fighters.slice(0, 1);
    expect(R.claimReward(s, 'tur5')).toBe(true);
    expect(R.claimReward(s, 'tur5')).toBe(false);
  });
});
