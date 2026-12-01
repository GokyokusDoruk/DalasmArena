import { SPECIES_BY_ID } from '../core/data.js';
import { dist, norm, foeOf, ARENA } from './sim.js';

// Yeteneğin kullanılmak istendiği en uzak mesafe.
const RANGE = {
  alevtopu: 10, gelgit: 9, dikenyagmuru: 8, isinhuzmesi: 12, yersarsintisi: 5.5, meteor: 30, golgeadimi: 30,
  bumerang: 7, ruhkureleri: 12, yansitma: 7, sifacicegi: 30, mayin: 5, zehirbulutu: 30, ayazsolugu: 5.5,
  yildirim: 11, hortum: 8, yuvarlanma: 10, sarmasikkanca: 10, donenbicak: 3.5, karadelik: 30,
  sekenkure: 11, ikizyanilsama: 11, zamankapani: 30, takas: 30, kiskacduvar: 30, atlayis: 30, canemme: 7,
  kule: 11, devlesme: 6, lanetmuhru: 11, susturma: 5.5, balonhapsi: 10, isikyagmuru: 30, kumbatakligi: 30,
  gerisarma: 2.8, lazercarki: 6, yeralti: 30, miknatis: 5.5, kristalizi: 11, infaz: 7.5,
};
const DANGER = new Set(['meteor', 'poison', 'tornado', 'blackhole', 'mine', 'blades', 'bloom', 'timetrap', 'landing', 'quicksand', 'drop', 'giant']);
export const REACTION = 0.22;

/** skill 0..1: ligle birlikte artar; tepki hızını ve saldırganlığı belirler. */
export function createAi(rng = Math.random, skill = 0.6) {
  return { rng, skill, think: 0, move: { x: 0, y: 0 }, dash: false, cast: false, strafe: 1 };
}

function decide(b, side, ai) {
  const me = b.sides[side].active;
  const foe = foeOf(b, me);
  const id = SPECIES_BY_ID[me.species].ability.id;
  const d = dist(me, foe);
  const to = norm(foe.x - me.x, foe.y - me.y);
  if (ai.rng() < 0.12) ai.strafe = -ai.strafe;

  const ready = me.skillCd <= 0;
  const want = ready ? Math.min(RANGE[id] * 0.7, 7) : 4.2;
  const approach = d > want + 0.8 ? 1 : d < want - 1 ? -0.8 : 0;
  let x = to.x * approach - to.y * ai.strafe * 0.8;
  let y = to.y * approach + to.x * ai.strafe * 0.8;

  const dodge = 0.25 + ai.skill;
  for (const z of b.zones) {
    if (z.owner === me || !DANGER.has(z.kind) || dist(z, me) > z.r + 0.8) continue;
    const away = norm(me.x - z.x, me.y - z.y);
    x += away.x * 2.4 * dodge; y += away.y * 2.4 * dodge;
  }
  for (const p of b.projectiles) {
    if (p.owner === me || dist(p, me) > 4) continue;
    x += -p.vy * 0.2 * ai.strafe * dodge; y += p.vx * 0.2 * ai.strafe * dodge;
  }
  // Yakındaki saha ödülüne, rakipten önce varabilecekse koş.
  const item = b.pickups?.item;
  if (item && dist(me, item) < dist(foe, item) + 1 && ai.rng() < 0.35 + 0.6 * ai.skill) {
    const go = norm(item.x - me.x, item.y - me.y);
    x = x * 0.3 + go.x * 2;
    y = y * 0.3 + go.y * 2;
  }
  // Duvar köşesinde sıkışmasın
  if (Math.abs(me.x) > ARENA.w - 2.5) x -= Math.sign(me.x) * 1.4;
  if (Math.abs(me.y) > ARENA.h - 2) y -= Math.sign(me.y) * 1.4;

  ai.move = norm(x, y);
  ai.cast = ready && d <= RANGE[id] && ai.rng() < 0.18 + 0.4 * ai.skill;
  const opening = (foe.stagger > 0.15 ? 0.25 + 0.7 * ai.skill : 0.04 + 0.13 * ai.skill);
  ai.dash = me.dashCd <= 0 && d < 5 && foe.shield <= 0 && foe.air <= 0 && ai.rng() < opening;
}

export function aiInput(b, side, dt, ai) {
  ai.think -= dt;
  if (ai.think <= 0) {
    ai.think = REACTION + (0.6 - ai.skill) * 0.4;
    decide(b, side, ai);
  }
  const me = b.sides[side].active;
  const foe = foeOf(b, me);
  const aimed = ai.dash ? norm(foe.x - me.x, foe.y - me.y) : ai.move;
  // Acemi rakip biraz daha yavaş yürür.
  const pace = ai.dash ? 1 : 0.7 + 0.3 * Math.min(1, ai.skill * 1.5);
  const input = { x: aimed.x * pace, y: aimed.y * pace, dash: ai.dash, skill: ai.cast };
  ai.dash = false;
  ai.cast = false;
  return input;
}
