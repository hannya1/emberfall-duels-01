# Emberfall Duels

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hannya1/emberfall-duels-01/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hannya1/emberfall-duels-01/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card duel against **the Cinder Warden**, built for the
[make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).
It plays offline in a desktop browser from static files — open `game/index.html`
(or serve `game/` with any static server) and duel with keyboard and mouse.

## How it plays

- Both sides start at **30 life** with a five-card hand; energy gems refill and
  grow each round (3 → 8).
- Four suits, told apart by colour and shape: **Ember** (red flame), **Tide**
  (blue drop), **Grove** (green leaf), **Storm** (gold bolt). The wheel
  Ember → Tide → Grove → Storm → Ember deals **+2 damage** down the arrow.
- **Kindling combo:** the second card of one suit in a turn catches fire —
  creatures arrive +1/+1, spells refund an energy.
- **Burn decision:** once a turn, burn a hand card for +1 energy.
- **Readable opponent:** the Warden telegraphs its intent (SUMMON / ASSAULT /
  WARD) before it acts, so every turn is a counter-play decision.
- Creatures trade blows, spells stun/heal/shield/surge; title, table, win and
  loss screens, deal/flip/shake animations, floating damage, ember flourish.

Controls: click a card, then its target · keys 1–7 pick a card · B burn ·
Space/Enter end turn · Esc cancel. `?seed=N` replays a shuffle;
`?shot=title|duel|win|loss&seed=N` stages the screenshot scenes through the
real rules.

## Layout

- `game/src/cards.js` — suit wheel and the 21-card catalogue
- `game/src/deck.js` — seeded shuffle and both deck recipes
- `game/src/battle.js` — duel rules: energy, combos, damage, burn
- `game/src/ai-opponent.js` — the Warden's telegraphed intent and turn plan
- `game/src/render-table.js` — title, table and end screens
- `game/src/animations.js` — embers, floating numbers, WebAudio notes
- `game/src/input.js` — mouse and keyboard flow
- `game/src/shots.js` — screenshot scenes staged through the real rules
- `game/src/main.js` — wiring: turns, the Warden's animated move, sound
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` via `vendor/makefun-game.ts`

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

MIT licensed. Original names, art (inline SVG sigils + CSS), sounds and rules.
