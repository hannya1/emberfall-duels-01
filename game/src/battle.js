// The duel rules: life, energy, hands, boards, combos and damage.
// Pure state transitions — render-table.js draws, input.js asks, this decides.
import { SUITS, suitBonus } from './cards.js';
import { buildDecks } from './deck.js';

export const START_LIFE = 30;
export const BOARD_SLOTS = 4;
export const HAND_LIMIT = 7;

function makeSide(deck) {
  return {
    life: START_LIFE, shield: 0, energy: 0, maxEnergy: 0,
    deck, hand: [], board: [], suitsPlayed: [], burned: false,
  };
}

/** A fresh duel: both sides draw five, the player moves first. */
export function newDuel(seed) {
  const decks = buildDecks(seed);
  const duel = {
    seed,
    rng: decks.rng,
    turn: 1,
    active: 'player',
    phase: 'play', // play | over
    winner: null,
    banner: 'Your move — play a card, then attack.',
    log: 'The Cinder Warden waits across the slate.',
    lastPlayedUid: null,
    player: makeSide(decks.player),
    warden: makeSide(decks.warden),
  };
  drawCards(duel.player, 5);
  drawCards(duel.warden, 5);
  startTurn(duel, 'player');
  return duel;
}

export function otherSide(side) {
  return side === 'player' ? 'warden' : 'player';
}

export function drawCards(side, count) {
  for (let i = 0; i < count && side.deck.length > 0 && side.hand.length < HAND_LIMIT; i += 1) {
    side.hand.push(side.deck.pop());
  }
}

/** Refill energy (growing by one a round, to eight), wake creatures, draw. */
export function startTurn(duel, who) {
  const side = duel[who];
  duel.active = who;
  side.maxEnergy = Math.min(2 + duel.turn, 8);
  side.energy = side.maxEnergy;
  side.suitsPlayed = [];
  side.burned = false;
  for (const creature of side.board) {
    creature.ready = !creature.stunned;
    creature.stunned = false;
    creature.justPlayed = false;
  }
  if (duel.turn > 1 || who === 'warden') drawCards(side, 1);
}

/** Current attack / health of a creature on the board. */
export function attackOf(creature) { return creature.attack + creature.bonusAttack; }
export function healthOf(creature) { return creature.health + creature.bonusHealth - creature.damage; }

export function canAfford(side, card) { return card.cost <= side.energy; }

export function boardFull(side) { return side.board.length >= BOARD_SLOTS; }

/**
 * Play a card from hand. Creatures take a board slot; spells need a target
 * ({ side, uid } for a creature, { side, face: true } for a hero) unless the
 * spell targets its caster. Returns a short event line, or null if illegal.
 */
export function playCard(duel, who, uid, target) {
  const side = duel[who];
  const index = side.hand.findIndex((card) => card.uid === uid);
  if (index < 0 || duel.phase !== 'play') return null;
  const card = side.hand[index];
  if (!canAfford(side, card)) return null;
  if (card.kind === 'creature' && boardFull(side)) return null;
  if (card.kind === 'spell' && spellNeedsTarget(card) && !target) return null;

  side.hand.splice(index, 1);
  side.energy -= card.cost;
  duel.lastPlayedUid = card.uid;

  // Kindling: the second card of a suit in one turn catches fire.
  const kindled = side.suitsPlayed.includes(card.suit);
  side.suitsPlayed.push(card.suit);

  let line;
  if (card.kind === 'creature') {
    card.justPlayed = true;
    card.ready = false;
    if (kindled) { card.bonusAttack += 1; card.bonusHealth += 1; }
    side.board.push(card);
    line = kindled
      ? `Kindled! ${card.name} arrives +1/+1 — two ${SUITS[card.suit].label} cards in a turn.`
      : `${card.name} takes the board.`;
  } else {
    line = resolveSpell(duel, who, card, target);
    if (kindled) {
      side.energy += 1;
      line += ` Kindled ${SUITS[card.suit].label}: +1 energy back.`;
    }
  }
  duel.banner = line;
  duel.log = line;
  checkWinner(duel);
  return line;
}

/** Which spells must be aimed before they can be played. */
export function spellNeedsTarget(card) {
  return card.effect === 'damage' || card.effect === 'stun' || card.effect === 'grow';
}

/** Legal targets for a spell: enemy creatures and face, or your own for grow. */
export function spellTargets(duel, who, card) {
  const foe = otherSide(who);
  if (card.effect === 'grow') return duel[who].board.map((c) => ({ side: who, uid: c.uid }));
  if (card.effect === 'stun' || card.id === 'undertow') {
    return duel[foe].board.map((c) => ({ side: foe, uid: c.uid }));
  }
  return [
    ...duel[foe].board.map((c) => ({ side: foe, uid: c.uid })),
    { side: foe, face: true },
  ];
}

