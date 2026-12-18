// EMBERFALL entry point: screens, input (mouse + keyboard), turn flow,
// combat animation, and deterministic staged states for screenshots
// (?shot=title|play|win|loss&seed=N).

import { CARD_BY_ID } from './cards.js';
import {
  newDuel, playCreature, castSpell, resolveCombat, startTurn,
  makeCreature, log, score,
} from './engine.js';
import { aiTakeTurn } from './ai.js';
import { renderAll, renderEnd, showScreen, cardElement } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let state = null;
let difficulty = 'adept';
const ui = {
  selected: -1, selectedCardKind: null,
  targeting: false, validTargets: new Set(), busy: false,
};

function refresh() { if (state) renderAll(state, ui); }

function clearSelection() {
  ui.selected = -1;
  ui.selectedCardKind = null;
  ui.targeting = false;
  ui.validTargets = new Set();
}

function startDuel(seed) {
  state = newDuel({ seed: seed ?? (Date.now() % 100000000), difficulty });
  clearSelection();
  ui.busy = false;
  showScreen('battle');
  refresh();
  sfx.turn();
}

async function animateEvents(events) {
  for (const ev of events) {
    if (ev.type === 'summon') sfx.summon();
    else if (ev.type === 'spell') sfx.spell();
    else if (ev.type === 'attack') {
      const el = document.querySelector(`[data-uid="${ev.uid}"]`);
      if (el) {
        el.classList.add(ev.side === 'player' ? 'lunge-up' : 'lunge-down');
        await wait(260);
        el.classList.remove('lunge-up', 'lunge-down');
      }
    } else if (ev.type === 'creature-hit') {
      sfx.hit();
      floatText(ev.side, ev.lane, `-${ev.amount}`, 'dmg');
      await wait(240);
    } else if (ev.type === 'hero-hit') {
      sfx.heroHit();
      floatHero(ev.side, `-${ev.amount} ♥`, 'dmg');
      await wait(300);
    } else if (ev.type === 'heal') {
      sfx.heal();
      floatHero(ev.side, `+${ev.amount} ♥`, 'heal');
      await wait(240);
    } else if (ev.type === 'death') {
      sfx.death();
      await wait(200);
    } else if (ev.type === 'buff') {
      sfx.spell();
      await wait(200);
    }
    refresh();
  }
  refresh();
}

