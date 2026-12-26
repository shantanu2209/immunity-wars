/* The thinking player. It knows the rules only through the engine: it asks for a list of things it
 * could try, tries each on a copy, and keeps what the engine accepts. */
import { applyAction } from '../../packages/engine/src/index.ts';
import * as Q from '../../packages/engine/src/queries.ts';
import { apNow } from '../../packages/engine/src/ap.ts';
import { features, hasNet, value as worth } from './value.ts';
import { branchLen, famOf } from '../../packages/engine/src/primitives.ts';

export type G = any;
export interface Act { action: string; [k: string]: unknown }
export interface Level { beam: number; keep: number; samples: number; deep: number; look: number; slip: number; idle?: number; peek?: number; peekDice?: number; w: Record<string, number> }

/** What a forecast would show: the real cards and rolls of the coming turns, by the deal's own seeds.
 * Only a level with `peek` or `peekDice` reads it; an ordinary bot never does. */
let deal = 0;
export const setDeal = (n: number): void => { deal = n; };
const realSeed = (turn: number, k: number): void => reseed(deal * 1_000_003 + turn * 101 + k);

let seed = 1;
export const reseed = (n: number): void => { seed = (n >>> 0) || 1; };
export const rnd = (): number => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const deep = (x: any): any => { if (x === null || typeof x !== 'object') return x; if (Array.isArray(x)) { const o = new Array(x.length); for (let i = 0; i < x.length; i++) o[i] = deep(x[i]); return o; } const o: any = {}; for (const k in x) o[k] = deep(x[k]); return o; };
const flat2 = (x: any): any => { const o: any = {}; for (const k in x) { const v = x[k]; o[k] = v !== null && typeof v === 'object' ? { ...v } : v; } return o; };
/** A copy the thinking player may change. What a player's own turn never changes is shared; a spread
 * needs `whole`, which copies everything. The bots' check holds this copy to a full one. */
export function copy(g: G, whole = false): G {
  if (whole) { const o = deep({ ...g, log: [], undo: [] }); return o; }
  const o = { ...g }; o.log = []; o.undo = []; o.invaders = g.invaders.map((i: any) => ({ ...i })); o.cells = flat2(g.cells); o.organs = flat2(g.organs); o.residents = flat2(g.residents);
  o.ab = { ...g.ab }; o.made = { ...g.made }; o.memory = { ...g.memory }; o.vaccine = { ...g.vaccine }; o.seen = { ...g.seen }; o.fx = { ...g.fx }; o.suppress = { ...g.suppress }; o.rare = { ...g.rare, seen: { ...g.rare?.seen } }; o.discard = g.discard.slice(); o.deck = g.deck.slice(); o.stats = { ...g.stats, arrivals: { ...g.stats.arrivals }, failures: g.stats.failures.slice() };
  if (g.lymphNodes) o.lymphNodes = flat2(g.lymphNodes); return o; }

/** Steps between two places. The engine's own `placeDist` reads a branch's step as its distance from
 * the blood, where step 0 is the organ, the far end: right on one branch, wrong between two places. */
const fromHub = (p: any): number => (p.zone === 'hub' ? 0 : p.zone === 'branch' ? branchLen(p.organ) + 1 - (p.step ?? 0) : (p.step ?? 0));
const dist = (a: any, b: any): number => a.zone === b.zone && (a.zone === 'hub' || (a.zone === 'route' ? a.lane === b.lane : a.organ === b.organ)) ? Math.abs((a.step ?? 0) - (b.step ?? 0)) : fromHub(a) + fromHub(b);
const place = (iv: any): string => iv.zone + (iv.lane ?? '') + (iv.organ ?? '') + iv.step;
const kindKey = (iv: any): string => [iv.disease, iv.zone, iv.zone === 'route' ? iv.lane : '', iv.organ, iv.step, iv.tagged, iv.hp, iv.inMac, iv.stage, iv.lodged].join();

