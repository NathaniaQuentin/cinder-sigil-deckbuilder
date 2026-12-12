// Cinder Sigil hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and
// writes dossier.json there with the vendored make.fun library, so the
// judge reads exactly the files this repository holds. Deterministic:
// entries are copied in sorted order and stale output files are cleared
// first (only inside the output directory, never the directory itself),
// so two runs write byte-identical output.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: dossier text 160 KiB, at most 4
// screenshots of 256 KiB, game/ at most 993 entries and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOutput(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTreeSorted(from: string, to: string): number {
  let files = 0;
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) files += copyTreeSorted(src, dst);
    else {
      copyFileSync(src, dst);
      files++;
    }
  }
  return files;
}

if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing beside main.ts; nothing to hand in');
}
clearOutput(out);
const gameFiles = copyTreeSorted(join(here, 'game'), join(out, 'game'));
let shots = 0;
if (existsSync(join(here, 'screenshots'))) {
  shots = copyTreeSorted(join(here, 'screenshots'), join(out, 'screenshots'));
} else {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(
  `cinder-sigil: copied ${gameFiles} game files and ${shots} screenshots ` +
  `to ${relative(process.cwd(), out) || out}, dossier.json ${dossier.length} bytes`,
);
