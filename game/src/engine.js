// EMBERFALL duel engine: pure state and rules, no DOM.
// Two heroes, three lanes, one creature per lane per side.
// A turn: gain energy, draw, play cards, then combat resolves lane by lane.

import { CARD_BY_ID, buildDeck } from './cards.js';

export const LANES = 3;
export const MAX_ENERGY = 8;
export const START_HP = 24;
export const HAND_LIMIT = 6;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextUid = 1;

export function makeCreature(cardId, owner) {
  const card = CARD_BY_ID[cardId];
  return {
    uid: nextUid++, cardId, owner,
    atk: card.atk, hp: card.hp, maxHp: card.hp,
    ability: card.ability, justSummoned: true,
  };
}

function makeSide(name, deck) {
  return {
    name, hp: START_HP, maxHp: START_HP,
    energy: 0, maxEnergy: 0,
    deck, hand: [], lanes: [null, null, null],
    fatigue: 0,
  };
}

export function newDuel({ seed = 1, difficulty = 'adept' } = {}) {
  const rng = mulberry32(seed);
  const player = makeSide('You', buildDeck(rng, 'adept'));
  const enemy = makeSide('Ashen Warden', buildDeck(rng, difficulty));
  if (difficulty === 'warlord') { enemy.hp = 28; enemy.maxHp = 28; }
  if (difficulty === 'novice') { enemy.hp = 20; enemy.maxHp = 20; }
  const state = {
    rng, difficulty, turn: 0, phase: 'player',
    player, enemy, winner: null,
    stats: { damageDealt: 0, creaturesPlayed: 0, spellsCast: 0, turnsTaken: 0 },
    log: [],
  };
  for (let i = 0; i < 4; i++) { drawCard(state, player); drawCard(state, enemy); }
  startTurn(state, player);
  log(state, 'The duel begins. Hold the three lanes!');
  return state;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function drawCard(state, side) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.hp -= side.fatigue;
    log(state, `${side.name} has no cards left and takes ${side.fatigue} fatigue damage.`);
    checkWinner(state);
    return null;
  }
  const cardId = side.deck.pop();
  if (side.hand.length >= HAND_LIMIT) {
    log(state, `${side.name}'s hand is full; ${CARD_BY_ID[cardId].name} burns away.`);
    return null;
  }
  side.hand.push(cardId);
  return cardId;
}

export function startTurn(state, side) {
  side.maxEnergy = Math.min(MAX_ENERGY, side.maxEnergy + 1);
  if (side.maxEnergy === 1) side.maxEnergy = 3; // opening energy
  side.energy = side.maxEnergy;
  for (const c of side.lanes) if (c) c.justSummoned = false;
  drawCard(state, side);
}

export function canPlay(state, side, handIndex) {
  const cardId = side.hand[handIndex];
  if (!cardId) return false;
  return CARD_BY_ID[cardId].cost <= side.energy;
}

// Play a creature from hand into a lane. Returns an event list for animation.
export function playCreature(state, side, handIndex, lane) {
  const cardId = side.hand[handIndex];
  const card = CARD_BY_ID[cardId];
  if (card.kind !== 'creature' || side.lanes[lane] || card.cost > side.energy) return null;
  side.energy -= card.cost;
  side.hand.splice(handIndex, 1);
  const creature = makeCreature(cardId, side === state.player ? 'player' : 'enemy');
  side.lanes[lane] = creature;
  if (side === state.player) state.stats.creaturesPlayed += 1;
  log(state, `${side.name} summons ${card.name} (${card.atk}/${card.hp}) to lane ${lane + 1}.`);
  const events = [{ type: 'summon', side: creature.owner, lane, uid: creature.uid }];
  if (card.ability === 'draw') {
    drawCard(state, side);
    log(state, `${card.name} glimpses the future: ${side.name} draws a card.`);
  }
  return events;
}

// Cast a spell. target: { kind:'creature', side:'player'|'enemy', lane }
// or { kind:'hero', side } or null for untargeted spells.
export function castSpell(state, side, handIndex, target) {
  const cardId = side.hand[handIndex];
  const card = CARD_BY_ID[cardId];
  if (card.kind !== 'spell' || card.cost > side.energy) return null;
  side.energy -= card.cost;
  side.hand.splice(handIndex, 1);
  if (side === state.player) state.stats.spellsCast += 1;
  const events = [{ type: 'spell', cardId, side: side === state.player ? 'player' : 'enemy' }];
  if (card.spell === 'damage' && target) {
    dealDamage(state, target, card.amount, events);
    log(state, `${side.name} casts ${card.name} for ${card.amount} damage.`);
  } else if (card.spell === 'heal') {
    side.hp = Math.min(side.maxHp, side.hp + card.amount);
    events.push({ type: 'heal', side: side === state.player ? 'player' : 'enemy', amount: card.amount });
    log(state, `${side.name} casts ${card.name} and restores ${card.amount} health.`);
  } else if (card.spell === 'draw') {
    for (let i = 0; i < card.amount; i++) drawCard(state, side);
    log(state, `${side.name} casts ${card.name} and draws ${card.amount} cards.`);
  } else if (card.spell === 'buff' && target && target.kind === 'creature') {
    const c = state[target.side].lanes[target.lane];
    if (c) {
      c.atk += card.amount; c.hp += card.amount; c.maxHp += card.amount;
      events.push({ type: 'buff', side: target.side, lane: target.lane, uid: c.uid });
      log(state, `${CARD_BY_ID[c.cardId].name} grows +${card.amount}/+${card.amount}.`);
    }
  }
  cleanup(state, events);
  checkWinner(state);
  return events;
}