export function options(g: G): Act[] {
  const out: Act[] = []; const ap = apNow(g); const add = (a: Act) => out.push(a);
  const uniq = (xs: any[]) => { const s = new Set<string>(); return (xs ?? []).filter((x) => { const k = kindKey(x); if (s.has(k)) return false; s.add(k); return true; }); };
  for (const i of uniq(Q.macrophageEatable(g))) add({ action: 'engulf', cell: 'macrophage', invaderId: i.id });
  for (const o of g.organList) for (const i of uniq(Q.residentEatable(g, o as never))) add({ action: 'resengulf', organ: o, invaderId: i.id });
  for (const i of uniq(g.invaders.filter((x: any) => x.remembered || g.memory[x.disease]))) add({ action: 'memoryKill', invaderId: i.id });
  if (g.lymphNodes) for (const l in g.lymphNodes) for (const i of uniq(g.invaders.filter((x: any) => x.node))) add({ action: 'nodeengulf', lane: l, invaderId: i.id });
  if (ap <= 0) return out;
  for (const o of g.organList) { const s = g.residents[o]?.step ?? 0; if (g.invaders.some((i: any) => i.organ === o) || s > 0) { add({ action: 'resmove', organ: o, step: s + 1 }); if (s > 0) add({ action: 'resmove', organ: o, step: s - 1 }); if (s > 1) add({ action: 'resrecall', organ: o }); } }
  for (const i of uniq(Q.nkTargets(g))) add({ action: 'nkkill', cell: 'nk', invaderId: i.id });
  for (const i of uniq(Q.snipeTargets(g))) add({ action: 'snipe', cell: 'tcell', invaderId: i.id });
  for (const c of ['macrophage', 'eosinophil']) for (const i of uniq(Q.wormStrikeable(g, c as never))) { add({ action: 'strike', cell: c, invaderId: i.id }); if (c === 'eosinophil') add({ action: 'degranulate', cell: c, invaderId: i.id }); }
  if (g.cells.neutrophil?.alive && Q.netTargets(g).length) add({ action: 'net', cell: 'neutrophil' });
  for (const iv of uniq(g.invaders)) {
    if (iv.type === 'venom') { add({ action: 'antivenom', invaderId: iv.id }); continue; }
    if ((g.ab[famOf(iv)] ?? 0) <= 0) continue;
    if (['bacteria', 'worm', 'parasite'].includes(iv.type)) { if (!iv.tagged) add({ action: 'tag', invaderId: iv.id }); }
    else if (iv.type !== 'hidden' && iv.type !== 'fungus') add({ action: 'neutralise', invaderId: iv.id });
  }
  for (const c of ['macrophage', 'neutrophil', 'tcell', 'helper', 'nk', 'eosinophil']) { for (const d of Q.moveDestinations(g, c as never) as any[]) add(d.lymph ? { action: 'hop', cell: c, lane: d.lane } : { action: 'move', cell: c, ...d }); if (g.cells[c]?.zone !== 'hub') add({ action: 'recall', cell: c }); }
  for (const f of ['ENV', 'NAK', 'EXB', 'ICB', 'TOX', 'EUK', 'X']) add({ action: 'produce', cell: 'bcell', family: f });
  if (g.novelSeen && !g.cloneFound) add({ action: 'clonalSelection' });
  if (g.antivenom < 2) { add({ action: 'orderAntivenom', ap: 1 }); if (ap > 1) add({ action: 'orderAntivenom', ap }); }
  if (g.difficulty !== 'training') { let best = '', most = -1; for (const d in g.seen) { if (g.memory[d] || d === 'Pathogen X') continue; const v = (g.vaccine[d] ?? 0) + 0.1 * g.discard.filter((c: any) => c.dz === d).length; if (v > most) { most = v; best = d; } } if (best) add({ action: 'vaccinate', disease: best, ap }); }
  return out;
}

