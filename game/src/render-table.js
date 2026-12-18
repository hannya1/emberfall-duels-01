// Drawing the duel: title screen, the slate table (both heroes, both boards,
// both hands, energy gems, the Warden's telegraphed intent) and win/loss.
// Pure rendering from duel state; input.js owns every click and key.
import { SUITS, suitSigil } from './cards.js';
import { BOARD_SLOTS, attackOf, canAfford, healthOf } from './battle.js';
import { INTENTS } from './ai-opponent.js';
import { emberField } from './animations.js';

function esc(text) {
  return String(text).replace(/[&<>"]/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

/** One face-up card. opts: selected, affordable, ready, spent, targetable, dealt, flipped. */
export function cardHtml(card, opts = {}) {
  const classes = ['card', `suit-${card.suit}`];
  if (card.kind === 'spell') classes.push('spell');
  if (opts.selected) classes.push('selected');
  if (opts.affordable === false) classes.push('unaffordable');
  if (opts.ready) classes.push('ready');
  if (opts.spent) classes.push('spent');
  if (opts.targetable) classes.push('targetable');
  if (opts.dealt) classes.push('dealt');
  if (opts.flipped) classes.push('flipped');
  if (card.stunned) classes.push('stunned');
  const stats = card.kind === 'creature'
    ? `<span class="atk" title="attack">⚔ ${attackOf(card)}</span>`
      + `<span class="suit-tag">${SUITS[card.suit].label}</span>`
      + `<span class="hp" title="health">♥ ${healthOf(card)}</span>`
    : `<span class="suit-tag">${SUITS[card.suit].label} SPELL</span>`;
  return `<button type="button" class="${classes.join(' ')}" data-uid="${card.uid}"`
    + ` data-zone="${opts.zone || ''}" aria-label="${esc(card.name)}, cost ${card.cost}">`
    + `<span class="art">${suitSigil(card.suit)}</span>`
    + `<span class="name">${esc(card.name)}</span>`
    + `<span class="cost">${card.cost}</span>`
    + `<span class="text">${esc(card.text)}</span>`
    + `<span class="stats">${stats}</span></button>`;
}

function cardBackHtml() {
  return `<div class="card back" aria-label="a card in the Warden's hand">`
    + `<span class="art">${suitSigil('ember')}</span></div>`;
}

function heroHtml(duel, who, view) {
  const side = duel[who];
  const isWarden = who === 'warden';
  const name = isWarden ? 'The Cinder Warden' : 'You, the Emberfall Challenger';
  const sub = isWarden ? 'keeper of the gate · intent shown →' : 'break the gate before your fire dies';
  const shield = side.shield > 0 ? `<span class="shield-badge">🛡 ${side.shield}</span>` : '';
  const targetable = view.targets.some((t) => t.side === who && t.face) ? ' targetable' : '';
  return `<div class="hero${targetable}" data-hero="${who}" role="button" tabindex="0"`
    + ` aria-label="${name}, ${side.life} life">`
    + `<div class="portrait ${isWarden ? 'warden-face' : 'you-face'}">${suitSigil(isWarden ? 'ember' : 'tide', 30)}</div>`
    + `<div><div class="hero-name">${name}</div><div class="hero-sub">${sub}</div></div>`
    + `${shield}<div class="life">${side.life}<small>LIFE</small></div></div>`;
}

function boardRowHtml(duel, who, view) {
  const side = duel[who];
  const cells = [];
  for (let i = 0; i < BOARD_SLOTS; i += 1) {
    const creature = side.board[i];
    if (!creature) { cells.push('<div class="slot"></div>'); continue; }
    cells.push(cardHtml(creature, {
      zone: `${who}-board`,
      selected: view.selectedUid === creature.uid,
      ready: who === 'player' && creature.ready && duel.active === 'player',
      spent: who === 'player' && !creature.ready && !creature.justPlayed,
      targetable: view.targets.some((t) => t.side === who && t.uid === creature.uid),
      flipped: creature.justPlayed,
    }));
  }
  const label = who === 'warden' ? 'WARDEN BOARD' : 'YOUR BOARD';
  return `<div class="board-row"><span class="board-label">${label}</span>${cells.join('')}</div>`;
}

function energyHtml(side) {
  const gems = [];
  for (let i = 0; i < Math.max(side.maxEnergy, side.energy); i += 1) {
    gems.push(`<span class="gem${i < side.energy ? ' full' : ''}"></span>`);
  }
  return `<div class="energy"><span class="energy-label">ENERGY ${side.energy}/${side.maxEnergy}</span>${gems.join('')}</div>`;
}

/** The full duel table for the current state and interaction view. */
export function renderDuel(root, duel, view) {
  const intent = INTENTS[view.intent];
  const hand = duel.player.hand.map((card, i) => cardHtml(card, {
    zone: 'hand',
    selected: view.selectedUid === card.uid,
    affordable: canAfford(duel.player, card),
    dealt: view.dealtUids && view.dealtUids.has(card.uid),
  })).join('');
  root.innerHTML = `<div class="duel">
    <div class="hero-row">${heroHtml(duel, 'warden', view)}
      <div class="intent" title="${esc(intent.hint)}">Warden intent: <b>${intent.label}</b>
        <span>— ${esc(intent.hint)}</span></div>
      <div class="enemy-hand" aria-label="the Warden's hand">${duel.warden.hand.map(cardBackHtml).join('')}</div>
    </div>
    ${boardRowHtml(duel, 'warden', view)}
    <div class="banner${view.bannerPop ? ' pop' : ''}">${esc(duel.banner)}</div>
    <div class="midline"><span class="turn-tag">ROUND ${duel.turn} · ${duel.active === 'player' ? 'YOUR TURN' : 'WARDEN TURN'}</span></div>
    ${boardRowHtml(duel, 'player', view)}
    <div class="hero-row">${heroHtml(duel, 'player', view)}${energyHtml(duel.player)}</div>
    <div class="hand-row">${hand || '<p class="hint">Your hand is empty.</p>'}</div>
    <div class="controls">
      <span class="hint">${esc(view.hint)}</span>
      <button type="button" class="ghost-button${view.burnArmed ? ' armed' : ''}" data-action="burn"
        ${duel.player.burned || duel.active !== 'player' ? 'disabled' : ''}>🔥 Burn a card (+1 energy)</button>
      <button type="button" class="action-button" data-action="end-turn"
        ${duel.active !== 'player' || duel.phase !== 'play' ? 'disabled' : ''}>End turn ⏎</button>
      <span class="deck-count">deck ${duel.player.deck.length} · Warden deck ${duel.warden.deck.length}</span>
      <span class="log">${esc(duel.log)}</span>
    </div>
  </div>`;
}

/** Title screen: name, the four suits, the wheel, how to play. */
export function renderTitle(root) {
  const chips = Object.entries(SUITS).map(([suit, info]) => (
    `<div class="suit-chip">${suitSigil(suit, 34)}<b style="color:${info.colour}">${info.label}</b>`
    + `<small>${info.label} ${info.verb} ${SUITS[info.beats].label} (+2 dmg)</small></div>`
  )).join('');
  root.innerHTML = `<div class="screen" id="title-screen">
    <h2>A CARD DUEL AT THE GATE OF ASH</h2>
    <h1>EMBERFALL<br>DUELS</h1>
    <p>Face <b>the Cinder Warden</b> across the slate. Both of you hold <b>30 life</b> and a
       five-card hand. Spend energy gems on creatures and spells, kindle combos by playing
       two cards of one suit, burn a card for energy when desperate — and read the Warden's
       telegraphed intent before it strikes.</p>
    <div class="suit-row">${chips}</div>
    <button type="button" class="big-button" data-action="start">⚔ &nbsp;BEGIN THE DUEL</button>
    <div class="keys-hint">Mouse: click a card, then its target · Keys: 1–7 pick a card · B burn · Space end turn · Esc cancel</div>
  </div>`;
  emberField(root.querySelector('#title-screen'), 46);
}

/** Win / loss screen with the final life totals and a rematch button. */
export function renderEnd(root, duel) {
  const won = duel.winner === 'player';
  root.innerHTML = `<div class="screen" id="end-screen">
    <h2>${won ? 'THE GATE STANDS OPEN' : 'THE GATE STAYS SHUT'}</h2>
    <h1>${won ? 'VICTORY!' : 'DEFEAT'}</h1>
    <p>${won
      ? 'The Cinder Warden kneels in the ash. The Emberfall road is yours — every combo you kindled still glows on the slate.'
      : 'Your fire gutters out on the slate. The Warden bows, shuffles, and waits for you to try the wheel again.'}</p>
    <p><b>Final life — You ${Math.max(duel.player.life, 0)} ♥ · Warden ${Math.max(duel.warden.life, 0)} ♥</b>
       &nbsp;·&nbsp; decided in round ${duel.turn}</p>
    <button type="button" class="big-button" data-action="restart">↻ &nbsp;DUEL AGAIN</button>
    <div class="keys-hint">Tip: two cards of one suit in a turn kindle a bonus. The wheel is Ember → Tide → Grove → Storm → Ember.</div>
  </div>`;
  if (won) emberField(root.querySelector('#end-screen'), 70);
}
