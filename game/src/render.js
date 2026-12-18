// DOM rendering for EMBERFALL: cards, heroes, lanes, hands, HUD.
// Cards are pure CSS art: faction gradient, big glyph, readable badges
// for cost (◆), attack (⚔) and health (♥).

import { CARD_BY_ID, FACTIONS } from './cards.js';
import { score } from './engine.js';

const $ = (id) => document.getElementById(id);

export function cardArtStyle(card) {
  const f = FACTIONS[card.faction];
  return `background:
    radial-gradient(circle at 50% 30%, hsla(${f.hue}, 90%, 70%, .55), transparent 62%),
    linear-gradient(160deg, hsl(${f.hue}, 65%, 32%), hsl(${(f.hue + 40) % 360}, 70%, 16%));`;
}

export function cardElement(cardId, opts = {}) {
  const card = CARD_BY_ID[cardId];
  const f = FACTIONS[card.faction];
  const el = document.createElement('div');
  el.className = `card rarity-${card.rarity} kind-${card.kind}` +
    (opts.selected ? ' selected' : '') +
    (opts.playable ? ' playable' : '') +
    (opts.unplayable ? ' unplayable' : '') +
    (opts.small ? ' card-small' : '');
  el.dataset.cardId = cardId;
  const stats = card.kind === 'creature'
    ? `<span class="badge badge-atk" title="Attack">⚔ ${opts.atk ?? card.atk}</span>
       <span class="badge badge-hp ${(opts.hp ?? card.hp) < card.hp ? 'hurt' : ''}" title="Health">♥ ${opts.hp ?? card.hp}</span>`
    : `<span class="badge badge-spell">${card.spell === 'damage' ? '✸ ' + card.amount :
        card.spell === 'heal' ? '✚ ' + card.amount :
        card.spell === 'draw' ? '▤ +' + card.amount : '⬆ +' + card.amount}</span>`;
  el.innerHTML = `
    <div class="card-top">
      <span class="badge badge-cost" title="Energy cost">◆ ${card.cost}</span>
      <span class="card-name">${card.name}</span>
      <span class="card-faction" title="${f.name}">${f.glyph}</span>
    </div>
    <div class="card-art" style="${cardArtStyle(card)}">
      <span class="card-glyph">${f.glyph}</span>
      ${card.ability ? `<span class="card-ability">${card.ability.toUpperCase()}</span>` : ''}
    </div>
    <div class="card-text">${card.text}</div>
    <div class="card-stats">${stats}</div>`;
  return el;
}

export function cardBackElement() {
  const el = document.createElement('div');
  el.className = 'card card-back';
  el.innerHTML = '<span class="back-glyph">▲</span>';
  return el;
}

function heroPanel(el, side, isEnemy) {
  const pct = Math.max(0, Math.min(100, (side.hp / side.maxHp) * 100));
  el.innerHTML = `
    <div class="hero-avatar ${isEnemy ? 'warden' : 'duelist'}">${isEnemy ? '♜' : '♞'}</div>
    <div class="hero-info">
      <div class="hero-name">${side.name}</div>
      <div class="hp-bar"><div class="hp-fill ${pct <= 30 ? 'low' : ''}" style="width:${pct}%"></div></div>
      <div class="hero-hp">♥ ${side.hp} / ${side.maxHp}</div>
    </div>`;
}

export function renderAll(state, ui) {
  heroPanel($('hero-enemy'), state.enemy, true);
  heroPanel($('hero-player'), state.player, false);
  $('turn-label').textContent = `Turn ${state.turn + 1}`;
  $('phase-label').textContent =
    state.phase === 'player' ? 'Your move — play cards, then End Turn' :
    state.phase === 'enemy' ? 'The Ashen Warden moves…' :
    state.phase === 'combat' ? 'Combat!' : 'The duel is decided';
  $('score-value').textContent = score(state).toLocaleString('en-US');

  // Enemy hand: face-down backs plus a count.
  const eh = $('enemy-hand');
  eh.innerHTML = '';
  const label = document.createElement('div');
  label.className = 'hand-label';
  label.textContent = `Warden's hand · ${state.enemy.hand.length} cards · deck ${state.enemy.deck.length}`;
  eh.appendChild(label);
  const row = document.createElement('div');
  row.className = 'hand-row';
  for (let i = 0; i < state.enemy.hand.length; i++) row.appendChild(cardBackElement());
  eh.appendChild(row);

  renderLanes(state, ui);
  renderPlayerHand(state, ui);

  // Energy pips and deck count.
  const energy = $('energy-box');
  energy.innerHTML = '<span class="energy-label">Energy</span>' +
    Array.from({ length: state.player.maxEnergy }, (_, i) =>
      `<span class="pip ${i < state.player.energy ? 'full' : ''}">◆</span>`).join('') +
    `<span class="energy-num">${state.player.energy}/${state.player.maxEnergy}</span>`;
  $('deck-box').textContent = `Your deck: ${state.player.deck.length} cards`;
  $('btn-end').disabled = state.phase !== 'player' || ui.busy;
  document.body.classList.toggle('targeting-hero',
    ui.targeting && ui.selected >= 0 &&
    CARD_BY_ID[state.player.hand[ui.selected]]?.spell === 'damage');

  const logEl = $('log');
  logEl.innerHTML = state.log.slice(-3).map((line) => `<div>${line}</div>`).join('');
}

