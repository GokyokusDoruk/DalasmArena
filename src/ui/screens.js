// Menü ekranları. Durumu yalnızca core/rules.js fonksiyonlarıyla değiştirir.
import { SPECIES, SPECIES_BY_ID, RARITIES, ELEMENTS, ELEMENT_BY_ID } from '../core/data.js';
import * as R from '../core/rules.js';
import { portrait } from '../render/scene.js';
import { nameHtml, elementTag, heroColor } from './names.js';

const pct = v => `%${v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}`;
const num = v => v.toLocaleString('tr-TR');
const level = f => `Sv ${f.level}${f.level >= R.MAX_LEVEL ? ' (en üst)' : ''}`;
const ability = id => SPECIES_BY_ID[id].ability;

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Her kart dokununca detay penceresini açar; ref hangi şeyin açılacağını söyler. */
function card(f, ref, { body = '', cls = '' } = {}) {
  return `<button class="card ${cls}" style="--rc:${heroColor(f.species)}" data-action="detail" data-id="${ref}">
    ${elementTag(f.element)}
    <img src="${portrait(f.species, f.rarity)}" alt="">
    <strong>${nameHtml(f)}</strong>${body}
  </button>`;
}

function hpBar(f) {
  const ratio = f.hp / R.maxHp(f);
  return `<span class="mini ${ratio > 0.5 ? '' : ratio > 0.22 ? 'mid' : 'low'}"><i style="width:${ratio * 100}%"></i></span><small>${f.hp}/${R.maxHp(f)} can</small>`;
}

const sorted = list => [...list].sort((a, b) => b.rarity - a.rarity || R.heroTier(b) - R.heroTier(a) || b.level - a.level || a.species.localeCompare(b.species) || a.element.localeCompare(b.element));
const teamOf = s => s.team.map(uid => R.byUid(s, uid)).filter(Boolean);
const percent = v => Math.round(v * 100);

