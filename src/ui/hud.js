import { SPECIES_BY_ID, RARITIES, ELEMENT_BY_ID } from '../core/data.js';
import { DASH } from '../battle/sim.js';
import { portrait } from '../render/scene.js';

const el = (cls, parent, text = '') => {
  const d = document.createElement('div');
  d.className = cls;
  d.textContent = text;
  parent.appendChild(d);
  return d;
};

export class Hud {
  constructor(root) {
    this.root = root;
    this.sides = ['left', 'right'].map(name => {
      const box = root.querySelector(`.side.${name}`);
      return {
        name: box.querySelector('.name'), fill: box.querySelector('.hp i'), num: box.querySelector('.hp span'),
        roster: box.querySelector('.roster'), buffs: box.querySelector('.buffs'), key: '',
      };
    });
    this.floaters = root.querySelector('.floaters');
    this.banner = root.querySelector('.banner');
    this.arena = root.querySelector('.arena-tag');
    this.dash = root.querySelector('#btn-dash');
    this.skill = root.querySelector('#btn-skill');
  }

  reset(arenaElement = null) {
    const own = arenaElement ? ELEMENT_BY_ID[arenaElement] : null;
    this.arena.textContent = own ? `${own.icon} +%10 · ${ELEMENT_BY_ID[own.beats].icon} -%10` : '';
    this.arena.classList.toggle('hidden', !own);
    this.floaters.textContent = '';
    this.sides.forEach(s => { s.key = ''; });
    this.banner.className = 'banner';
  }

  say(text, kind = '') {
    this.banner.textContent = text;
    this.banner.className = 'banner';
    void this.banner.offsetWidth; // animasyonu yeniden başlat
    this.banner.className = `banner show ${kind}`;
  }

  float(view, e, text, kind) {
    if (this.floaters.childElementCount > 24) this.floaters.firstChild.remove();
    const p = view.project(e.x, e.y);
    const d = el(`float ${kind}`, this.floaters, text);
    d.style.left = `${p.x + (Math.random() - 0.5) * 30}px`;
    d.style.top = `${p.y}px`;
    d.addEventListener('animationend', () => d.remove());
  }

  update(battle, view) {
    for (const e of battle.events) {
      if (e.type === 'hit') this.float(view, e, e.crit ? `KRİTİK ${e.amount}` : e.amount, e.crit ? 'crit' : e.side ? 'dmg' : 'hurt');
      if (e.type === 'heal') this.float(view, e, `+${e.amount}`, 'heal');
      if (e.type === 'blocked') this.float(view, e, 'ENGEL', 'info');
      if (e.type === 'miss') this.float(view, e, 'ISKA', 'info');
      if (e.type === 'clash') this.say('ÇARPIŞMA!', 'gold');
      if (e.type === 'silence') this.float(view, { ...e, y: e.y - 1 }, 'SUSTURULDU', 'info');
      if (e.type === 'pickup') this.float(view, e, e.kind === 'gold' ? (e.side ? 'Rakip altını kaptı' : '+20 altın') : e.kind === 'power' ? 'GÜÇ!' : 'CAN!', e.side ? 'hurt' : 'crit');
      if (e.type === 'ko') this.say(`${SPECIES_BY_ID[e.species].name} yere serildi`, e.side ? 'good' : 'bad');
      if (e.type === 'cast' && e.side === 1) this.float(view, e, abilityName(battle.sides[1].active), 'info');
    }
    battle.sides.forEach((s, i) => {
      const ui = this.sides[i];
      const u = s.active;
      const sp = SPECIES_BY_ID[u.species];
      const key = `${u.uid}:${s.roster.map(r => (r.hp > 0 ? 1 : 0)).join('')}`;
      if (ui.key !== key) {
        ui.key = key;
        ui.name.textContent = `${ELEMENT_BY_ID[u.element].icon} ${RARITIES[u.rarity].name} ${sp.name} · Sv ${u.level}`;
        ui.name.style.color = RARITIES[u.rarity].color;
        ui.roster.textContent = '';
        for (const r of s.roster) {
          const img = document.createElement('img');
          img.src = portrait(r.species, r.rarity);
          img.alt = SPECIES_BY_ID[r.species].name;
          img.className = r.hp <= 0 ? 'down' : r === u ? 'active' : '';
          ui.roster.appendChild(img);
        }
      }
      const ratio = Math.max(0, u.hp / u.maxHp);
      ui.fill.style.width = `${ratio * 100}%`;
      ui.fill.className = ratio > 0.5 ? '' : ratio > 0.22 ? 'mid' : 'low';
      ui.num.textContent = `${Math.ceil(u.hp)} / ${u.maxHp}`;
      const buffs = [
        ...[...s.combos].map(id => `${ELEMENT_BY_ID[id].icon} kombo`),
        u.arenaFactor > 1 ? 'arena ▲' : u.arenaFactor < 1 ? 'arena ▼' : '',
        u.power > 0 ? `güç ${Math.ceil(u.power)}sn` : '',
        u.vuln > 0 ? 'mühürlü' : '',
      ].filter(Boolean).join(' · ');
      if (ui.buffs.textContent !== buffs) ui.buffs.textContent = buffs;
    });
    const me = battle.sides[0].active;
    const ability = SPECIES_BY_ID[me.species].ability;
    this.skill.querySelector('.label').textContent = ability.name;
    this.skill.style.setProperty('--cd', Math.min(1, me.skillCd / ability.cd));
    this.dash.style.setProperty('--cd', Math.min(1, me.dashCd / DASH.cd));
  }
}

const abilityName = unit => SPECIES_BY_ID[unit.species].ability.name;