export const BASE: Record<string, number> = { doom: 0, rush: 0, bacteria: 11, virus: 9, hidden: 13, worm: 14, toxin: 12, venom: 16, malaria: 13, parasite: 12, fungus: 11, near: 5, tagged: 0.45, organ: 45, last: 40, reach: 2.2, ab: 4, stock: 1.2, lack: 1.5, mem: 9, vac: 0.9, present: 4, helper: 2, ap: 1.1, crowd: 3, spent: 5, resident: 1.5, clone: 10, lodged: 30, eo: 1.6, nkr: 0.4, tcr: 0.8, neu: 1, macT: 1, macU: 0.4, vd: 0.5, thin: 0, turnin: 6, dose: 14, order: 2.4, venom2: 30 };

export function score(g: G, W: Record<string, number>): number {
  if (g.lost) return -4000 + 20 * g.turn; if (g.won) return 4000;
  let s = 0; const left = g.maxTurn - g.turn;
  for (const o of g.organList) { const r = g.organs[o]; s -= W.organ! * (r.max - r.hp) + (r.hp <= 1 ? W.last! : 0); }
  const need: Record<string, number> = {}; const crowd: Record<string, [number, any]> = {};
  for (const iv of g.invaders) {
    const d = iv.lodged ? 0 : Q.distToOrgan(g, iv); let v = (W[iv.type] ?? 11) * (1 + W.near! / (d + 1));
    if (iv.lodged) v += W.lodged! + W.turnin! * (3 - (iv.wormClock ?? 3)); if (iv.lodged && g.organs[iv.organ]) { const last = (iv.wormClock ?? 3) + 3 * (g.organs[iv.organ].hp - 1); v += W.doom! * 6 * (0.4 + (0.6 * iv.hp) / (iv.maxhp ?? 1)) / (last + 1); let far = 9; for (const c of ['eosinophil', 'macrophage']) { const x = g.cells[c]; if (x && x.alive !== false) far = Math.min(far, dist(x, iv) + (c === 'macrophage' ? 1 : 0)); } s -= (W.rush! * far) / (last + 1); }
    if (iv.tagged) v *= iv.type === 'worm' || iv.type === 'parasite' ? 0.5 + 0.5 * W.tagged! : W.tagged!; if (iv.maxhp) v *= 0.5 + (0.5 * iv.hp) / iv.maxhp;
    if (iv.remembered || g.memory[iv.disease]) v *= 0.6;
    if (iv.organ && g.organs[iv.organ]) v *= 1 + 0.5 / Math.max(1, g.organs[iv.organ].hp);
    s -= v; const near = (c: string, k: number) => { const x = g.cells[c]; if (x && x.alive !== false) s -= (W.reach! * k * Math.min(8, dist(x, iv)) * 3) / (d + 2); };
    if (iv.type === 'hidden' || iv.inMac || (iv.type === 'malaria' && iv.stage === 'liver')) { near('tcell', W.tcr!); near('nk', W.nkr!); }
    else { const f = famOf(iv); if (iv.type !== 'fungus' && iv.type !== 'venom' && !iv.tagged) need[f] = (need[f] ?? 0) + 1;
      if (iv.type === 'bacteria') near('macrophage', iv.tagged ? W.macT! : W.macU!); if (iv.type === 'worm' || iv.type === 'parasite') near('eosinophil', W.eo!); if (iv.type === 'virus') near('macrophage', 0.3); if (iv.type === 'fungus') near('neutrophil', W.neu!);
      if (iv.zone !== 'hub' && (iv.type === 'bacteria' || iv.type === 'fungus' || iv.type === 'virus')) { const c = (crowd[place(iv)] ??= [0, iv]); c[0]++; } }
    const r = g.residents[iv.organ]; if (iv.zone === 'branch' && r && !r.ate && r.step === iv.step - 1) s += W.resident!;
  }
  const n = g.cells.neutrophil; if (n?.alive) { let b = 0; for (const k in crowd) { const [c, iv] = crowd[k]!; if (c > 1) b = Math.max(b, c * W.crowd! - 1.5 * Math.min(8, dist(n, iv))); } s += b; } else s -= W.spent!;
  if (g.cells.eosinophil?.alive === false) s -= W.spent!;
  for (const f in g.ab) { const have = g.ab[f] ?? 0, nd = need[f] ?? 0; s += W.ab! * Math.min(have, nd) + W.stock! * Math.min(have, 3) - W.lack! * Math.max(0, nd - have); }
  const late = Math.max(0, Math.min(1, left / 10)); s += W.mem! * late * Object.keys(g.memory).length; for (const k in g.vaccine) if (!g.memory[k]) s += W.vac! * late * g.vaccine[k];
  s += W.present! * Math.min(7, g.presentations ?? 0) * Math.min(1, 0.2 + late);
  // antivenom: the one answer to venom, and Hard starts with none
  { const loose = g.invaders.filter((i: any) => i.type === 'venom').length, have = g.antivenom ?? 0; s += W.dose! * Math.min(have, Math.max(1, loose)) * (0.3 + 0.7 * late) + W.order! * (g.avOrder ?? 0) - W.venom2! * Math.max(0, loose - have) * 0.5; }
  if (g.cloneFound) s += W.clone!; if (g.cells.helper && Q.samePlace(g.cells.helper, g.cells.bcell)) s += W.helper!;
  return s + W.ap! * apNow(g);
}
export const sig = (g: G): string => { let s = '' + g.ap + g.presentations + (g.avOrder ?? '') + g.antivenom; for (const i of g.invaders) s += i.id + i.tagged + i.hp; for (const c in g.cells) { const x = g.cells[c]; s += place(x) + (x.alive ?? ''); } for (const o in g.residents) s += g.residents[o].step + '' + g.residents[o].ate; for (const f in g.ab) s += g.ab[f]; for (const k in g.vaccine) s += g.vaccine[k]; return s; };

