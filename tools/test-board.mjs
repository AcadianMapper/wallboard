// Checks the 1952 board helper: the list of games is right and good boards can be made. node tools/test-board.mjs
import '../js/board-rules.js'; const B = globalThis.Board, bad = [];
if (B.GAMES.length !== 60) bad.push('not 60 games'); for (const t of B.TEAMS) if (B.GAMES.filter(g => g[1] === t).length !== 6 || B.GAMES.filter(g => g[0] === t).length !== 6) bad.push(t + ' home and road');
const none = B.GAMES.map(() => null), time = [];
for (let k = 0; k < 9; k++) { const s = Date.now(), b = B.finish(none, { ms: 5000 }); time.push(Date.now() - s); if (!b) { bad.push('no board found'); continue; } if (B.broken(b).length || b.includes(null) || !B.sound(b) || B.code(B.read(B.code(b))) !== B.code(b)) bad.push('bad board'); }
// one finished board that breaks no rule and grants every letter, so the page may say it can be done
const all = B.read('135b0879263b64b2089013684a570115b3a8496a272b46a893725a751049'); if (!B.sound(all) || B.broken(all).length || B.LETTERS.some(l => l.ok(all) !== true)) bad.push('letters');
// a board that cannot be finished: on the first Sunday two pairs of clubs with open parks meet, which leaves four travelling clubs and two hosts
const c = none.slice(), hang = (a, h, w) => { c[B.find(a, h)] = w; }, s0 = Date.now(); hang('PRO', 'BUF', 0); hang('TOL', 'BAL', 0);
if (B.finish(c, { ms: 3000 })) bad.push('finished the impossible'); if (B.loosen(c, [B.find('TOL', 'BAL'), B.find('PRO', 'BUF')])?.length !== 1) bad.push('fix for the impossible board');
for (let k = 0; k < 8; k++) { let b = none.slice(); const order = []; for (;;) { const e = B.DATES.flatMap((_, w) => B.TEAMS.filter(t => B.at(b, w, t) < 0).map(t => B.options(b, w, t)).filter(o => o.length).map(o => [w, o])); if (!e.length || !B.finish(b, { ms: 300 })) break; const [w, o] = e[0], i = o[Math.floor(Math.random() * o.length)]; b[i] = w; order.unshift(i); } if (!b.includes(null)) continue; const f = B.loosen(b, order); if (!f) { bad.push('no fix offered'); continue; } f.forEach(i => { b[i] = null; }); if (!B.finish(b, { ms: 3000 })) bad.push('the fix did not help'); }
console.log('stuck check ms', Date.now() - s0);
console.log('ms', time.join(' ')); console.log(bad.length ? bad.join('\n') : 'Board helper passed.'); process.exit(bad.length ? 1 : 0);
