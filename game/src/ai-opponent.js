// The Cinder Warden: a readable opponent. Its intent for the coming turn is
// shown on the table before it acts, so the player can counter it — hold a
// stun for an Assault, race a Summon, save burn for a Ward.
import {
  attackOf, attackWith, boardFull, canAfford, healthOf, playCard, spellTargets,
} from './battle.js';

export const INTENTS = {
  summon: { label: 'SUMMON', hint: 'it will flood the board — clear creatures or race its face' },
  assault: { label: 'ASSAULT', hint: 'its creatures will strike — stun, shield or trade up' },
  ward: { label: 'WARD', hint: 'it will heal and shield — save your biggest hit' },
};

/** Decide (and telegraph) what the Warden means to do next turn. */
export function readIntent(duel) {
  const warden = duel.warden;
  const boardPower = warden.board.reduce((sum, c) => sum + attackOf(c), 0);
  if (warden.life <= 10 && warden.hand.some((c) => c.effect === 'heal-draw' || c.effect === 'shield')) {
    return 'ward';
  }
  if (boardPower >= 6) return 'assault';
  if (!boardFull(warden) && warden.hand.some((c) => c.kind === 'creature')) return 'summon';
  return boardPower > 0 ? 'assault' : 'summon';
}

function bestDamageTarget(duel, card) {
  const targets = spellTargets(duel, 'warden', card);
  const creatures = targets.filter((t) => !t.face);
  // Kill the scariest creature the spell can finish; else go for the face.
  const killable = creatures
    .map((t) => ({ t, c: duel.player.board.find((x) => x.uid === t.uid) }))
    .filter(({ c }) => c && healthOf(c) <= card.amount + 2)
    .sort((a, b) => attackOf(b.c) - attackOf(a.c));
  if (killable.length) return killable[0].t;
  if (card.id === 'undertow') return creatures[0] || null;
  return targets.find((t) => t.face) || creatures[0] || null;
}

/**
 * Play the Warden's whole turn as a list of narrated steps, so the table can
 * animate them one at a time. Each step mutates the duel when it runs.
 */
export function planWardenTurn(duel) {
  const steps = [];
  const warden = duel.warden;

  // Spells that save its life first, then creatures biggest-first, then burn.
  const ordered = [...warden.hand].sort((a, b) => {
    const score = (c) => (c.effect === 'heal-draw' || c.effect === 'shield' ? 100 : 0)
      + (c.kind === 'creature' ? 50 + c.cost : c.cost);
    return score(b) - score(a);
  });
  for (const card of ordered) {
    steps.push(() => {
      if (duel.phase !== 'play' || !canAfford(duel.warden, card)) return null;
      if (card.kind === 'creature' && boardFull(duel.warden)) return null;
      if (card.effect === 'stun') {
        const target = [...duel.player.board].sort((a, b) => attackOf(b) - attackOf(a))[0];
        if (!target) return null;
        return playCard(duel, 'warden', card.uid, { side: 'player', uid: target.uid });
      }
      if (card.effect === 'damage') {
        const target = bestDamageTarget(duel, card);
        if (!target) return null;
        return playCard(duel, 'warden', card.uid, target);
      }
      if (card.effect === 'grow') {
        const target = [...duel.warden.board].sort((a, b) => healthOf(b) - healthOf(a))[0];
        if (!target) return null;
        return playCard(duel, 'warden', card.uid, { side: 'warden', uid: target.uid });
      }
      if ((card.effect === 'heal-draw' || card.effect === 'shield') && duel.warden.life > 22) return null;
      return playCard(duel, 'warden', card.uid, null);
    });
  }

  // Attacks: trade up when a creature can kill and survive, else hit face.
  steps.push(() => {
    const lines = [];
    for (const creature of [...duel.warden.board]) {
      if (duel.phase !== 'play' || !creature.ready) continue;
      const prey = duel.player.board
        .filter((c) => healthOf(c) <= attackOf(creature) + 2 && attackOf(c) < healthOf(creature))
        .sort((a, b) => attackOf(b) - attackOf(a))[0];
      const line = prey
        ? attackWith(duel, 'warden', creature.uid, { side: 'player', uid: prey.uid })
        : attackWith(duel, 'warden', creature.uid, { side: 'player', face: true });
      if (line) lines.push(line);
    }
    return lines.length ? lines[lines.length - 1] : null;
  });

  return steps;
}
