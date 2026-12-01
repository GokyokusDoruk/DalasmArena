import { RARITIES, SPECIES, SPECIES_BY_ID, ELEMENTS, ELEMENT_BY_ID } from './data.js';

export const MAX_LEVEL = 10;
export const CENTER_MAX = { infra: 10, bargain: 10, lab: 5, physio: 10 };
export const DISCOUNT_PER_LEVEL = 0.05;
// Maç başına derece atlama şansı (Hurda'dan Kadim'e).
export const LAB_CHANCE = [0.045, 0.04, 0.035, 0.03, 0.025, 0.02, 0.015, 0.01, 0.005];
export const MIN_COUNTED_SECONDS = 20;
export const COMBO_BONUS = { 2: 0.10, 3: 0.15, 4: 0.20 };
// Tablodaki oranlara ek olarak herkese uygulanan +%5 nadirlik bonusu (1000 üzerinden puan).
export const BASE_BONUS = 50;
export const TEAM_SIZE = 4;
export const MERGE_COUNT = 3;
export const LEAGUE_COUNT = 100;
export const LEAGUE_WINS = 10;
export const ARENA_FROM = 11;
export const WIN_GOLD = 150;
export const LOSS_GOLD = 50;
export const upgradeCost = target => 300 * target;
export const xpNeeded = level => 60 + level * 30;

export const heroTier = f => SPECIES_BY_ID[f.species].tier;
export const power = f => RARITIES[f.rarity].power * RARITIES[heroTier(f)].heroPower * (1 + 0.04 * (f.level - 1));
export const maxHp = f => Math.round(SPECIES_BY_ID[f.species].hp * power(f));
export const attack = f => SPECIES_BY_ID[f.species].atk * power(f);

export function rarityWeights(centerLevel = 0) {
  const base = RARITIES.map(r => r.weight);
  const bonus = BASE_BONUS + 20 * centerLevel;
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
export const rollElement = rng => pick(ELEMENTS, rng).id;

export function makeFighter(state, species, rarity, element) {
  const f = { uid: state.nextUid++, species, element, rarity, level: 1, xp: 0, hp: 0 };
  f.hp = maxHp(f);
  return f;
}

/** Oyuncuya dövüşçü katar; koleksiyon kaydı birleştirmeden sonra da kalır. */
export function gain(state, f) {
  state.fighters.push(f);
  state.discovered[f.species] = true;
  state.bestRarity = Math.max(state.bestRarity, f.rarity);
  return f;
}

export const unlockedSpecies = league => SPECIES.filter(s => s.unlock <= league);
export const unlockedAt = league => SPECIES.filter(s => s.unlock === league);

/** Önce kahraman nadirliği (açık türü olan kademeler arasından), sonra o kademeden bir tür. */
export function rollSpecies(league, weights, rng) {
  const open = unlockedSpecies(league);
  const tierWeights = weights.map((w, tier) => (open.some(s => s.tier === tier) ? w : 0));
  const tier = rollRarity(tierWeights, rng);
  return pick(open.filter(s => s.tier === tier), rng).id;
}

export function rollFighter(state, rng, weights) {
  const species = rollSpecies(state.league, weights, rng);
  const element = rollElement(rng);
  return makeFighter(state, species, rollRarity(weights, rng), element);
}

export function refreshShop(state, rng) {
  const weights = rarityWeights(0);
  state.shop = Array.from({ length: 3 }, () => ({
    species: rollSpecies(state.league, weights, rng),
    element: rollElement(rng),
    rarity: rollRarity(weights, rng),
    sold: false,
  }));
}

export function price(state, offer) {
  const base = RARITIES[offer.rarity].price * RARITIES[heroTier(offer)].heroPrice;
  return Math.round(base * (1 - DISCOUNT_PER_LEVEL * state.centers.bargain));
}

export function newGame(rng = Math.random) {
  const state = {
    v: 3, gold: 200, fighters: [], team: [], shop: [], lab: [],
    centers: { infra: 0, bargain: 0, lab: 0, physio: 0 }, nextUid: 1, wins: 0, losses: 0,
    league: 1, leagueWins: 0, champion: false, nextArena: null, inMatch: false,
    discovered: {}, bestRarity: 1, quests: { date: '', list: [] }, claimed: {},
    settings: { sound: true, vibration: true }, tutorialAsked: false,
  };
  const pool = unlockedSpecies(1);
  for (let i = 0; i < TEAM_SIZE; i++) {
    const [s] = pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1);
    state.team.push(gain(state, makeFighter(state, s.id, 1, rollElement(rng))).uid);
  }
  refreshShop(state, rng);
  return state;
}

export const byUid = (state, uid) => state.fighters.find(f => f.uid === uid);

export function teamReady(state) {
  return state.team.length > 0 && state.team.every(uid => byUid(state, uid)?.hp > 0);
}

export const inLab = (state, uid) => state.lab.includes(uid);

export function addToTeam(state, uid) {
  const f = byUid(state, uid);
  if (!f || f.hp <= 0 || inLab(state, uid) || state.team.includes(uid) || state.team.length >= TEAM_SIZE) return false;
  state.team.push(uid);
  return true;
}

