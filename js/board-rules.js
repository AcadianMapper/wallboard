/* The 1952 board: which games must be hung, the unwritten rules, the owners' letters, and a helper that finishes a board.
   Used by wallroom.html and by tools/test-board.mjs. A board is a list: hung[game] = Sunday 0 to 13, or null.
   What changes from year to year is this first block and LETTERS. The 1951 board maker is in the history at commit 8b18ff8. */
(function (root) {
  const YEAR = 1952, EAST = ['BUF', 'LOU', 'PRO', 'TOL', 'BAL'], WEST = ['HOU', 'KC', 'MIN', 'STL', 'MIL'], TEAMS = [...EAST, ...WEST];
  const DATES = ['1952-09-21', '1952-09-28', '1952-10-05', '1952-10-12', '1952-10-19', '1952-10-26', '1952-11-02', '1952-11-09', '1952-11-16', '1952-11-23', '1952-11-30', '1952-12-07', '1952-12-14', '1952-12-21'], LAST = DATES.length - 1;
  // Sundays on which a club cannot use its park: baseball through September 28, and the Packers' three games at Marquette Stadium
  const TAKEN = { LOU: [0, 1], KC: [0, 1], MIN: [0, 1], STL: [0, 1], MIL: [2, 3, 6] }, taken = (t, w) => !!TAKEN[t]?.includes(w);
  // division clubs meet twice, home and home; the other five once, where the old clubs did not play in 1951;
  // and a cross-division rival a second time: BUF-MIN, LOU-HOU, PRO-KC, TOL-MIL, BAL-STL
  const HOSTS = { BUF: ['MIN', 'STL', 'MIL'], LOU: ['HOU', 'KC', 'MIN'], PRO: ['HOU', 'KC', 'STL'], TOL: ['HOU', 'KC', 'MIL'], BAL: ['MIN', 'STL', 'MIL'], HOU: ['BUF', 'LOU', 'BAL'], KC: ['BUF', 'PRO', 'BAL'], MIN: ['BUF', 'PRO', 'TOL'], STL: ['LOU', 'TOL', 'BAL'], MIL: ['LOU', 'PRO', 'TOL'] };
  const GAMES = []; // [away, home]
  for (const h of TEAMS) { const own = EAST.includes(h) ? EAST : WEST; for (const a of own) if (a !== h) GAMES.push([a, h]); for (const a of HOSTS[h]) GAMES.push([a, h]); }
  const sameDiv = ([a, h]) => EAST.includes(a) === EAST.includes(h), at = (b, w, t) => GAMES.findIndex((g, i) => b[i] === w && g.includes(t));
  const find = (a, h) => GAMES.findIndex(g => g[0] === a && g[1] === h);

  // every broken rule, as { rule, week, teams }
  function broken(b) {
    const out = [];
    let cross = 0; // five clubs to a division, so one game on the last Sunday has to cross
    GAMES.forEach((g, i) => { const w = b[i]; if (w == null) return; if (taken(g[1], w)) out.push({ rule: 'park', week: w, teams: [g[1]] }); if (w === LAST && !sameDiv(g) && ++cross > 1) out.push({ rule: 'last', week: LAST, teams: g }); });
    for (const t of TEAMS) {
      const s = DATES.map((_, w) => at(b, w, t)), side = i => i < 0 ? null : GAMES[i][1] === t ? 'H' : 'A', opp = i => i < 0 ? null : GAMES[i].find(x => x !== t);
      for (let w = 2; w <= LAST; w++) if (side(s[w]) && side(s[w]) === side(s[w - 1]) && side(s[w]) === side(s[w - 2])) out.push({ rule: 'three', week: w, teams: [t], side: side(s[w]) });
      for (let w = 1; w <= LAST; w++) if (opp(s[w]) && opp(s[w]) === opp(s[w - 1]) && t < opp(s[w])) out.push({ rule: 'twice', week: w, teams: [t, opp(s[w])] });
    }
    return out;
  }
  // what each owner wrote to ask for. ok returns true (granted), false (refused) or null (not settled yet)
  const on = (a, h, test) => b => { const w = b[find(a, h)]; return w == null ? null : test(w); };
  const home = (t, w) => b => { const i = at(b, w, t); return i < 0 ? null : GAMES[i][1] === t; };
  const LETTERS = [
    { team: 'BAL', from: 'Ambrose Tilghman, Baltimore', text: 'Home on the first Sunday, if you please. The city has gone twenty-one months without a team and I have sold it September.', ok: home('BAL', 0) },
    { team: 'MIL', from: 'Emil Fassbender, Milwaukee', text: 'Home on the first Sunday. The Packers come to town on October 5 and I would like to have been here already.', ok: home('MIL', 0) },
    { team: 'STL', from: 'Otto Vollmer, St. Louis', text: 'Milwaukee at our place on October 5. He makes barrels and I fill them. We should meet.', ok: on('MIL', 'STL', w => w === 2) },
    { team: 'HOU', from: 'Dub Satterlee, Houston', text: 'Minneapolis before November. I have now been there twice in the cold on somebody else\'s say, once by coin.', ok: on('HOU', 'MIN', w => w <= 5) },
    { team: 'KC', from: 'Boyd Tunnell, Kansas City', text: 'Home on October 19. The stock show is in town and so am I.', ok: home('KC', 4) },
    { team: 'LOU', from: 'Cordelia Pell, Louisville', text: 'Not Providence on the last Sunday. We have had them two years running and Mr. Iannotti and I have run out of subjects.', ok: b => { const v = [b[find('PRO', 'LOU')], b[find('LOU', 'PRO')]]; return v.includes(LAST) ? false : v.includes(null) ? null : true; } },
    { team: 'PRO', from: 'Sal Iannotti, Providence', text: 'Baltimore here by October 12. People will pay to look at a new club once.', ok: on('BAL', 'PRO', w => w <= 3) },
    { team: 'TOL', from: 'Clement Riggs, Toledo', text: 'If we must cross to Milwaukee, let it be before November. My wife has read about the lake.', ok: on('TOL', 'MIL', w => w <= 5) },
    { team: 'MIN', from: 'Thorvald Aasgaard, Minneapolis', text: 'Do not put us at home on November 23. It is deer season, and that is where the crowd will be.', ok: b => { const r = home('MIN', 9)(b); return r == null ? null : !r; } },
    { team: 'BUF', from: 'August Dressel, Buffalo', text: 'Home on the last Sunday. I have seen Toledo in the ice.', ok: home('BUF', LAST) }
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
  // hangs every tag that is still in the tray without breaking a rule, or returns null if that cannot be done from here, or undefined if it ran out of time
  function finish(b, { rand = Math.random, ms = 1500, letters = false } = {}) {
    const end = Date.now() + ms, left0 = GAMES.map((_, i) => i).filter(i => b[i] == null);
    const pick = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    while (Date.now() < end) {
      const c = b.slice(); let steps = 0;
      // who each team meets each Sunday: [opponent, 1 if at home]; only the hooks beside a new tag need checking
      const grid = Object.fromEntries(TEAMS.map(t => [t, DATES.map(() => null)])), put = (i, w) => { const [a, h] = GAMES[i]; c[i] = w; grid[a][w] = [h, 0]; grid[h][w] = [a, 1]; }, take = i => { const [a, h] = GAMES[i], w = c[i]; c[i] = null; grid[a][w] = grid[h][w] = null; };
      b.forEach((w, i) => { if (w != null) put(i, w); });
      const clear = (t, w, o, home) => { const r = grid[t], k = x => r[x] && r[x][1] === home; return !(r[w - 1]?.[0] === o || r[w + 1]?.[0] === o || k(w - 1) && k(w - 2) || k(w + 1) && k(w + 2) || k(w - 1) && k(w + 1)); };
      const fits = (i, w) => { const [a, h] = GAMES[i]; if (grid[a][w] || grid[h][w] || taken(h, w) || w === LAST && !sameDiv(GAMES[i]) && GAMES.some((g, k) => c[k] === LAST && !sameDiv(g)) || !clear(a, w, h, 0) || !clear(h, w, a, 1)) return false; if (!letters) return true; c[i] = w; const no = LETTERS.some(l => l.ok(c) === false); c[i] = null; return !no; };
      const go = () => { // always settle the hook with the fewest tags that fit
        if (++steps > 260 || Date.now() > end) return false;
        let best = null;
        for (let w = 0; w <= LAST; w++) for (const t of TEAMS) if (!grid[t][w]) { const o = left0.filter(i => c[i] == null && GAMES[i].includes(t) && fits(i, w)); if (!best || o.length < best.o.length) { best = { w, o }; if (!o.length) return false; } }
        if (!best) return true;
        for (const i of pick(best.o)) { put(i, best.w); if (go()) return true; take(i); }
        return false;
      };
      if (go()) return c;
      if (steps <= 260 && Date.now() <= end) return null; // every way was tried
    }
    return undefined;
  }
  const code = b => b.map(w => w == null ? '-' : w.toString(36)).join(''), read = s => typeof s === 'string' && s.length === GAMES.length && /^[0-9a-d-]+$/.test(s) ? [...s].map(c => c === '-' ? null : parseInt(c, 36)) : null;
  // a code is usable only if no team is asked to play twice on a Sunday
  const sound = b => b && DATES.every((_, w) => { const t = GAMES.flatMap((g, i) => b[i] === w ? g : []); return new Set(t).size === t.length; });
  root.Board = { YEAR, EAST, WEST, TEAMS, DATES, LAST, TAKEN, GAMES, LETTERS, sameDiv, at, find, broken, options, stuck, loosen, finish, code, read, sound };
})(typeof window !== 'undefined' ? window : globalThis);