export interface Node { g: G; v: number; path: Act[]; dice: boolean }
export function plans(g0: G, L: Level): Node[] {
  const start: Node = { g: g0, v: score(g0, L.w), path: [], dice: false }; let edge = [start]; const all = [start]; const seen = new Set<string>([sig(g0)]);
  for (let k = 0; k < 14 && edge.length; k++) { const next: Node[] = [];
    for (const n of edge) { if (n.g.won || n.dice) continue; for (const a of options(n.g)) {
      const x = copy(n.g); if (a.action === 'nkkill') { const m = Math.random; Math.random = () => 0.6; const r = applyAction(x, a as never); Math.random = m; if (!r.ok) continue; const y = copy(n.g); Math.random = () => 0.1; applyAction(y, a as never); Math.random = m; const v = (2 * score(x, L.w) + score(y, L.w)) / 3; next.push({ g: x, v, path: [...n.path, a], dice: true }); continue; }
      if (!applyAction(x, a as never).ok) continue; const h = sig(x); if (seen.has(h)) continue; seen.add(h); next.push({ g: x, v: score(x, L.w), path: [...n.path, a], dice: false }); } }
    next.sort((p, q) => q.v - p.v); all.push(...next.slice(0, L.keep * 2)); edge = next.filter((n) => !n.dice).slice(0, L.beam); }
  return all.sort((p, q) => q.v - p.v);
}
export const shuffled = (a: any[]): any[] => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function quick(g: G, L: Level): void { for (let k = 0; k < 14; k++) { let best: G = null, bv = score(g, L.w) + 0.01; for (const a of options(g)) { if (a.action === 'recall' || a.action === 'vaccinate') continue; const x = copy(g); if (!applyAction(x, a as never).ok) continue; const v = score(x, L.w); if (v > bv) { bv = v; best = x; } } if (!best) return; g = Object.assign(g, best); if (g.won) return; } }
/** What nobody at the table knows is taken out of the copy: the deck's order, the turn Pathogen X comes,
 * and any crisis later than the one the game has warned of. */
