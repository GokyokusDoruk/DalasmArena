import { describe, it, expect } from 'vitest';
import { SPECIES } from '../src/core/data.js';
import { createPreview, stepPreview } from '../src/battle/preview.js';

const seq = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('ability preview', () => {
  for (const s of SPECIES) {
    it(`${s.ability.id} is cast once and visibly does something`, () => {
      const p = createPreview(s.id, 'su', 4, seq(5));
      const seen = [];
      for (let i = 0; i < 600; i++) {
        const done = stepPreview(p, 1 / 60);
        seen.push(...p.battle.events);
        p.battle.events.length = 0;
        if (done) break;
      }
      const casts = seen.filter(e => e.type === 'cast' && e.side === 0);
      expect(casts.length).toBe(1);
      // Etki: kukla hasar alır; Ayna Kalkan'da mermi yansır.
      const proof = s.ability.id === 'yansitma' ? e => e.type === 'reflect' : e => e.type === 'hit' && e.side === 1;
      expect(seen.some(proof)).toBe(true);
      expect(p.battle.over).toBe(false);
    });
  }
  it('self effects are visible: bloom heals, rewind brings the hero back', () => {
    const run = (species, until) => { const p = createPreview(species, 'su', 0, seq(5)); const log = []; while (p.time < until) { stepPreview(p, 1 / 60); log.push(...p.battle.events); p.battle.events.length = 0; } return { p, log }; };
    expect(run('ciceksirin', 4).log.some(e => e.type === 'heal' && e.side === 0)).toBe(true);
    const away = run('saatbocegi', 2.3).p.battle.sides[0].active.x;
    const back = run('saatbocegi', 3.8).p.battle.sides[0].active.x;
    expect(back - away).toBeGreaterThan(2);
  });
});
