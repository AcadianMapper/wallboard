// Every club against every other, home and road, many times over, in clear weather. Adds up the plays and compares the averages with the real 1950 NFL (Pro Football Reference, StatMuse).
import { simulate } from './engine.mjs'; import { team } from './teams.mjs'; import '../js/box.js';
const N = +process.argv[2] || 1500, ids = ['BUF', 'LOU', 'PRO', 'TOL', 'HOU', 'KC', 'MIN', 'STL'], T = Object.fromEntries(ids.map(i => [i, team(i, 1950)])), pairs = ids.flatMap(h => ids.filter(a => a !== h).map(a => [h, a])), W = Object.fromEntries(ids.map(i => [i, { g: 0, w: 0, t: 0, pf: 0, pa: 0, pass: 0, run: 0 }])), sum = {}; const R2 = i => Math.floor(i / 56) % 2; let bad = 0, wins = 0, ties = 0, sh = [];
for (let i = 0; i < N; i++) {
  const [h, a] = pairs[i % pairs.length], g = { away: a, home: h, ...simulate({ home: T[h], away: T[a], seed: 777000 + i, firstReceiver: R2(i) ? a : h }) };
  const pr = Box.check(g); if (pr.length) { if (bad++ < 4) console.log(777000 + i, pr.slice(0, 3)); }
  const b = Box.tally(g); for (const t of Object.values(b.T)) for (const k in t) if (typeof t[k] === 'number') sum[k] = (sum[k] || 0) + t[k];
  sum.nplays = (sum.nplays || 0) + g.plays.length; const x = b.T[h], y = b.T[a]; if (x.pts > y.pts) wins++; else if (x.pts === y.pts) ties++; sh.push(x.pts, y.pts); for (const [t, p, q] of [[h, x, y], [a, y, x]]) { const w = W[t]; w.g++; if (p.pts > q.pts) w.w++; if (p.pts === q.pts) w.t++; w.pf += p.pts; w.pa += q.pts; w.pass += p.py; w.run += p.ry; }
}
const a = k => sum[k] / N / 2, real = { pts: 22.9, pa: 27.6, pc: 12.9, netpass: 165.7, ptd: 1.4, pi: 2.2, sk: 2.57, sky: 20.5, ra: 37.1, ry: 154.3, rtd: 1.3, fum: 2.7, fl: 1.5, fd: 17.0, pen: 6.8, peny: 61.4 };
const rows = Object.fromEntries(Object.entries(real).map(([k, v]) => { const s = k === 'netpass' ? a('py') - a('sky') : a(k); return [k, { 'real 1950 NFL': v, simulator: +s.toFixed(1), 'off by %': Math.round((s / v - 1) * 100) }]; }));
console.table(rows); console.log({ games: N, 'games with a failed check': bad, 'home wins': wins / N, ties, punts: a('pu').toFixed(1), puntAvg: (sum.puy / sum.pu).toFixed(1), fga: a('fga').toFixed(2), fgm: a('fgm').toFixed(2), xp: (sum.xpm / sum.xpa).toFixed(3), plays: (sum.nplays / N).toFixed(0), max: Math.max(...sh), shutouts: sh.filter(x => !x).length / sh.length });

console.table(Object.fromEntries(Object.entries(W).map(([i, w]) => [i, { 'win %': +((w.w + w.t / 2) / w.g * 100).toFixed(0), 'points for': +(w.pf / w.g).toFixed(1), 'points against': +(w.pa / w.g).toFixed(1), 'pass yards': Math.round(w.pass / w.g), 'run yards': Math.round(w.run / w.g) }])));