function renderLanes(state, ui) {
  const lanes = $('lanes');
  lanes.innerHTML = '';
  for (let lane = 0; lane < 3; lane++) {
    const col = document.createElement('div');
    col.className = 'lane';
    col.dataset.lane = lane;
    const foe = state.enemy.lanes[lane];
    const mine = state.player.lanes[lane];
    const foeSlot = slotElement(foe, 'enemy', lane, ui);
    const mid = document.createElement('div');
    mid.className = 'lane-mid';
    mid.innerHTML = `<span class="lane-num">LANE ${lane + 1}</span><span class="lane-vs">⚔</span>`;
    const mySlot = slotElement(mine, 'player', lane, ui);
    col.append(foeSlot, mid, mySlot);
    lanes.appendChild(col);
  }
}

function slotElement(creature, side, lane, ui) {
  const slot = document.createElement('div');
  slot.className = `slot slot-${side}`;
  slot.dataset.side = side;
  slot.dataset.lane = lane;
  if (ui.targeting && ui.validTargets.has(`${side}:${lane}`)) slot.classList.add('targetable');
  if (!creature && side === 'player' && ui.selectedCardKind === 'creature') slot.classList.add('open');
  if (creature) {
    const el = cardElement(creature.cardId, { atk: creature.atk, hp: creature.hp });
    el.dataset.uid = creature.uid;
    if (creature.justSummoned) el.classList.add('just-summoned');
    slot.appendChild(el);
  } else {
    slot.innerHTML = `<div class="slot-empty">${side === 'player' ? 'summon here' : 'open lane'}</div>`;
  }
  return slot;
}

function renderPlayerHand(state, ui) {
  const hand = $('player-hand');
  hand.innerHTML = '';
  state.player.hand.forEach((cardId, i) => {
    const card = CARD_BY_ID[cardId];
    const el = cardElement(cardId, {
      selected: ui.selected === i,
      playable: state.phase === 'player' && card.cost <= state.player.energy,
      unplayable: card.cost > state.player.energy,
    });
    el.dataset.handIndex = i;
    const key = document.createElement('span');
    key.className = 'key-hint';
    key.textContent = i + 1;
    el.appendChild(key);
    hand.appendChild(el);
  });
  if (state.player.hand.length === 0) {
    hand.innerHTML = '<div class="hand-empty">Your hand is empty — End Turn to draw.</div>';
  }
}

export function showScreen(name) {
  for (const id of ['screen-title', 'screen-battle', 'screen-end']) {
    $(id).classList.toggle('hidden', id !== `screen-${name}`);
  }
}

export function renderEnd(state) {
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  $('end-kicker').textContent = draw ? 'BOTH HEARTS BURN OUT' : won ? 'THE WARDEN FALLS' : 'YOUR HEART BURNS OUT';
  $('end-title').textContent = draw ? 'DRAW' : won ? 'VICTORY' : 'DEFEAT';
  $('end-title').className = 'end-logo ' + (won ? 'win' : draw ? 'draw' : 'lose');
  $('end-text').textContent = won
    ? 'Embers settle over the three lanes. The Ashen Warden bows to the new flame.'
    : draw
      ? 'Two hearts, one last spark. Neither duelist stands.'
      : 'Ash covers the lanes. Shuffle up and duel again, ember-keeper.';
  const s = state.stats;
  $('end-stats').innerHTML = `
    <div class="stat"><b>${score(state).toLocaleString('en-US')}</b><span>final score</span></div>
    <div class="stat"><b>${state.turn + 1}</b><span>turns</span></div>
    <div class="stat"><b>${s.damageDealt}</b><span>hero damage dealt</span></div>
    <div class="stat"><b>${s.creaturesPlayed}</b><span>creatures summoned</span></div>
    <div class="stat"><b>${s.spellsCast}</b><span>spells cast</span></div>
    <div class="stat"><b>${Math.max(0, state.player.hp)} ♥</b><span>health remaining</span></div>`;
}
