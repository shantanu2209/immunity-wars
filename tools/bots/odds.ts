/* HOW A LOST GAME'S CHANCES WENT, TURN BY TURN. The bot's own game is played again. After what it did
 * on each turn, the game is played on many times from there with OTHER cards and rolls, by the same
 * strong player each time, and the wins counted. A fall between two turns is what arrived, what the
 * dice did and what was chosen, together: this says WHEN a game went wrong and what came then, and not
 * by itself whose fault it was. Each count is a sample: 24 games tell 30% from 60%, not from 40%. */
import { newGame, applyAction } from '../../packages/engine/src/index.ts';
import { copy, decide, reseed, rnd, shuffled, type G, type Level } from './bot.ts';
import { playDeal, parse } from './play.ts';
const [diff, list, lv, jv, N0] = process.argv.slice(2) as string[];
const L = parse(lv!), J: Level = parse(jv!), N = Number(N0);
const ok = (g: G, a: any): boolean => (applyAction(g, a) as any).ok;
function on(g0: G, sd: number): boolean {
  Math.random = rnd;
  reseed(sd);
  const g = copy(g0, true);
  g.deck = shuffled(g.deck);
  for (let t = 0; t < 60 && !g.won && !g.lost; t++) {
    if (t) {
      ok(g, { action: 'draw' });
      ok(g, { action: 'beginCommand' });
      for (let k = 0; k < 30 && !g.won; k++) {
        const p = decide(g, J, sd + t * 977 + k);
        if (!p.length) break;
        reseed(sd + t * 7919 + 50 + k);
        let bad = false;
        for (const a of p) {
          if (!ok(g, a)) { bad = true; break; }
          if (g.won || a.action === 'nkkill') break;
        }
        if (bad || !p.some((a) => a.action === 'nkkill')) break;
      }
      if (g.won) break;
    }
    reseed(sd + t * 7919 + 5);
    ok(g, { action: 'endCommand' });
  }
  return !!g.won;
}
for (const d of list!.split(',').map(Number)) {
  const r = playDeal(diff!, d, L);
  Math.random = rnd;
  reseed(d * 7919);
  const g: G = newGame({ difficulty: diff as never });
  let n = 0;
  let came = '';
  for (const a of r.acts as any[]) {
    const k = a.action === 'draw' ? 1 : a.action === 'beginCommand' ? 2 : a.action === 'endCommand' ? 3 : 10;
    if (k === 3) {
      const now = copy(g, true);
      let w = 0;
      for (let i = 0; i < N; i++) w += on(now, d * 7 + g.turn * 31 + i * 104729) ? 1 : 0;
      Math.random = rnd;
      const hp = Object.entries(g.organs as Record<string, any>).filter(([, o]) => o.hp < o.max).map(([o, v]) => o + v.hp).join(' ');
      console.log(JSON.stringify({ deal: d, t: g.turn, wins: w, of: N, came, body: g.invaders.length, hurt: hp }));
    }
    const had = new Set(g.invaders.map((i: any) => i.id));
    reseed(d * 1_000_003 + g.turn * 101 + (k === 10 ? 10 + n : k));
    ok(g, a);
    n++;
    if (k === 1) came = g.invaders.filter((i: any) => !had.has(i.id)).map((i: any) => i.disease).join(', ') + (g.event?.name ? ' + ' + g.event.name : '');
  }
  console.log(JSON.stringify({ deal: d, end: r.why, turn: g.turn, same: !!g.lost && g.turn === r.turn }));
}
