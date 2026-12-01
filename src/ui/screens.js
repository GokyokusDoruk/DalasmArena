// Menü ekranları. Durumu yalnızca core/rules.js fonksiyonlarıyla değiştirir.
import { SPECIES, SPECIES_BY_ID, RARITIES } from '../core/data.js';
import * as R from '../core/rules.js';
import { portrait } from '../render/scene.js';

const pct = v => `%${v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}`;

function stars(f) {
  return `Sv ${f.level}${f.level >= R.MAX_LEVEL ? ' (en üst)' : ''}`;
}

function card({ species, rarity }, { body = '', cls = '', action = '', id = '' } = {}) {
  const sp = SPECIES_BY_ID[species];
  const r = RARITIES[rarity];
  return `<button class="card ${cls}" style="--rc:${r.color}" ${action ? `data-action="${action}" data-id="${id}"` : ''}>
    <img src="${portrait(species, rarity)}" alt="">
    <strong>${sp.name}</strong><em>${r.name}</em>${body}
  </button>`;
}

function hpBar(f) {
  const ratio = f.hp / R.maxHp(f);
  return `<span class="mini ${ratio > 0.5 ? '' : ratio > 0.22 ? 'mid' : 'low'}"><i style="width:${ratio * 100}%"></i></span><small>${f.hp}/${R.maxHp(f)} can</small>`;
}

const sorted = list => [...list].sort((a, b) => b.rarity - a.rarity || b.level - a.level || a.species.localeCompare(b.species));