function resolveSpell(duel, who, card, target) {
  const side = duel[who];
  if (card.effect === 'heal-draw') {
    side.life = Math.min(START_LIFE, side.life + card.amount);
    drawCards(side, 1);
    return `Second Wind: +${card.amount} life, draw a card.`;
  }
  if (card.effect === 'shield') {
    side.shield += card.amount;
    return `Barkskin: +${card.amount} shield.`;
  }
  if (card.effect === 'surge') {
    side.energy += card.amount;
    return `Storm Surge: +${card.amount} energy.`;
  }
  if (card.effect === 'grow') {
    const creature = findCreature(duel, target);
    if (creature) { creature.bonusAttack += card.amount; creature.bonusHealth += card.amount; }
    return `Wild Growth: ${creature ? creature.name : 'a creature'} gains +${card.amount}/+${card.amount}.`;
  }
  if (card.effect === 'stun') {
    const creature = findCreature(duel, target);
    if (creature) { creature.stunned = true; creature.ready = false; }
    return `Static Hex stuns ${creature ? creature.name : 'a creature'} for a turn.`;
  }
  // damage
  if (target && target.face) {
    hurtHero(duel, target.side, card.amount);
    return `${card.name} hits ${target.side === 'warden' ? 'the Warden' : 'you'} for ${card.amount}.`;
  }
  const creature = findCreature(duel, target);
  if (!creature) return `${card.name} fizzles.`;
  const bonus = suitBonus(card.suit, creature.suit);
  hurtCreature(duel, target.side, creature, card.amount + bonus);
  return bonus
    ? `${card.name}: ${SUITS[card.suit].label} ${SUITS[card.suit].verb} ${SUITS[creature.suit].label} — ${card.amount + bonus} damage!`
    : `${card.name} deals ${card.amount} to ${creature.name}.`;
}

export function findCreature(duel, target) {
  if (!target || target.face) return null;
  return duel[target.side].board.find((c) => c.uid === target.uid) || null;
}

/** Damage to a hero, shield first. */
export function hurtHero(duel, who, amount) {
  const side = duel[who];
  const absorbed = Math.min(side.shield, amount);
  side.shield -= absorbed;
  side.life -= amount - absorbed;
  checkWinner(duel);
}

/** Damage to a creature; it leaves the board at zero health. */
export function hurtCreature(duel, who, creature, amount) {
  creature.damage += amount;
  if (healthOf(creature) <= 0) {
    duel[who].board = duel[who].board.filter((c) => c.uid !== creature.uid);
    duel.log = `${creature.name} falls.`;
  }
}

/**
 * A ready creature attacks a creature (they trade blows, suit wheel applies
 * to the attacker) or a hero's face. Returns the event line, or null.
 */
export function attackWith(duel, who, uid, target) {
  const side = duel[who];
  const attacker = side.board.find((c) => c.uid === uid);
  if (!attacker || !attacker.ready || duel.phase !== 'play') return null;
  attacker.ready = false;
  let line;
  if (target.face) {
    hurtHero(duel, target.side, attackOf(attacker));
    line = `${attacker.name} strikes ${target.side === 'warden' ? 'the Warden' : 'you'} for ${attackOf(attacker)}.`;
  } else {
    const defender = findCreature(duel, target);
    if (!defender) return null;
    const bonus = suitBonus(attacker.suit, defender.suit);
    const dealt = attackOf(attacker) + bonus;
    hurtCreature(duel, target.side, defender, dealt);
    hurtCreature(duel, who, attacker, attackOf(defender));
    line = bonus
      ? `${attacker.name}: ${SUITS[attacker.suit].label} ${SUITS[attacker.suit].verb} ${SUITS[defender.suit].label} — ${dealt} damage!`
      : `${attacker.name} trades blows with ${defender.name} (${dealt} dealt).`;
  }
  duel.banner = line;
  duel.log = line;
  checkWinner(duel);
  return line;
}

/** Burn a hand card for +1 energy, once a turn: the sacrifice decision. */
export function burnCard(duel, who, uid) {
  const side = duel[who];
  if (side.burned || duel.phase !== 'play') return null;
  const index = side.hand.findIndex((card) => card.uid === uid);
  if (index < 0) return null;
  const [card] = side.hand.splice(index, 1);
  side.burned = true;
  side.energy += 1;
  const line = `Burned ${card.name} for +1 energy.`;
  duel.banner = line;
  duel.log = line;
  return line;
}

function checkWinner(duel) {
  if (duel.phase !== 'play') return;
  if (duel.warden.life <= 0) { duel.phase = 'over'; duel.winner = 'player'; }
  else if (duel.player.life <= 0) { duel.phase = 'over'; duel.winner = 'warden'; }
  if (duel.phase === 'over') {
    duel.banner = duel.winner === 'player' ? 'The Cinder Warden falls!' : 'The Warden keeps the gate.';
  }
}

/** Hand the turn over; the round counter rises after the Warden moves. */
export function endTurn(duel) {
  if (duel.phase !== 'play') return;
  if (duel.active === 'warden') duel.turn += 1;
  startTurn(duel, otherSide(duel.active));
}
