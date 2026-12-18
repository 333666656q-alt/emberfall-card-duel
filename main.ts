// EMBERFALL entry program (Node 22, standard library only).
// The game itself is the static site under game/ — plain HTML, CSS and ES
// modules that a desktop browser plays offline with no network request.
// This program hands the entry in: it copies game/ and screenshots/ beside
// itself into the output directory and writes dossier.json there with the
// vendored make.fun library, exactly as the scorer rebuilds it.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: open game/index.html in a browser (or serve the folder).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: 160 KiB of source text in the dossier, at most 4
// screenshots of 256 KiB, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`EMBERFALL: game/ and screenshots/ copied to ${out}`);
  console.log(`EMBERFALL: dossier.json written (${dossier.length} bytes).`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`EMBERFALL: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
