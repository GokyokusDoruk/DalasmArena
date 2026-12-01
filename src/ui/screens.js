// Menü ekranları. Durumu yalnızca core/rules.js fonksiyonlarıyla değiştirir.
import { SPECIES, SPECIES_BY_ID, RARITIES, ELEMENTS, ELEMENT_BY_ID } from '../core/data.js';
import * as R from '../core/rules.js';
import { portrait } from '../render/scene.js';

const pct = v => `%${v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}`;
const level = f => `Sv ${f.level}${f.level >= R.MAX_LEVEL ? ' (en üst)' : ''}`;
/** "Nadir Dikensırt" */
export const fullName = f => `${RARITIES[f.rarity].name} ${SPECIES_BY_ID[f.species].name}`;
const elementTag = id => `<span class="element" style="--ec:${ELEMENT_BY_ID[id].color}" title="${ELEMENT_BY_ID[id].name}">${ELEMENT_BY_ID[id].icon}</span>`;
const ability = id => SPECIES_BY_ID[id].ability;

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function card(f, { body = '', cls = '', action = '', id = '' } = {}) {
  return `<button class="card ${cls}" style="--rc:${RARITIES[f.rarity].color}" ${action ? `data-action="${action}" data-id="${id}"` : ''}>
    ${elementTag(f.element)}
    <img src="${portrait(f.species, f.rarity)}" alt="">
    <strong class="${f.rarity === 9 ? 'cosmic' : ''}">${fullName(f)}</strong>${body}
  </button>`;
}

function hpBar(f) {
  const ratio = f.hp / R.maxHp(f);
  return `<span class="mini ${ratio > 0.5 ? '' : ratio > 0.22 ? 'mid' : 'low'}"><i style="width:${ratio * 100}%"></i></span><small>${f.hp}/${R.maxHp(f)} can</small>`;
}

const sorted = list => [...list].sort((a, b) => b.rarity - a.rarity || b.level - a.level || a.species.localeCompare(b.species) || a.element.localeCompare(b.element));
const teamOf = s => s.team.map(uid => R.byUid(s, uid)).filter(Boolean);

function comboLine(team) {
  const active = [...R.teamCombos(team)];
  return active.length
    ? active.map(id => `<span class="chip on">${ELEMENT_BY_ID[id].icon} ${ELEMENT_BY_ID[id].name} kombosu: ${ELEMENT_BY_ID[id].combo}</span>`).join('')
    : '<span class="chip">Kombo yok: aynı elementten 2 dövüşçü seç</span>';
}

function arenaLine(s) {
  if (!s.nextArena) {
    return s.league < R.ARENA_FROM ? `<span class="chip">Element arenaları ${R.ARENA_FROM}. ligde başlar</span>` : '';
  }
  const own = ELEMENT_BY_ID[s.nextArena];
  const weak = ELEMENT_BY_ID[own.beats];
  return `<span class="chip arena" style="--ec:${own.color}">${own.icon} ${own.name} Arenası · ${own.name} +%10 · ${weak.name} -%10</span>`;
}

function arenaMark(s, f) {
  const factor = R.arenaFactor(s.nextArena, f.element);
  return factor === 1 ? '' : `<small class="${factor > 1 ? 'good' : 'bad'}">Arena ${factor > 1 ? '+' : '-'}%10</small>`;
}

const claimable = s => s.quests.list.some(q => !q.claimed && q.count >= R.QUESTS[q.id].goal)
  || R.collectionRewards(s).some(r => r.done && !r.claimed);