function floatText(side, lane, text, cls) {
  const slot = document.querySelector(`.slot[data-side="${side}"][data-lane="${lane}"]`);
  if (!slot) return;
  const el = document.createElement('div');
  el.className = `float-text ${cls}`;
  el.textContent = text;
  slot.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function floatHero(side, text, cls) {
  const panel = $(side === 'player' ? 'hero-player' : 'hero-enemy');
  const el = document.createElement('div');
  el.className = `float-text ${cls} hero-float`;
  el.textContent = text;
  panel.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function selectCard(index) {
  if (!state || state.phase !== 'player' || ui.busy) return;
  const cardId = state.player.hand[index];
  if (!cardId) return;
  const card = CARD_BY_ID[cardId];
  if (card.cost > state.player.energy) { sfx.denied(); return; }
  if (ui.selected === index) { clearSelection(); refresh(); return; }
  ui.selected = index;
  ui.selectedCardKind = card.kind;
  ui.targeting = card.kind === 'spell' && (card.spell === 'damage' || card.spell === 'buff');
  ui.validTargets = new Set();
  if (ui.targeting) {
    for (let lane = 0; lane < 3; lane++) {
      if (card.spell === 'damage') {
        if (state.enemy.lanes[lane]) ui.validTargets.add(`enemy:${lane}`);
        if (state.player.lanes[lane]) ui.validTargets.add(`player:${lane}`);
      } else if (state.player.lanes[lane]) {
        ui.validTargets.add(`player:${lane}`);
      }
    }
  }
  sfx.select();
  refresh();
  // Untargeted spells cast immediately on a second click / Enter.
  if (card.kind === 'spell' && !ui.targeting) {
    castSelected(null);
  }
}

async function castSelected(target) {
  const index = ui.selected;
  clearSelection();
  ui.busy = true;
  refresh();
  const events = castSpell(state, state.player, index, target) || [];
  await animateEvents(events);
  ui.busy = false;
  refresh();
  maybeEnd();
}

async function playSelectedToLane(lane) {
  const index = ui.selected;
  clearSelection();
  ui.busy = true;
  refresh();
  const events = playCreature(state, state.player, index, lane);
  if (!events) { ui.busy = false; sfx.denied(); refresh(); return; }
  await animateEvents(events);
  ui.busy = false;
  refresh();
}

async function endTurn() {
  if (!state || state.phase !== 'player' || ui.busy) return;
  clearSelection();
  ui.busy = true;
  state.phase = 'combat';
  state.stats.turnsTaken += 1;
  refresh();
  await wait(350);
  await animateEvents(resolveCombat(state, 'player'));
  if (maybeEnd()) return;

  state.phase = 'enemy';
  refresh();
  await wait(500);
  startTurn(state, state.enemy);
  refresh();
  await wait(450);
  await animateEvents(aiTakeTurn(state));
  if (maybeEnd()) return;
  state.phase = 'combat';
  refresh();
  await wait(350);
  await animateEvents(resolveCombat(state, 'enemy'));
  if (maybeEnd()) return;

  state.turn += 1;
  state.phase = 'player';
  startTurn(state, state.player);
  log(state, `Turn ${state.turn + 1}: your move.`);
  ui.busy = false;
  sfx.turn();
  refresh();
}

function maybeEnd() {
  if (!state.winner) return false;
  ui.busy = false;
  refresh();
  setTimeout(() => {
    renderEnd(state);
    showScreen('end');
    if (state.winner === 'player') sfx.win(); else sfx.lose();
  }, 900);
  return true;
}

// ---- Input wiring -------------------------------------------------------

function wireInput() {
  $('btn-start').addEventListener('click', () => startDuel());
  $('btn-rematch').addEventListener('click', () => startDuel());
  $('btn-end-title').addEventListener('click', () => showScreen('title'));
  $('btn-quit').addEventListener('click', () => showScreen('title'));
  $('btn-how').addEventListener('click', () => $('how-panel').classList.toggle('hidden'));
  $('btn-end').addEventListener('click', endTurn);
  $('btn-mute').addEventListener('click', toggleMute);
  document.querySelectorAll('.btn-diff').forEach((btn) => {
    btn.addEventListener('click', () => {
      difficulty = btn.dataset.diff;
      document.querySelectorAll('.btn-diff').forEach((b) =>
        b.classList.toggle('selected', b === btn));
      sfx.select();
    });
  });

  $('player-hand').addEventListener('click', (e) => {
    const el = e.target.closest('[data-hand-index]');
    if (el) selectCard(Number(el.dataset.handIndex));
  });

  $('lanes').addEventListener('click', (e) => {
    if (!state || ui.busy || state.phase !== 'player') return;
    const slot = e.target.closest('.slot');
    if (!slot) return;
    const side = slot.dataset.side;
    const lane = Number(slot.dataset.lane);
    if (ui.selected < 0) return;
    if (ui.selectedCardKind === 'creature' && side === 'player') {
      playSelectedToLane(lane);
    } else if (ui.targeting && ui.validTargets.has(`${side}:${lane}`)) {
      castSelected({ kind: 'creature', side, lane });
    } else {
      sfx.denied();
    }
  });

  // Damage spells may also target the enemy hero panel.
  $('hero-enemy').addEventListener('click', () => {
    if (!state || ui.busy || ui.selected < 0 || !ui.targeting) return;
    const card = CARD_BY_ID[state.player.hand[ui.selected]];
    if (card && card.spell === 'damage') castSelected({ kind: 'hero', side: 'enemy' });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
    if (!state || $('screen-battle').classList.contains('hidden')) {
      if (e.key === 'Enter' && !$('screen-title').classList.contains('hidden')) startDuel();
      return;
    }
    if (e.key >= '1' && e.key <= '6') selectCard(Number(e.key) - 1);
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endTurn(); }
    else if (['q', 'w', 'e'].includes(e.key.toLowerCase())) {
      const lane = 'qwe'.indexOf(e.key.toLowerCase());
      if (ui.selected >= 0 && ui.selectedCardKind === 'creature') playSelectedToLane(lane);
      else if (ui.targeting && ui.validTargets.has(`enemy:${lane}`)) {
        castSelected({ kind: 'creature', side: 'enemy', lane });
      }
    } else if (e.key === 'Escape') { clearSelection(); refresh(); }
  });
}

function toggleMute() {
  setMuted(!isMuted());
  $('btn-mute').textContent = isMuted() ? 'Sound Off' : 'Sound On';
}

// ---- Title decoration & screenshot staging ------------------------------

function decorateTitle() {
  const showcase = ['phoenix-warden', 'tide-serpent', 'elder-treant', 'comet-fox', 'magma-brute'];
  const box = $('title-cards');
  showcase.forEach((id, i) => {
    const el = cardElement(id, { small: true });
    el.style.transform = `rotate(${(i - 2) * 7}deg) translateY(${Math.abs(i - 2) * 10}px)`;
    box.appendChild(el);
  });
  const embers = document.querySelector('.title-embers');
  for (let i = 0; i < 36; i++) {
    const dot = document.createElement('span');
    dot.className = 'ember-dot';
    dot.style.left = `${(i * 37) % 100}%`;
    dot.style.animationDelay = `${(i % 12) * 0.7}s`;
    dot.style.animationDuration = `${5 + (i % 5)}s`;
    embers.appendChild(dot);
  }
}

// Deterministic mid-duel tableau so screenshots show a real, rich board.
function stageShot(kind, seed) {
  difficulty = 'adept';
  state = newDuel({ seed, difficulty });
  state.turn = 5;
  state.player.hp = 17;
  state.enemy.hp = 13;
  state.player.maxEnergy = 6;
  state.player.energy = 4;
  state.enemy.maxEnergy = 6;
  state.enemy.energy = 1;
  state.player.lanes = [
    makeCreature('forge-golem', 'player'),
    makeCreature('thorn-archer', 'player'),
    makeCreature('pearl-oracle', 'player'),
  ];
  state.player.lanes[0].hp = 5;
  state.enemy.lanes = [
    makeCreature('magma-brute', 'enemy'),
    null,
    makeCreature('coral-sentinel', 'enemy'),
  ];
  state.enemy.lanes[2].hp = 3;
  state.player.hand = ['ember-bolt', 'phoenix-warden', 'kindling', 'mist-eel', 'starfall'];
  state.enemy.hand = ['ash-hound', 'tidal-mend', 'grove-stag', 'cinder-imp'];
  state.stats = { damageDealt: 11, creaturesPlayed: 6, spellsCast: 2, turnsTaken: 5 };
  state.log = [
    'Ashen Warden summons Magma Brute (5/4) to lane 1.',
    'Magma Brute strikes You for 5.',
    'You summon Thorn Archer (4/2) to lane 2.',
    'Turn 6: your move. Hold the lanes!',
  ];
  clearSelection();
  if (kind === 'play') {
    showScreen('battle');
    ui.selected = 1;
    ui.selectedCardKind = 'creature';
    refresh();
  } else if (kind === 'win' || kind === 'loss') {
    state.winner = kind === 'win' ? 'player' : 'enemy';
    state.phase = 'over';
    if (kind === 'win') { state.enemy.hp = 0; state.player.hp = 9; }
    else { state.player.hp = 0; state.enemy.hp = 6; }
    renderEnd(state);
    showScreen('end');
  }
}

function boot() {
  wireInput();
  decorateTitle();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 7);
  if (shot === 'play' || shot === 'win' || shot === 'loss') stageShot(shot, seed);
  else showScreen('title');
}

boot();
