/* A PRIVATE COPY OF THE GAME WITH ONE RULE CHANGED, to see what the change would do. The game's files
 * are read and altered in memory as the bot is bundled; nothing in packages/ is written.
 * node build-try.mjs <outdir> <try> run.ts   where <try> is `none`, or names below joined by + */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { build } = createRequire(root + '/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/package.json')('esbuild');
const LOOP = 'for (let k = 0; k < nSpawn; k += 1) {';
const HARD_DIE = '"hard": [1, 1, 1, 2, 2, 3]';
const HARD = '"ap": 4,\n      "turns": 30';
const TRIES = {
  none: [],
  // Today's Hard die, 1 1 1 2 2 3, dealt out shuffled six turns at a time: the same number every six turns.
  bag: [['actions.ts', LOOP, `const bagged = g as any; if (!bagged.bag?.length) bagged.bag = [1, 1, 1, 2, 2, 3].sort(() => Math.random() - 0.5); const nBag = g.turn <= g.maxTurn && nSpawn > 0 ? bagged.bag.pop() : nSpawn; for (let k = 0; k < nBag; k += 1) {`]],
  // As many infections as today on average, never three at once.
  even: [['tuning.json', HARD_DIE, '"hard": [1, 1, 2, 2, 2, 2]']],
  // Never three, and nothing in their place: one infection in ten fewer.
  fewer: [['tuning.json', HARD_DIE, '"hard": [1, 1, 1, 2, 2, 2]']],
  // One infection in ten more.
  more: [['tuning.json', HARD_DIE, '"hard": [1, 1, 2, 2, 2, 3]']],
  // A worm starts one step from the organ, as on Normal, and not in it.
  worm: [['construct.ts', "g.difficulty === 'hard' ? 0 : g.difficulty === 'normal'", "g.difficulty === 'hard' || g.difficulty === 'normal'"]],
  // An uncoated bacterium on Hard makes exactly one copy a turn. No die.
  one: [['spread.ts', 'const triple = r <= (g.organs.spleen?.chronic ? 4 : 3);', 'const triple = false; void r;']],
  // And always two. No die.
  two: [['spread.ts', 'const triple = r <= (g.organs.spleen?.chronic ? 4 : 3);', 'const triple = true; void r;']],
  // One unspent Action Point is kept for the next turn.
  bank: [['actions.ts', "      g.phase = 'command';\n      g.ap = pool;", "      g.phase = 'command';\n      g.ap = pool + ((g as any).kept ?? 0);"],
    ['actions.ts', 'return { ok: true, frames: resolveSpread(g) };', '(g as any).kept = Math.min(1, g.ap); return { ok: true, frames: resolveSpread(g) };']],
  // One more Action Point a turn.
  ap5: [['tuning.json', HARD, '"ap": 5,\n      "turns": 30']],
  // A hurt organ recovers on Hard as it does on Normal.
  heal: [['spread.ts', "const regrows = g.difficulty !== 'hard';", 'const regrows = true;']],
  // The window for new infections ends at turn 25.
  short: [['tuning.json', HARD, '"ap": 4,\n      "turns": 25']],
};
const chosen = process.argv[3].split('+').flatMap((t) => { if (!TRIES[t]) throw new Error('no such try: ' + t); return TRIES[t]; });
const hits = new Map(chosen.map((c) => [c, 0]));
await build({
  entryPoints: process.argv.slice(4).map((f) => path.join(root, 'tools/bots', f)),
  bundle: true, platform: 'node', format: 'esm', outdir: process.argv[2], outExtension: { '.js': '.mjs' }, logLevel: 'error',
  nodePaths: [root + '/tests/session/node_modules', root + '/packages/engine/node_modules'],
  plugins: [{ name: 'try', setup(b) {
    b.onLoad({ filter: /(engine[\\/]src[\\/][a-z]+\.ts|rules[\\/]tuning\.json)$/ }, (a) => {
      let s = readFileSync(a.path, 'utf8').replaceAll('\r\n', '\n');
      if (/view\.ts$/.test(a.path)) s = s.replace(/export function viewState\([^)]*\)[^{]*\{/, '$& return null as never;');
      s = s.replace(/export function pushUndo\([^)]*\)[^{]*\{/, '$& return;');
      for (const c of chosen) if (path.basename(a.path) === c[0] && s.includes(c[1])) { s = s.replace(c[1], () => c[2]); hits.set(c, hits.get(c) + 1); }
      return { loader: a.path.endsWith('.json') ? 'json' : 'ts', contents: s };
    });
  } }],
});
for (const [c, n] of hits) if (n !== 1) throw new Error(`changed ${n} places, not one: ${c[1]}`);
