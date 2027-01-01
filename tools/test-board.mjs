// Checks the 1951 board helper: the list of games is right and good boards can be made. node tools/test-board.mjs
import '../js/board-rules.js'; const B = globalThis.Board, bad = [];
if (B.GAMES.length !== 40) bad.push('not 40 games'); for (const t of B.TEAMS) if (B.GAMES.filter(g => g[1] === t).length !== 5 || B.GAMES.filter(g => g[0] === t).length !== 5) bad.push(t + ' home and road');
const none = B.GAMES.map(() => null), time = [];
for (let k = 0; k < 9; k++) { const s = Date.now(), letters = k > 7, b = B.finish(none, { ms: 15000, letters }); time.push(Date.now() - s); if (!b) { bad.push('no board found, letters ' + letters); continue; } if (B.broken(b).length || b.includes(null) || !B.sound(b) || B.code(B.read(B.code(b))) !== B.code(b)) bad.push('bad board'); if (letters && B.LETTERS.some(l => l.ok(b) !== true)) bad.push('letters'); if (k === 8) console.log(B.code(b)); }
// a board that is stuck on the first Sunday: Houston can only play Louisville, whose park is taken
const c = none.slice(), hang = (a, h, w) => { c[B.find(a, h)] = w; }; for (const g of [['KC', 'BUF', 0], ['MIN', 'PRO', 0], ['STL', 'TOL', 0], ['KC', 'PRO', 1], ['MIN', 'TOL', 1], ['STL', 'HOU', 1]]) hang(...g);
if (B.stuck(c).map(x => x.join('')).sort().join() !== 'HOU0,LOU0') bad.push('stuck hooks'); const s0 = Date.now(); if (B.finish(c, { ms: 3000 })) bad.push('finished the impossible'); const fix = B.loosen(c, c.map((w, i) => w == null ? -1 : i).filter(i => i >= 0)); if (fix == null) bad.push('no fix offered'); console.log('stuck check ms', Date.now() - s0, 'take down', fix?.map(i => B.GAMES[i].join('@')).join());
hang('MIN', 'HOU', 6); const two = B.loosen(c, c.map((w, i) => w == null ? -1 : i).filter(i => i >= 0)); if (two?.length !== 2) bad.push('two-tag fix'); else console.log('two', two.map(i => B.GAMES[i].join('@')).join());
console.log('ms', time.join(' ')); console.log(bad.length ? bad.join('\n') : 'Board helper passed.'); process.exit(bad.length ? 1 : 0);