const SCREENS = {
  menu(s) {
    const team = s.team.map(uid => R.byUid(s, uid)).filter(Boolean);
    const ready = R.teamReady(s);
    return `
    <div class="menu">
      <div class="hero">
        <h1>ARENA<br><span>YARATIKLARI</span></h1>
        <p>${s.wins} galibiyet · ${s.losses} mağlubiyet</p>
        <button class="primary big" data-action="fight" ${ready ? '' : 'disabled'}>DÖVÜŞE BAŞLA</button>
        ${ready ? '' : '<p class="warn">Takımın hazır değil: en az 1 canlı dövüşçü seç.</p>'}
      </div>
      <div class="lineup">${team.map(f => card(f, { body: hpBar(f), action: 'go', id: 'team' })).join('') || '<p>Takım boş</p>'}</div>
    </div>
    <nav>
      <button data-action="go" data-id="team">Takım</button>
      <button data-action="go" data-id="collection">Koleksiyon${R.mergeGroups(s).length ? ' <b class="dot"></b>' : ''}</button>
      <button data-action="go" data-id="shop">Mağaza</button>
      <button data-action="go" data-id="centers">Merkezler</button>
      <button data-action="go" data-id="help">Nasıl oynanır</button>
    </nav>`;
  },

  team(s) {
    const slots = Array.from({ length: R.TEAM_SIZE }, (_, i) => {
      const f = R.byUid(s, s.team[i]);
      return f ? card(f, { body: `${hpBar(f)}<small>${i + 1}. sırada · çıkarmak için dokun</small>`, action: 'toggle', id: f.uid, cls: 'picked' })
        : '<div class="card empty">Boş yer</div>';
    }).join('');
    const rest = sorted(s.fighters.filter(f => !s.team.includes(f.uid)));
    return `<h3>Takımın (sırayla sahaya çıkar)</h3><div class="grid slots">${slots}</div>
      <h3>Yedekler (${rest.length})</h3>
      <div class="grid">${rest.map(f => card(f, { body: `<small>${stars(f)} · ${SPECIES_BY_ID[f.species].ability.name}</small>${hpBar(f)}`, action: 'toggle', id: f.uid, cls: f.hp <= 0 ? 'down' : '' })).join('') || '<p>Yedek dövüşçün yok. Maçlardan ve mağazadan yenilerini kazan.</p>'}</div>`;
  },

  collection(s) {
    const merges = R.mergeGroups(s).map(g => card(g, {
      body: `<small>${g.count} adet</small><span class="cta">5'ini birleştir → ${RARITIES[g.rarity + 1].name}</span>`,
      action: 'merge', id: `${g.species}:${g.rarity}`, cls: 'mergeable',
    })).join('');
    const stacks = new Map();
    for (const f of sorted(s.fighters)) {
      const key = `${f.species}:${f.rarity}`;
      if (!stacks.has(key)) stacks.set(key, { ...f, count: 0 });
      stacks.get(key).count++;
    }
    const owned = new Set([...stacks.keys()]).size;
    const speciesOwned = new Set(s.fighters.map(f => f.species)).size;
    return `${merges ? `<h3>Birleştirmeye hazır</h3><div class="grid">${merges}</div>` : ''}
      <h3>Koleksiyon: ${owned}/200 · ${speciesOwned}/${SPECIES.length} tür</h3>
      <div class="grid">${[...stacks.values()].map(f => card(f, {
        body: `<small>${stars(f)}</small><small>${SPECIES_BY_ID[f.species].ability.name}: ${SPECIES_BY_ID[f.species].ability.desc}</small>${f.rarity < 9 ? `<span class="count">${f.count}/5</span>` : `<span class="count">x${f.count}</span>`}`,
      })).join('')}</div>`;
  },

  shop(s) {
    return `<p class="note">Teklifler her maçtan sonra yenilenir. Nadir dövüşçüler daha az çıkar ve daha pahalıdır.</p>
      <div class="grid offers">${s.shop.map((o, i) => {
        const price = RARITIES[o.rarity].price;
        const sp = SPECIES_BY_ID[o.species];
        const state = o.sold ? 'SATILDI' : `${price} altın`;
        return card(o, {
          body: `<small>${sp.ability.name}: ${sp.ability.desc}</small><small>Çıkma oranı ${pct(RARITIES[o.rarity].weight / 10)}</small><span class="cta">${state}</span>`,
          action: o.sold || s.gold < price ? '' : 'buy', id: i, cls: o.sold ? 'down' : s.gold < price ? 'poor' : '',
        });
      }).join('')}</div>`;
  },

  centers(s) {
    const block = (key, title, text, now, next) => {
      const level = s.centers[key];
      const max = level >= R.MAX_CENTER;
      const cost = R.upgradeCost(level + 1);
      return `<section class="center">
        <h3>${title}</h3><p>${text}</p>
        <div class="pips">${Array.from({ length: R.MAX_CENTER }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('')}</div>
        <p>Seviye <b>${level}</b>: ${now}</p>
        ${max ? '<button disabled>En üst seviye</button>' : `<p class="note">Sonraki: ${next}</p>
        <button class="primary" data-action="upgrade" data-id="${key}" ${s.gold < cost ? 'disabled' : ''}>Geliştir · ${cost} altın</button>`}
      </section>`;
    };
    const odds = level => {
      const w = R.rarityWeights(level);
      return RARITIES.map((r, i) => `<span style="color:${r.color}">${r.name} ${pct(w[i] / 10)}</span>`).join('');
    };
    const f = s.centers.fighter;
    return `<div class="centers">
      ${block('fighter', 'Dövüşçü Merkezi', 'Her maçtan sonra sana bedava rastgele bir dövüşçü gönderir.', `nadirlik bonusu +%${f}`, `nadirlik bonusu +%${f + 1}`)}
      ${block('physio', 'Fizyoterapi Merkezi', 'Her maçtan sonra, oynamayanlar dahil tüm dövüşçülerin canı yenilenir.', `can yenileme %${Math.round(R.healFraction(s.centers.physio) * 100)}`, `can yenileme %${Math.round(R.healFraction(s.centers.physio + 1) * 100)}`)}
    </div>
    <h3>Bedava dövüşçü oranları</h3><div class="odds">${odds(f)}</div>`;
  },

  help() {
    return `<div class="help">
      <p><b>Hareket:</b> telefonda soldaki yön pedi, bilgisayarda ok tuşları veya WASD.</p>
      <p><b>Atıl:</b> sağdaki buton (Space veya J). Atılırken rakibe değersen hasar verirsin. Iskalarsan kısa süre sersemlersin. İki atılma çarpışırsa ikiniz de sekersiniz.</p>
      <p><b>Yetenek:</b> ikinci buton (K veya Enter). Rakibe otomatik nişan alır. Dolması için bekle.</p>
      <p><b>Takım:</b> 3 dövüşçü seçersin; biri düşünce sıradaki girer.</p>
      <p><b>Birleştirme:</b> aynı dövüşçüden aynı nadirlikte 5 adet, bir üst nadirlikte 1 dövüşçüye dönüşür.</p>
    </div>`;
  },

  result(s, { won, gold, xp, freeFighter, healed }) {
    return `<div class="result">
      <h1 class="${won ? 'good' : 'bad'}">${won ? 'KAZANDIN!' : 'KAYBETTİN'}</h1>
      <p>+${gold} altın · sahaya çıkanlara ${xp} XP · tüm dövüşçüler %${healed} can yeniledi</p>
      <h3>Dövüşçü Merkezi'nden gelen</h3>
      <div class="grid offers">${card(freeFighter, { body: `<small>${SPECIES_BY_ID[freeFighter.species].ability.name}</small>`, cls: 'reveal' })}</div>
      <div class="row"><button data-action="go" data-id="menu">Ana menü</button><button class="primary" data-action="fight" ${R.teamReady(s) ? '' : 'disabled'}>Sonraki dövüş</button></div>
    </div>`;
  },
};