export function removeFromTeam(state, uid) {
  state.team = state.team.filter(x => x !== uid);
}

export function labAdd(state, uid) {
  const f = byUid(state, uid);
  if (!f || inLab(state, uid) || state.team.includes(uid)) return false;
  if (f.rarity >= RARITIES.length - 1 || state.lab.length >= state.centers.lab) return false;
  state.lab.push(uid);
  return true;
}

export function labRemove(state, uid) {
  state.lab = state.lab.filter(x => x !== uid);
}

/** Yuvadaki her dövüşçü için derece atlama zarı. Yükselenleri döndürür. */
function trainLab(state, rng) {
  const upgraded = [];
  for (const uid of state.lab) {
    const f = byUid(state, uid);
    const chance = f ? LAB_CHANCE[f.rarity] ?? 0 : 0;
    if (!chance || rng() >= chance) continue;
    const ratio = f.hp / maxHp(f);
    f.rarity++;
    f.hp = Math.round(maxHp(f) * ratio);
    state.bestRarity = Math.max(state.bestRarity, f.rarity);
    upgraded.push(f);
  }
  return upgraded;
}

/** Element → bonus oranı. Aynı elementten 2/3/4 dövüşçü %10/%15/%20. */
export function teamCombos(team) {
  const count = {};
  for (const f of team) count[f.element] = (count[f.element] ?? 0) + 1;
  return new Map(Object.entries(count).filter(([, n]) => n >= 2).map(([e, n]) => [e, COMBO_BONUS[Math.min(4, n)]]));
}

export function arenaFactor(arena, element) {
  if (!arena) return 1;
  if (element === arena) return 1.1;
  return ELEMENT_BY_ID[arena].beats === element ? 0.9 : 1;
}

export function mergeGroups(state) {
  const groups = new Map();
  for (const f of state.fighters) {
    if (f.rarity >= RARITIES.length - 1 || inLab(state, f.uid)) continue;
    const key = `${f.species}:${f.element}:${f.rarity}`;
    if (!groups.has(key)) groups.set(key, { species: f.species, element: f.element, rarity: f.rarity, count: 0 });
    groups.get(key).count++;
  }
  return [...groups.values()].filter(g => g.count >= MERGE_COUNT);
}

export function merge(state, species, element, rarity) {
  if (rarity >= RARITIES.length - 1) return null;
  const same = state.fighters.filter(f => f.species === species && f.element === element && f.rarity === rarity && !inLab(state, f.uid));
  if (same.length < MERGE_COUNT) return null;
  const inTeam = f => state.team.includes(f.uid);
  // En gelişmişler harcanır; eşitlikte takımdakiler öncelikli, böylece takım yeri korunur.
  same.sort((a, b) => b.level - a.level || b.xp - a.xp || inTeam(b) - inTeam(a));
  const used = same.slice(0, MERGE_COUNT);
  const ids = new Set(used.map(f => f.uid));
  const out = makeFighter(state, species, rarity + 1, element);
  out.level = used[0].level;
  out.xp = used[0].xp;
  out.hp = maxHp(out);
  state.fighters = state.fighters.filter(f => !ids.has(f.uid));
  gain(state, out);
  let placed = false;
  state.team = state.team.flatMap(uid => {
    if (!ids.has(uid)) return [uid];
    if (placed) return [];
    placed = true;
    return [out.uid];
  });
  progress(state, 'merge', 1);
  return out;
}

export function buy(state, i) {
  const offer = state.shop[i];
  if (!offer || offer.sold) return null;
  const cost = price(state, offer);
  if (state.gold < cost) return null;
  state.gold -= cost;
  offer.sold = true;
  progress(state, 'buy', 1);
  return gain(state, makeFighter(state, offer.species, offer.rarity, offer.element));
}

