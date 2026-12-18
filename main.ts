// Emberfall Duels hand-in (Node 22, standard library only).
// The game is the static site under game/ — open game/index.html in a desktop
// browser and it plays offline, keyboard and mouse, no network request.
// This program copies game/ and screenshots/ beside itself into /output
// (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader) and writes
// /output/dossier.json with the kit's buildDossier, the summary the judge
// reads: the cover screenshot first, then the rest, then the source outline.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's caps, mirrored so a local run refuses exactly what the scorer
// would: at most 4 screenshots of 256 KiB, game/ within 993 entries / 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  if (Buffer.byteLength(dossier, 'utf8') > DOSSIER_MAX_BYTES) {
    throw new Error(`dossier is over the ${DOSSIER_MAX_BYTES}-byte cap`);
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Emberfall Duels: dossier.json (${Buffer.byteLength(dossier, 'utf8')} bytes) written to`, out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
