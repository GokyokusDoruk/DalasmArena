import './style.css';
import * as R from './core/rules.js';
import { load, save } from './core/save.js';
import { createBattle, step } from './battle/sim.js';
import { createAi, aiInput } from './battle/ai.js';
import { BattleView } from './render/scene.js';
import { createControls } from './ui/controls.js';
import { createFeedback } from './ui/audio.js';
import { createTutorial, updateTutorial, TUTORIAL_STEPS } from './ui/tutorial.js';
import { Hud } from './ui/hud.js';
import { Screens, today } from './ui/screens.js';
import { Detail } from './ui/detail.js';

const $ = sel => document.querySelector(sel);
const storage = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; } })();

const state = load(storage);
const persist = () => save(storage, state);
R.refreshQuests(state, today());
persist();

const view = new BattleView($('#stage'));
const hud = new Hud($('#hud'));
const controls = createControls($('#dpad'), $('#btn-dash'), $('#btn-skill'));
const feedback = createFeedback(() => state.settings);
const detail = new Detail($('#detail'), feedback);
const screens = new Screens($('#screens'), { state: () => state, persist, startFight, startTutorial, feedback, detail });

let match = null; // { battle, ai, tutorial, paused, ending }

function enterBattle(next, arenaElement) {
  view.reset();
  view.setArena(arenaElement);
  hud.reset(arenaElement);
  controls.reset();
  match = { paused: false, ending: 0, ...next };
  screens.hide();
  $('#hud').classList.remove('hidden');
  $('#pause').classList.add('hidden');
  $('#coach').classList.toggle('hidden', !match.tutorial);
  view.resize();
}

function startFight() {
  const team = state.team.map(uid => R.byUid(state, uid));
  const arenaElement = state.nextArena;
  const battle = createBattle(team, R.makeEnemyTeam(state), Math.random, { arenaElement });
  const skill = R.enemySkill(state.league);
  state.inMatch = true;
  persist();
  enterBattle({ battle, ai: createAi(Math.random, skill), tutorial: null }, arenaElement);
  hud.say(`LİG ${state.league} · DÖVÜŞ!`, 'gold');
}

function startTutorial() {
  const fighter = R.byUid(state, state.team[0]) ?? state.fighters[0];
  const tutorial = createTutorial(fighter);
  enterBattle({ battle: tutorial.battle, ai: null, tutorial }, null);
  showCoach();
}

function showCoach() {
  const { step: index } = match.tutorial;
  const info = TUTORIAL_STEPS[index];
  $('#coach').classList.toggle('hidden', !info);
  if (info) $('#coach-text').textContent = `${index + 1}/${TUTORIAL_STEPS.length} · ${info.text}`;
}

function leaveBattle() {
  match = null;
  $('#hud').classList.add('hidden');
  $('#pause').classList.add('hidden');
}

function endTutorial() {
  leaveBattle();
  screens.notice = 'Öğretici tamam. Şimdi sıra gerçek dövüşte!';
  screens.show('menu');
}

function endFight(forfeit = false) {
  if (match.tutorial) return endTutorial();
  const { battle } = match;
  const won = !forfeit && battle.winner === 0;
  const hp = Object.fromEntries(battle.sides[0].roster.map(u => [u.uid, u.hp / u.maxHp]));
  R.refreshQuests(state, today());
  for (const [id, amount] of Object.entries(battle.stats)) R.progress(state, id, amount);
  // Maç başlar başlamaz pes ederek bedava dövüşçü ve gelişim şansı toplanamaz.
  const counted = !(forfeit && battle.time < R.MIN_COUNTED_SECONDS);
  const result = R.finishMatch(state, { won, hp, played: [...battle.played], pickupGold: battle.goldCollected, counted });
  persist();
  leaveBattle();
  screens.show('result', { won, healed: Math.round(R.healFraction(state.centers.physio) * 100), ...result });
  if (result.promoted) feedback.play('reward');
}

const portraitMode = () => window.matchMedia('(orientation: portrait) and (pointer: coarse)').matches;

function setPaused(paused) {
  if (!match || match.battle.over) return;
  match.paused = paused;
  controls.reset();
  $('#btn-forfeit').textContent = match.tutorial ? 'Öğreticiden çık' : 'Pes et (lig serisi sıfırlanır)';
  $('#pause').classList.toggle('hidden', !paused);
}

$('#btn-pause').addEventListener('click', () => setPaused(true));
$('#btn-resume').addEventListener('click', () => setPaused(false));
$('#btn-forfeit').addEventListener('click', () => endFight(true));
$('#btn-skip').addEventListener('click', endTutorial);
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
window.addEventListener('keydown', e => {
  if (e.code !== 'Escape') return;
  if (match) setPaused(!match.paused);
  else detail.close();
});
document.addEventListener('contextmenu', e => e.preventDefault());

const IDLE = { x: 0, y: 0, dash: false, skill: false };
let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  requestAnimationFrame(frame);
  if (!match || match.paused || portraitMode()) return;
  const { battle, tutorial } = match;
  time += dt;
  if (!battle.over) {
    step(battle, dt, controls.read(), tutorial ? IDLE : aiInput(battle, 1, dt, match.ai));
    if (tutorial && updateTutorial(tutorial)) {
      showCoach();
      feedback.play('reward');
    }
  }
  view.render(battle, dt, time);
  hud.update(battle, view);
  feedback.events(battle.events);
  battle.events.length = 0;
  if (battle.over) {
    if (!match.ending) {
      const won = battle.winner === 0;
      hud.say(won ? 'ZAFER!' : 'BOZGUN', won ? 'good' : 'bad');
      feedback.play(won ? 'win' : 'lose');
    }
    match.ending += dt;
    if (match.ending > 2) endFight();
  }
}
requestAnimationFrame(frame);
screens.show(state.tutorialAsked ? 'menu' : 'welcome');

// Tarayıcıda hata ayıklama için (yalnızca geliştirme sunucusunda).
if (import.meta.env.DEV) window.__game = { state, get match() { return match; }, startFight, startTutorial, screens, view };
