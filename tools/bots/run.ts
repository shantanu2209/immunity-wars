/* Plays deals and prints a line for each. NET=<file> judges by a trained net; FEAT=<file> writes what was
 * seen at the end of every turn and whether the game was won, for training. */
import { appendFileSync, readFileSync } from 'node:fs';
import { onTurn, parse, playDeal } from './play.ts';
import { setNet } from './value.ts';
const [diff, from, n, secs, lv] = process.argv.slice(2) as string[]; const L = parse(lv ?? ''); const end = Date.now() + Number(secs) * 1000; const step = Number(process.env['STEP'] ?? 1);
if (process.env['NET']) setNet(JSON.parse(readFileSync(process.env['NET'], 'utf8')));
const feat = process.env['FEAT']; const salts = (process.env['SALTS'] ?? '0').split(',').map(Number);
for (let i = 0; i < Number(n) && Date.now() < end; i++) { const d = Number(from) + i * step;
  for (const salt of salts) { const seen: number[][] = []; if (feat) onTurn((f) => seen.push(f)); const r = playDeal(diff!, d, L, salt);
    if (feat && seen.length) { const w = seen[0]!.length + 1; const out = new Float32Array(w * seen.length); seen.forEach((f, k) => { out[k * w] = r.won ? 1 : 0; out.set(f, k * w + 1); }); appendFileSync(feat, Buffer.from(out.buffer)); }
    console.log(JSON.stringify({ diff, deal: d, won: r.won, turn: r.turn, why: r.why, ms: Math.round(r.ms), used: r.used, ...(process.env['FULL'] ? { salt, came: r.came, hurt: r.hurt } : {}) })); } }
