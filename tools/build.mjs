// Gathers the small shared files into data/core.json. Scores and statistics are recomputed from the saved plays.
// node tools/build.mjs            builds the site in place (GitHub Pages serves the repository root)
// node tools/build.mjs --out DIR  also writes a copy whose gamebooks are plain JSON, for hosts that refuse .gz files
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import '../js/box.js'; import { team } from '../sim/teams.mjs';
const root = new URL('..', import.meta.url).pathname, rd = f => fs.readFileSync(root + f, 'utf8'), js = f => JSON.parse(rd(f));
const teams = js('data/teams.json'), index = {}, cats = {}, slugOf = n => n.replace(/[^A-Za-z0-9 -]/g, '').replace(/ +/g, '-');
const rosters = {}, depth = {}, schedule = Object.fromEntries(fs.readdirSync(root + 'data/seasons').sort().map(y => [y, js(`data/seasons/${y}/schedule.json`)])), games = {}, stats = {};
// a man keeps one page for his whole career: y holds his club and number in each year
const years = [...new Set(fs.readdirSync(root + 'data/rosters').map(f => +f.slice(0, 4)))].sort(), psv = f => rd(f).split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|'));
const moves = {}, drafts = {}, money = {};
for (const y of years) {
  rosters[y] = {}; depth[y] = {};
  for (const id of Object.keys(teams).filter(i => !(teams[i].from > y))) { const t = team(id, y); rosters[y][id] = {}; depth[y][id] = t.depth; for (const p of Object.values(t.players)) { const { spd, pow, skl, ...q } = p; rosters[y][id][p.no] = q; const e = index[slugOf(p.name)] ??= { t: p.name, k: 'Player', home: p.home.split(', ').pop(), y: {} }; e.y[y] = [id, p.no]; e.d = `${teams[id].city} ${teams[id].nick}, ${p.pos}, No. ${p.no}`; } }
  if (fs.existsSync(`${root}data/moves/${y}.psv`)) moves[y] = psv(`data/moves/${y}.psv`);
  if (fs.existsSync(`${root}data/drafts/${y}.psv`)) drafts[y] = psv(`data/drafts/${y}.psv`);
  if (fs.existsSync(`${root}data/money/${y}.json`)) money[y] = js(`data/money/${y}.json`);
}
for (const e of Object.values(index)) if (!e.y[years.at(-1)]) e.d += `, ${Object.keys(e.y).join(', ')}`;
for (const f of fs.readdirSync(root + 'content')) { if (!f.endsWith('.wiki')) continue; const s = f.slice(0, -5), x = rd('content/' + f), t = x.match(/\{\{title\|(.+?)\}\}/)?.[1] ?? index[s]?.t, lead = x.split('\n').find(l => /^(The |In |This |'')/.test(l)) || ''; index[s] = { ...(index[s] || { k: 'Article' }), t, src: 1, ...(fs.existsSync(`${root}content/talk/${f}`) ? { talk: 1 } : {}) }; if (!index[s].d) { const d = lead.replace(/'{2,}|<ref.*?<\/ref>|<ref[^>]*>/g, '').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1'); index[s].d = d.length > 110 ? d.slice(0, 107).replace(/\s\S*$/, '') + '…' : d; } for (const m of x.matchAll(/\[\[Category:([^\]]+)\]\]/g)) (cats[m[1]] ??= []).push(s); }
for (const [s, e] of Object.entries(index)) if (e.k === 'Player') { for (const tm of new Set(Object.values(e.y).map(x => x[0]))) { const c = `${teams[tm].city} ${teams[tm].nick} players`; if (!cats[c]?.includes(s)) (cats[c] ??= []).push(s); } (cats[`People from ${e.home}`] ??= []).push(s); }
const seasons = Object.keys(schedule).filter(y => fs.existsSync(`${root}data/seasons/${y}/locks.json`)), locks = Object.assign({}, ...seasons.map(y => js(`data/seasons/${y}/locks.json`))), dirOf = id => `data/seasons/${id.slice(0, 4)}`;
for (const id of Object.keys(locks)) {
  const g = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${root}${dirOf(id)}/games/${id}.json.gz`))), b = Box.tally(g), { seed, light, colour, firstReceiver, ...meta } = js(`${dirOf(id)}/setup/${id}.json`);
  meta.kickoff ??= schedule[id.slice(0, 4)].weeks.flatMap(w => w.games).find(g => g.id === id)?.kickoff; if (id === '1950-09-24-MIN-BUF') meta.nickname = 'Smoke Game';
  games[id] = { ids: b.ids, n: g.plays.length, meta, T: Object.fromEntries(b.ids.map(t => [t, { pts: b.T[t].pts, q: b.T[t].q }])) };
  // season statistics are kept apart and fetched only by pages that show them; zeros are left out
  stats[id] = Object.fromEntries(Object.entries(b.P).map(([k, p]) => [k, Object.fromEntries(Object.entries(p).filter(([, v]) => v))]));
  index[meta.book] = { t: `${teams[meta.away].city} at ${teams[meta.home].city}, ${id.slice(0, 10)}`, k: 'Gamebook', d: `All ${g.plays.length} plays, drive chart and box score` };
}
for (const [s, t, d] of [['Play-search', 'Play search', 'Find plays by player, type, down or yards'], ['League-leaders', 'League leaders', 'Rushing, passing, receiving, scoring'], ['All-pages', 'All pages', 'Everything on Wallboard']]) index[s] = { t, k: 'Special page', d };
const core = { index, cats, history: js('data/history.json'), teams, years, rosters, depth, moves, drafts, money, schedule, seasons, windows: js('data/windows.json'), summary: { games } };
// players' articles carry their categories without writing them in every file
fs.writeFileSync(root + 'data/core.json', JSON.stringify(core)); for (const y of seasons) fs.writeFileSync(`${root}data/seasons/${y}/stats.json`, JSON.stringify(Object.fromEntries(Object.entries(stats).filter(([id]) => id.startsWith(y)))));
const i = process.argv.indexOf('--out'); if (i > 0) { const out = path.resolve(process.argv[i + 1]); fs.rmSync(out, { recursive: true, force: true }); for (const d of ['index.html', 'css', 'js', 'img', 'content']) fs.cpSync(root + d, `${out}/${d}`, { recursive: true }); for (const y of seasons) { fs.mkdirSync(`${out}/data/seasons/${y}/games`, { recursive: true }); fs.copyFileSync(`${root}data/seasons/${y}/stats.json`, `${out}/data/seasons/${y}/stats.json`); } fs.writeFileSync(`${out}/data/core.json`, JSON.stringify({ ...core, plain: 1 })); for (const id of Object.keys(locks)) fs.writeFileSync(`${out}/${dirOf(id)}/games/${id}.json`, zlib.gunzipSync(fs.readFileSync(`${root}${dirOf(id)}/games/${id}.json.gz`))); }
console.log(Object.keys(index).length, 'pages,', Object.keys(cats).length, 'categories, core', (fs.statSync(root + 'data/core.json').size / 1024).toFixed(0) + ' KB');
