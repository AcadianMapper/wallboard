// Plays the scheduled games that have no locked result, in order. Each is run once, with a seed made from its date and its place on the board.
// node sim/play-season.mjs <year> [last date]
import fs from 'node:fs'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { makeRng } from './rng.mjs';
const root = new URL('..', import.meta.url).pathname, year = process.argv[2], until = process.argv[3] || '9999', dir = `${root}data/seasons/${year}/`, rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const schedFile = dir + 'schedule.json', cards = {}; let cur;
for (const l of fs.readFileSync(dir + 'cards.txt', 'utf8').split('\n')) { if (!l || l[0] === '#') continue; if (/^\d{4}-/.test(l)) { const [id, kickoff, c, weather] = l.split(' | '); cur = cards[id] = { kickoff, cond: +c, weather, colour: [] }; } else { const m = l.match(/^(\d)\.(\d+) (.+)$/); cur.colour.push({ q: +m[1], before: +m[2], x: m[3] }); } }
const teams = rd(root + 'data/teams.json'), places = { BUF: 'Buffalo', LOU: 'Louisville', PRO: 'Providence', TOL: 'Toledo', HOU: 'Houston', KC: 'Kansas-City', MIN: 'Minneapolis', STL: 'St-Louis', BAL: 'Baltimore', MIL: 'Milwaukee' };
const radio = { BUF: ['Hap Delahunt', 'Lakes Grain radio hookup'], LOU: ['Winn Talbott', 'Falls City radio hookup'], PRO: ['Burt Sayles', 'Narragansett Bay radio'], TOL: ['Fritz Amstutz', 'Maumee Valley radio hookup'], HOU: ['Colonel Tip Hadley', 'Mud Line radio hookup'], KC: ['Len Farraday', 'Stockyards radio hookup'], MIN: ['Swede Nyberg', 'Lumber Dealers radio hookup'], STL: ['Gil Tremaine', 'Children\'s Hour radio hookup'], BAL: ['Vernon Applegarth', 'Chesapeake Tides radio hookup'], MIL: ['Gordy Maas', 'Cream City radio hookup'] };
// what each club draws on a fair day at .500, by year
const base = { 1950: { BUF: 19500, LOU: 12800, PRO: 7400, TOL: 9300, HOU: 13300, KC: 12600, MIN: 9400, STL: 14200 }, 1951: { BUF: 19200, LOU: 14600, PRO: 7500, TOL: 9400, HOU: 13700, KC: 13000, MIN: 9500, STL: 15600 }, 1952: { BUF: 19800, LOU: 15000, PRO: 7800, TOL: 9600, BAL: 16500, HOU: 14200, KC: 13500, MIN: 9600, STL: 16200, MIL: 11500 } }[year], cap = { BUF: 36500, LOU: 18000, PRO: 20000, TOL: 12800, HOU: 14500, KC: 17476, MIN: 10400, STL: 34000, BAL: 31000, MIL: 21000 };
const crews = ['1950-09-24-MIN-BUF', '1950-09-24-LOU-TOL', '1950-09-24-STL-PRO', '1950-09-24-KC-HOU'].map(i => rd(`${root}data/seasons/1950/setup/${i}.json`).officials);
const game = id => JSON.parse(zlib.gunzipSync(fs.readFileSync(`${dir}games/${id}.json.gz`)));
const hash = s => [...s].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const sc = rd(schedFile), weeks = [...sc.weeks, ...(sc.playoff ? [{ n: sc.weeks.length + 1, date: sc.playoff.date, games: [sc.playoff], post: teams[sc.playoff.home].div + ' playoff' }] : []), ...(sc.title ? [{ n: sc.weeks.length + 2, date: sc.title.date, games: [sc.title], post: 'Title game' }] : [])];
for (const w of weeks) for (const [k, g] of w.games.entries()) {
  const id = `${w.date}-${g.away}-${g.home}`, locks = rd(dir + 'locks.json'); if (locks[id] || w.date > until) continue;
  const c = cards[id]; if (!c) throw new Error('no card for ' + id);
  // men hurt in earlier games who are still out: most come back at once, some miss weeks, a few miss the year
  const out = { [g.away]: [], [g.home]: [] }, rec = { [g.away]: [0, 0], [g.home]: [0, 0] };
  for (const pid of Object.keys(locks).sort()) { const wk = weeks.findIndex(x => x.date === pid.slice(0, 10)) + 1, [a, b] = Object.keys(locks[pid].score); for (const t of [g.away, g.home]) if (t in locks[pid].score) { const o = t === a ? b : a, d = locks[pid].score[t] - locks[pid].score[o]; rec[t][1]++; rec[t][0] += d > 0 ? 1 : d ? 0 : .5; }
    for (const p of game(pid).plays) if (p.inj?.sev === 'game' && out[p.inj.tm] && p.inj.what !== 'wind knocked out') { const R = makeRng(hash(pid + p.n)), miss = R.weighted([[0, 40], [1, 30], [2, 14], [3, 9], [99, 7]]); if (wk + miss >= w.n) out[p.inj.tm].push(p.inj.no); } }
  const R = makeRng(hash(id)), pct = rec[g.home][1] ? rec[g.home][0] / rec[g.home][1] : .5, vis = rec[g.away][1] ? rec[g.away][0] / rec[g.away][1] : .5;
  const att = Math.min(cap[g.home], Math.round(base[g.home] * (.72 + .46 * pct + .14 * vis) * (1 - (1 - c.cond) * .9) * (1 - w.n * .012) * (.94 + R() * .12)));
  for (const t in out) out[t] = [...new Set(out[t])];
  const setup = { away: g.away, home: g.home, seed: +w.date.replace(/-/g, '') * 100 + k + 1, firstReceiver: R.chance(.5) ? g.away : g.home, light: [[0, c.cond]], kickoff: c.kickoff, colour: c.colour, attendance: att, weather: c.weather, officials: crews[(w.n + k) % 4], radio: radio[g.home][0], out, ...(w.post ? { post: w.post } : {}), book: `${places[g.away]}-at-${places[g.home]}-${w.date}` };
  fs.writeFileSync(`${dir}setup/${id}.json`, JSON.stringify(setup, null, 1));
  let s = fs.readFileSync(schedFile, 'utf8'); const old = `{${w.post ? `"date": "${w.date}", ` : ''}"away": "${g.away}", "home": "${g.home}", "window": "SUN", "carriers": []}`, at = s.indexOf(old, s.indexOf(w.date) - 12); if (at < 0) throw new Error('schedule ' + id);
  s = s.slice(0, at) + JSON.stringify({ ...(w.post ? { date: w.date } : {}), away: g.away, home: g.home, window: 'SUN', carriers: [radio[g.home][1]], id, kickoff: c.kickoff }) + s.slice(at + old.length); fs.writeFileSync(schedFile, s);
  execFileSync('node', [root + 'sim/play-game.mjs', id], { stdio: ['ignore', 'pipe', 'inherit'] }); console.log(id, JSON.stringify(rd(dir + 'locks.json')[id].score), att, JSON.stringify(out));
}
