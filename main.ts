// Thornwild Hollow — hand-in program for make.fun.
// The game itself lives in game/ as plain static files. This program
// copies game/ and screenshots/ into the output directory and writes
// the dossier.json summary there with the vendored make.fun library.
//
// Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps mirror what the scorer accepts: a bounded dossier text,
// at most four screenshots of at most 256 KiB each, and a game tree
// of at most 993 entries / 48 MiB with short paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const gameFiles = readdirSync(join(outputDir, 'game')).length;
  const shotFiles = readdirSync(join(outputDir, 'screenshots')).length;
  console.log(`Thornwild Hollow handed in to ${outputDir}: ${gameFiles} game entries, ${shotFiles} screenshots, dossier.json ${dossier.length} bytes.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Thornwild Hollow cannot be handed in: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
