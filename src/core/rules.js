import { RARITIES, SPECIES, SPECIES_BY_ID } from './data.js';

export const MAX_LEVEL = 10;
export const MAX_CENTER = 10;
export const TEAM_SIZE = 3;
export const MERGE_COUNT = 5;
export const WIN_GOLD = 150;
export const LOSS_GOLD = 50;
export const upgradeCost = target => 300 * target;
export const xpNeeded = level => 60 + level * 30;

export const power = f => RARITIES[f.rarity].power * (1 + 0.04 * (f.level - 1));
export const maxHp = f => Math.round(SPECIES_BY_ID[f.species].hp * power(f));
export const attack = f => SPECIES_BY_ID[f.species].atk * power(f);

export function rarityWeights(centerLevel = 0) {
  const base = RARITIES.map(r => r.weight);
  const bonus = 10 * centerLevel;
  const upper = base.slice(2).reduce((a, b) => a + b, 0);
  return base.map((w, i) => (i === 0 ? w - bonus : i === 1 ? w : (w * (upper + bonus)) / upper));
}

export function rollRarity(weights, rng) {
  let x = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i];
    if (x < -1e-9) return i;
  }
  return weights.length - 1;
}

const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

export function makeFighter(state, species, rarity) {
  const f = { uid: state.nextUid++, species, rarity, level: 1, xp: 0, hp: 0 };
  f.hp = maxHp(f);
  return f;
}

export function rollFighter(state, rng, weights) {
  return makeFighter(state, pick(SPECIES, rng).id, rollRarity(weights, rng));
}

export function refreshShop(state, rng) {
  state.shop = Array.from({ length: 3 }, () => ({
    species: pick(SPECIES, rng).id,
    rarity: rollRarity(rarityWeights(0), rng),
    sold: false,
  }));
}

export function newGame(rng = Math.random) {
  const state = {
    v: 1, gold: 200, fighters: [], team: [], shop: [],
    centers: { fighter: 0, physio: 0 }, nextUid: 1, wins: 0, losses: 0,
  };
  const pool = [...SPECIES];
  for (let i = 0; i < TEAM_SIZE; i++) {
    const [s] = pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1);
    const f = makeFighter(state, s.id, 1);
    state.fighters.push(f);
    state.team.push(f.uid);
  }
  refreshShop(state, rng);
  return state;
}

export const byUid = (state, uid) => state.fighters.find(f => f.uid === uid);

export function teamReady(state) {
  return state.team.length > 0 && state.team.every(uid => byUid(state, uid)?.hp > 0);
}

export function mergeGroups(state) {
  const groups = new Map();
  for (const f of state.fighters) {
    if (f.rarity >= RARITIES.length - 1) continue;
    const key = `${f.species}:${f.rarity}`;
    if (!groups.has(key)) groups.set(key, { species: f.species, rarity: f.rarity, count: 0 });
    groups.get(key).count++;
  }
  return [...groups.values()].filter(g => g.count >= MERGE_COUNT);
}

export function merge(state, species, rarity) {
  if (rarity >= RARITIES.length - 1) return null;
  const same = state.fighters.filter(f => f.species === species && f.rarity === rarity);
  if (same.length < MERGE_COUNT) return null;
  const inTeam = f => state.team.includes(f.uid);
  // En gelişmişler harcanır; eşitlikte takımdakiler öncelikli, böylece takım yeri korunur.
  same.sort((a, b) => b.level - a.level || b.xp - a.xp || inTeam(b) - inTeam(a));
  const used = same.slice(0, MERGE_COUNT);
  const ids = new Set(used.map(f => f.uid));
  const out = makeFighter(state, species, rarity + 1);
  out.level = used[0].level;
  out.xp = used[0].xp;
  out.hp = maxHp(out);
  state.fighters = state.fighters.filter(f => !ids.has(f.uid));
  state.fighters.push(out);
  let placed = false;
  state.team = state.team.flatMap(uid => {
    if (!ids.has(uid)) return [uid];
    if (placed) return [];
    placed = true;
    return [out.uid];
  });
  return out;
}

export function buy(state, i) {
  const offer = state.shop[i];
  if (!offer || offer.sold) return null;
  const price = RARITIES[offer.rarity].price;
  if (state.gold < price) return null;
  state.gold -= price;
  offer.sold = true;
  const f = makeFighter(state, offer.species, offer.rarity);
  state.fighters.push(f);
  return f;
}

export function upgrade(state, center) {
  const level = state.centers[center];
  if (level >= MAX_CENTER || state.gold < upgradeCost(level + 1)) return false;
  state.gold -= upgradeCost(level + 1);
  state.centers[center] = level + 1;
  return true;
}

export const healFraction = physioLevel => (50 + 2 * physioLevel) / 100;

function addXp(f, amount) {
  if (f.level >= MAX_LEVEL) return;
  f.xp += amount;
  while (f.level < MAX_LEVEL && f.xp >= xpNeeded(f.level)) {
    f.xp -= xpNeeded(f.level);
    f.level++;
  }
  if (f.level >= MAX_LEVEL) f.xp = 0;
}

/** result: { won, hp: {uid: kalan can oranı 0..1}, played: [uid] } */
export function finishMatch(state, { won, hp, played }, rng = Math.random) {
  const heal = healFraction(state.centers.physio);
  const xp = won ? 60 : 30;
  for (const f of state.fighters) {
    const frac = hp[f.uid] ?? f.hp / maxHp(f);
    if (state.team.includes(f.uid)) addXp(f, played.includes(f.uid) ? xp : Math.round(xp / 3));
    const max = maxHp(f);
    f.hp = Math.min(max, Math.round(max * frac + max * heal));
  }
  const gold = won ? WIN_GOLD : LOSS_GOLD;
  state.gold += gold;
  state[won ? 'wins' : 'losses']++;
  const freeFighter = rollFighter(state, rng, rarityWeights(state.centers.fighter));
  state.fighters.push(freeFighter);
  refreshShop(state, rng);
  return { gold, xp, freeFighter };
}

/** Rakip: 3 farklı tür; nadirlik ve seviye oyuncu takımının ortalamasının ±1 yakınında. */
export function makeEnemyTeam(state, rng = Math.random) {
  const mine = state.team.map(uid => byUid(state, uid)).filter(Boolean);
  const avg = key => mine.reduce((a, f) => a + f[key], 0) / Math.max(1, mine.length);
  const near = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v + (rng() * 2 - 1) * 0.8)));
  const pool = [...SPECIES];
  return Array.from({ length: TEAM_SIZE }, (_, i) => {
    const [s] = pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1);
    const f = { uid: -(i + 1), species: s.id, rarity: near(avg('rarity'), 0, RARITIES.length - 1), level: near(avg('level'), 1, MAX_LEVEL), xp: 0, hp: 0 };
    f.hp = maxHp(f);
    return f;
  });
}
