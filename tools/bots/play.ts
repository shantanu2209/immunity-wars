/* Plays fixed deals. The same deal number gives every bot the same deck and the same arrivals. */
import { newGame, applyAction } from '../../packages/engine/src/index.ts';
import { decide, reseed, rnd, BASE, type G, type Level } from './bot.ts';
export function playDeal(diff: string, deal: number, L: Level): { won: boolean; turn: number; why: string; ms: number; used: Record<string, number>; acts: unknown[] } {
  const t0 = performance.now(); const used: Record<string, number> = {}; const acts: unknown[] = []; const mr = Math.random; Math.random = rnd;
  const step = (g: G, a: any, k: number) => { reseed(deal * 1_000_003 + g.turn * 101 + k); acts.push(a); return applyAction(g, a); };
  try { reseed(deal * 7919); const g: G = newGame({ difficulty: diff as never }); let guard = 0;
    while (!g.won && !g.lost && guard++ < 90) { step(g, { action: 'draw' }, 1); step(g, { action: 'beginCommand' }, 2);
      for (let k = 0; k < 30 && !g.won; k++) { const p = decide(g, L, deal * 31 + g.turn * 1009 + k); if (!p.length) break; let bad = false; for (const a of p) { const r: any = step(g, a, 10 + acts.length); if (!r.ok) { bad = true; break; } used[a.action] = (used[a.action] ?? 0) + 1; if (g.won || a.action === 'nkkill') break; } if (bad || (!p.some((a) => a.action === 'nkkill') && true)) break; }
      if (g.won) break; step(g, { action: 'endCommand' }, 3); }
    return { won: !!g.won, turn: g.turn, why: g.lost ? (g.lost.organ ?? g.lost.reason) : 'won', ms: performance.now() - t0, used, acts };
  } finally { Math.random = mr; } }
export const parse = (s: string): Level => ({ beam: 6, keep: 20, samples: 8, deep: 0, look: 0, slip: 0, ...JSON.parse(s || '{}'), w: { ...BASE, ...(JSON.parse(s || '{}').w ?? {}) } });
