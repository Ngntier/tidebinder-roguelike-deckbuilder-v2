// TIDEBINDER hand-in program.
// Copies the static game and its screenshots to the output directory and
// writes the dossier the judge reads, using the kit's own library.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this bounty grades under: 160 KiB of dossier text, up to four
// screenshots of at most 256 KiB each, and the game tree limits.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    const dest = join(outputDir, part);
    rmSync(dest, { recursive: true, force: true });
    cpSync(join(repoRoot, part), dest, { recursive: true });
  }
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`TIDEBINDER handed in: game + screenshots copied, dossier.json ${dossier.length} bytes`);
}

handIn();
