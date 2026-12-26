/* WHY A LOST GAME WAS LOST. The bot's own game is played again and stopped at the start of each turn.
 * Going back from the end, the bot that sees what is coming looks for a win from there. The last turn it
 * finds one is the turn the game was thrown away. Then the question a player could answer: what the bot
 * did on that turn and what would have won are each played on many times with OTHER cards and rolls. If
 * the winning way is better then too, it was a mistake. If it is not, only the cards told them apart. */
import { newGame, applyAction } from '../../packages/engine/src/index.ts';
import { copy, decide, reseed, rnd, shuffled, type Act, type G, type Level } from './bot.ts';
import { playDeal, parse } from './play.ts'; import { solve } from './solve.ts';
const [diff, list, lv, jv, W0, P0, S0, N0] = process.argv.slice(2) as string[]; const L = parse(lv!), J: Level = parse(jv!), N = Number(N0);
const ok = (g: G, a: any): boolean => (applyAction(g, a) as any).ok; const name = (a: Act): string => [a.action, a.family, a.cell, a.organ].filter(Boolean).join(' ');
function on(g0: G, sd: number): boolean { Math.random = rnd; reseed(sd); const g = copy(g0, true); g.deck = shuffled(g.deck);
  for (let t = 0; t < 60 && !g.won && !g.lost; t++) { if (t) { ok(g, { action: 'draw' }); ok(g, { action: 'beginCommand' }); for (let k = 0; k < 30 && !g.won; k++) { const p = decide(g, J, sd + t * 977 + k); if (!p.length) break; reseed(sd + t * 7919 + 50 + k); let bad = false; for (const a of p) { if (!ok(g, a)) { bad = true; break; } if (g.won || a.action === 'nkkill') break; } if (bad || !p.some((a) => a.action === 'nkkill')) break; } if (g.won) break; } reseed(sd + t * 7919 + 5); ok(g, { action: 'endCommand' }); }
  return !!g.won; }
for (const d of list!.split(',').map(Number)) { const t0 = performance.now(); const r = playDeal(diff!, d, L); if (r.won) { console.log(JSON.stringify({ deal: d, won: true })); continue; }
  Math.random = rnd; reseed(d * 7919); const g: G = newGame({ difficulty: diff as never }); const at: { g: G; n: number; t: number }[] = []; let n = 0; const ends: Record<number, { g: G; acts: Act[] }> = {}; let cur: Act[] = [];
  for (const a of r.acts as any[]) { const k = a.action === 'draw' ? 1 : a.action === 'beginCommand' ? 2 : a.action === 'endCommand' ? 3 : 10 + n + 1; if (k === 3) ends[g.turn] = { g: copy(g, true), acts: cur }; else if (k > 3) cur.push(a); reseed(d * 1_000_003 + g.turn * 101 + (k > 3 ? 10 + n : k)); ok(g, a); n++; if (k === 2) { at.push({ g: copy(g, true), n, t: g.turn }); cur = []; } }
  const same = !!g.lost && g.turn === r.turn; let hit: any = null; const tried: string[] = [];
  for (let i = at.length - 1; i >= 0; i--) { const s = solve(diff!, d, J, Number(W0), Number(P0), Number(S0) * 1000, at[i]!); tried.push(at[i]!.t + (s.won ? 'W' + (s.checked ? '' : '?') : s.best === 'time' ? 't' : 'x')); if (s.won && s.checked) { hit = { i, s }; break; } }
  const out: any = { deal: d, lost: r.why, turn: r.turn, same, tried: tried.join(' ') };
  if (hit) { const a = at[hit.i]!; const way: Act[] = hit.s.acts.slice(0, hit.s.acts.findIndex((x: any) => x.action === 'endCommand')); Math.random = rnd; const w = copy(a.g, true); let m = a.n; for (const x of way) { reseed(d * 1_000_003 + w.turn * 101 + 10 + m++); ok(w, x); }
    let b = 0, c = 0; for (let i = 0; i < N; i++) { b += on(ends[a.t]!.g, d * 7 + i * 104729) ? 1 : 0; c += on(w, d * 7 + i * 104729) ? 1 : 0; }
    Object.assign(out, { thrown: a.t, did: ends[a.t]!.acts.map(name).join('; '), didWins: b, way: way.map(name).join('; '), wayWins: c, of: N, body: a.g.invaders.map((i: any) => i.disease + (i.tagged ? '*' : '') + '@' + (i.organ ?? i.route ?? '') + (i.step ?? '')).join(', ') }); }
  out.s = Math.round((performance.now() - t0) / 1000); console.log(JSON.stringify(out)); }
