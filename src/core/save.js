import { newGame } from './rules.js';
import { SPECIES_BY_ID, RARITIES } from './data.js';

export const KEY = 'arena-dovus-save';

const validEntry = e => Boolean(e && SPECIES_BY_ID[e.species] && RARITIES[e.rarity]);

function valid(s) {
  return Boolean(
    s && s.v === 1 && Number.isFinite(s.gold) && Number.isFinite(s.nextUid) &&
    Array.isArray(s.fighters) && s.fighters.length > 0 &&
    s.fighters.every(f => validEntry(f) && Number.isFinite(f.hp) && f.level >= 1) &&
    Array.isArray(s.team) && Array.isArray(s.shop) && s.shop.every(validEntry) &&
    Number.isFinite(s.centers?.fighter) && Number.isFinite(s.centers?.physio),
  );
}

export function load(storage, rng = Math.random) {
  try {
    const s = JSON.parse(storage.getItem(KEY));
    if (valid(s)) return s;
  } catch { /* bozuk kayıt: yeni oyun */ }
  return newGame(rng);
}

export function save(storage, state) {
  try { storage.setItem(KEY, JSON.stringify(state)); } catch { /* depolama kapalı */ }
}
