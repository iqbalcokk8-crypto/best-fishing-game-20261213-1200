// Last Light Lagoon hands itself in through this program.
// The grader runs `node main.ts` with the repository read-only and /output
// writable; locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It copies game/ and screenshots/ across, then asks the vendored make.fun
// library for the dossier the judge reads. Nothing here touches the network
// and nothing writes outside the output directory.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a refusal here matches a refusal there.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface TreeStats { entries: number; bytes: number; longestPath: number; links: string[] }

function measureTree(dir: string, prefix = ''): TreeStats {
  const stats: TreeStats = { entries: 0, bytes: 0, longestPath: 0, links: [] };
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    stats.entries += 1;
    stats.longestPath = Math.max(stats.longestPath, Buffer.byteLength(rel));
    if (entry.isDirectory()) {
      const sub = measureTree(join(dir, entry.name), rel);
      stats.entries += sub.entries;
      stats.bytes += sub.bytes;
      stats.longestPath = Math.max(stats.longestPath, sub.longestPath);
      stats.links.push(...sub.links);
    } else if (entry.isFile()) {
      stats.bytes += statSync(join(dir, entry.name)).size;
    } else {
      stats.links.push(rel);
    }
  }
  return stats;
}

function collectProblems(): string[] {
  const problems: string[] = [];
  const gameDir = join(repoRoot, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  if (existsSync(gameDir)) {
    const tree = measureTree(gameDir);
    if (tree.entries > CAPS.game_max_files) problems.push(`game/ has ${tree.entries} entries, cap is ${CAPS.game_max_files}`);
    if (tree.bytes > CAPS.game_max_bytes) problems.push(`game/ is ${tree.bytes} bytes, cap is ${CAPS.game_max_bytes}`);
    if (tree.longestPath > CAPS.game_path_max_bytes) problems.push(`a game/ path runs ${tree.longestPath} bytes, cap is ${CAPS.game_path_max_bytes}`);
    for (const link of tree.links) problems.push(`game/${link} is a link, and the gate wants plain files`);
  }
  const shotsDir = join(repoRoot, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')) : [];
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images, the gate wants 3 or 4`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name} is not a name the gate accepts`);
    const size = statSync(join(shotsDir, name)).size;
    if (size > CAPS.screenshots.max_bytes) problems.push(`screenshots/${name} is ${size} bytes, cap is ${CAPS.screenshots.max_bytes}`);
  }
  return problems;
}

function handIn(): number {
  const problems = collectProblems();
  if (problems.length > 0) {
    console.error('Last Light Lagoon is not ready to hand in:');
    for (const problem of problems) console.error(`  - ${problem}`);
    return 1;
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`The dossier library refused this entry: ${err.message}`);
      return 1;
    }
    throw err;
  }
  console.log('Last Light Lagoon handed in: game/, screenshots/ and dossier.json are in the output.');
  return 0;
}

process.exitCode = handIn();
