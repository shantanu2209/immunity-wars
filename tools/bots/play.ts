/* Plays fixed deals. The same deal number gives every bot the same deck and the same arrivals. */
import { newGame, applyAction } from '../../packages/engine/src/index.ts';
import { features } from './value.ts';
import { decide, score, reseed, rnd, setDeal, BASE, type G, type Level } from './bot.ts';
let watch: ((f: number[]) => void) | null = null;
/** Hands over what a player sees at the end of every turn, for training. */
export const onTurn = (f: ((f: number[]) => void) | null): void => { watch = f; };
export function playDeal(diff: string, deal: number, L: Level, salt = 0): { won: boolean; turn: number; why: string; ms: number; used: Record<string, number>; acts: unknown[]; came: string[][]; hurt: [number, string, string][] } {
  const t0 = performance.now(); const used: Record<string, number> = {}; const acts: unknown[] = []; const came: string[][] = []; const hurt: [number, string, string][] = []; const mr = Math.random; Math.random = rnd;
  const step = (g: G, a: any, k: number) => { reseed(deal * 1_000_003 + g.turn * 101 + k + (k === 1 ? 0 : salt * 15_485_863)); acts.push(a);
    const had = k === 1 ? new Set(g.invaders.map((i: any) => i.id)) : null; const hp = k === 3 ? Object.fromEntries(g.organList.map((o: string) => [o, g.organs[o].hp])) : null; const log0 = k === 3 ? new Set(g.log) : null; const turn = g.turn; const res = applyAction(g, a);
    if (had) came.push(g.invaders.filter((i: any) => !had.has(i.id)).map((i: any) => i.disease));
    if (k === 3 && watch && !g.won && !g.lost) watch(features(g, score(g, L.w)));
    if (hp) for (const l of g.log) { if (log0!.has(l)) continue; const m = /<b>([^<]+)<\/b> (?:infected the <b>|is still feeding in your )([^<\u2014]+)/.exec(typeof l === 'string' ? l : (l.msg ?? l.text ?? l.html ?? '')); if (m) hurt.push([turn, m[2]!.trim(), m[1]!]); }
    return res; };
  try { setDeal(deal); reseed(deal * 7919); const g: G = newGame({ difficulty: diff as never }); let guard = 0;
    while (!g.won && !g.lost && guard++ < 90) { step(g, { action: 'draw' }, 1); step(g, { action: 'beginCommand' }, 2);
      for (let k = 0; k < 30 && !g.won; k++) { const p = decide(g, L, deal * 31 + g.turn * 1009 + k + salt * 32_452_843); if (!p.length) break; let bad = false; for (const a of p) { const r: any = step(g, a, 10 + acts.length); if (!r.ok) { bad = true; break; } used[a.action] = (used[a.action] ?? 0) + 1; if (g.won || a.action === 'nkkill') break; } if (bad || (!p.some((a) => a.action === 'nkkill') && true)) break; }
      if (g.won) break; step(g, { action: 'endCommand' }, 3); }
    return { won: !!g.won, turn: g.turn, why: g.lost ? (g.lost.organ ?? g.lost.reason) : 'won', ms: performance.now() - t0, used, acts, came, hurt };
  } finally { Math.random = mr; } }
export const parse = (s: string): Level => ({ beam: 6, keep: 20, samples: 8, deep: 0, look: 0, slip: 0, ...JSON.parse(s || '{}'), w: { ...BASE, ...(JSON.parse(s || '{}').w ?? {}) } });