export function upgrade(state, center) {
  const level = state.centers[center];
  if (level >= CENTER_MAX[center] || state.gold < upgradeCost(level + 1)) return false;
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

function advanceLeague(state, won) {
  if (!won) {
    state.leagueWins = 0;
    return false;
  }
  state.leagueWins++;
  if (state.leagueWins < LEAGUE_WINS) return false;
  state.leagueWins = 0;
  if (state.league >= LEAGUE_COUNT) {
    state.champion = true;
    return false;
  }
  state.league++;
  return true;
}

export function rollArena(state, rng) {
  state.nextArena = state.league >= ARENA_FROM ? rollElement(rng) : null;
}

/**
 * result: { won, hp: {uid: kalan can oranı 0..1}, played: [uid], pickupGold, counted }
 * counted=false: maç çok erken bırakıldı. Yalnızca lig serisi bozulur; altın, can yenileme,
 * XP, bedava dövüşçü, gelişim, görev ve mağaza/arena yenilemesi olmaz. Canlar maç öncesindeki
 * gibi kalır, böylece art arda erken çıkışlar takımı oynanamaz hale getiremez.
 */
export function finishMatch(state, { won, hp, played, pickupGold = 0, counted = true, stats = {} }, rng = Math.random) {
  if (!counted) {
    advanceLeague(state, false);
    state.losses++;
    state.inMatch = false;
    return { gold: 0, xp: 0, freeFighter: null, promoted: false, unlocked: [], upgraded: [], pickupGold: 0 };
  }
  for (const [id, amount] of Object.entries(stats)) progress(state, id, amount);
  const heal = healFraction(state.centers.physio);
  const xp = won ? 60 : 30;
  for (const f of state.fighters) {
    const frac = hp[f.uid] ?? f.hp / maxHp(f);
    if (state.team.includes(f.uid)) addXp(f, played.includes(f.uid) ? xp : Math.round(xp / 3));
    const max = maxHp(f);
    f.hp = Math.min(max, Math.round(max * frac + max * heal));
  }
  const gold = (won ? WIN_GOLD : LOSS_GOLD) + pickupGold;
  state.gold += gold;
  state[won ? 'wins' : 'losses']++;
  const promoted = advanceLeague(state, won);
  const unlocked = promoted ? unlockedAt(state.league).map(h => h.id) : [];
  const upgraded = trainLab(state, rng);
  state.inMatch = false;
  rollArena(state, rng);
  progress(state, 'play', 1);
  if (won) progress(state, 'win', 1);
  const freeFighter = gain(state, rollFighter(state, rng, rarityWeights(state.centers.infra)));
  refreshShop(state, rng);
  return { gold, xp, freeFighter, promoted, unlocked, upgraded, pickupGold };
}

/** Rakip zorluk ayarı: son ligdeki ortalama derece ve yapay zekâ becerisi aralığı. */
// strength: rakibin can ve hasar çarpanı.
export const ENEMY = { grade: 5.6, skillMin: 0.08, skillMax: 0.74, strength: 1.1 };
export const enemySkill = league => ENEMY.skillMin + (ENEMY.skillMax - ENEMY.skillMin) * ((league - 1) / (LEAGUE_COUNT - 1));

/** Rakip gücü yalnızca ligden gelir; yalnızca açık kahramanları kullanır. */
export function makeEnemyTeam(state, rng = Math.random) {
  const t = (state.league - 1) / (LEAGUE_COUNT - 1);
  const near = (v, jitter, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v + (rng() * 2 - 1) * jitter)));
  const pool = unlockedSpecies(state.league);
  return Array.from({ length: TEAM_SIZE }, (_, i) => {
    const [s] = pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1);
    const f = {
      uid: -(i + 1), species: s.id, element: rollElement(rng),
      rarity: near(ENEMY.grade * t ** 0.9 - 0.2, 0.6, 0, RARITIES.length - 1),
      level: near(1 + 9 * t, 0.8, 1, MAX_LEVEL), xp: 0, hp: 0,
    };
    f.hp = maxHp(f);
    return f;
  });
}

export const QUESTS = {
  play: { text: '3 maç oyna', goal: 3, reward: 100 },
  win: { text: '2 maç kazan', goal: 2, reward: 150 },
  dashHit: { text: 'Atılarak 10 kez vur', goal: 10, reward: 100 },
  skill: { text: 'Yeteneğini 15 kez kullan', goal: 15, reward: 100 },
  pickup: { text: 'Sahadan 4 ödül topla', goal: 4, reward: 100 },
  buy: { text: 'Mağazadan 1 dövüşçü al', goal: 1, reward: 80 },
  merge: { text: '1 birleştirme yap', goal: 1, reward: 150 },
};

/** Günün 3 görevi; aynı tarih için hep aynı set. */
export function refreshQuests(state, date) {
  if (state.quests.date === date) return;
  let seed = [...date].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;
  const pool = Object.keys(QUESTS);
  const list = Array.from({ length: 3 }, () => {
    seed = (seed * 16807) % 2147483647;
    const [id] = pool.splice(seed % pool.length, 1);
    return { id, count: 0, claimed: false };
  });
  state.quests = { date, list };
}

export function progress(state, id, amount) {
  for (const q of state.quests.list) if (q.id === id) q.count = Math.min(QUESTS[id].goal, q.count + amount);
}

export function claimQuest(state, i) {
  const q = state.quests.list[i];
  if (!q || q.claimed || q.count < QUESTS[q.id].goal) return false;
  q.claimed = true;
  state.gold += QUESTS[q.id].reward;
  return true;
}

export function collectionRewards(state) {
  const species = Object.keys(state.discovered).length;
  const make = (id, text, reward, done) => ({ id, text, reward, done, claimed: !!state.claimed[id] });
  return [
    ...[[5, 150], [10, 300], [20, 800], [30, 1500], [40, 4000]]
      .map(([n, gold]) => make(`tur${n}`, `${n} farklı şampiyon aç`, gold, species >= n)),
    ...[200, 400, 700, 1200, 2000, 3500, 8000]
      .map((gold, i) => make(`nadirlik${i + 3}`, `İlk ${RARITIES[i + 3].name} şampiyonunu edin`, gold, state.bestRarity >= i + 3)),
  ];
}

export function claimReward(state, id) {
  const r = collectionRewards(state).find(x => x.id === id);
  if (!r || !r.done || r.claimed) return false;
  state.claimed[id] = true;
  state.gold += r.reward;
  return true;
}
