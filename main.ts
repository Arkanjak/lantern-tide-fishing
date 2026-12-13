// LANTERN TIDE — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ beside this file: a desktop
// browser opens game/index.html and plays it fully offline, no network
// request, no build step, no library. This program hands the entry in: it
// validates the game's files, copies game/ and screenshots/ to the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json there with the vendored make.fun library, exactly the summary
// the judge reads.
//
// Play it locally by serving game/ with any static file server, or open
// game/index.html straight from disk. Hand it in with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Every path resolves from this file's own directory, never from the caller's
// working directory, so `node main.ts` works from anywhere.
const here = fileURLToPath(new URL('.', import.meta.url));
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses what the gate would
// refuse: at most 4 screenshots of 256 KiB each, a game/ tree of at most 993
// entries and 48 MiB, and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every regular file under `dir`, as paths relative to it, in name order. */
function listFiles(dir: string, prefix = ''): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) found.push(...listFiles(join(dir, entry.name), rel));
    else if (entry.isFile()) found.push(rel);
  }
  return found.sort();
}

/** Total size in bytes of the named files under `dir`. */
function totalBytes(dir: string, files: string[]): number {
  return files.reduce((sum, name) => sum + statSync(join(dir, name)).size, 0);
}

/** Fail early, in plain words, when the entry beside this file is incomplete. */
function checkEntry(): { gameFiles: string[]; shots: string[] } {
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('game/index.html is missing: the page a browser opens must sit at the root of game/');
  }
  const gameFiles = listFiles(gameDir);
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`screenshots/ holds ${shots.length} images; the entry needs 3 or 4 real renders of the game`);
  }
  for (const name of shots) {
    if (!/\.(png|jpe?g)$/i.test(name)) {
      throw new Error(`screenshots/${name} is not a PNG or JPEG screenshot`);
    }
  }
  return { gameFiles, shots };
}

const { gameFiles, shots } = checkEntry();

mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`LANTERN TIDE: no dossier.json written — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

if (process.exitCode !== 1) {
  const kib = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KiB`;
  console.log('LANTERN TIDE — a dusk fishing game, handed in.');
  console.log(`  game/        ${gameFiles.length} files, ${kib(totalBytes(gameDir, gameFiles))} (index.html + src/*.js, no network)`);
  console.log(`  screenshots/ ${shots.length} renders: ${shots.join(', ')}`);
  console.log(`  dossier.json written to ${join(outDir, 'dossier.json')}`);
  console.log('  The water: 7 original species, from Ember Minnow to the Pale Leviathan;');
  console.log('  far casts reach rarer fish, and the day log tallies every coin they are worth.');
  console.log('  Play: open game/index.html in a desktop browser. Hold SPACE to cast, B for the tackle shop.');
}
