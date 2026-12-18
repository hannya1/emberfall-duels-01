// Emberfall Duels entry point: wires the duel rules, the Warden's animated
// turn, rendering and input together. ?seed=N replays a shuffle;
// ?shot=title|duel|win|loss stages a screenshot scene (see shots.js).
import {
  attackWith, burnCard, endTurn, newDuel, playCard, spellNeedsTarget,
} from './battle.js';
import { planWardenTurn, readIntent } from './ai-opponent.js';
import { renderDuel, renderEnd, renderTitle } from './render-table.js';
import { handleClick, handleKey, viewFor } from './input.js';
import { floatNumber, playSound, shake } from './animations.js';
import { stageShot } from './shots.js';

const root = document.getElementById('table');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);

const game = {
  duel: newDuel(seed),
  screen: 'title',
  selected: null,
  burnArmed: false,
  intent: 'summon',
  bannerPop: false,
  dealtUids: new Set(),
  busy: false,

  refresh() {
    if (this.screen === 'title') renderTitle(root);
    else if (this.screen === 'end' || this.duel.phase === 'over') renderEnd(root, this.duel);
    else renderDuel(root, this.duel, viewFor(this));
    status.textContent = this.duel.banner;
    this.bannerPop = false;
    this.dealtUids = new Set();
  },

  startDuel() {
    this.duel = newDuel(Math.floor(Math.random() * 1e9));
    this.screen = 'duel';
    this.selected = null;
    this.burnArmed = false;
    this.intent = readIntent(this.duel);
    this.dealtUids = new Set(this.duel.player.hand.map((c) => c.uid));
    playSound('deal');
    this.refresh();
  },

  select(selection) {
    this.selected = selection;
    this.refresh();
  },

  nudge(message) {
    this.duel.banner = message;
    this.bannerPop = true;
    this.refresh();
  },

  toggleBurn() {
    if (this.duel.active !== 'player' || this.duel.player.burned) return;
    this.burnArmed = !this.burnArmed;
    this.selected = null;
    this.refresh();
  },

  burn(uid) {
    const line = burnCard(this.duel, 'player', uid);
    this.burnArmed = false;
    if (line) { playSound('burn'); this.bannerPop = true; }
    this.refresh();
  },

  playSelected(target) {
    if (!this.selected || this.selected.zone !== 'hand') return false;
    const card = this.selected.card;
    const before = snapshotLife(this.duel);
    const line = playCard(this.duel, 'player', card.uid, target);
    if (!line) return false;
    this.selected = null;
    this.bannerPop = true;
    playSound(line.includes('Kindled') ? 'kindle' : 'play');
    this.refresh();
    showDamage(this.duel, before);
    this.maybeEnd();
    return true;
  },

  chooseTarget(target) {
    if (!this.selected) return false;
    if (this.selected.zone === 'hand') {
      if (!spellNeedsTarget(this.selected.card)) return false;
      return this.playSelected(target);
    }
    if (this.selected.zone === 'board') {
      const before = snapshotLife(this.duel);
      const line = attackWith(this.duel, 'player', this.selected.uid, target);
      if (!line) return false;
      this.selected = null;
      this.bannerPop = true;
      playSound('hit');
      this.refresh();
      showDamage(this.duel, before);
      this.maybeEnd();
      return true;
    }
    return false;
  },

  maybeEnd() {
    if (this.duel.phase === 'over') {
      this.screen = 'end';
      playSound(this.duel.winner === 'player' ? 'win' : 'lose');
      setTimeout(() => this.refresh(), 900);
    }
  },

  endPlayerTurn() {
    if (this.busy || this.duel.active !== 'player' || this.duel.phase !== 'play') return;
    this.selected = null;
    this.burnArmed = false;
    endTurn(this.duel);
    this.duel.banner = `The Warden acts on its ${this.intent.toUpperCase()} intent…`;
    this.refresh();
    this.runWardenTurn();
  },

  runWardenTurn() {
    this.busy = true;
    const steps = planWardenTurn(this.duel);
    let index = 0;
    const step = () => {
      if (this.duel.phase !== 'play' || index >= steps.length) {
        this.busy = false;
        if (this.duel.phase === 'play') {
          endTurn(this.duel);
          this.intent = readIntent(this.duel);
          this.duel.banner = `Round ${this.duel.turn}. The Warden telegraphs ${this.intent.toUpperCase()} — counter it.`;
          this.dealtUids = new Set(this.duel.player.hand.map((c) => c.uid));
          playSound('deal');
        }
        this.refresh();
        this.maybeEnd();
        return;
      }
      const before = snapshotLife(this.duel);
      const line = steps[index]();
      index += 1;
      if (line) {
        this.bannerPop = true;
        playSound(line.includes('Kindled') ? 'kindle' : 'hit');
        this.refresh();
        showDamage(this.duel, before);
        setTimeout(step, 780);
      } else {
        step();
      }
    };
    setTimeout(step, 650);
  },
};

function snapshotLife(duel) {
  return { player: duel.player.life + duel.player.shield, warden: duel.warden.life + duel.warden.shield };
}

function showDamage(duel, before) {
  for (const who of ['player', 'warden']) {
    const now = duel[who].life + duel[who].shield;
    const delta = now - before[who];
    if (delta !== 0) {
      const el = document.querySelector(`[data-hero="${who}"]`);
      floatNumber(el, delta < 0 ? `${delta}` : `+${delta}`, delta < 0 ? '#ff8f7a' : '#8fe88a');
      if (delta < 0) shake(el);
    }
  }
}

root.addEventListener('click', (event) => handleClick(game, event));
document.addEventListener('keydown', (event) => handleKey(game, event));

const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, seed);
  game.duel = staged.duel;
  game.screen = staged.screen;
  game.intent = readIntent(game.duel);
  game.bannerPop = shot === 'duel';
}
game.refresh();
