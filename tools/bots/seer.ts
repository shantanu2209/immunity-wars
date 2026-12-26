import { solve } from './solve.ts'; import { parse } from './play.ts';
const [diff, list, width, per, secs, lv] = process.argv.slice(2) as string[];
for (const d of list!.split(',').map(Number)) { const t = performance.now(); const r = solve(diff!, d, parse(lv ?? ''), Number(width), Number(per), Number(secs) * 1000); console.log(JSON.stringify({ deal: d, won: r.won, turn: r.turn, best: r.best, checked: r.checked, s: Math.round((performance.now() - t) / 1000) })); }
