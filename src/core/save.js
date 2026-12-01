import { newGame } from './rules.js';
import { SPECIES_BY_ID, RARITIES, ELEMENT_BY_ID } from './data.js';

export const KEY = 'arena-dovus-save';

const validEntry = e => Boolean(e && SPECIES_BY_ID[e.species] && ELEMENT_BY_ID[e.element] && RARITIES[e.rarity]);

function valid(s) {
  return Boolean(
    s && s.v === 3 && Number.isFinite(s.gold) && Number.isFinite(s.nextUid) &&
    Array.isArray(s.fighters) && s.fighters.length > 0 &&
    s.fighters.every(f => validEntry(f) && Number.isFinite(f.hp) && f.level >= 1) &&
    Array.isArray(s.team) && Array.isArray(s.shop) && s.shop.every(validEntry) &&
    ['infra', 'bargain', 'lab', 'physio'].every(k => Number.isFinite(s.centers?.[k])) && Array.isArray(s.lab) &&
    Number.isFinite(s.league) && Number.isFinite(s.leagueWins) &&
    s.discovered && s.claimed && s.settings && Array.isArray(s.quests?.list),
  );
}

export function load(storage, rng = Math.random) {
  try {
    const s = JSON.parse(storage.getItem(KEY));
    if (valid(s)) {
      // Maç sırasında uygulama kapatıldıysa lig serisi bozulur.
      if (s.inMatch) {
        s.inMatch = false;
        s.leagueWins = 0;
      }
      return s;
    }
  } catch { /* bozuk kayıt: yeni oyun */ }
  return newGame(rng);
}

export function save(storage, state) {
  try { storage.setItem(KEY, JSON.stringify(state)); } catch { /* depolama kapalı */ }
}
