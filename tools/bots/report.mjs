/* Reads the games a run brought back: node report.mjs <folder> [<job to compare with>]
 * Each job's wins with its range (95%), and, on the same deals, how many it won that the other lost. */
import { readdirSync, readFileSync, statSync } from 'node:fs'; import path from 'node:path';
const [dir, base] = process.argv.slice(2); const J = {};
const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).forEach((x) => walk(path.join(p, x))) : p.endsWith('.jsonl') && (J[path.basename(p, '.jsonl')] ??= []).push(...readFileSync(p, 'utf8').trim().split('\n').map((x) => JSON.parse(x)))); walk(dir);
const key = (r) => r.deal + '/' + (r.salt ?? 0);
for (const n of Object.keys(J).sort()) { const r = J[n], w = r.filter((x) => x.won).length, p = w / r.length, se = Math.sqrt((p * (1 - p)) / r.length); const lost = r.filter((x) => !x.won); let cmp = '';
  if (base && J[base] && n !== base) { const m = new Map(J[base].map((x) => [key(x), x.won])); let up = 0, down = 0, both = 0; for (const x of r) if (m.has(key(x))) { both++; if (x.won && !m.get(key(x))) up++; if (!x.won && m.get(key(x))) down++; } cmp = `against ${base}: +${up} -${down} of ${both} (${(((up - down) / both) * 100).toFixed(1)} points, give or take ${((196 * Math.sqrt(up + down)) / both).toFixed(1)})`; }
  console.log(n.padEnd(14), `${w}/${r.length}`.padEnd(10), (100 * p).toFixed(1) + '%', '+-' + (196 * se).toFixed(1), 'lost on turn', (lost.reduce((a, x) => a + x.turn, 0) / Math.max(1, lost.length)).toFixed(1), (r.reduce((a, x) => a + x.ms, 0) / r.length / 1000).toFixed(1) + 's', cmp); }
