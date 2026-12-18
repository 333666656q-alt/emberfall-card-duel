// The Ashen Warden's brain: a readable heuristic AI with three tempers.
// It values board presence, protects its hero when a lane is open against
// it, removes big threats with spells, and finishes the player when lethal.

import { CARD_BY_ID } from './cards.js';
import { playCreature, castSpell, log } from './engine.js';

function creatureValue(card) {
  let v = card.atk * 1.4 + card.hp;
  if (card.ability === 'guard') v += 2;
  if (card.ability === 'swift') v += 1.5;
  if (card.ability === 'pierce') v += 1.5;
  if (card.ability === 'drain') v += 1.5;
  if (card.ability === 'draw') v += 2;
  return v;
}

// Choose the lane that helps most: block the biggest open threat first,
// otherwise attack the weakest opposing creature, otherwise an open lane.
function bestLane(state, card) {
  const foe = state.player.lanes;
  const mine = state.enemy.lanes;
  let best = -1;
  let bestScore = -Infinity;
  for (let lane = 0; lane < 3; lane++) {
    if (mine[lane]) continue;
    let s = 0;
    const opp = foe[lane];
    if (opp) {
      s += opp.atk * 2;                       // blocking value
      if (card.atk >= opp.hp) s += 6;         // favourable trade
      if (opp.atk >= card.hp) s -= 3;         // dies for free
      if (card.ability === 'guard') s += 3;
    } else {
      s += 4 + card.atk;                      // open lane pressure
      if (card.ability === 'pierce') s += 2;
    }
    if (s > bestScore) { bestScore = s; best = lane; }
  }
  return best;
}

// Play the Warden's whole turn, returning animation events.
export function aiTakeTurn(state) {
  const side = state.enemy;
  const events = [];
  const temper = state.difficulty; // novice | adept | warlord
  let guard = 0;

  while (guard++ < 12) {
    // 1. Lethal check: burn spells at the hero if they finish the game.
    const burn = side.hand
      .map((id, i) => ({ id, i, card: CARD_BY_ID[id] }))
      .filter((x) => x.card.kind === 'spell' && x.card.spell === 'damage' && x.card.cost <= side.energy);
    const burnTotal = burn.reduce((sum, x) => sum + x.card.amount, 0);
    if (burnTotal >= state.player.hp && burn.length > 0) {
      const pick = burn[0];
      events.push(...(castSpell(state, side, pick.i, { kind: 'hero', side: 'player' }) || []));
      if (state.winner) return events;
      continue;
    }

    // 2. Remove a threat that outclasses our board, if a spell kills it.
    let acted = false;
    for (const x of burn) {
      let targetLane = -1;
      let targetAtk = 3; // only bother with real threats
      for (let lane = 0; lane < 3; lane++) {
        const c = state.player.lanes[lane];
        if (c && c.hp <= x.card.amount && c.atk > targetAtk) {
          targetAtk = c.atk; targetLane = lane;
        }
      }
      if (targetLane >= 0 && temper !== 'novice') {
        events.push(...(castSpell(state, side, x.i, { kind: 'creature', side: 'player', lane: targetLane }) || []));
        acted = true;
        break;
      }
    }
    if (acted) continue;

    // 3. Heal when hurt, draw when the hand is thin.
    const utility = side.hand
      .map((id, i) => ({ id, i, card: CARD_BY_ID[id] }))
      .filter((x) => x.card.kind === 'spell' && x.card.cost <= side.energy);
    const heal = utility.find((x) => x.card.spell === 'heal');
    if (heal && side.hp <= side.maxHp - heal.card.amount && side.hp <= 12) {
      events.push(...(castSpell(state, side, heal.i, null) || []));
      continue;
    }
    const draw = utility.find((x) => x.card.spell === 'draw');
    if (draw && side.hand.length <= 3) {
      events.push(...(castSpell(state, side, draw.i, null) || []));
      continue;
    }
    const buff = utility.find((x) => x.card.spell === 'buff');
    if (buff) {
      let lane = -1; let bestAtk = -1;
      for (let l = 0; l < 3; l++) {
        const c = side.lanes[l];
        if (c && c.atk > bestAtk) { bestAtk = c.atk; lane = l; }
      }
      if (lane >= 0 && temper === 'warlord') {
        events.push(...(castSpell(state, side, buff.i, { kind: 'creature', side: 'enemy', lane }) || []));
        continue;
      }
    }

    // 4. Summon the best-value affordable creature into its best lane.
    const creatures = side.hand
      .map((id, i) => ({ id, i, card: CARD_BY_ID[id] }))
      .filter((x) => x.card.kind === 'creature' && x.card.cost <= side.energy)
      .sort((a, b) => creatureValue(b.card) / b.card.cost - creatureValue(a.card) / a.card.cost);
    let summoned = false;
    // A novice Warden sometimes hesitates and holds its best card back.
    const hesitate = temper === 'novice' && state.rng() < 0.25;
    for (const x of hesitate ? creatures.slice(1) : creatures) {
      const lane = bestLane(state, x.card);
      if (lane < 0) break;
      const ev = playCreature(state, side, x.i, lane);
      if (ev) { events.push(...ev); summoned = true; break; }
    }
    if (summoned) continue;

    break; // nothing useful left to do
  }

  if (events.length === 0) log(state, 'The Ashen Warden watches, and waits.');
  return events;
}
