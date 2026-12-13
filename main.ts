// Terracotta Ricochet — deterministic make.fun packager (Node 22, standard library only).
// Copies game/ and screenshots/ to /output (or MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json
// using the unchanged vendored makefun-game.ts library.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageEntry(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  cpSync(join(ROOT_DIR, 'game'), join(OUT_DIR, 'game'), { recursive: true });

  const shotsDest = join(OUT_DIR, 'screenshots');
  mkdirSync(shotsDest, { recursive: true });
  const shotsSrc = join(ROOT_DIR, 'screenshots');
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDest, { recursive: true });
  }

  try {
    const dossierBytes = buildDossier(OUT_DIR, DOSSIER_CAPS);
    writeFileSync(join(OUT_DIR, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Terracotta Ricochet main.ts: buildDossier refused entry: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageEntry();