function forget(c: G): void {
  const range = Math.max(1, Math.floor(c.maxTurn * 0.5));
  if (c.novelTurn > c.turn && !c.novelSeen) { const from = Math.max(2, c.turn + 1), to = 1 + range; c.novelTurn = from + Math.floor(rnd() * Math.max(1, to - from + 1)); }
  c.events = Object.fromEntries(Object.entries(c.events ?? {}).filter(([t]) => Number(t) <= c.turn + 1)); }
/** What the end of a turn is worth: a won game 1, a lost one 0 and a little for lasting, else the net's
 * chance; without a net, the hand-made score. */
export function judge(g: G, W: Record<string, number>): number { if (!hasNet()) return score(g, W); if (g.won) return 1; if (g.lost) return -0.05 + 0.001 * g.turn; const v = worth(features(g, score(g, W))); return 1 / (1 + Math.exp(-v)) + 1e-5 * v; }
function future(g: G, L: Level, sd: number, look: number): number { const peek = L.peek ?? 0, pd = L.peekDice ?? 0; reseed(sd); const c = copy(g, true); const t0 = c.turn;
  if (!peek) { c.deck = shuffled(c.deck); forget(c); } const mix = (k: number) => sd + 31 * c.turn + k;
  const end = () => { const now = c.turn; if (now - t0 < pd) { const keep = seed; realSeed(now, 3); applyAction(c, { action: 'endCommand' } as never); if (seed !== keep) reseed(mix(3)); } else applyAction(c, { action: 'endCommand' } as never); };
  const draw = (t: number) => { if (t < peek) { realSeed(c.turn, 1); applyAction(c, { action: 'draw' } as never); reseed(mix(1)); if (t + 1 >= peek) { c.deck = shuffled(c.deck); forget(c); } } else applyAction(c, { action: 'draw' } as never); };
  end();
  for (let t = 0; t < look && !c.won && !c.lost; t++) { draw(t); applyAction(c, { action: 'beginCommand' } as never); quick(c, L); if (!c.won) end(); }
  // A forecast is seen before the turn ends: what it shows coming is on the board the plan is judged by.
  if (peek > look && !c.won && !c.lost) draw(look);
  return judge(c, L.w); }

/** The actions to take now, up to the first that rolls a die. Empty: end the turn. */
export function decide(g: G, L: Level, sd: number): Act[] {
  const pages = Math.random; Math.random = rnd; reseed(sd);
  try {
    if (L.idle && rnd() < L.idle) return [];
    if (L.slip && rnd() < L.slip) { const o = plans(copy(g), { ...L, beam: 1, keep: 3 }).filter((p) => p.path.length); const p = o[Math.floor(rnd() * Math.min(o.length, 6))]; return p ? p.path : []; }
    let c = plans(copy(g), L); const w = c.find((p) => p.g.won); if (w) return w.path;
    if (!L.samples) return c[0]!.path;
    const value = (p: Node, m: number, look: number, from = 0) => { let t = 0; for (let i = 0; i < m; i++) { if (p.dice) { reseed(sd + 7 * i + from); const y = copy(g); const pr = Math.random; for (const a of p.path) { if (a.action === 'nkkill') Math.random = () => ((i % 3) ? 0.6 : 0.1); applyAction(y, a as never); Math.random = pr; } t += future(y, L, sd + 101 * i + from, look); } else t += future(p.g, L, sd + 101 * i + from, look); } return t / m; };
    c = c.slice(0, L.keep).map((p) => ({ ...p, v: value(p, L.samples, 0) })).sort((p, q) => q.v - p.v);
    if (L.deep) c = c.slice(0, L.deep).map((p) => ({ ...p, v: value(p, L.samples, L.look, 5000) })).sort((p, q) => q.v - p.v);
    return c[0]!.path;
  } finally { Math.random = pages; }
}