const SCREENS = {
  welcome() {
    return `<div class="welcome">
      <h1>ARENA <span>YARATIKLARI</span></h1>
      <label><input type="checkbox" id="newbie" checked> Oyunda yeniyim, bana öğret</label>
      <button class="primary big" data-action="welcome">BAŞLA</button>
    </div>`;
  },

  menu(s) {
    const team = teamOf(s);
    const ready = R.teamReady(s);
    return `
    <div class="menu">
      <div class="hero">
        <h1>ARENA<br><span>YARATIKLARI</span></h1>
        <div class="league">
          <b>${s.champion ? '👑 ŞAMPİYON · ' : ''}LİG ${s.league}</b><small>/${R.LEAGUE_COUNT}</small>
          <div class="pips">${Array.from({ length: R.LEAGUE_WINS }, (_, i) => `<i class="${i < s.leagueWins ? 'on' : ''}"></i>`).join('')}</div>
          <small>${s.leagueWins}/${R.LEAGUE_WINS} galibiyet · kaybedersen sayaç sıfırlanır</small>
        </div>
        <button class="primary big" data-action="fight" ${ready ? '' : 'disabled'}>DÖVÜŞE BAŞLA</button>
        ${ready ? '' : '<p class="warn">Takımın hazır değil: en az 1 canlı dövüşçü seç.</p>'}
      </div>
      <div>
        <div class="lineup">${team.map(f => card(f, { body: `${hpBar(f)}${arenaMark(s, f)}`, action: 'go', id: 'team' })).join('') || '<p>Takım boş</p>'}</div>
        <div class="chips">${comboLine(team)}${arenaLine(s)}</div>
      </div>
    </div>
    <nav>
      <button data-action="go" data-id="team">Takım</button>
      <button data-action="go" data-id="collection">Koleksiyon${R.mergeGroups(s).length ? ' <b class="dot"></b>' : ''}</button>
      <button data-action="go" data-id="shop">Mağaza</button>
      <button data-action="go" data-id="centers">Merkezler</button>
      <button data-action="go" data-id="quests">Görevler${claimable(s) ? ' <b class="dot"></b>' : ''}</button>
      <button data-action="go" data-id="help">Nasıl oynanır</button>
      <button data-action="setting" data-id="sound" aria-label="Ses">${s.settings.sound ? '🔊' : '🔇'}</button>
      <button data-action="setting" data-id="vibration" aria-label="Titreşim">${s.settings.vibration ? '📳 Açık' : '📳 Kapalı'}</button>
    </nav>`;
  },

  team(s) {
    const team = teamOf(s);
    const slots = Array.from({ length: R.TEAM_SIZE }, (_, i) => {
      const f = team[i];
      return f ? card(f, { body: `${hpBar(f)}${arenaMark(s, f)}<small>${i + 1}. sırada · çıkarmak için dokun</small>`, action: 'toggle', id: f.uid, cls: 'picked' })
        : '<div class="card empty">Boş yer</div>';
    }).join('');
    const rest = sorted(s.fighters.filter(f => !s.team.includes(f.uid)));
    return `<div class="chips">${comboLine(team)}${arenaLine(s)}</div>
      <h3>Takımın (sırayla sahaya çıkar)</h3><div class="grid slots">${slots}</div>
      <h3>Yedekler (${rest.length})</h3>
      <div class="grid">${rest.map(f => card(f, { body: `<small>${level(f)} · ${ability(f.species).name}</small>${hpBar(f)}${arenaMark(s, f)}`, action: 'toggle', id: f.uid, cls: f.hp <= 0 ? 'down' : '' })).join('') || '<p>Yedek dövüşçün yok. Maçlardan ve mağazadan yenilerini kazan.</p>'}</div>`;
  },

  collection(s) {
    const merges = R.mergeGroups(s).map(g => card(g, {
      body: `<small>${g.count} adet</small><span class="cta">${R.MERGE_COUNT}'ünü birleştir → ${RARITIES[g.rarity + 1].name}</span>`,
      action: 'merge', id: `${g.species}:${g.element}:${g.rarity}`, cls: 'mergeable',
    })).join('');
    const stacks = new Map();
    for (const f of sorted(s.fighters)) {
      const key = `${f.species}:${f.element}:${f.rarity}`;
      if (!stacks.has(key)) stacks.set(key, { ...f, count: 0 });
      stacks.get(key).count++;
    }
    const album = SPECIES.map(sp => (s.discovered[sp.id]
      ? `<div class="entry"><b>${sp.name}</b><small>${sp.ability.name}: ${sp.ability.desc}</small></div>`
      : '<div class="entry unknown"><b>???</b><small>Henüz açılmadı</small></div>')).join('');
    return `${merges ? `<h3>Birleştirmeye hazır</h3><div class="grid">${merges}</div>` : ''}
      <h3>Dövüşçülerin: ${stacks.size} çeşit / ${SPECIES.length * RARITIES.length * ELEMENTS.length}</h3>
      <div class="grid">${[...stacks.values()].map(f => card(f, {
        body: `<small>${level(f)}</small><small>${ability(f.species).name}</small><span class="count">${f.rarity < 9 ? `${f.count}/${R.MERGE_COUNT}` : `x${f.count}`}</span>`,
      })).join('')}</div>
      <h3>Şampiyon albümü: ${Object.keys(s.discovered).length}/${SPECIES.length}</h3>
      <div class="album">${album}</div>`;
  },

  shop(s) {
    return `<p class="note">Teklifler her maçtan sonra yenilenir. Nadir dövüşçüler daha güçlüdür, daha az çıkar ve daha pahalıdır.</p>
      <div class="grid offers">${s.shop.map((o, i) => {
        const price = RARITIES[o.rarity].price;
        return card(o, {
          body: `<small>${ability(o.species).name}: ${ability(o.species).desc}</small><small>Güç ${RARITIES[o.rarity].power.toLocaleString('tr-TR')}x · çıkma oranı ${pct(RARITIES[o.rarity].weight / 10)}</small><span class="cta">${o.sold ? 'SATILDI' : `${price.toLocaleString('tr-TR')} altın`}</span>`,
          action: o.sold || s.gold < price ? '' : 'buy', id: i, cls: o.sold ? 'down' : s.gold < price ? 'poor' : '',
        });
      }).join('')}</div>`;
  },

  centers(s) {
    const block = (key, title, text, now, next) => {
      const lv = s.centers[key];
      const max = lv >= R.MAX_CENTER;
      const cost = R.upgradeCost(lv + 1);
      return `<section class="center">
        <h3>${title}</h3><p>${text}</p>
        <div class="pips">${Array.from({ length: R.MAX_CENTER }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>
        <p>Seviye <b>${lv}</b>: ${now}</p>
        ${max ? '<button disabled>En üst seviye</button>' : `<p class="note">Sonraki: ${next}</p>
        <button class="primary" data-action="upgrade" data-id="${key}" ${s.gold < cost ? 'disabled' : ''}>Geliştir · ${cost} altın</button>`}
      </section>`;
    };
    const odds = lv => {
      const w = R.rarityWeights(lv);
      return RARITIES.map((r, i) => `<span style="color:${r.color}">${r.name} ${pct(w[i] / 10)}</span>`).join('');
    };
    const f = s.centers.fighter;
    return `<div class="centers">
      ${block('fighter', 'Dövüşçü Merkezi', 'Her maçtan sonra sana bedava rastgele bir dövüşçü gönderir.', `nadirlik bonusu +%${f}`, `nadirlik bonusu +%${f + 1}`)}
      ${block('physio', 'Fizyoterapi Merkezi', 'Her maçtan sonra, oynamayanlar dahil tüm dövüşçülerin canı yenilenir.', `can yenileme %${Math.round(R.healFraction(s.centers.physio) * 100)}`, `can yenileme %${Math.round(R.healFraction(s.centers.physio + 1) * 100)}`)}
    </div>
    <h3>Bedava dövüşçü oranları</h3><div class="odds">${odds(f)}</div>`;
  },

  quests(s) {
    const row = ({ text, reward, done, claimed, action, id, count = '' }) => `<div class="quest ${claimed ? 'claimed' : ''}">
      <span><b>${text}</b>${count ? `<small>${count}</small>` : ''}</span>
      <button class="${done && !claimed ? 'primary' : ''}" data-action="${action}" data-id="${id}" ${done && !claimed ? '' : 'disabled'}>${claimed ? 'Alındı' : `${reward} altın al`}</button>
    </div>`;
    const daily = s.quests.list.map((q, i) => {
      const info = R.QUESTS[q.id];
      return row({ text: info.text, reward: info.reward, done: q.count >= info.goal, claimed: q.claimed, action: 'quest', id: i, count: `${q.count}/${info.goal}` });
    }).join('');
    const collection = R.collectionRewards(s).map(r => row({ ...r, action: 'reward', id: r.id })).join('');
    return `<h3>Günlük görevler (her gün yenilenir)</h3><div class="quests">${daily}</div>
      <h3>Koleksiyon ödülleri</h3><div class="quests">${collection}</div>`;
  },

  help() {
    return `<div class="help">
      <p><b>Hareket:</b> telefonda soldaki yön pedi, bilgisayarda ok tuşları veya WASD.</p>
      <p><b>Atıl:</b> sağdaki buton (Space veya J). Atılırken rakibe değersen hasar verirsin. Iskalarsan kısa süre sersemlersin. İki atılma çarpışırsa ikiniz de sekersiniz.</p>
      <p><b>Yetenek:</b> ikinci buton (K veya Enter). Rakibe otomatik nişan alır. Dolması için bekle.</p>
      <p><b>Takım:</b> 3 dövüşçü seçersin; biri düşünce sıradaki girer.</p>
      <p><b>Elementler:</b> takımda aynı elementten 2 dövüşçü olunca bonus tüm takıma işler. ${ELEMENTS.map(e => `${e.icon} ${e.name}: ${e.combo}`).join(' · ')}.</p>
      <p><b>Arena (11. ligden sonra):</b> arenanın elementi +%10, zincirde zayıflattığı element -%10 güç alır. Zincir: 🔥 → 💧 → 🪨 → 🌪️ → 🔥</p>
      <p><b>Saha ödülleri:</b> 10 saniyede bir can, güç veya altın çıkar. İlk dokunan alır.</p>
      <p><b>Ligler:</b> ${R.LEAGUE_COUNT} lig var. Her ligde art arda ${R.LEAGUE_WINS} galibiyet al; kaybedersen o ligi baştan oynarsın.</p>
      <p><b>Birleştirme:</b> adı, elementi ve nadirliği aynı ${R.MERGE_COUNT} dövüşçü, bir üst nadirlikte 1 dövüşçüye dönüşür.</p>
      <button class="primary" data-action="tutorial">Öğretici maçı oyna</button>
    </div>`;
  },

  result(s, { won, gold, xp, freeFighter, healed, promoted, pickupGold }) {
    const league = promoted ? `<b class="good">LİG ${s.league}'E YÜKSELDİN!</b>`
      : won ? `Lig ${s.league}: ${s.leagueWins}/${R.LEAGUE_WINS}` : `<b class="bad">Lig ${s.league} serisi sıfırlandı</b>`;
    return `<div class="result">
      <h1 class="${won ? 'good' : 'bad'}">${won ? 'KAZANDIN!' : 'KAYBETTİN'}</h1>
      <p>${league}</p>
      <p>+${gold} altın${pickupGold ? ` (${pickupGold} sahadan)` : ''} · sahaya çıkanlara ${xp} XP · tüm dövüşçüler %${healed} can yeniledi</p>
      <h3>Dövüşçü Merkezi'nden gelen</h3>
      <div class="grid offers">${card(freeFighter, { body: `<small>${ability(freeFighter.species).name}</small>`, cls: 'reveal' })}</div>
      <div class="row"><button data-action="go" data-id="menu">Ana menü</button><button class="primary" data-action="fight" ${R.teamReady(s) ? '' : 'disabled'}>Sonraki dövüş</button></div>
    </div>`;
  },
};

