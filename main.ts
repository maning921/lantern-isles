// Lantern Isles: the hand-in program. It copies game/ and screenshots/ from
// this repository into the output directory and writes dossier.json there,
// using buildDossier from the kit's vendor/makefun-game.ts. It runs on
// Node 22, standard library only, with no network and no install step.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output; the grader
// itself sets /output. The program runs twice and both runs write the same
// bytes: every copy is a plain file copy in a fixed order, and the dossier
// is built from the copied files alone.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  throw new Error(`main.ts: ${message}`);
}

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(gameDir)) fail('no game/ directory in the repository');
if (!existsSync(shotsDir)) fail('no screenshots/ directory in the repository');

// Start from an empty output directory, so a stale file can never leak in.
rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

// Copy game/ and screenshots/ whole, in a fixed order.
cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

// The dossier is built from the copied files, so it always matches them.
const dossier = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`wrote ${join(outputDir, 'dossier.json')} (${dossier.length} bytes)`);
