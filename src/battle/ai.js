import { SPECIES_BY_ID } from '../core/data.js';
import { dist, norm, foeOf, ARENA } from './sim.js';

// Yeteneğin kullanılmak istendiği en uzak mesafe.
const RANGE = {
  alevtopu: 10, gelgit: 9, dikenyagmuru: 8, isinhuzmesi: 12, yersarsintisi: 5.5, meteor: 30, golgeadimi: 30,
  bumerang: 7, ruhkureleri: 12, yansitma: 7, sifacicegi: 30, mayin: 5, zehirbulutu: 30, ayazsolugu: 5.5,
  yildirim: 11, hortum: 8, yuvarlanma: 10, sarmasikkanca: 10, donenbicak: 3.5, karadelik: 30,
};
const DANGER = new Set(['meteor', 'poison', 'tornado', 'blackhole', 'mine', 'blades', 'bloom']);
export const REACTION = 0.22;

export function createAi(rng = Math.random) {
  return { rng, think: 0, move: { x: 0, y: 0 }, dash: false, skill: false, strafe: 1 };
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

  for (const z of b.zones) {
    if (z.owner === me || !DANGER.has(z.kind) || dist(z, me) > z.r + 0.8) continue;
    const away = norm(me.x - z.x, me.y - z.y);
    x += away.x * 2.2; y += away.y * 2.2;
  }
  for (const p of b.projectiles) {
    if (p.owner === me || dist(p, me) > 4) continue;
    x += -p.vy * 0.2 * ai.strafe; y += p.vx * 0.2 * ai.strafe;
  }
  // Duvar köşesinde sıkışmasın
  if (Math.abs(me.x) > ARENA.w - 2.5) x -= Math.sign(me.x) * 1.4;
  if (Math.abs(me.y) > ARENA.h - 2) y -= Math.sign(me.y) * 1.4;

  ai.move = norm(x, y);
  ai.skill = ready && d <= RANGE[id] && ai.rng() < 0.45;
  const opening = foe.stagger > 0.15 ? 0.7 : 0.13;
  ai.dash = me.dashCd <= 0 && d < 5 && foe.shield <= 0 && ai.rng() < opening;
}

export function aiInput(b, side, dt, ai) {
  ai.think -= dt;
  if (ai.think <= 0) {
    ai.think = REACTION;
    decide(b, side, ai);
  }
  const me = b.sides[side].active;
  const foe = foeOf(b, me);
  const aimed = ai.dash ? norm(foe.x - me.x, foe.y - me.y) : ai.move;
  const input = { x: aimed.x, y: aimed.y, dash: ai.dash, skill: ai.skill };
  ai.dash = false;
  ai.skill = false;
  return input;
}
