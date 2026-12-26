/* One machine's part of the games in jobs.json: node shard.mjs <shard> <shards> <outdir>
 * A job: { name, try, diff, from, n, level, weights, salts?, script? }. Deals are dealt out in turn
 * among shards x processes, so every job is spread over every machine. */
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [shard, shards, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const P = Number(process.env.P ?? availableParallelism()), all = shards * P;
mkdirSync(out, { recursive: true });
const jobs = JSON.parse(readFileSync(path.join(here, 'jobs.json'), 'utf8')), built = new Set(), queue = [];
for (const j of jobs) {
  const bin = path.join(out, 'bin-' + (j.try ?? 'none'));
  if (!built.has(bin)) { execFileSync(process.execPath, [path.join(here, 'build-try.mjs'), bin, j.try ?? 'none', 'run.ts'], { stdio: 'inherit' }); built.add(bin); }
  const level = JSON.stringify({ ...j.level, w: JSON.parse(readFileSync(path.join(here, 'record', j.weights ?? 'w5.json'), 'utf8')) });
  for (let i = shard * P; i < (shard + 1) * P; i++) { const n = Math.ceil((j.n - i) / all); if (n > 0) queue.push({ j, bin, level, from: j.from + i, n }); }
}
const rows = {}; let at = 0;
await Promise.all(Array.from({ length: P }, async () => {
  while (at < queue.length) { const q = queue[at++];
    await new Promise((ok) => { const c = spawn(process.execPath, ['--max-semi-space-size=64', path.join(q.bin, 'run.mjs'), q.j.diff, String(q.from), String(q.n), '100000', q.level], { env: { ...process.env, STEP: String(all), FULL: '1', SALTS: q.j.salts ?? '0', ...(q.j.net ? { NET: path.join(here, 'record', q.j.net) } : {}), ...(q.j.feat ? { FEAT: path.join(out, `${q.j.name}-${q.from}.f32`) } : {}) } });
      let o = ''; c.stdout.on('data', (x) => (o += x)); c.stderr.on('data', (x) => process.stderr.write(x));
      c.on('close', (code) => { if (code) { console.error('FAILED', q.j.name, q.from); process.exitCode = 1; } rows[q.j.name] = (rows[q.j.name] ?? '') + o; ok(); }); }); }
}));
for (const n in rows) { writeFileSync(path.join(out, n + '.jsonl'), rows[n]); console.log(n, rows[n].trim().split('\n').length); }
