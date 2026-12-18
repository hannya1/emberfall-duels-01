// Mouse and keyboard input: click a hand card to play it (aimed spells then
// ask for a target), click a glowing creature to attack with it, B arms the
// burn, Space ends the turn, 1–7 pick hand cards, Esc cancels a selection.
import { boardFull, canAfford, spellNeedsTarget, spellTargets } from './battle.js';

/** What the table should highlight and hint for the current selection. */
export function viewFor(game) {
  const { duel, selected, burnArmed } = game;
  const view = {
    selectedUid: selected ? selected.uid : null,
    targets: [],
    burnArmed,
    intent: game.intent,
    bannerPop: game.bannerPop,
    dealtUids: game.dealtUids,
    hint: '',
  };
  if (duel.phase !== 'play') { view.hint = ''; return view; }
  if (duel.active !== 'player') { view.hint = 'The Warden is moving…'; return view; }
  if (burnArmed) {
    view.hint = 'Burn mode: click a hand card to trade it for +1 energy.';
  } else if (!selected) {
    view.hint = 'Click a hand card to play it, or a glowing creature to attack.';
  } else if (selected.zone === 'hand' && spellNeedsTarget(selected.card)) {
    view.targets = spellTargets(duel, 'player', selected.card);
    view.hint = view.targets.length
      ? `${selected.card.name}: click a highlighted target.`
      : `${selected.card.name} has no legal target right now.`;
  } else if (selected.zone === 'board') {
    view.targets = [
      ...duel.warden.board.map((c) => ({ side: 'warden', uid: c.uid })),
      { side: 'warden', face: true },
    ];
    view.hint = `${selected.card.name} attacks: click an enemy creature or the Warden.`;
  }
  return view;
}

/** Route one click on the table. `game` supplies the action callbacks. */
export function handleClick(game, event) {
  const { duel } = game;
  const actionEl = event.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'start' || action === 'restart') game.startDuel();
    else if (action === 'end-turn') game.endPlayerTurn();
    else if (action === 'burn') game.toggleBurn();
    return;
  }
  if (duel.phase !== 'play' || duel.active !== 'player') return;

  const heroEl = event.target.closest('[data-hero]');
  if (heroEl && game.selected) {
    game.chooseTarget({ side: heroEl.dataset.hero, face: true });
    return;
  }
  const cardEl = event.target.closest('[data-uid]');
  if (!cardEl) { game.select(null); return; }
  const { uid, zone } = cardEl.dataset;

  if (game.burnArmed && zone === 'hand') { game.burn(uid); return; }

  // Aiming: a click on a highlighted target resolves the pending play/attack.
  if (game.selected && (zone === 'warden-board' || zone === 'player-board')) {
    const side = zone === 'warden-board' ? 'warden' : 'player';
    if (game.chooseTarget({ side, uid })) return;
  }
  if (zone === 'hand') {
    const card = duel.player.hand.find((c) => c.uid === uid);
    if (!card) return;
    if (!canAfford(duel.player, card)) { game.nudge(`Not enough energy for ${card.name} (cost ${card.cost}).`); return; }
    if (card.kind === 'creature' && boardFull(duel.player)) { game.nudge('Your board is full — four creatures at most.'); return; }
    if (spellNeedsTarget(card) && spellTargets(duel, 'player', card).length === 0) {
      game.nudge(`${card.name} has no legal target right now.`); return;
    }
    game.select({ uid, zone: 'hand', card });
    if (!spellNeedsTarget(card)) game.playSelected(null);
    return;
  }
  if (zone === 'player-board') {
    const card = duel.player.board.find((c) => c.uid === uid);
    if (!card) return;
    if (!card.ready) {
      game.nudge(card.justPlayed
        ? `${card.name} just arrived — it attacks next turn.`
        : `${card.name} has already attacked this turn.`);
      return;
    }
    game.select({ uid, zone: 'board', card });
  }
}

/** Keyboard shortcuts, mirroring the mouse flow. */
export function handleKey(game, event) {
  const { duel } = game;
  if (event.key === 'Enter' && duel.phase !== 'play') { game.startDuel(); return; }
  if (duel.phase !== 'play' || duel.active !== 'player') return;
  if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); game.endPlayerTurn(); }
  else if (event.key === 'Escape') { game.select(null); game.burnArmed = false; game.refresh(); }
  else if (event.key.toLowerCase() === 'b') game.toggleBurn();
  else if (/^[1-7]$/.test(event.key)) {
    const card = duel.player.hand[Number(event.key) - 1];
    if (card) {
      const el = document.querySelector(`[data-uid="${card.uid}"]`);
      if (el) el.click();
    }
  }
}
