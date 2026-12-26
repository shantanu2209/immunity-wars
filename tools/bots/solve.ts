/* THE BOT THAT SEES WHAT IS COMING. It plays a deal knowing every card and every roll, and keeps the
 * best few hundred positions of each turn. If it wins, that deal could be won; the actions it found are
 * then played again from the start, as a check. If it does not, the deal is LIKELY not winnable: it
 * looked at many ways through and not at all of them. */
import { newGame, applyAction } from '../../packages/engine/src/index.ts';
import { copy, plans, reseed, rnd, score, sig, type Act, type G, type Level } from './bot.ts';
interface S { g: G; n: number; acts: Act[]; v: number }
const seedAt = (deal: number, turn: number, k: number): void => reseed(deal * 1_000_003 + turn * 101 + k);
export function solve(diff: string, deal: number, L: Level, width: number, per: number, ms: number, from?: { g: G; n: number }): { won: boolean; turn: number; acts: Act[]; best: string; checked: boolean } {
  const mr = Math.random; Math.random = rnd; const end = performance.now() + ms;
  const go = (s: S, a: Act, k: number): boolean => { seedAt(deal, s.g.turn, k); s.acts.push(a); s.n++; return (applyAction(s.g, a as never) as any).ok; };
  const dup = (s: S): S => ({ g: copy(s.g, true), n: s.n, acts: s.acts.slice(), v: s.v });
  try {
    reseed(deal * 7919); const s0: S = from ? { g: copy(from.g, true), n: from.n, acts: [], v: 0 } : { g: newGame({ difficulty: diff as never }), n: 0, acts: [], v: 0 }; if (!from) { go(s0, { action: 'draw' }, 1); go(s0, { action: 'beginCommand' }, 2); }
    let edge = [s0]; let last = 1, best = '';
    while (edge.length && performance.now() < end) {
      const next: S[] = []; const seen = new Set<string>();
      for (const s of edge) { if (performance.now() > end) break;
        const ends: S[] = []; let open: S[] = [s];
        for (let r = 0; r < 3 && open.length; r++) { const more: S[] = [];
          for (const o of open) { const ps = plans(copy(o.g), L); let plain = 0, dice = 0;
            for (const p of ps) { if (p.dice ? dice >= 3 : plain >= per) continue; p.dice ? dice++ : plain++;
              const x = dup(o); let ok = true; for (const a of p.path) if (!go(x, a, 10 + x.n)) { ok = false; break; } if (!ok) continue; (p.dice ? more : ends).push(x); } }
          open = more; }
        for (const e of ends) { if (!e.g.won) go(e, { action: 'endCommand' }, 3);
          if (e.g.won) { Math.random = rnd; reseed(deal * 7919); const c: G = from ? copy(from.g, true) : newGame({ difficulty: diff as never }); let i = from ? from.n : 0; for (const a of e.acts) { const k = a.action === 'draw' ? 1 : a.action === 'beginCommand' ? 2 : a.action === 'endCommand' ? 3 : 10 + i; seedAt(deal, c.turn, k); applyAction(c, a as never); i++; }
            return { won: true, turn: e.g.turn, acts: e.acts, best: '', checked: !!c.won }; }
          if (e.g.lost) { best = `${e.g.lost.organ ?? e.g.lost.reason}`; last = Math.max(last, e.g.turn); continue; }
          go(e, { action: 'draw' }, 1); go(e, { action: 'beginCommand' }, 2); const h = sig(e.g); if (seen.has(h)) continue; seen.add(h); e.v = score(e.g, L.w); next.push(e); } }
      next.sort((a, b) => b.v - a.v); edge = next.slice(0, width); if (edge[0]) last = edge[0].g.turn;
    }
    return { won: false, turn: last, acts: [], best: performance.now() > end ? 'time' : best, checked: false };
  } finally { Math.random = mr; }
}
