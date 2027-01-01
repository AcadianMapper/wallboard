// Gathers the small shared files into data/core.json. Scores and statistics are recomputed from the saved plays.
// node tools/build.mjs            builds the site in place (GitHub Pages serves the repository root)
// node tools/build.mjs --out DIR  also writes a copy whose gamebooks are plain JSON, for hosts that refuse .gz files
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import '../js/box.js'; import { team } from '../sim/teams.mjs';
const root = new URL('..', import.meta.url).pathname, rd = f => fs.readFileSync(root + f, 'utf8'), js = f => JSON.parse(rd(f));
const teams = js('data/teams.json'), index = {}, cats = {}, slugOf = n => n.replace(/[^A-Za-z0-9 -]/g, '').replace(/ +/g, '-');
const rosters = {}, depth = {}, schedule = Object.fromEntries(fs.readdirSync(root + 'data/seasons').sort().map(y => [y, js(`data/seasons/${y}/schedule.json`)])), games = {}, stats = {};
for (const id of Object.keys(teams)) { const t = team(id, 1950); rosters[id] = {}; depth[id] = t.depth; for (const p of Object.values(t.players)) { const { spd, pow, skl, ...q } = p; rosters[id][p.no] = q; index[slugOf(p.name)] = { t: p.name, k: 'Player', d: `${teams[id].city} ${teams[id].nick}, ${p.pos}, No. ${p.no}`, no: p.no, tm: id, home: p.home.split(', ').pop() }; } }
for (const f of fs.readdirSync(root + 'content')) { if (!f.endsWith('.wiki')) continue; const s = f.slice(0, -5), x = rd('content/' + f), t = x.match(/\{\{title\|(.+?)\}\}/)?.[1] ?? index[s]?.t, lead = x.split('\n').find(l => /^(The |In |This |'')/.test(l)) || ''; index[s] = { ...(index[s] || { k: 'Article' }), t, src: 1, ...(fs.existsSync(`${root}content/talk/${f}`) ? { talk: 1 } : {}) }; if (!index[s].d) { const d = lead.replace(/'{2,}|<ref.*?<\/ref>|<ref[^>]*>/g, '').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1'); index[s].d = d.length > 110 ? d.slice(0, 107).replace(/\s\S*$/, '') + '…' : d; } for (const m of x.matchAll(/\[\[Category:([^\]]+)\]\]/g)) (cats[m[1]] ??= []).push(s); }
for (const [s, e] of Object.entries(index)) if (e.k === 'Player') { const c = `${teams[e.tm].city} ${teams[e.tm].nick} players`; if (!cats[c]?.includes(s)) (cats[c] ??= []).push(s); (cats[`People from ${e.home}`] ??= []).push(s); }
const locks = js('data/seasons/1950/locks.json');
for (const id of Object.keys(locks)) {
  const g = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${root}data/seasons/1950/games/${id}.json.gz`))), b = Box.tally(g), { seed, light, colour, firstReceiver, ...meta } = js(`data/seasons/1950/setup/${id}.json`);
  meta.kickoff ??= schedule[id.slice(0, 4)].weeks.flatMap(w => w.games).find(g => g.id === id).kickoff; if (id === '1950-09-24-MIN-BUF') meta.nickname = 'Smoke Game';
  games[id] = { ids: b.ids, n: g.plays.length, meta, T: Object.fromEntries(b.ids.map(t => [t, { pts: b.T[t].pts, q: b.T[t].q }])) };
  // season statistics are kept apart and fetched only by pages that show them; zeros are left out
  stats[id] = Object.fromEntries(Object.entries(b.P).map(([k, p]) => [k, Object.fromEntries(Object.entries(p).filter(([, v]) => v))]));
  index[meta.book] = { t: `${teams[meta.away].city} at ${teams[meta.home].city}, ${id.slice(0, 10)}`, k: 'Gamebook', d: `All ${g.plays.length} plays, drive chart and box score` };
}
for (const [s, t, d] of [['Play-search', 'Play search', 'Find plays by player, type, down or yards'], ['League-leaders', 'League leaders', 'Rushing, passing, receiving, scoring'], ['All-pages', 'All pages', 'Everything on Wallboard']]) index[s] = { t, k: 'Special page', d };
const core = { index, cats, history: js('data/history.json'), teams, rosters, depth, schedule, windows: js('data/windows.json'), summary: { games } };
// players' articles carry their categories without writing them in every file
fs.writeFileSync(root + 'data/core.json', JSON.stringify(core)); fs.writeFileSync(root + 'data/seasons/1950/stats.json', JSON.stringify(stats));
const i = process.argv.indexOf('--out'); if (i > 0) { const out = path.resolve(process.argv[i + 1]); fs.rmSync(out, { recursive: true, force: true }); for (const d of ['index.html', 'css', 'js', 'img', 'content']) fs.cpSync(root + d, `${out}/${d}`, { recursive: true }); fs.mkdirSync(`${out}/data/seasons/1950/games`, { recursive: true }); fs.copyFileSync(root + 'data/seasons/1950/stats.json', `${out}/data/seasons/1950/stats.json`); fs.writeFileSync(`${out}/data/core.json`, JSON.stringify({ ...core, plain: 1 })); for (const id of Object.keys(locks)) fs.writeFileSync(`${out}/data/seasons/1950/games/${id}.json`, zlib.gunzipSync(fs.readFileSync(`${root}data/seasons/1950/games/${id}.json.gz`))); }
console.log(Object.keys(index).length, 'pages,', Object.keys(cats).length, 'categories, core', (fs.statSync(root + 'data/core.json').size / 1024).toFixed(0) + ' KB');
