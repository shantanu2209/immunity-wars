/* What goes with losing: node causes.mjs <folder> <job,job>. Reads what arrived on each turn. */
import { readdirSync, readFileSync, statSync } from 'node:fs'; import path from 'node:path';
const [dir, names] = process.argv.slice(2); const want = new Set(names.split(',')); const R = []; const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).forEach((x) => walk(path.join(p, x))) : p.endsWith('.jsonl') && want.has(path.basename(p, '.jsonl')) && R.push(...readFileSync(p, 'utf8').trim().split('\n').map((x) => JSON.parse(x)))); walk(dir);
const cards = JSON.parse(readFileSync(new URL('../../packages/content/src/rules/deck.json', import.meta.url), 'utf8')); const type = {}; const scan = (x) => { if (Array.isArray(x)) x.forEach(scan); else if (x && typeof x === 'object') { if (typeof x.dz === 'string' && typeof x.type === 'string') type[x.dz] = x.type; Object.values(x).forEach(scan); } }; scan(cards);
const pct = (a) => `${((100 * a.filter((r) => r.won).length) / a.length).toFixed(0)}% of ${a.length}`; console.log('all', pct(R));
const table = (title, f, order) => { const m = {}; for (const r of R) { const k = f(r); if (k !== null) (m[k] ??= []).push(r); } console.log('\n' + title); for (const k of Object.keys(m).sort(order ?? ((a, b) => Number(a) - Number(b)))) console.log(' ', k, pct(m[k])); };
const upTo = (r, t, ok = () => true) => r.came.slice(0, t).flat().filter(ok).length;
const T = 10, long = R.filter((r) => r.turn >= T);
table('infections in turns 1 to 5', (r) => (r.turn >= 5 ? upTo(r, 5) : null));
table('infections in turns 1 to 10 (games that got there)', (r) => (r.turn >= 10 ? upTo(r, 10) : null));
table('most in any 3 turns running, turns 1 to 12', (r) => { let m = 0; for (let i = 0; i < 10; i++) m = Math.max(m, r.came.slice(i, i + 3).flat().length); return m; });
table('bacteria in turns 1 to 6', (r) => (r.turn >= 6 ? upTo(r, 6, (d) => type[d] === 'bacteria') : null));
table('turn lost', (r) => (r.won ? null : r.turn)); void long;
const seen = {}; for (const r of R) for (const d of new Set(r.came.slice(0, 8).flat())) (seen[d] ??= []).push(r); const all = R.filter((r) => r.won).length / R.length;
const rows = Object.entries(seen).filter(([, a]) => a.length >= 40).map(([d, a]) => [d, type[d], a.length, a.filter((r) => r.won).length / a.length - all]).sort((a, b) => a[3] - b[3]); const show = (x) => `${x[0]} (${x[1]}) ${(100 * x[3]).toFixed(0)} points, ${x[2]} games`; console.log('\nworst when it comes by turn 8:\n  ' + rows.slice(0, 14).map(show).join('\n  ') + '\nbest:\n  ' + rows.slice(-5).map(show).join('\n  '));
const kinds = {}; for (const r of R) for (const d of new Set(r.came.slice(0, 8).flat().map((x) => type[x]))) (kinds[d] ??= []).push(r); console.log('\nkind seen by turn 8:', Object.entries(kinds).map(([k, a]) => `${k} ${pct(a)}`).join('; '));
const kill = {}; for (const r of R) if (!r.won) { const last = r.hurt.filter((h) => h[0] === r.turn); const by = {}; for (const h of last) by[type[h[2]] ?? h[2]] = (by[type[h[2]] ?? h[2]] ?? 0) + 1; const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; const k = top ? top[0] : 'not in the log'; kill[k] = (kill[k] ?? 0) + 1; } console.log('\nwhat gave the last blow:', JSON.stringify(kill)); const org = {}; for (const r of R) if (!r.won) org[r.why] = (org[r.why] ?? 0) + 1; console.log('organ lost:', JSON.stringify(org));