function comboLine(team) {
  const active = [...R.teamCombos(team)];
  return active.length
    ? active.map(([id, bonus]) => {
      const e = ELEMENT_BY_ID[id];
      return `<span class="chip on">${e.icon} ${e.name} kombosu: %${percent(bonus)} ${e.combo}</span>`;
    }).join('')
    : '<span class="chip">Kombo yok: aynı elementten en az 2 dövüşçü seç</span>';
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

export const COLLECTION_TABS = [
  ['element', 'Element'], ['grade', 'Derece'], ['hero', 'Kahraman Nadirliği'],
];

/** Aynı tür + element + derece tek yığın olur. */
function stacksOf(s) {
  const stacks = new Map();
  for (const f of sorted(s.fighters)) {
    const key = `${f.species}:${f.element}:${f.rarity}`;
    if (!stacks.has(key)) stacks.set(key, { key, species: f.species, element: f.element, rarity: f.rarity, list: [] });
    stacks.get(key).list.push(f);
  }
  return [...stacks.values()];
}

function groupsFor(tab, stacks) {
  if (tab === 'element') {
    return ELEMENTS.map(e => ({ title: `${e.icon} ${e.name}`, color: e.color, items: stacks.filter(x => x.element === e.id) }));
  }
  const of = tab === 'grade' ? x => x.rarity : x => SPECIES_BY_ID[x.species].tier;
  return RARITIES.map((r, i) => ({ title: r.name, color: r.color, items: stacks.filter(x => of(x) === i) })).reverse();
}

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
        <div class="lineup">${team.map(f => card(f, `fighter:${f.uid}`, { body: `${hpBar(f)}${arenaMark(s, f)}` })).join('') || '<p>Takım boş</p>'}</div>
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
      return f ? card(f, `fighter:${f.uid}`, { body: `${hpBar(f)}${arenaMark(s, f)}<small>${i + 1}. sırada</small>`, cls: 'picked' })
        : '<div class="card empty">Boş yer</div>';
    }).join('');
    const rest = sorted(s.fighters.filter(f => !s.team.includes(f.uid) && !R.inLab(s, f.uid)));
    return `<div class="chips">${comboLine(team)}${arenaLine(s)}</div>
      <h3>Takımın (sırayla sahaya çıkar)</h3><div class="grid slots">${slots}</div>
      <h3>Yedekler (${rest.length})</h3>
      <div class="grid">${rest.map(f => card(f, `fighter:${f.uid}`, { body: `<small>${level(f)} · ${ability(f.species).name}</small>${hpBar(f)}${arenaMark(s, f)}`, cls: f.hp <= 0 ? 'down' : '' })).join('') || '<p>Yedek dövüşçün yok. Maçlardan ve mağazadan yenilerini kazan.</p>'}</div>`;
  },

  collection(s, data, ui) {
    const stacks = stacksOf(s);
    const ready = new Set(R.mergeGroups(s).map(g => `${g.species}:${g.element}:${g.rarity}`));
    const stackCard = x => {
      const best = x.list[0];
      const training = x.list.filter(f => R.inLab(s, f.uid)).length;
      return card(best, `stack:${x.key}`, {
        body: `<small>${level(best)}</small>${training ? `<small class="good">${training} tanesi geliştirmede</small>` : ''}${x.list.length > 1 ? `<span class="count">x${x.list.length}</span>` : ''}${ready.has(x.key) ? '<span class="cta">Birleştirilebilir</span>' : ''}`,
        cls: ready.has(x.key) ? 'mergeable' : '',
      });
    };
    const groups = groupsFor(ui.tab, stacks).filter(g => g.items.length).map(g => `
      <h4 style="color:${g.color}">${g.title} <small>(${g.items.reduce((a, x) => a + x.list.length, 0)})</small></h4>
      <div class="grid">${g.items.map(stackCard).join('')}</div>`).join('');
    const open = R.unlockedSpecies(s.league).length;
    const album = [...SPECIES].sort((a, b) => a.tier - b.tier || a.unlock - b.unlock).map(sp => {
      const locked = sp.unlock > s.league;
      return `<button class="entry ${locked ? 'locked' : ''}" data-action="detail" data-id="album:${sp.id}" style="--rc:${heroColor(sp.id)}">
        <img src="${portrait(sp.id, 0)}" alt="">
        <span><b>${sp.name}</b><small>${RARITIES[sp.tier].name} kahraman</small><small>${locked ? `🔒 Lig ${sp.unlock}'de açılır` : s.discovered[sp.id] ? 'Sahip oldun' : 'Açık, henüz sende yok'}</small></span>
      </button>`;
    }).join('');
    return `<div class="tabs">${COLLECTION_TABS.map(([id, label]) => `<button class="${ui.tab === id ? 'on' : ''}" data-action="tab" data-id="${id}">${label}</button>`).join('')}</div>
      <p class="note">${s.fighters.length} dövüşçü · ${stacks.length} çeşit${ready.size ? ` · <b class="good">${ready.size} birleştirme hazır (yanıp sönüyor)</b>` : ''}</p>
      ${groups}
      <h3>Kahraman albümü: ${open}/${SPECIES.length} açık</h3>
      <div class="album">${album}</div>`;
  },

  shop(s) {
    const discount = percent(R.DISCOUNT_PER_LEVEL * s.centers.bargain);
    return `<p class="note">Teklifler her maçtan sonra yenilenir. Yalnızca açık kahramanlar çıkar.${discount ? ` <b class="good">Pazarlık indirimi: -%${discount}</b>` : ''}</p>
      <div class="grid offers">${s.shop.map((o, i) => {
        const cost = R.price(s, o);
        return card(o, `shop:${i}`, {
          body: `<small>${ability(o.species).name}</small><span class="cta">${o.sold ? 'SATILDI' : `${num(cost)} altın`}</span>`,
          cls: o.sold ? 'down' : s.gold < cost ? 'poor' : '',
        });
      }).join('')}</div>`;
  },

  centers(s) {
    const block = (key, title, text, describe) => {
      const lv = s.centers[key];
      const max = lv >= R.CENTER_MAX[key];
      const cost = R.upgradeCost(lv + 1);
      return `<section class="center">
        <h3>${title}</h3><p>${text}</p>
        <div class="pips">${Array.from({ length: R.CENTER_MAX[key] }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>
        <p>Seviye <b>${lv}</b>: ${describe(lv)}</p>
        ${max ? '<button disabled>En üst seviye</button>' : `<p class="note">Sonraki: ${describe(lv + 1)}</p>
        <button class="primary" data-action="upgrade" data-id="${key}" ${s.gold < cost ? 'disabled' : ''}>Geliştir · ${num(cost)} altın</button>`}
      </section>`;
    };
    const slots = Array.from({ length: s.centers.lab }, (_, i) => {
      const f = R.byUid(s, s.lab[i]);
      if (!f) return '<div class="card empty">Boş yuva<small>Bir yedek dövüşçüye dokunup “Geliştirmeye koy” de</small></div>';
      const chance = R.LAB_CHANCE[f.rarity];
      return card(f, `fighter:${f.uid}`, {
        body: chance ? `<small>Maç başı %${(chance * 100).toLocaleString('tr-TR')} ihtimalle<br><b style="color:${RARITIES[f.rarity + 1].color}">${RARITIES[f.rarity + 1].name}</b> olur</small>` : '<small class="good">En üst dereceye ulaştı</small>',
      });
    }).join('');
    const candidates = sorted(s.fighters.filter(f => !s.team.includes(f.uid) && !R.inLab(s, f.uid) && f.rarity < RARITIES.length - 1));
    const free = s.lab.length < s.centers.lab;
    const odds = lv => {
      const w = R.rarityWeights(lv);
      return RARITIES.map((r, i) => `<span style="color:${r.color}">${r.name} ${pct(w[i] / 10)}</span>`).join('');
    };
    return `<div class="centers">
      ${block('infra', 'Kahraman Altyapısı', 'Her maçtan sonra bedava bir dövüşçü gönderir.', lv => `nadirlik bonusu +%${lv * 2}`)}
      ${block('bargain', 'Kahraman Pazarlık Merkezi', 'Mağazadaki fiyatları düşürür.', lv => `indirim -%${percent(R.DISCOUNT_PER_LEVEL * lv)}`)}
      ${block('lab', 'Kahraman Geliştirme Merkezi', 'Yuvadaki dövüşçü her maçta derece atlayabilir. O sırada takıma giremez.', lv => `${lv} yuva`)}
      ${block('physio', 'Kahraman Fizyoterapi Merkezi', 'Her maçtan sonra tüm dövüşçülerin canını yeniler.', lv => `can yenileme %${percent(R.healFraction(lv))}`)}
    </div>
    ${s.centers.lab ? `<h3>Geliştirme yuvaları (${s.lab.length}/${s.centers.lab})</h3><div class="grid">${slots}</div>` : ''}
    ${free && candidates.length ? `<h3>Yuvaya koyabileceklerin</h3><div class="grid">${candidates.map(f => card(f, `fighter:${f.uid}`, { body: `<small>${level(f)}</small>` })).join('')}</div>` : ''}
    <h3>Bedava dövüşçü oranları (hem kahraman nadirliği hem derece)</h3><div class="odds">${odds(s.centers.infra)}</div>
    <p class="note">Kahraman nadirliğinde yalnızca açık kademeler hesaba katılır.</p>`;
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
      <p><b>Yetenek:</b> ikinci buton (K veya Enter). Rakibe otomatik nişan alır. Dolması için bekle. Herhangi bir kahraman kartına dokunup yeteneğini izleyebilirsin.</p>
      <p><b>Takım:</b> ${R.TEAM_SIZE} dövüşçü seçersin; biri düşünce sıradaki girer.</p>
      <p><b>İki nadirlik:</b> kartta ilk sözcük dövüşçünün <b>derecesi</b> (yükseltilebilir), ikinci sözcüğün rengi <b>kahramanın kendi nadirliği</b> (hiç değişmez). Gövde kahraman nadirliğinin rengindedir.</p>
      <p><b>Kilitler:</b> oyun 8 kahramanla başlar, ligde yükseldikçe yenileri açılır; 50. ligde hepsi açıktır.</p>
      <p><b>Elementler:</b> aynı elementten 2 / 3 / 4 dövüşçü tüm takıma %10 / %15 / %20 verir. ${ELEMENTS.map(e => `${e.icon} ${e.name}: ${e.combo}`).join(' · ')}.</p>
      <p><b>Arena (11. ligden sonra):</b> arenanın elementi +%10, zincirde zayıflattığı element -%10 güç alır. Zincir: 🔥 → 💧 → 🪨 → 🌪️ → 🔥</p>
      <p><b>Saha ödülleri:</b> 10 saniyede bir can, güç veya altın çıkar. İlk dokunan alır.</p>
      <p><b>Ligler:</b> ${R.LEAGUE_COUNT} lig var. Her ligde art arda ${R.LEAGUE_WINS} galibiyet al; kaybedersen o ligi baştan oynarsın.</p>
      <p><b>Birleştirme:</b> adı, elementi ve derecesi aynı ${R.MERGE_COUNT} dövüşçü, bir üst derecede 1 dövüşçüye dönüşür.</p>
      <button class="primary" data-action="tutorial">Öğretici maçı oyna</button>
    </div>`;
  },

  result(s, { won, counted = true, gold, xp, freeFighter, healed, promoted, unlocked, upgraded, pickupGold }) {
    const league = promoted ? `<b class="good">LİG ${s.league}'E YÜKSELDİN!</b>`
      : won ? `Lig ${s.league}: ${s.leagueWins}/${R.LEAGUE_WINS}` : `<b class="bad">Lig ${s.league} serisi sıfırlandı</b>`;
    const newHeroes = unlocked.length ? `<h3>🔓 Yeni kahraman açıldı: artık mağazada ve ödüllerde çıkabilir</h3>
      <div class="grid offers">${unlocked.map(id => `<button class="entry" data-action="detail" data-id="album:${id}" style="--rc:${heroColor(id)}"><img src="${portrait(id, 0)}" alt=""><span><b>${SPECIES_BY_ID[id].name}</b><small>${RARITIES[SPECIES_BY_ID[id].tier].name} kahraman</small></span></button>`).join('')}</div>` : '';
    const rewards = [
      ...(freeFighter ? [card(freeFighter, `fighter:${freeFighter.uid}`, { body: '<small>Kahraman Altyapısı\'ndan geldi</small>', cls: 'reveal' })] : []),
      ...upgraded.filter(f => R.byUid(s, f.uid)).map(f => card(f, `fighter:${f.uid}`, { body: '<small class="good">Geliştirmede derece atladı!</small>', cls: 'reveal' })),
    ].join('');
    return `<div class="result">
      <h1 class="${won ? 'good' : 'bad'}">${won ? 'KAZANDIN!' : 'KAYBETTİN'}</h1>
      <p>${league}</p>
      ${counted
        ? `<p>+${gold} altın${pickupGold ? ` (${pickupGold} sahadan)` : ''} · sahaya çıkanlara ${xp} XP · tüm dövüşçüler %${healed} can yeniledi</p>`
        : `<p class="warn">Maç ${R.MIN_COUNTED_SECONDS} saniyeden önce bırakıldı: altın, can yenileme, XP, bedava dövüşçü ve gelişim şansı verilmedi.</p>`}
      ${newHeroes}
      <div class="grid offers">${rewards}</div>
      <div class="row"><button data-action="go" data-id="menu">Ana menü</button><button class="primary" data-action="fight" ${R.teamReady(s) ? '' : 'disabled'}>Sonraki dövüş</button></div>
    </div>`;
  },
};

const TITLES = { team: 'Takım', collection: 'Koleksiyon', shop: 'Mağaza', centers: 'Merkezler', quests: 'Görevler', help: 'Nasıl oynanır' };

/** Detay penceresinin içeriği: kim gösterilecek ve hangi eylemler var. */
export function describeRef(s, ref) {
  const [kind, ...rest] = ref.split(':');
  const button = (label, action, id, { primary = false, why = '' } = {}) => ({ label, action, id, primary, why });

  const teamButtons = f => {
    if (s.team.includes(f.uid)) return [button('Takımdan çıkar', 'team-remove', f.uid)];
    if (R.inLab(s, f.uid)) return [button('Geliştirmeden çıkar', 'lab-remove', f.uid)];
    const teamWhy = f.hp <= 0 ? 'Canı yok' : s.team.length >= R.TEAM_SIZE ? 'Takım dolu' : '';
    const labWhy = f.rarity >= RARITIES.length - 1 ? 'En üst derecede'
      : !s.centers.lab ? 'Geliştirme Merkezi gerekli' : s.lab.length >= s.centers.lab ? 'Boş yuva yok' : '';
    return [
      button('Takıma ekle', 'team-add', f.uid, { primary: true, why: teamWhy }),
      button('Geliştirmeye koy', 'lab-add', f.uid, { why: labWhy }),
    ];
  };

  if (kind === 'album') {
    const sp = SPECIES_BY_ID[rest[0]];
    const locked = sp.unlock > s.league;
    return { hero: { species: sp.id, element: null, rarity: 0 }, fighter: null, note: locked ? `🔒 Lig ${sp.unlock}'de açılır` : 'Açık: mağazada ve ödüllerde çıkabilir', actions: [] };
  }
  if (kind === 'shop') {
    const offer = s.shop[Number(rest[0])];
    if (!offer) return null;
    const cost = R.price(s, offer);
    const why = offer.sold ? 'Satıldı' : s.gold < cost ? 'Altının yetmiyor' : '';
    return { hero: offer, fighter: null, note: `Derecenin çıkma oranı ${pct(R.rarityWeights(0)[offer.rarity] / 10)}`, actions: [button(`Satın al · ${num(cost)} altın`, 'buy', rest[0], { primary: true, why })] };
  }
  if (kind === 'stack') {
    const key = rest.join(':');
    const stack = stacksOf(s).find(x => x.key === key);
    if (!stack) return null;
    const idle = stack.list.find(f => !s.team.includes(f.uid) && !R.inLab(s, f.uid));
    const shown = idle ?? stack.list[0];
    const actions = teamButtons(shown);
    if (R.mergeGroups(s).some(g => `${g.species}:${g.element}:${g.rarity}` === key)) {
      actions.unshift(button(`${R.MERGE_COUNT}'ünü birleştir → ${RARITIES[stack.rarity + 1].name}`, 'merge', key, { primary: true }));
    }
    return { hero: shown, fighter: shown, note: `Bu çeşitten sende ${stack.list.length} tane var`, actions };
  }
  const f = R.byUid(s, Number(rest[0]));
  return f ? { hero: f, fighter: f, note: '', actions: teamButtons(f) } : null;
}

export class Screens {
  constructor(root, { state, persist, startFight, startTutorial, feedback, detail }) {
    Object.assign(this, { root, state, persist, startFight, startTutorial, feedback, detail, current: 'menu', data: null, notice: '', tab: 'element' });
    const click = e => {
      const target = e.target.closest('[data-action]');
      if (target && !target.disabled) this.act(target.dataset.action, target.dataset.id);
    };
    root.addEventListener('click', click);
    detail.root.addEventListener('click', click);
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
        <span class="gold">● ${num(s.gold)} altın</span>
      </header>
      <main class="screen-${name}">${SCREENS[name](s, data, this)}</main>
      ${this.notice ? `<div class="toast">${this.notice}</div>` : ''}`;
    this.notice = '';
    this.root.classList.remove('hidden');
    this.root.querySelector('main').scrollTop = scroll;
  }

  hide() {
    this.detail.close();
    this.root.classList.add('hidden');
  }

  act(action, id) {
    const s = this.state();
    this.feedback.play('click');
    if (action === 'detail') {
      const info = describeRef(s, id);
      return info && this.detail.open(info);
    }
    if (action === 'detail-close') return this.detail.close();
    if (action === 'detail-replay') return this.detail.restart();
    if (action === 'go') return this.show(id);
    if (action === 'fight') return R.teamReady(s) ? this.startFight() : this.show('team');
    if (action === 'tutorial') return this.startTutorial();
    if (action === 'welcome') {
      const wants = this.root.querySelector('#newbie').checked;
      s.tutorialAsked = true;
      this.persist();
      return wants ? this.startTutorial() : this.show('menu');
    }
    this.detail.close();
    if (action === 'tab') this.tab = id;
    if (action === 'setting') {
      s.settings[id] = !s.settings[id];
      if (id === 'vibration') this.feedback.buzz(60);
    }
    if (action === 'team-add') R.addToTeam(s, Number(id));
    if (action === 'team-remove') R.removeFromTeam(s, Number(id));
    if (action === 'lab-add' && R.labAdd(s, Number(id))) this.notice = 'Geliştirme merkezine alındı.';
    if (action === 'lab-remove') R.labRemove(s, Number(id));
    if (action === 'merge') {
      const [species, element, rarity] = id.split(':');
      const out = R.merge(s, species, element, Number(rarity));
      if (out) { this.notice = `${RARITIES[out.rarity].name} ${SPECIES_BY_ID[out.species].name} kazandın!`; this.feedback.play('reward'); this.feedback.buzz(80); }
    }
    if (action === 'buy') {
      const f = R.buy(s, Number(id));
      if (f) { this.notice = `${RARITIES[f.rarity].name} ${SPECIES_BY_ID[f.species].name} takımına katıldı!`; this.feedback.play('reward'); }
    }
    if (action === 'upgrade' && R.upgrade(s, id)) this.feedback.play('reward');
    if (action === 'quest' && R.claimQuest(s, Number(id))) this.feedback.play('reward');
    if (action === 'reward' && R.claimReward(s, id)) this.feedback.play('reward');
    this.persist();
    // Sonuç ekranından yapılan eylemlerde sonuç verisi korunur.
    this.show(this.current, this.data);
  }
}
