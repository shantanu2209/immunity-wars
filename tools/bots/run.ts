import { playDeal, parse } from './play.ts';
const [diff, from, n, secs, lv] = process.argv.slice(2) as string[]; const L = parse(lv ?? ''); const end = Date.now() + Number(secs) * 1000; const step = Number(process.env['STEP'] ?? 1);
for (let i = 0; i < Number(n) && Date.now() < end; i++) { const d = Number(from) + i * step; const r = playDeal(diff!, d, L); console.log(JSON.stringify({ diff, deal: d, won: r.won, turn: r.turn, why: r.why, ms: Math.round(r.ms), used: r.used })); }
