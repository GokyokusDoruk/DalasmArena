// Ad gösterimi: derece sözcüğü derece renginde, kahraman adı kahraman nadirliği renginde.
import { SPECIES_BY_ID, RARITIES, ELEMENT_BY_ID } from '../core/data.js';

const COSMIC = RARITIES.length - 1;

export const heroColor = species => RARITIES[SPECIES_BY_ID[species].tier].color;

function word(text, tier) {
  return tier === COSMIC ? `<span class="cosmic">${text}</span>` : `<span style="color:${RARITIES[tier].color}">${text}</span>`;
}

export function nameHtml({ species, rarity }) {
  const hero = SPECIES_BY_ID[species];
  return `${word(RARITIES[rarity].name, rarity)} ${word(hero.name, hero.tier)}`;
}

export function elementTag(id) {
  const e = ELEMENT_BY_ID[id];
  return e ? `<span class="element" style="--ec:${e.color}" title="${e.name}">${e.icon}</span>` : '';
}