const TITLES = { team: 'Takım', collection: 'Koleksiyon', shop: 'Mağaza', centers: 'Merkezler', quests: 'Görevler', help: 'Nasıl oynanır' };

export class Screens {
  constructor(root, { state, persist, startFight, startTutorial, feedback }) {
    Object.assign(this, { root, state, persist, startFight, startTutorial, feedback, current: 'menu', data: null, notice: '' });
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
    R.refreshQuests(s, today());
    const title = TITLES[name];
    this.root.innerHTML = `
      <header>
        ${title ? '<button class="back" data-action="go" data-id="menu">‹ Geri</button>' : '<span></span>'}
        <h2>${title ?? ''}</h2>
        <span class="gold">● ${s.gold.toLocaleString('tr-TR')} altın</span>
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
    this.feedback.play('click');
    if (action === 'go') return this.show(id);
    if (action === 'fight') return R.teamReady(s) ? this.startFight() : this.show('team');
    if (action === 'tutorial') return this.startTutorial();
    if (action === 'welcome') {
      const wants = this.root.querySelector('#newbie').checked;
      s.tutorialAsked = true;
      this.persist();
      return wants ? this.startTutorial() : this.show('menu');
    }
    if (action === 'setting') {
      s.settings[id] = !s.settings[id];
      if (id === 'vibration') this.feedback.buzz(60);
    }
    if (action === 'toggle') {
      const uid = Number(id);
      if (s.team.includes(uid)) s.team = s.team.filter(x => x !== uid);
      else if (R.byUid(s, uid).hp <= 0) this.notice = 'Bu dövüşçünün canı yok.';
      else if (s.team.length >= R.TEAM_SIZE) this.notice = 'Takım dolu. Önce birini çıkar.';
      else s.team.push(uid);
    }
    if (action === 'merge') {
      const [species, element, rarity] = id.split(':');
      const out = R.merge(s, species, element, Number(rarity));
      if (out) { this.notice = `${fullName(out)} kazandın!`; this.feedback.play('reward'); this.feedback.buzz(80); }
    }
    if (action === 'buy') {
      const f = R.buy(s, Number(id));
      if (f) { this.notice = `${fullName(f)} takımına katıldı!`; this.feedback.play('reward'); }
    }
    if (action === 'upgrade' && R.upgrade(s, id)) this.feedback.play('reward');
    if (action === 'quest' && R.claimQuest(s, Number(id))) this.feedback.play('reward');
    if (action === 'reward' && R.claimReward(s, id)) this.feedback.play('reward');
    this.persist();
    this.show(this.current, this.data);
  }
}
