// Lantern Isles: copy game/ and screenshots/ into the output directory and
// write the make.fun dossier (dossier.json) for the entry.
//
// Usage: node main.ts
//   MAKEFUN_OUTPUT_DIR may name the output directory; it defaults to /output.
// Node standard library only; no network, no install step.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// The repository root: the directory this file sits in.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The output directory: the scorer's /output, or MAKEFUN_OUTPUT_DIR when set.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps from the bounty's gate.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function mustBeDirectory(path: string, what: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`${what}: no such directory under ${repoRoot}`);
  }
}

// The entry must hold game/ and screenshots/.
mustBeDirectory(join(repoRoot, 'game'), 'game/');
mustBeDirectory(join(repoRoot, 'screenshots'), 'screenshots/');

// Make sure the output directory exists, then clear what is inside it.
// Only the entries inside are removed: /output itself is a root-owned
// mount point, so deleting, renaming or re-permissioning the directory
// itself is not allowed (it fails with EACCES when run as uid 65534 on a
// read-only filesystem). It starts empty anyway, so clearing its entries
// is all that is ever needed.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

// Copy the entry in a fixed order, game/ first and screenshots/ second,
// so the output is the same on every run.
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

// Build the dossier from what was just copied and write it out.
const dossier = buildDossier(outputDir, CAPS);
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
// writeFileSync's mode is 0666 & ~umask, and the scorer's umask is unknown
// (under umask 0007 the file would come out 0660, unreadable by other
// users). Every file must be readable by anyone when the program exits,
// so set the mode explicitly; changing a file inside /output is allowed.
chmodSync(dossierPath, 0o644);

console.log(`Wrote ${dossierPath} (${dossier.length} bytes)`);
