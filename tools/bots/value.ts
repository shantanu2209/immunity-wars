/* WHAT A POSITION IS WORTH, learnt. The features are what a player can see as a turn's spread ends:
 * nothing of the deck's order, the turn Pathogen X comes, or a crisis not yet warned of. A small net,
 * trained on finished games (train.mjs), says how likely the game is to be won from there. */
import * as Q from '../../packages/engine/src/queries.ts';
import { branchLen, famOf } from '../../packages/engine/src/primitives.ts';
type G = any;
const TYPES = ['bacteria', 'virus', 'hidden', 'worm', 'toxin', 'venom', 'malaria', 'parasite', 'fungus'];
const FAMS = ['ENV', 'NAK', 'EXB', 'ICB', 'TOX', 'EUK', 'X'];
const ORG = ['lungs', 'heart', 'liver', 'spleen', 'brain', 'marrow', 'kidneys'];
const fromHub = (p: any): number => (p.zone === 'hub' ? 0 : p.zone === 'branch' ? branchLen(p.organ) + 1 - (p.step ?? 0) : (p.step ?? 0));
const dist = (a: any, b: any): number => a.zone === b.zone && (a.zone === 'hub' || (a.zone === 'route' ? a.lane === b.lane : a.organ === b.organ)) ? Math.abs((a.step ?? 0) - (b.step ?? 0)) : fromHub(a) + fromHub(b);
export function features(g: G, hand: number): number[] {
  const f: number[] = []; const left = Math.max(0, g.maxTurn - g.turn);
  f.push(hand / 300, left / 30, left === 0 ? 1 : 0, Math.min(1, left / 5), g.invaders.length / 20, Math.min(3, g.invaders.length / 5));
  // each organ: health, last point, what is on its branch by distance
  for (const o of ORG) { const r = g.organs[o]; const on = [0, 0, 0, 0], t = [0, 0]; let d1 = 0;
    if (r) { for (const iv of g.invaders) if (iv.zone === 'branch' && iv.organ === o) { const d = iv.lodged ? 0 : Math.min(3, iv.step); on[d]!++; t[iv.tagged ? 1 : 0]!++; if (d <= 1) d1++; }
      f.push(r.hp / 3, r.hp <= 1 ? 1 : 0, r.hp < r.max && !r.compensated ? 1 : 0, r.hp <= 1 ? d1 : 0, r.hp <= 2 ? d1 / 2 : 0, on[0]!, on[1]! / 2, on[2]! / 2, on[3]! / 2, t[1]! / 2);
      const res = g.residents[o]; f.push(res ? res.step / 3 : 0); } else for (let i = 0; i < 11; i++) f.push(0); }
  // each kind: how many, by how far they are from an organ
  const by: Record<string, number[]> = {}; for (const t of TYPES) by[t] = new Array(9).fill(0); const tag = new Array(9).fill(0), need: Record<string, number> = {}, fam: Record<string, number> = {}; let inMac = 0, lodged = 0, clock = 0, known = 0, novel = 0; const spots: Record<string, number> = {};
  for (const iv of g.invaders) { const d = Math.max(0, Math.min(8, iv.lodged ? 0 : Q.distToOrgan(g, iv))); if (iv.type === 'bacteria' && iv.tagged) tag[d]++; else if (by[iv.type]) by[iv.type]![d]! += iv.tagged ? 0.5 : 1; if (iv.inMac) inMac++; if (iv.lodged) { lodged++; clock += 3 - (iv.wormClock ?? 3); } if (g.memory[iv.disease]) known++; if (iv.novel) novel++;
    const k = famOf(iv); fam[k] = (fam[k] ?? 0) + 1; if (iv.type !== 'fungus' && iv.type !== 'venom' && iv.type !== 'hidden' && !iv.tagged) need[k] = (need[k] ?? 0) + 1; const s = iv.zone + (iv.lane ?? '') + (iv.organ ?? '') + iv.step; if (iv.type === 'bacteria' && !iv.tagged) spots[s] = (spots[s] ?? 0) + 1; }
  for (const d of by['bacteria']!) f.push(d / 3); for (const d of tag) f.push(d / 3); for (const d of by['hidden']!) f.push(d / 2); for (const d of by['virus']!) f.push(d / 2);
  for (const t of ['worm', 'toxin', 'venom', 'malaria', 'parasite', 'fungus']) { const b = by[t]!; f.push(b[0]! + b[1]! + b[2]!, b[3]! + b[4]!, b[5]! + b[6]! + b[7]! + b[8]!); }
  const loose = by['bacteria']!.reduce((a, b) => a + b, 0); f.push(loose / 5, Math.min(1, loose), Object.keys(spots).length / 4, inMac, lodged, clock / 3, known / 5, novel);
  for (const k of FAMS) { const have = g.ab[k] ?? 0, n = need[k] ?? 0; f.push(have / 3, n / 3, Math.min(have, n) / 2, Math.max(0, n - have) / 3); }
  // your cells: ready or not, and how far from the work each does
  const cell = (c: string) => g.cells[c]; const up = (c: string) => (cell(c) && cell(c).alive !== false ? 1 : 0);
  const near = (c: string, want: (i: any) => boolean): number => { const x = cell(c); if (!x || x.alive === false) return 1; let m = 8, any = false; for (const i of g.invaders) if (want(i)) { any = true; m = Math.min(m, dist(x, i)); } return any ? m / 8 : 0; };
  f.push(up('neutrophil'), up('eosinophil'), up('nk'), (up('neutrophil') ? 0 : Math.max(0, (cell('neutrophil')?.regenAt ?? g.turn) - g.turn) / 4), (up('eosinophil') ? 0 : Math.max(0, (cell('eosinophil')?.regenAt ?? g.turn) - g.turn) / 4));
  f.push(near('macrophage', (i) => i.type === 'bacteria' && i.tagged), near('macrophage', (i) => i.type === 'bacteria'), near('tcell', (i) => i.type === 'hidden' || i.inMac), near('nk', (i) => i.type === 'hidden' || i.inMac), near('eosinophil', (i) => i.type === 'worm' || i.type === 'parasite'), near('neutrophil', (i) => i.type === 'fungus'), near('neutrophil', (i) => i.type === 'bacteria'), cell('helper') && Q.samePlace(cell('helper'), cell('bcell')) ? 1 : 0);
  const mem = Object.keys(g.memory).length; let vac = 0; for (const k in g.vaccine) if (!g.memory[k]) vac = Math.max(vac, g.vaccine[k]);
  f.push(mem / 5, (mem * left) / 100, vac / 5, Object.keys(g.seen).length / 30, Math.min(12, g.presentations ?? 0) / 12, (g.presentations ?? 0) >= 5 ? 1 : 0, (g.presentations ?? 0) >= 12 ? 1 : 0, (g.antivenom ?? 0) / 2, (g.avOrder ?? 0) / 4, g.cloneFound ? 1 : 0, g.novelSeen ? 1 : 0, (g.clone ?? 0) / 3, g.events?.[g.turn + 1] ? 1 : 0, g.banner ? 1 : 0, g.warning ? 1 : 0);
  for (let i = 0; i < f.length; i++) if (!Number.isFinite(f[i]!)) f[i] = 0; return f; }

export interface Net { sizes: number[]; w: number[][]; b: number[][] }
let net: { sizes: number[]; w: Float64Array[]; b: Float64Array[] } | null = null;
export const setNet = (n: Net | null): void => { net = n ? { sizes: n.sizes, w: n.w.map((x) => Float64Array.from(x)), b: n.b.map((x) => Float64Array.from(x)) } : null; };
export const hasNet = (): boolean => net !== null;
/** The chance of winning, as log odds. */
export function value(x: number[]): number { const n = net!; let a: ArrayLike<number> = x;
  for (let l = 0; l < n.w.length; l++) { const I = n.sizes[l]!, O = n.sizes[l + 1]!, w = n.w[l]!, b = n.b[l]!, out = new Float64Array(O); for (let i = 0; i < I; i++) { const v = a[i]!; if (v === 0) continue; for (let o = 0; o < O; o++) out[o]! += v * w[i * O + o]!; } for (let o = 0; o < O; o++) { out[o]! += b[o]!; if (l < n.w.length - 1 && out[o]! < 0) out[o] = 0; } a = out; }
  return a[0]!; }
