import './style.css';
import * as R from './core/rules.js';
import { load, save } from './core/save.js';
import { createBattle, step } from './battle/sim.js';
import { createAi, aiInput } from './battle/ai.js';
import { BattleView } from './render/scene.js';
import { createControls } from './ui/controls.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';

const $ = sel => document.querySelector(sel);
const storage = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; } })();

let state = load(storage);
const persist = () => save(storage, state);
persist();

const view = new BattleView($('#stage'));
const hud = new Hud($('#hud'));
const controls = createControls($('#dpad'), $('#btn-dash'), $('#btn-skill'));
const screens = new Screens($('#screens'), { state: () => state, persist, startFight });

let match = null; // { battle, ai, paused, ending }

function startFight() {
  const team = state.team.map(uid => R.byUid(state, uid));
  const battle = createBattle(team, R.makeEnemyTeam(state));
  view.reset();
  hud.reset();
  controls.reset();
  match = { battle, ai: createAi(), paused: false, ending: 0 };
  screens.hide();
  $('#hud').classList.remove('hidden');
  $('#pause').classList.add('hidden');
  view.resize();
  hud.say('DÖVÜŞ!', 'gold');
}

function endFight(forfeit = false) {
  const { battle } = match;
  const won = !forfeit && battle.winner === 0;
  const hp = Object.fromEntries(battle.sides[0].roster.map(u => [u.uid, u.hp / u.maxHp]));
  const result = R.finishMatch(state, { won, hp, played: [...battle.played] });
  persist();
  match = null;
  $('#hud').classList.add('hidden');
  $('#pause').classList.add('hidden');
  screens.show('result', { won, healed: Math.round(R.healFraction(state.centers.physio) * 100), ...result });
}

const portraitMode = () => window.matchMedia('(orientation: portrait) and (pointer: coarse)').matches;

function setPaused(paused) {
  if (!match || match.battle.over) return;
  match.paused = paused;
  controls.reset();
  $('#pause').classList.toggle('hidden', !paused);
}

$('#btn-pause').addEventListener('click', () => setPaused(true));
$('#btn-resume').addEventListener('click', () => setPaused(false));
$('#btn-forfeit').addEventListener('click', () => endFight(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
window.addEventListener('keydown', e => { if (e.code === 'Escape' && match) setPaused(!match.paused); });
document.addEventListener('contextmenu', e => e.preventDefault());

let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  requestAnimationFrame(frame);
  if (!match) return;
  const { battle } = match;
  if (!match.paused && !portraitMode()) {
    time += dt;
    if (!battle.over) step(battle, dt, controls.read(), aiInput(battle, 1, dt, match.ai));
    view.render(battle, dt, time);
    hud.update(battle, view);
    battle.events.length = 0;
    if (battle.over) {
      if (!match.ending) hud.say(battle.winner === 0 ? 'ZAFER!' : 'BOZGUN', battle.winner === 0 ? 'good' : 'bad');
      match.ending += dt;
      if (match.ending > 2) endFight();
    }
  }
}
requestAnimationFrame(frame);
screens.show('menu');

// Tarayıcıda hata ayıklama için (yalnızca geliştirme sunucusunda).
if (import.meta.env.DEV) window.__game = { get state() { return state; }, get match() { return match; }, startFight, screens };
