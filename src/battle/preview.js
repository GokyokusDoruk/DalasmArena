// Yetenek önizlemesi: gerçek dövüş motorunda, kuklaya karşı yazılmış kısa bir senaryo.
import { SPECIES_BY_ID } from '../core/data.js';
import { createBattle, step } from './sim.js';

// Yakından gösterilmesi gereken yetenekler: kuklanın başlangıç x konumu.
const CLOSE = { sifacicegi: 0.8, miknatis: 0.5, donenbicak: -0.8, devlesme: -0.6, gerisarma: -0.8, mayin: 0.5, yersarsintisi: 1, ayazsolugu: 0.8, lazercarki: 1.2 };
const LENGTH = { devlesme: 6, kule: 6.5, sifacicegi: 5, donenbicak: 5, canemme: 4.5, kumbatakligi: 5.5, isikyagmuru: 4.5, zehirbulutu: 5.5 };
export const CAST_AT = 0.6;
const IDLE = { x: 0, y: 0, dash: false, skill: false };

export function createPreview(species, element = 'ates', rarity = 0, rng = Math.random) {
  const id = SPECIES_BY_ID[species].ability.id;
  // Ayna Kalkan'ın görülebilmesi için kuklanın mermi atması gerekir.
  const dummy = id === 'yansitma' ? 'korpence' : species === 'kayaomuz' ? 'yuvarzirh' : 'kayaomuz';
  const battle = createBattle(
    [{ uid: 1, species, element, rarity, level: 1, hp: 1e9 }],
    [{ uid: 2, species: dummy, element: 'toprak', rarity: 0, level: 1, hp: 1e9 }],
    rng, { pickups: false },
  );
  const [me, foe] = battle.sides.map(s => s.active);
  Object.assign(me, { x: -3.5, y: 0, invuln: 0, skillCd: 99 });
  Object.assign(foe, { x: CLOSE[id] ?? 2.8, y: 0, invuln: 0, skillCd: 99 });
  if (id === 'sifacicegi') me.hp = me.maxHp * 0.5;
  return { battle, id, time: 0, cast: false, answered: false, length: LENGTH[id] ?? 4 };
}

/** Bir adım ilerletir; senaryo bittiyse true döner. */
export function stepPreview(preview, dt) {
  const { battle, id } = preview;
  const [me, foe] = battle.sides.map(s => s.active);
  const mine = { ...IDLE };
  const theirs = { ...IDLE };
  preview.time += dt;
  if (!preview.cast && preview.time >= CAST_AT) {
    preview.cast = true;
    me.skillCd = 0;
    mine.skill = true;
  }
  if (id === 'yansitma' && !preview.answered && preview.time >= CAST_AT + 0.25) {
    preview.answered = true;
    foe.skillCd = 0;
    theirs.skill = true;
  }
  // Kukla mayına yürür; Geri Sarma'da kahraman dönüş görünsün diye uzaklaşır.
  if (id === 'mayin' && preview.time > 1.4 && preview.time < 2.4) theirs.x = -1;
  if (id === 'gerisarma' && preview.time > CAST_AT + 0.2 && preview.time < 2.2) mine.x = -1;
  step(battle, dt, mine, theirs);
  // Önizlemede kimse yere düşmez.
  for (const u of [me, foe]) if (u.hp < u.maxHp * 0.3) u.hp = u.maxHp * 0.3;
  return preview.time >= preview.length;
}
