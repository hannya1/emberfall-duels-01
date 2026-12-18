// The card catalogue of Emberfall Duels: four suits told apart by colour and
// shape, creatures that hold the board and spells that swing a turn.
// Suit wheel: Ember beats Tide beats Grove beats Storm beats Ember (+2 damage).

export const SUITS = {
  ember: { label: 'EMBER', colour: '#ff7a4d', beats: 'tide', verb: 'burns' },
  tide: { label: 'TIDE', colour: '#4db8ff', beats: 'grove', verb: 'drowns' },
  grove: { label: 'GROVE', colour: '#6fe07a', beats: 'storm', verb: 'roots' },
  storm: { label: 'STORM', colour: '#ffd23e', beats: 'ember', verb: 'shatters' },
};

const PATHS = {
  ember: 'M32 4 C38 18 52 24 52 40 a20 20 0 1 1 -40 0 C12 26 24 20 27 8 c3 7 6 9 9 11 C34 13 32 8 32 4 Z',
  tide: 'M32 3 C40 18 52 29 52 42 a20 20 0 1 1 -40 0 C12 29 24 18 32 3 Z',
  grove: 'M52 8 C30 10 14 24 12 50 C36 48 50 32 52 8 Z M16 46 C24 32 36 20 48 13',
  storm: 'M37 2 L14 38 L29 38 L24 62 L52 24 L36 24 Z',
};

/** Inline SVG sigil for a suit, drawn in its colour on the card art. */
export function suitSigil(suit, size = 64) {
  const fill = SUITS[suit].colour;
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">`
    + `<path d="${PATHS[suit]}" fill="${fill}" stroke="rgba(0,0,0,.45)" stroke-width="2"/></svg>`;
}

/** Extra damage when an attacker's suit beats the defender's suit. */
export function suitBonus(attackerSuit, defenderSuit) {
  return SUITS[attackerSuit].beats === defenderSuit ? 2 : 0;
}

// kind: 'creature' (attack/health, holds a board slot) or 'spell' (one-shot).
// effect names are resolved in battle.js: damage, heal-draw, shield, stun, grow, surge.
export const CATALOGUE = [
  { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', kind: 'creature', cost: 1, attack: 2, health: 1, text: 'Quick and spiteful.' },
  { id: 'ash-wolf', name: 'Ash Wolf', suit: 'ember', kind: 'creature', cost: 2, attack: 3, health: 2, text: 'Hunts in the smoke.' },
  { id: 'magma-brute', name: 'Magma Brute', suit: 'ember', kind: 'creature', cost: 4, attack: 5, health: 5, text: 'Slow, then sudden.' },
  { id: 'pyre-drake', name: 'Pyre Drake', suit: 'ember', kind: 'creature', cost: 6, attack: 7, health: 6, text: 'The sky catches fire.' },
  { id: 'ember-lance', name: 'Ember Lance', suit: 'ember', kind: 'spell', cost: 2, effect: 'damage', amount: 3, text: 'Deal 3 damage to any target.' },
  { id: 'falling-star', name: 'Falling Star', suit: 'ember', kind: 'spell', cost: 5, effect: 'damage', amount: 6, text: 'Deal 6 damage to any target.' },
  { id: 'tide-sprite', name: 'Tide Sprite', suit: 'tide', kind: 'creature', cost: 1, attack: 1, health: 3, text: 'Hard to hold, harder to drown.' },
  { id: 'reef-guardian', name: 'Reef Guardian', suit: 'tide', kind: 'creature', cost: 3, attack: 2, health: 6, text: 'A wall with opinions.' },
  { id: 'abyss-serpent', name: 'Abyss Serpent', suit: 'tide', kind: 'creature', cost: 5, attack: 6, health: 5, text: 'It remembers every ship.' },
  { id: 'second-wind', name: 'Second Wind', suit: 'tide', kind: 'spell', cost: 2, effect: 'heal-draw', amount: 4, text: 'Heal 4 life and draw a card.' },
  { id: 'undertow', name: 'Undertow', suit: 'tide', kind: 'spell', cost: 3, effect: 'damage', amount: 4, text: 'Deal 4 damage to a creature.' },
  { id: 'moss-pup', name: 'Moss Pup', suit: 'grove', kind: 'creature', cost: 1, attack: 1, health: 2, text: 'Grows on you. Literally.' },
  { id: 'thorn-stag', name: 'Thorn Stag', suit: 'grove', kind: 'creature', cost: 3, attack: 4, health: 4, text: 'Antlers first, questions never.' },
  { id: 'elder-oak', name: 'Elder Oak', suit: 'grove', kind: 'creature', cost: 5, attack: 4, health: 9, text: 'Older than the Warden.' },
  { id: 'wild-growth', name: 'Wild Growth', suit: 'grove', kind: 'spell', cost: 2, effect: 'grow', amount: 2, text: 'A creature gains +2/+2.' },
  { id: 'barkskin', name: 'Barkskin', suit: 'grove', kind: 'spell', cost: 1, effect: 'shield', amount: 5, text: 'Gain 5 shield.' },
  { id: 'spark-fox', name: 'Spark Fox', suit: 'storm', kind: 'creature', cost: 2, attack: 3, health: 3, text: 'Gone before the thunder.' },
  { id: 'gale-rider', name: 'Gale Rider', suit: 'storm', kind: 'creature', cost: 4, attack: 5, health: 4, text: 'Rides the front of the storm.' },
  { id: 'tempest-roc', name: 'Tempest Roc', suit: 'storm', kind: 'creature', cost: 6, attack: 6, health: 7, text: 'Its shadow is a weather warning.' },
  { id: 'static-hex', name: 'Static Hex', suit: 'storm', kind: 'spell', cost: 2, effect: 'stun', amount: 1, text: 'Stun a creature for a turn.' },
  { id: 'storm-surge', name: 'Storm Surge', suit: 'storm', kind: 'spell', cost: 1, effect: 'surge', amount: 2, text: 'Gain 2 energy this turn.' },
];

const BY_ID = new Map(CATALOGUE.map((card) => [card.id, card]));

/** Look a catalogue card up by id; throws on a typo so decks stay honest. */
export function cardById(id) {
  const card = BY_ID.get(id);
  if (!card) throw new Error(`unknown card ${id}`);
  return card;
}
