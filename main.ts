// Realm of the Deep hands itself in here.
// The game lives in game/ as plain static files (Three.js vendored under
// game/vendor/, no network, no build step) and the four screenshots live in
// screenshots/, the first by name being the cover. This program copies both
// folders into the output directory and writes dossier.json beside them with
// the vendored make.fun library, under the scorer's own caps. When the
// dossier builder refuses the entry, every refusal reason we can measure
// locally is printed before exiting nonzero, so a local run explains itself.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: serve game/ with any static server, open index.html.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer caps: dossier text budget, at most four screenshots of 256 KiB,
// and the game tree limits that share the output entry cap.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryFolder(name: string): void {
  const source = join(entryRoot, name);
  const target = join(outputDir, name);
  mkdirSync(target, { recursive: true });
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

function countTreeEntries(root: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const pending = [root];
  while (pending.length > 0) {
    const dir = pending.pop()!;
    for (const child of readdirSync(dir, { withFileTypes: true })) {
      entries += 1;
      const path = join(dir, child.name);
      if (child.isDirectory()) pending.push(path);
      else if (child.isFile()) bytes += lstatSync(path).size;
    }
  }
  return { entries, bytes };
}

function refusalReasons(): string[] {
  const reasons: string[] = [];
  const gameDir = join(outputDir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) reasons.push('game/index.html is missing');
  if (existsSync(gameDir)) {
    const tree = countTreeEntries(gameDir);
    if (tree.entries > scorerCaps.game_max_files!) {
      reasons.push(`game/ has ${tree.entries} entries (max ${scorerCaps.game_max_files})`);
    }
    if (tree.bytes > scorerCaps.game_max_bytes!) {
      reasons.push(`game/ files total ${tree.bytes} bytes (max ${scorerCaps.game_max_bytes})`);
    }
  }
  const shotsDir = join(outputDir, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length === 0) reasons.push('screenshots/ holds no image');
  if (shots.length > scorerCaps.screenshots!.max!) {
    reasons.push(`screenshots/ has ${shots.length} files (max ${scorerCaps.screenshots!.max})`);
  }
  for (const name of shots) {
    const bytes = lstatSync(join(shotsDir, name)).size;
    if (bytes > scorerCaps.screenshots!.max_bytes!) {
      reasons.push(`screenshots/${name} is ${bytes} bytes (max ${scorerCaps.screenshots!.max_bytes})`);
    }
  }
  return reasons;
}

mkdirSync(outputDir, { recursive: true });
copyEntryFolder('game');
copyEntryFolder('screenshots');

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, scorerCaps));
  console.log('Realm of the Deep: dossier.json written to', outputDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const reasons = refusalReasons();
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${reasons.length} measured reasons):`);
  for (const reason of reasons) console.error(`  dossier cap: ${reason}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