const TITLES = { team: 'Takım', collection: 'Koleksiyon', shop: 'Mağaza', centers: 'Merkezler', help: 'Nasıl oynanır' };

export class Screens {
  constructor(root, { state, persist, startFight }) {
    Object.assign(this, { root, state, persist, startFight, current: 'menu', data: null, notice: '' });
    root.addEventListener('click', e => {
      const target = e.target.closest('[data-action]');
      if (target && !target.disabled) this.act(target.dataset.action, target.dataset.id);
    });
  }

  show(name, data = null) {
    const sameScreen = name === this.current;
    const scroll = sameScreen ? this.root.querySelector('main')?.scrollTop ?? 0 : 0;
    this.current = name;
    this.data = data;
    const s = this.state();
    const title = TITLES[name];
    this.root.innerHTML = `
      <header>
        ${title ? '<button class="back" data-action="go" data-id="menu">‹ Geri</button>' : '<span></span>'}
        <h2>${title ?? ''}</h2>
        <span class="gold">● ${s.gold} altın</span>
      </header>
      <main class="screen-${name}">${SCREENS[name](s, data)}</main>
      ${this.notice ? `<div class="toast">${this.notice}</div>` : ''}`;
    this.notice = '';
    this.root.classList.remove('hidden');
    this.root.querySelector('main').scrollTop = scroll;
  }

  hide() {
    this.root.classList.add('hidden');
  }

  act(action, id) {
    const s = this.state();
    if (action === 'go') return this.show(id);
    if (action === 'fight') return R.teamReady(s) ? this.startFight() : this.show('team');
    if (action === 'toggle') {
      const uid = Number(id);
      if (s.team.includes(uid)) s.team = s.team.filter(x => x !== uid);
      else if (R.byUid(s, uid).hp <= 0) this.notice = 'Bu dövüşçünün canı yok.';
      else if (s.team.length >= R.TEAM_SIZE) this.notice = 'Takım dolu. Önce birini çıkar.';
      else s.team.push(uid);
    }
    if (action === 'merge') {
      const [species, rarity] = id.split(':');
      const out = R.merge(s, species, Number(rarity));
      if (out) this.notice = `${RARITIES[out.rarity].name} ${SPECIES_BY_ID[out.species].name} kazandın!`;
    }
    if (action === 'buy') {
      const f = R.buy(s, Number(id));
      if (f) this.notice = `${SPECIES_BY_ID[f.species].name} takımına katıldı!`;
    }
    if (action === 'upgrade') R.upgrade(s, id);
    this.persist();
    this.show(this.current, this.data);
  }
}
