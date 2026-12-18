// Seeded randomness and the two duel decks. A seed in the URL (?seed=7)
// replays the same shuffle, which is how the screenshots stay reproducible.
import { cardById } from './cards.js';

/** Small deterministic PRNG (mulberry32) so a seed always deals the same duel. */
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLAYER_RECIPE = [
  'cinder-imp', 'cinder-imp', 'ash-wolf', 'ash-wolf', 'magma-brute', 'pyre-drake',
  'ember-lance', 'ember-lance', 'falling-star',
  'tide-sprite', 'tide-sprite', 'reef-guardian', 'abyss-serpent', 'second-wind', 'undertow',
  'moss-pup', 'thorn-stag', 'thorn-stag', 'elder-oak', 'wild-growth', 'barkskin',
  'spark-fox', 'spark-fox', 'gale-rider', 'tempest-roc', 'static-hex', 'storm-surge',
];

const WARDEN_RECIPE = [
  'cinder-imp', 'ash-wolf', 'ash-wolf', 'magma-brute', 'magma-brute', 'pyre-drake',
  'ember-lance', 'falling-star',
  'tide-sprite', 'reef-guardian', 'reef-guardian', 'abyss-serpent', 'second-wind',
  'moss-pup', 'moss-pup', 'thorn-stag', 'elder-oak', 'barkskin',
  'spark-fox', 'gale-rider', 'gale-rider', 'tempest-roc', 'static-hex', 'storm-surge',
];

let instanceSeq = 0;

/** One physical copy of a catalogue card, with its own battle state. */
export function instantiate(id) {
  const base = cardById(id);
  instanceSeq += 1;
  return {
    ...base,
    uid: `${id}#${instanceSeq}`,
    damage: 0,
    bonusAttack: 0,
    bonusHealth: 0,
    ready: false,
    stunned: false,
    justPlayed: false,
  };
}

function shuffledDeck(recipe, rng) {
  const deck = recipe.map(instantiate);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Both shuffled decks for a duel, from one seed. */
export function buildDecks(seed) {
  const rng = makeRng(seed);
  return { player: shuffledDeck(PLAYER_RECIPE, rng), warden: shuffledDeck(WARDEN_RECIPE, rng), rng };
}
