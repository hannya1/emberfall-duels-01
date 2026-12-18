// Screenshot scenes behind ?shot=title|duel|win|loss&seed=N. Each stages a
// real duel through the same rules the player uses — cards are played and
// attacks resolved by battle.js, never painted on — so a shot is a frame the
// game itself can reach, and the same seed always stages the same frame.
import { attackWith, endTurn, newDuel, playCard } from './battle.js';
import { instantiate } from './deck.js';
import { readIntent } from './ai-opponent.js';

function give(side, ids) {
  side.hand = ids.map(instantiate);
}

function place(duel, who, id, ready) {
  const card = instantiate(id);
  card.justPlayed = false;
  card.ready = ready;
  duel[who].board.push(card);
  return card;
}

/** A mid-duel table: both boards populated, a kindled combo just landed. */
function stageDuel(seed) {
  const duel = newDuel(seed);
  duel.turn = 5;
  duel.player.life = 24;
  duel.warden.life = 19;
  duel.player.shield = 5;
  place(duel, 'warden', 'magma-brute', true);
  place(duel, 'warden', 'gale-rider', true);
  place(duel, 'warden', 'tide-sprite', true);
  place(duel, 'player', 'thorn-stag', true);
  place(duel, 'player', 'reef-guardian', true);
  give(duel.player, ['cinder-imp', 'ember-lance', 'spark-fox', 'second-wind', 'wild-growth', 'pyre-drake']);
  give(duel.warden, ['ash-wolf', 'static-hex', 'elder-oak', 'falling-star']);
  duel.player.maxEnergy = 7;
  duel.player.energy = 7;
  // Play two Ember cards so the kindle banner and +1/+1 are on the table.
  const imp = duel.player.hand[0];
  playCard(duel, 'player', imp.uid, null);
  const lance = duel.player.hand.find((c) => c.id === 'ember-lance');
  const sprite = duel.warden.board.find((c) => c.id === 'tide-sprite');
  playCard(duel, 'player', lance.uid, { side: 'warden', uid: sprite.uid });
  duel.banner = 'Kindled! Ember burns Tide — Ember Lance dealt 5. Your move.';
  return duel;
}

function stageEnd(seed, winner) {
  const duel = newDuel(seed);
  duel.turn = 9;
  if (winner === 'player') {
    duel.player.life = 14;
    duel.warden.life = 3;
    const drake = place(duel, 'player', 'pyre-drake', true);
    attackWith(duel, 'player', drake.uid, { side: 'warden', face: true });
  } else {
    duel.player.life = 4;
    duel.warden.life = 17;
    endTurn(duel); // hand over so the Warden's blow is legal in the rules
    const brute = place(duel, 'warden', 'magma-brute', true);
    attackWith(duel, 'warden', brute.uid, { side: 'player', face: true });
  }
  return duel;
}

/** Build the duel a screenshot name asks for; title needs no duel. */
export function stageShot(name, seed) {
  if (name === 'duel') return { screen: 'duel', duel: stageDuel(seed) };
  if (name === 'win') return { screen: 'end', duel: stageEnd(seed, 'player') };
  if (name === 'loss') return { screen: 'end', duel: stageEnd(seed, 'warden') };
  return { screen: 'title', duel: newDuel(seed) };
}

export { readIntent };
