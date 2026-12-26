/* Trains the net that judges a position (value.ts) on finished games.
 * node train.mjs <out.json> <rounds over the data> <first layer> <second layer> <files or folders of .f32 ...>
 * One game in ten is kept back; the line printed is how well the net does on those. */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const [out, epochs, h1, h2, ...src] = process.argv.slice(2); const F = Number(process.env.COLS ?? 202); const N = F - 1;
const files = []; const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).forEach((x) => walk(path.join(p, x))) : p.endsWith('.f32') && files.push(p)); src.forEach(walk);
const parts = files.sort().map((f) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); });
const total = parts.reduce((a, p) => a + p.length, 0); const X = new Float32Array(total); { let at = 0; for (const p of parts) { X.set(p, at); at += p.length; } } const rows = total / F; if (!Number.isInteger(rows)) throw new Error('columns do not fit: set COLS');
// a new game begins where the turns left (column 2) goes up
const tr = [], va = []; { let game = -1, last = -1; for (let r = 0; r < rows; r++) { const l = X[r * F + 2]; if (l > last || r === 0) game++; last = l; (game % 10 === 0 ? va : tr).push(r); } console.log('games', game + 1, 'positions', rows, 'won', (tr.reduce((a, r) => a + X[r * F], 0) / tr.length).toFixed(3)); }
let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const g01 = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const S = [N, Number(h1), Number(h2), 1]; const W = [], B = [];
for (let l = 0; l < 3; l++) { W.push(Float64Array.from({ length: S[l] * S[l + 1] }, () => g01() * Math.sqrt(2 / S[l]) * (l === 2 ? 0.1 : 0.7))); B.push(new Float64Array(S[l + 1])); }
const P = [...W, ...B], G = P.map((p) => new Float64Array(p.length)), M = P.map((p) => new Float64Array(p.length)), V = P.map((p) => new Float64Array(p.length)); const act = S.map((s) => new Float64Array(s)), del = S.map((s) => new Float64Array(s));
const fwd = (r) => { const a0 = act[0]; for (let i = 0; i < N; i++) a0[i] = X[r * F + 1 + i]; for (let l = 0; l < 3; l++) { const I = S[l], O = S[l + 1], a = act[l], o = act[l + 1], w = W[l]; o.set(B[l]); for (let i = 0; i < I; i++) { const v = a[i]; if (v === 0) continue; const k = i * O; for (let j = 0; j < O; j++) o[j] += v * w[k + j]; } if (l < 2) for (let j = 0; j < O; j++) if (o[j] < 0) o[j] = 0; } return 1 / (1 + Math.exp(-act[3][0])); };
const back = (e) => { del[3][0] = e; for (let l = 2; l >= 0; l--) { const I = S[l], O = S[l + 1], a = act[l], d = del[l + 1], w = W[l], gw = G[l], gb = G[3 + l], p = del[l]; for (let j = 0; j < O; j++) gb[j] += d[j]; for (let i = 0; i < I; i++) { const v = a[i]; if (v === 0) { p[i] = 0; continue; } const k = i * O; let s = 0; for (let j = 0; j < O; j++) { s += d[j] * w[k + j]; gw[k + j] += v * d[j]; } p[i] = s; } } };
const loss = (p, y) => -(y ? Math.log(Math.max(1e-9, p)) : Math.log(Math.max(1e-9, 1 - p)));
const check = () => { let a = 0, h = 0; for (const r of va) { const y = X[r * F], p = fwd(r); a += loss(p, y); h += (p > 0.5) === (y > 0.5) ? 1 : 0; } return [a / va.length, h / va.length]; };
let t = 0, best = 9; const BS = 128, E = Number(epochs);
for (let e = 0; e < E; e++) { for (let i = tr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tr[i], tr[j]] = [tr[j], tr[i]]; } const lr = 0.0015 * (1 - (0.95 * e) / E); let sum = 0;
  for (let k = 0; k + BS <= tr.length; k += BS) { for (const g of G) g.fill(0); for (let i = 0; i < BS; i++) { const r = tr[k + i], y = X[r * F], p = fwd(r); sum += loss(p, y); back((p - y) / BS); } t++; const c1 = 1 - 0.9 ** t, c2 = 1 - 0.999 ** t; for (let q = 0; q < P.length; q++) { const p = P[q], g = G[q], m = M[q], v = V[q], wd = q < 3 ? 2e-3 : 0; for (let i = 0; i < p.length; i++) { m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i]; p[i] -= lr * ((m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8) + wd * p[i]); } } }
  const [l, h] = check(); const mark = l < best; if (mark) { best = l; const r4 = (a) => Array.from(a, (x) => +x.toFixed(5)); writeFileSync(out, JSON.stringify({ sizes: S, w: W.map(r4), b: B.map(r4) })); } console.log(e, 'trained', (sum / tr.length).toFixed(4), 'kept back', l.toFixed(4), 'right', h.toFixed(3), mark ? 'saved' : ''); }
