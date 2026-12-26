/* A PRIVATE COPY OF THE GAME WITH ONE RULE CHANGED, to see what the change would do. The engine's files
 * are read and altered in memory as the bot is bundled; nothing in packages/ is written.
 * node build-try.mjs <outdir> <try> run.ts   where <try> is one or more of the names below, joined by + */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { build } = createRequire(root + '/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/package.json')('esbuild');
const LOOP = 'for (let k = 0; k < nSpawn; k += 1) {';
const TRIES = {
  // The faces of today's Hard die, 1 1 1 2 2 3, dealt out in a shuffled order six turns at a time: as many
  // infections as today on average, and the same number in every six turns of every game.
  bag: ['actions.ts', LOOP, `const bagged = g as any; if (!bagged.bag?.length) bagged.bag = [1, 1, 1, 2, 2, 3].sort(() => Math.random() - 0.5); const nBag = g.turn <= g.maxTurn && nSpawn > 0 ? bagged.bag.pop() : nSpawn; for (let k = 0; k < nBag; k += 1) {`],
  // Never three infections on the first five turns.
  early: ['actions.ts', LOOP, `const nEarly = g.turn <= 5 ? Math.min(2, nSpawn) : nSpawn; for (let k = 0; k < nEarly; k += 1) {`],
  // On Hard a worm starts one step from the organ, as on Normal, and not in it.
  worm: ['construct.ts', "g.difficulty === 'hard' ? 0 : g.difficulty === 'normal'", "g.difficulty === 'hard' || g.difficulty === 'normal'"],
};
const chosen = process.argv[3].split('+').map((t) => TRIES[t]);
const hits = new Map(chosen.map((c) => [c, 0]));
await build({
  entryPoints: process.argv.slice(4).map((f) => path.join(root, 'tools/bots', f)),
  bundle: true, platform: 'node', format: 'esm', outdir: process.argv[2], outExtension: { '.js': '.mjs' }, logLevel: 'error',
  nodePaths: [root + '/tests/session/node_modules', root + '/packages/engine/node_modules'],
  plugins: [{ name: 'try', setup(b) {
    b.onLoad({ filter: /engine[\\/]src[\\/](view|actions|construct)\.ts$/ }, (a) => {
      let s = readFileSync(a.path, 'utf8')
        .replace(/export function viewState\([^)]*\)[^{]*\{/, '$& return null as never;')
        .replace(/export function pushUndo\([^)]*\)[^{]*\{/, '$& return;');
      for (const c of chosen) if (a.path.endsWith(c[0]) && s.includes(c[1])) { s = s.replace(c[1], () => c[2]); hits.set(c, hits.get(c) + 1); }
      return { loader: 'ts', contents: s };
    });
  } }],
});
for (const [c, n] of hits) if (n === 0) throw new Error('changed nothing: ' + c[1]);
console.log('built', process.argv[3]);
