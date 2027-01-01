// Plays one scheduled game and writes it to data/seasons/<year>/games. A locked game is never written again.
import fs from 'node:fs'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
import { simulate } from './engine.mjs'; import { narrate } from './narrate.mjs'; import { team } from './teams.mjs'; import '../js/box.js';
const root = new URL('..', import.meta.url).pathname, id = process.argv[2], dry = process.argv.includes('--dry');
const year = +id.slice(0, 4), dir = `${root}data/seasons/${year}/`, meta = JSON.parse(fs.readFileSync(`${dir}setup/${id}.json`, 'utf8'));
const lockFile = `${dir}locks.json`, locks = fs.existsSync(lockFile) ? JSON.parse(fs.readFileSync(lockFile, 'utf8')) : {};
if (locks[id] && !dry) { console.error(`${id} is locked (${locks[id].sha256.slice(0, 12)}). Final games are never replayed.`); process.exit(1); }
const teams = JSON.parse(fs.readFileSync(`${root}data/teams.json`, 'utf8'));
const mk = t => ({ ...team(t, year), city: teams[t].city, nick: teams[t].nick }), A = mk(meta.away), H = mk(meta.home);
// light: list of [minutes after kickoff, level]. 1 is clear day.
const L = meta.light || [[0, 1]], start = [0, 38, 92, 130, 170, 210, 250], light = S => { const m = start[S.q - 1] + (900 - S.clk) / 900 * 36; let i = L.findIndex(x => x[0] > m); if (i < 0) return L[L.length - 1][1]; if (!i) return L[0][1]; const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); };
const r = simulate({ home: H, away: A, era: meta.era || year, seed: meta.seed, light, firstReceiver: meta.firstReceiver, overtime: !!meta.post, unavailable: Object.entries(meta.out || {}).flatMap(([t, l]) => l.map(n => t + n)) });
const g = { id, away: meta.away, home: meta.home, seed: meta.seed, plays: r.plays }; narrate(g, { [meta.away]: A, [meta.home]: H }, { colour: meta.colour });
const bad = Box.check(g); if (bad.length) { console.error(bad); process.exit(1); }
delete g.seed;
if (dry) { const b = Box.tally(g); console.log(r.score, b.T.MIN?.q, b.T.BUF?.q); if (process.argv.includes('--text')) for (const p of g.plays) console.log(`${p.q} ${p.t} ${p.o} ${p.dn ? `${p.dn}&${p.ds}` : '-'} @${p.yl} [${p.s}] ${p.x}`); process.exit(); }
const txt = '{"id":' + JSON.stringify(id) + ',"away":"' + g.away + '","home":"' + g.home + '","plays":[\n' + g.plays.map(p => JSON.stringify(p)).join(',\n') + '\n]}\n';
const gz = zlib.gzipSync(txt, { level: 9 }); fs.mkdirSync(dir + 'games', { recursive: true }); fs.writeFileSync(`${dir}games/${id}.json.gz`, gz);
locks[id] = { sha256: crypto.createHash('sha256').update(txt).digest('hex'), plays: g.plays.length, score: r.score, bytes: gz.length }; fs.writeFileSync(lockFile, JSON.stringify(locks, null, 1) + '\n');
console.log('saved and locked', locks[id]);
