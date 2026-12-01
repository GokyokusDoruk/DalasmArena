// Öğretici maç: karşıdaki kukla saldırmaz, her adım bir hareketi öğretir.
import { createBattle } from '../battle/sim.js';

export const TUTORIAL_STEPS = [
  { text: 'Yürü: soldaki yön pedini kullan (bilgisayarda ok tuşları / WASD).', done: m => m.walked > 6 },
  { text: 'ATIL! Rakibe doğru atılıp çarp (Space). Iskalarsan sersemlersin.', done: m => m.battle.stats.dashHit >= 1 },
  { text: 'Yeteneğini kullan (K). Rakibe kendisi nişan alır, sonra dolmasını bekle.', done: m => m.battle.stats.skill >= 1 },
  { text: 'Sahada ödül belirdi! Üstüne yürüyüp al. Maçta rakip de onun için koşar.', done: m => m.battle.stats.pickup >= 1 },
  { text: 'Son adım: rakibi yere ser!', done: m => m.battle.over },
];

export function createTutorial(fighter) {
  const dummy = { uid: -1, species: 'kayaomuz', element: 'toprak', rarity: 0, level: 1, xp: 0, hp: 99999 };
  const battle = createBattle([{ ...fighter, hp: 99999 }], [dummy], Math.random, { pickups: false });
  return { battle, step: 0, walked: 0, last: null };
}

/** Her karede çağrılır; adım değiştiyse true döner. */
export function updateTutorial(m) {
  const { battle } = m;
  const me = battle.sides[0].active;
  const foe = battle.sides[1].active;
  if (m.last && me.moving) m.walked += Math.hypot(me.x - m.last.x, me.y - m.last.y);
  m.last = { x: me.x, y: me.y };
  // Öğrenirken kimse düşmez; kukla ancak son adımda yenilebilir.
  me.hp = Math.max(me.hp, me.maxHp * 0.8);
  if (m.step < TUTORIAL_STEPS.length - 1) foe.hp = Math.max(foe.hp, foe.maxHp * 0.7);
  if (!TUTORIAL_STEPS[m.step].done(m)) return false;
  m.step++;
  if (m.step === 2) me.skillCd = 0;
  if (m.step === 3) {
    battle.pickups = { next: Infinity, item: { id: -1, kind: 'heal', x: me.x > 0 ? -5 : 5, y: 3 } };
    battle.stats.pickup = 0;
  }
  if (m.step === 4) foe.hp = Math.min(foe.hp, foe.maxHp * 0.25);
  return true;
}
