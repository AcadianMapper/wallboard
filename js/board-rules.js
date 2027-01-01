/* The 1951 board: which games must be hung, the unwritten rules, the owners' letters, and a helper that finishes a board.
   Used by wallroom.html and by tools/test-board.mjs. A board is a list: hung[game] = Sunday 0 to 9, or null. */
(function (root) {
  const EAST = ['BUF', 'LOU', 'PRO', 'TOL'], WEST = ['HOU', 'KC', 'MIN', 'STL'], TEAMS = [...EAST, ...WEST];
  const DATES = ['1951-09-23', '1951-09-30', '1951-10-07', '1951-10-14', '1951-10-21', '1951-10-28', '1951-11-04', '1951-11-11', '1951-11-18', '1951-11-25'];
  const BASEBALL = ['LOU', 'KC', 'MIN', 'STL'];
  // division clubs meet twice, home and home; the others once, where they did not play in 1950
  const HOSTS = { BUF: ['HOU', 'KC'], LOU: ['HOU', 'STL'], PRO: ['KC', 'MIN'], TOL: ['MIN', 'STL'], HOU: ['PRO', 'TOL'], KC: ['LOU', 'TOL'], MIN: ['BUF', 'LOU'], STL: ['BUF', 'PRO'] };
  const GAMES = []; // [away, home]
  for (const h of TEAMS) { const own = EAST.includes(h) ? EAST : WEST; for (const a of own) if (a !== h) GAMES.push([a, h]); for (const a of HOSTS[h]) GAMES.push([a, h]); }
  const sameDiv = ([a, h]) => EAST.includes(a) === EAST.includes(h), at = (b, w, t) => GAMES.findIndex((g, i) => b[i] === w && g.includes(t));
  const find = (a, h) => GAMES.findIndex(g => g[0] === a && g[1] === h);

  // every broken rule, as { rule, week, teams }
  function broken(b) {
    const out = [];
    GAMES.forEach((g, i) => { const w = b[i]; if (w == null) return; if (w < 2 && BASEBALL.includes(g[1])) out.push({ rule: 'park', week: w, teams: [g[1]] }); if (w === 9 && !sameDiv(g)) out.push({ rule: 'last', week: 9, teams: g }); });
    for (const t of TEAMS) {
      const s = DATES.map((_, w) => at(b, w, t)), side = i => i < 0 ? null : GAMES[i][1] === t ? 'H' : 'A', opp = i => i < 0 ? null : GAMES[i].find(x => x !== t);
      for (let w = 2; w < 10; w++) if (side(s[w]) && side(s[w]) === side(s[w - 1]) && side(s[w]) === side(s[w - 2])) out.push({ rule: 'three', week: w, teams: [t], side: side(s[w]) });
      for (let w = 1; w < 10; w++) if (opp(s[w]) && opp(s[w]) === opp(s[w - 1]) && t < opp(s[w])) out.push({ rule: 'twice', week: w, teams: [t, opp(s[w])] });
    }
    return out;
  }
  // what each owner wrote to ask for. ok returns true (granted), false (refused) or null (not settled yet)
  const on = (a, h, test) => b => { const w = b[find(a, h)]; return w == null ? null : test(w); };
  const LETTERS = [
    { team: 'LOU', from: 'Cordelia Pell, Louisville', text: 'Houston at our place on the first Sunday the park is free, October 7. I should like them to see the plywood.', ok: on('HOU', 'LOU', w => w === 2) },
    { team: 'HOU', from: 'Dub Satterlee, Houston', text: 'No trips to Buffalo or Minneapolis in November. Last year my ends wore the newspaper.', ok: b => { const v = [b[find('HOU', 'BUF')], b[find('HOU', 'MIN')]]; return v.some(w => w != null && w > 5) ? false : v.includes(null) ? null : true; } },
    { team: 'PRO', from: 'Sal Iannotti, Providence', text: 'Buffalo here before the end of October. They bring people, and I owe people.', ok: on('BUF', 'PRO', w => w <= 5) },
    { team: 'STL', from: 'Otto Vollmer, St. Louis', text: 'I have given up Thanksgiving itself. Put us at home on the Sunday before it, November 18.', ok: b => { const i = at(b, 8, 'STL'); return i < 0 ? null : GAMES[i][1] === 'STL'; } },
    { team: 'TOL', from: 'Clement Riggs, Toledo', text: 'Dressel had me on the last Sunday in the snow. This time he can come to my house.', ok: on('BUF', 'TOL', w => w === 9) },
    { team: 'BUF', from: 'August Dressel, Buffalo', text: 'Home on the first Sunday. I started the thing.', ok: b => { const i = at(b, 0, 'BUF'); return i < 0 ? null : GAMES[i][1] === 'BUF'; } }
  ];
  // the tags that can hang on an empty hook without breaking a rule
  function options(b, w, t) { const had = broken(b).length; return GAMES.map((_, i) => i).filter(i => { if (b[i] != null || !GAMES[i].includes(t) || GAMES[i].some(x => at(b, w, x) >= 0)) return false; const c = b.slice(); c[i] = w; return broken(c).length <= had; }); }
  // empty hooks that nothing can hang on
  const stuck = b => DATES.flatMap((_, w) => TEAMS.filter(t => at(b, w, t) < 0 && !options(b, w, t).length).map(t => [t, w]));
  // one or two tags whose removal makes the board possible again, trying the newest first
  function loosen(b, order, ms = 60, limit = 2500) {
    const end = Date.now() + limit, works = l => { const c = b.slice(); l.forEach(i => { c[i] = null; }); return !stuck(c).length && !!finish(c, { ms }); };
    for (const i of order) if (works([i])) return [i];
    for (const [k, i] of order.entries()) for (const j of order.slice(0, k)) { if (Date.now() > end) return null; if (works([j, i])) return [j, i]; }
    return null;
  }
  // hangs every tag that is still in the tray without breaking a rule, or returns null if that cannot be done from here
  function finish(b, { rand = Math.random, ms = 1500, letters = false } = {}) {
    const end = Date.now() + ms, left0 = GAMES.map((_, i) => i).filter(i => b[i] == null);
    const pick = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    while (Date.now() < end) {
      const c = b.slice(); let steps = 0;
      // who each team meets each Sunday: [opponent, 1 if at home]; only the hooks beside a new tag need checking
      const grid = Object.fromEntries(TEAMS.map(t => [t, DATES.map(() => null)])), put = (i, w) => { const [a, h] = GAMES[i]; c[i] = w; grid[a][w] = [h, 0]; grid[h][w] = [a, 1]; }, take = i => { const [a, h] = GAMES[i], w = c[i]; c[i] = null; grid[a][w] = grid[h][w] = null; };
      b.forEach((w, i) => { if (w != null) put(i, w); });
      const clear = (t, w, o, home) => { const r = grid[t], k = x => r[x] && r[x][1] === home; return !(r[w - 1]?.[0] === o || r[w + 1]?.[0] === o || k(w - 1) && k(w - 2) || k(w + 1) && k(w + 2) || k(w - 1) && k(w + 1)); };
      const fits = (i, w) => { const [a, h] = GAMES[i]; if (grid[a][w] || grid[h][w] || w < 2 && BASEBALL.includes(h) || w === 9 && !sameDiv(GAMES[i]) || !clear(a, w, h, 0) || !clear(h, w, a, 1)) return false; if (!letters) return true; c[i] = w; const no = LETTERS.some(l => l.ok(c) === false); c[i] = null; return !no; };
      const go = () => { // always settle the hook with the fewest tags that fit
        if (++steps > 260 || Date.now() > end) return false;
        let best = null;
        for (let w = 0; w < 10; w++) for (const t of TEAMS) if (!grid[t][w]) { const o = left0.filter(i => c[i] == null && GAMES[i].includes(t) && fits(i, w)); if (!best || o.length < best.o.length) { best = { w, o }; if (!o.length) return false; } }
        if (!best) return true;
        for (const i of pick(best.o)) { put(i, best.w); if (go()) return true; take(i); }
        return false;
      };
      if (go()) return c;
      if (steps <= 260 && Date.now() <= end) return null; // every way was tried
    }
    return null;
  }
  const code = b => b.map(w => w ?? '-').join(''), read = s => /^[0-9-]{40}$/.test(s) ? [...s].map(c => c === '-' ? null : +c) : null;
  // a code is usable only if no team is asked to play twice on a Sunday
  const sound = b => b && DATES.every((_, w) => { const t = GAMES.flatMap((g, i) => b[i] === w ? g : []); return new Set(t).size === t.length; });
  root.Board = { EAST, WEST, TEAMS, DATES, BASEBALL, GAMES, LETTERS, sameDiv, at, find, broken, options, stuck, loosen, finish, code, read, sound };
})(typeof window !== 'undefined' ? window : globalThis);