export function dealDamage(state, target, amount, events) {
  if (target.kind === 'hero') {
    const side = state[target.side];
    side.hp -= amount;
    if (target.side === 'enemy') state.stats.damageDealt += amount;
    events.push({ type: 'hero-hit', side: target.side, amount });
  } else {
    const c = state[target.side].lanes[target.lane];
    if (!c) return;
    c.hp -= amount;
    events.push({ type: 'creature-hit', side: target.side, lane: target.lane, uid: c.uid, amount });
  }
}

export function cleanup(state, events) {
  for (const key of ['player', 'enemy']) {
    const side = state[key];
    for (let lane = 0; lane < LANES; lane++) {
      const c = side.lanes[lane];
      if (c && c.hp <= 0) {
        log(state, `${CARD_BY_ID[c.cardId].name} is destroyed.`);
        events.push({ type: 'death', side: key, lane, uid: c.uid });
        side.lanes[lane] = null;
      }
    }
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  const p = state.player.hp <= 0;
  const e = state.enemy.hp <= 0;
  if (p && e) state.winner = 'draw';
  else if (e) state.winner = 'player';
  else if (p) state.winner = 'enemy';
  if (state.winner) state.phase = 'over';
  return state.winner;
}

// Combat for the side that just ended its turn: its creatures strike across
// their lanes. Swift creatures strike first; Guard soaks the lane's attack
// (it is the only creature in the lane, so guard matters via 'guardWall'
// damage reduction: a guard takes 1 less damage from creatures).
export function resolveCombat(state, attackerKey) {
  const defenderKey = attackerKey === 'player' ? 'enemy' : 'player';
  const atk = state[attackerKey];
  const def = state[defenderKey];
  const events = [];
  const order = [0, 1, 2].sort((a, b) => {
    const ca = atk.lanes[a], cb = atk.lanes[b];
    const sa = ca && ca.ability === 'swift' ? 0 : 1;
    const sb = cb && cb.ability === 'swift' ? 0 : 1;
    return sa - sb;
  });
  for (const lane of order) {
    const c = atk.lanes[lane];
    if (!c || c.hp <= 0) continue;
    const foe = def.lanes[lane];
    events.push({ type: 'attack', side: attackerKey, lane, uid: c.uid });
    if (foe) {
      let dmg = c.atk;
      if (foe.ability === 'guard') dmg = Math.max(0, dmg - 1);
      const before = foe.hp;
      foe.hp -= dmg;
      log(state, `${CARD_BY_ID[c.cardId].name} hits ${CARD_BY_ID[foe.cardId].name} for ${dmg} in lane ${lane + 1}.`);
      events.push({ type: 'creature-hit', side: defenderKey, lane, uid: foe.uid, amount: dmg });
      if (c.ability === 'drain' && dmg > 0) {
        atk.hp = Math.min(atk.maxHp, atk.hp + dmg);
        events.push({ type: 'heal', side: attackerKey, amount: dmg });
      }
      if (foe.hp <= 0 && c.ability === 'pierce') {
        const over = dmg - before;
        if (over > 0) {
          def.hp -= over;
          if (defenderKey === 'enemy') state.stats.damageDealt += over;
          events.push({ type: 'hero-hit', side: defenderKey, amount: over });
          log(state, `${CARD_BY_ID[c.cardId].name} pierces through for ${over}.`);
        }
      }
      // The defender strikes back if it survives.
      if (foe.hp > 0) {
        let back = foe.atk;
        if (c.ability === 'guard') back = Math.max(0, back - 1);
        c.hp -= back;
        events.push({ type: 'creature-hit', side: attackerKey, lane, uid: c.uid, amount: back });
      }
    } else {
      def.hp -= c.atk;
      if (defenderKey === 'enemy') state.stats.damageDealt += c.atk;
      events.push({ type: 'hero-hit', side: defenderKey, amount: c.atk });
      if (c.ability === 'drain') {
        atk.hp = Math.min(atk.maxHp, atk.hp + c.atk);
        events.push({ type: 'heal', side: attackerKey, amount: c.atk });
      }
      log(state, `${CARD_BY_ID[c.cardId].name} strikes ${def.name} for ${c.atk}.`);
    }
    cleanup(state, events);
    if (checkWinner(state)) break;
  }
  cleanup(state, events);
  checkWinner(state);
  return events;
}

export function score(state) {
  const s = state.stats;
  let total = s.damageDealt * 40 + s.creaturesPlayed * 25 + s.spellsCast * 15;
  total += Math.max(0, state.player.hp) * 10;
  if (state.winner === 'player') total += 1000 + Math.max(0, 12 - state.turn) * 50;
  return total;
}
