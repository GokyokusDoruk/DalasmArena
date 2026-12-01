// Kahraman detay penceresi: 3D yetenek önizlemesi, bilgiler ve bağlama göre eylemler.
import { SPECIES_BY_ID, RARITIES, ELEMENT_BY_ID } from '../core/data.js';
import * as R from '../core/rules.js';
import { BattleView } from '../render/scene.js';
import { createPreview, stepPreview } from '../battle/preview.js';
import { nameHtml, elementTag } from './names.js';

const num = v => v.toLocaleString('tr-TR');

function infoHtml({ hero, fighter, note }) {
  const sp = SPECIES_BY_ID[hero.species];
  const stats = fighter ?? { species: hero.species, rarity: hero.rarity, level: 1 };
  const element = ELEMENT_BY_ID[hero.element];
  return `
    <p class="ability"><b>${sp.ability.name}</b> <small>${sp.ability.cd.toLocaleString('tr-TR')} sn bekleme</small><br>${sp.ability.desc}</p>
    <dl>
      <dt>Kahraman nadirliği</dt><dd style="color:${RARITIES[sp.tier].color}">${RARITIES[sp.tier].name}</dd>
      <dt>Derece</dt><dd style="color:${RARITIES[hero.rarity].color}">${RARITIES[hero.rarity].name}${element ? '' : ' (örnek)'}</dd>
      ${element ? `<dt>Element</dt><dd>${element.icon} ${element.name}</dd>` : ''}
      <dt>Can</dt><dd>${fighter ? `${num(fighter.hp)} / ` : ''}${num(R.maxHp(stats))}</dd>
      <dt>Saldırı</dt><dd>${Math.round(R.attack(stats))}</dd>
      <dt>Hız</dt><dd>${sp.speed.toLocaleString('tr-TR')}</dd>
      <dt>Seviye</dt><dd>${stats.level}</dd>
    </dl>
    ${note ? `<p class="note">${note}</p>` : ''}`;
}

export class Detail {
  constructor(root, feedback) {
    this.root = root;
    this.feedback = feedback;
    this.title = root.querySelector('.detail-title');
    this.info = root.querySelector('.detail-info');
    this.actions = root.querySelector('.detail-actions');
    this.stage = root.querySelector('.detail-stage');
    this.caption = root.querySelector('.detail-caption');
    this.view = null;
    this.hero = null;
    this.frame = this.frame.bind(this);
    this.handle = 0;
    // Boş alana dokununca kapanır.
    root.addEventListener('pointerdown', e => { if (e.target === root) this.close(); });
  }

  get isOpen() { return !this.root.classList.contains('hidden'); }

  open(info) {
    this.hero = info.hero;
    this.title.innerHTML = `${elementTag(info.hero.element)}${nameHtml(info.hero)}`;
    this.info.innerHTML = infoHtml(info);
    this.actions.innerHTML = info.actions.map(a => `<button class="${a.primary && !a.why ? 'primary' : ''}" data-action="${a.action}" data-id="${a.id}" ${a.why ? 'disabled' : ''}>${a.label}${a.why ? ` <small>(${a.why})</small>` : ''}</button>`).join('');
    this.root.classList.remove('hidden');
    if (!this.view) this.view = new BattleView(this.stage, { zoom: 0.56 });
    this.view.resize();
    this.restart();
    cancelAnimationFrame(this.handle);
    this.last = performance.now();
    this.time = 0;
    this.handle = requestAnimationFrame(this.frame);
  }

  restart() {
    if (!this.hero) return;
    this.view.reset();
    this.preview = createPreview(this.hero.species, this.hero.element ?? 'ates', this.hero.rarity);
    this.caption.textContent = SPECIES_BY_ID[this.hero.species].ability.name;
  }

  frame(now) {
    if (!this.isOpen) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    const done = stepPreview(this.preview, dt);
    this.view.render(this.preview.battle, dt, this.time);
    this.preview.battle.events.length = 0;
    if (done) this.restart();
    this.handle = requestAnimationFrame(this.frame);
  }

  close() {
    if (!this.isOpen) return;
    cancelAnimationFrame(this.handle);
    this.root.classList.add('hidden');
    this.hero = null;
  }
}
