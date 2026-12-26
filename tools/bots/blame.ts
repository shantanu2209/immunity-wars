/* WHY A GAME WAS LOST. It plays a deal, and at every turn asks how often the game would still be won:
 * before choosing, after what was chosen, after the best other thing to do, and after the cards and
 * dice that came. What choosing cost is a mistake; what the cards and dice cost is luck. Each figure is
 * a count of games played on from there with other cards and dice, by the same quick player, so it says
 * how that player would fare and not how a perfect one would. */
import { newGame, applyAction } from '../../packages/engine/src/index.ts';
import { copy, decide, plans, reseed, rnd, shuffled, type Act, type G, type Level } from './bot.ts';
import { parse } from './play.ts';
const [diff, list, lv, qv, N0, K0] = process.argv.slice(2) as string[]; const L = parse(lv!), Qk: Level = parse(qv!), N = Number(N0), K = Number(K0); Math.random = rnd;
const act = (g: G, a: any): boolean => (applyAction(g, a) as any).ok;
function turn(g: G, l: Level, sd: number): void { for (let k = 0; k < 30 && !g.won; k++) { const p = decide(g, l, sd + k); if (!p.length) break; let bad = false; for (const a of p) { if (!act(g, a)) { bad = true; break; } if (g.won || a.action === 'nkkill') break; } if (bad || !p.some((a) => a.action === 'nkkill')) break; } }
function on(g0: G, sd: number, fromEnd: boolean): boolean { reseed(sd); const g = copy(g0, true); g.deck = shuffled(g.deck); let first = !fromEnd;
  for (let t = 0; t < 60 && !g.won && !g.lost; t++) { if (first || t > 0) { turn(g, Qk, sd + t * 977); if (g.won) break; } first = true; reseed(sd + t * 7919 + 5); act(g, { action: 'endCommand' }); if (g.won || g.lost) break; act(g, { action: 'draw' }); act(g, { action: 'beginCommand' }); } return !!g.won; }
const rate = (g: G, sd: number, fromEnd: boolean, n = N): number => { if (g.won) return 1; if (g.lost) return 0; let w = 0; for (let i = 0; i < n; i++) w += on(g, sd + i * 104729, fromEnd) ? 1 : 0; return w / n; };
for (const d of list!.split(',').map(Number)) { const t0 = performance.now(); const seedAt = (t: number, k: number) => reseed(d * 1_000_003 + t * 101 + k); let n = 0; const rows: any[] = [];
  reseed(d * 7919); const g: G = newGame({ difficulty: diff as never }); const go = (a: any, k: number) => { seedAt(g.turn, k); n++; return act(g, a); };
  go({ action: 'draw' }, 1); go({ action: 'beginCommand' }, 2); let before = rate(g, d * 13 + 1, false);
  while (!g.won && !g.lost && g.turn < 60) { const t = g.turn, start = copy(g, true); const did: Act[] = [];
    for (let k = 0; k < 30 && !g.won; k++) { const p = decide(g, L, d * 31 + t * 1009 + k); if (!p.length) break; let bad = false; for (const a of p) { const m = n; seedAt(t, 10 + m); n++; if (!act(g, a)) { bad = true; break; } did.push(a); if (g.won || a.action === 'nkkill') break; } if (bad || !p.some((a) => a.action === 'nkkill')) break; }
    if (g.won) break; const after = rate(g, d * 17 + t, true);
    let best = after, alt: Act[] = []; for (const p of plans(copy(start), L).filter((x) => !x.dice).slice(0, 40).filter((_, i) => i % Math.max(1, Math.floor(40 / K)) === 0).slice(0, K)) { const x = copy(start, true); if (!p.path.every((a) => act(x, a))) continue; const r = rate(x, d * 19 + t, true); if (r > best) { best = rate(x, d * 23 + t + 555, true); if (best > after) alt = p.path; else best = after; } }
    const label = g.invaders.map((i: any) => i.disease).join('/'); go({ action: 'endCommand' }, 3); const lost = g.lost; if (!g.won && !g.lost) { go({ action: 'draw' }, 1); go({ action: 'beginCommand' }, 2); }
    const next = rate(g, d * 29 + t, false); const came = lost ? 'LOST ' + (lost.organ ?? lost.reason) : (g.drawnList ?? []).map((c: any) => c?.dz ?? c?.disease).join('/');
    rows.push({ t, before: +before.toFixed(2), after: +after.toFixed(2), alt: +best.toFixed(2), next: +next.toFixed(2), came, did: did.map((a) => a.action + (a.family ? ':' + a.family : '')).join(' '), better: alt.map((a) => a.action + (a.family ? ':' + a.family : '')).join(' '), had: label }); before = next; if (lost) break; }
  const mist = rows.reduce((a, r) => a + (r.alt - r.after), 0), luck = rows.reduce((a, r) => a + (r.after - r.next), 0);
  console.log(JSON.stringify({ deal: d, won: !!g.won, why: g.lost?.organ ?? g.lost?.reason ?? 'won', turn: g.turn, start: rows[0]?.before, mistakes: +mist.toFixed(2), luck: +luck.toFixed(2), s: Math.round((performance.now() - t0) / 1000), rows })); }
