// Plays many games with no smoke and compares the averages with the real 1950 NFL (Pro Football Reference, StatMuse).
import { simulate } from './engine.mjs'; import { team } from './teams.mjs'; import '../js/box.js';
const N = +process.argv[2] || 1500, A = team('MIN', 1950), B = team('BUF', 1950), sum = {}; let bad = 0, wins = 0, ties = 0, sh = [];
for (let i = 0; i < N; i++) {
  const g = { away: 'MIN', home: 'BUF', ...simulate({ home: B, away: A, seed: 777000 + i, firstReceiver: i % 2 ? 'MIN' : 'BUF' }) };
  const pr = Box.check(g); if (pr.length) { if (bad++ < 4) console.log(777000 + i, pr.slice(0, 3)); }
  const b = Box.tally(g); for (const t of Object.values(b.T)) for (const k in t) if (typeof t[k] === 'number') sum[k] = (sum[k] || 0) + t[k];
  sum.nplays = (sum.nplays || 0) + g.plays.length; if (b.T.BUF.pts > b.T.MIN.pts) wins++; else if (b.T.BUF.pts === b.T.MIN.pts) ties++; sh.push(b.T.BUF.pts, b.T.MIN.pts);
}
const a = k => sum[k] / N / 2, real = { pts: 22.9, pa: 27.6, pc: 12.9, netpass: 165.7, ptd: 1.4, pi: 2.2, sk: 2.57, sky: 20.5, ra: 37.1, ry: 154.3, rtd: 1.3, fum: 2.7, fl: 1.5, fd: 17.0, pen: 6.8, peny: 61.4 };
const rows = Object.fromEntries(Object.entries(real).map(([k, v]) => { const s = k === 'netpass' ? a('py') - a('sky') : a(k); return [k, { 'real 1950 NFL': v, simulator: +s.toFixed(1), 'off by %': Math.round((s / v - 1) * 100) }]; }));
console.table(rows); console.log({ games: N, 'games with a failed check': bad, 'BUF wins': wins / N, ties, punts: a('pu').toFixed(1), puntAvg: (sum.puy / sum.pu).toFixed(1), fga: a('fga').toFixed(2), fgm: a('fgm').toFixed(2), xp: (sum.xpm / sum.xpa).toFixed(3), plays: (sum.nplays / N).toFixed(0), max: Math.max(...sh), shutouts: sh.filter(x => !x).length / sh.length });
