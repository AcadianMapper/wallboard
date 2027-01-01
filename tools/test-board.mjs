// Checks the 1951 board helper: the list of games is right and good boards can be made. node tools/test-board.mjs
import '../js/board-rules.js'; const B = globalThis.Board, bad = [];
if (B.GAMES.length !== 40) bad.push('not 40 games'); for (const t of B.TEAMS) if (B.GAMES.filter(g => g[1] === t).length !== 5 || B.GAMES.filter(g => g[0] === t).length !== 5) bad.push(t + ' home and road');
const none = B.GAMES.map(() => null), time = [];
for (let k = 0; k < 9; k++) { const s = Date.now(), letters = k > 7, b = B.finish(none, { ms: 15000, letters }); time.push(Date.now() - s); if (!b) { bad.push('no board found, letters ' + letters); continue; } if (B.broken(b).length || b.includes(null) || !B.sound(b) || B.code(B.read(B.code(b))) !== B.code(b)) bad.push('bad board'); if (letters && B.LETTERS.some(l => l.ok(b) !== true)) bad.push('letters'); if (k === 8) console.log(B.code(b)); }
console.log('ms', time.join(' ')); console.log(bad.length ? bad.join('\n') : 'Board helper passed.'); process.exit(bad.length ? 1 : 0);
