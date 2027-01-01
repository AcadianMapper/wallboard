/* Adds up a game from its list of plays. Used by the wiki in the browser and by the tests in Node.
   Every total on Wallboard (score, box score, drive chart, leaders, standings) comes from here. */
(function (root) {
  const sec = t => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const elapsed = (q, t) => (q - 1) * 900 + 900 - sec(t);
  function tally(g) {
    const ids = [g.away, g.home], T = {}, P = {};
    for (const id of ids) T[id] = { pts: 0, q: [0, 0, 0, 0], fd: 0, fdr: 0, fdp: 0, fdx: 0, ra: 0, ry: 0, pa: 0, pc: 0, py: 0, pi: 0, sk: 0, sky: 0, ptd: 0, rtd: 0, fum: 0, fl: 0, pen: 0, peny: 0, pu: 0, puy: 0, kr: 0, kry: 0, pr: 0, pry: 0, ir: 0, iry: 0, td3: 0, tda: 0, fga: 0, fgm: 0, xpa: 0, xpm: 0, top: 0, plays: 0 };
    const pl = (tm, no) => P[tm + '-' + no] ??= { tm, no: +no, ra: 0, ry: 0, rl: null, rtd: 0, pa: 0, pc: 0, py: 0, ptd: 0, pi: 0, pl: null, sk: 0, sky: 0, re: 0, rey: 0, rel: null, retd: 0, tgt: 0, tk: 0, as: 0, ds: 0, int: 0, iry: 0, ff: 0, fr: 0, pd: 0, fum: 0, fl: 0, kr: 0, kry: 0, krl: null, pr: 0, pry: 0, prl: null, pu: 0, puy: 0, pul: null, xpa: 0, xpm: 0, fga: 0, fgm: 0, td: 0, pts: 0, bk: 0 };
    const mx = (o, k, v) => { if (o[k] == null || v > o[k]) o[k] = v; };
    const scoring = [], run = Object.fromEntries(ids.map(i => [i, 0]));
    if (g.plays.some(p => p.q > 4)) for (const id of ids) T[id].q.push(0); // overtime
    for (const p of g.plays) {
      const o = p.o, d = ids[0] === o ? ids[1] : ids[0], t = T[o], np = p.pen && p.pen.some(x => x.np && x.acc), x = p.p;
      for (const f of p.pen || []) if (f.acc) { T[f.tm].pen++; T[f.tm].peny += f.y; }
      if (p.sc) { const [tm, pts, how] = p.sc; T[tm].pts += pts; T[tm].q[Math.min(p.q, 5) - 1] += pts; run[tm] += pts; scoring.push({ p, tm, pts, how, s: [run[ids[0]], run[ids[1]]] }); if (pts === 6) { const who = scorer(p); if (who) { const s = pl(tm, who); s.td++; s.pts += 6; } } }
      if (p.fum) { const a = pl(p.fum.tm, p.fum.by); a.fum++; T[p.fum.tm].fum++; if (p.fum.rt !== p.fum.tm) { a.fl++; T[p.fum.tm].fl++; } pl(p.fum.rt, p.fum.rec).fr++; if (p.fum.ff != null) pl(p.fum.tm === o ? d : o, p.fum.ff).ff++; }
      if (p.k === 'run' || p.k === 'pass') {
        if (!np) {
          t.plays++; if (p.dn === 3) { t.tda++; if (p.fd) t.td3++; }
          if (p.k === 'run') { const r = pl(o, x.r); r.ra++; r.ry += p.y; mx(r, 'rl', p.y); t.ra++; t.ry += p.y; if (p.td && p.sc[0] === o) { r.rtd++; t.rtd++; } }
          else {
            const q = pl(o, x.q);
            if (p.c === 'sack') { q.sk++; q.sky -= p.y; t.sk++; t.sky -= p.y; }
            else {
              q.pa++; t.pa++; if (x.c != null) pl(o, x.c).tgt++;
              if (p.cmp) { const c = pl(o, x.c); q.pc++; q.py += p.y; mx(q, 'pl', p.y); t.pc++; t.py += p.y; c.re++; c.rey += p.y; mx(c, 'rel', p.y); if (p.td && p.sc[0] === o) { q.ptd++; t.ptd++; c.retd++; } }
              if (p.int) { q.pi++; t.pi++; const i = pl(d, x.i); i.int++; i.iry += p.ry || 0; T[d].ir++; T[d].iry += p.ry || 0; }
              if (p.pd) pl(d, p.pd).pd++;
            }
          }
          if (p.fd) { t.fd++; if (p.fdp && !(p.y >= p.ds)) t.fdx++; else if (p.k === 'run') t.fdr++; else t.fdp++; }
          const tk = p.int ? o : d; if (p.c === 'sack') pl(d, x.t[0]).ds++;
          if (x.t && !p.inc) x.t.forEach((n, i) => pl(tk, n)[i ? 'as' : 'tk']++);
        } else if (p.fd) { t.fd++; t.fdx++; }
      } else if (p.k === 'pen') { if (p.fd) { t.fd++; t.fdx++; } }
      else if (p.k === 'punt') {
        const k = pl(o, x.k); t.pu++; k.pu++; if (p.blk) { pl(d, p.blk).bk++; } else { t.puy += p.kd; k.puy += p.kd; mx(k, 'pul', p.kd); }
        if (p.ry != null) { const r = pl(d, x.r); r.pr++; r.pry += p.ry; mx(r, 'prl', p.ry); T[d].pr++; T[d].pry += p.ry; if (x.t) x.t.forEach(n => pl(o, n).tk++); }
      } else if (p.k === 'ko' || p.k === 'free') {
        if (p.ry != null && !p.on) { const r = pl(d, x.r); r.kr++; r.kry += p.ry; mx(r, 'krl', p.ry); T[d].kr++; T[d].kry += p.ry; if (x.t) x.t.forEach(n => pl(o, n).tk++); }
      } else if (p.k === 'pat') { const k = pl(o, x.k); t.xpa++; k.xpa++; if (p.ok) { t.xpm++; k.xpm++; k.pts++; } if (p.blk) pl(d, p.blk).bk++; }
      else if (p.k === 'fg') { const k = pl(o, x.k); t.fga++; k.fga++; if (p.ok) { t.fgm++; k.fgm++; k.pts += 3; } if (p.blk) pl(d, p.blk).bk++; }
    }
    const dr = drives(g); for (const r of dr) T[r.tm].top += r.time;
    return { T, P, scoring, drives: dr, ids };
  }
  // who carried the ball over on a touchdown
  function scorer(p) { const h = p.sc[2]; return h === 'RUN' ? p.p.r : h === 'PASS' ? p.p.c : h === 'IR' ? p.p.i : h === 'FR' ? p.fum.rec : p.p.r; }
  function drives(g) {
    const out = [], scr = p => p.k === 'run' || p.k === 'pass' || p.k === 'pen' || p.k === 'punt' || p.k === 'fg';
    let cur = null;
    g.plays.forEach((p, i) => {
      if (!scr(p)) { if (cur) { cur = null; } return; }
      if (!cur || cur.d !== p.d) { cur = { d: p.d, tm: p.o, q: p.q, t: p.t, yl: p.yl, from: i, n: 0, plays: 0, yds: 0, pen: 0 }; out.push(cur); }
      cur.to = i; if ((p.k === 'run' || p.k === 'pass') && !(p.pen && p.pen.some(x => x.np && x.acc))) { cur.plays++; }
      cur.last = p;
    });
    out.forEach((r, i) => {
      const p = r.last, nx = g.plays[r.to + 1], own = p.sc && p.sc[0] === r.tm;
      // yards from scrimmage plus penalties: where it ended less where it began
      let end;
      if (p.sc && own && p.td) end = 100; else if (p.sf) end = 0; else if (p.k === 'punt' || p.k === 'fg') end = p.yl; else if (p.int) end = p.yl; else if (p.fum && p.fum.rt !== r.tm) end = p.yl + p.y; else if (p.k === 'run' || p.k === 'pass') { const live = p.pen && p.pen.find(x => x.acc); end = p.yl + p.y + (live ? (live.tm === r.tm ? -live.y : live.y) : 0); } else end = p.yl + (p.pen ? (p.pen[0].tm === r.tm ? -p.pen[0].y : p.pen[0].y) : 0);
      r.end = end; r.yds = end - r.yl;
      r.res = own && p.td ? 'Touchdown' : p.k === 'fg' ? (p.ok ? 'Field goal' : p.blk ? 'Blocked field goal' : 'Missed field goal') : p.sf ? 'Safety' : p.k === 'punt' ? (p.blk ? 'Blocked punt' : p.qk ? 'Quick kick' : p.fum && p.fum.rt === r.tm ? 'Punt, recovered' : 'Punt') : p.int ? (p.td ? 'Interception, returned for touchdown' : 'Interception') : p.fum && p.fum.rt !== r.tm ? (p.td ? 'Fumble, returned for touchdown' : 'Fumble') : p.tod ? 'Downs' : p.q === 4 ? 'End of game' : 'End of half';
      r.eq = p.q; r.et = p.e; r.time = Math.max(0, elapsed(p.q, p.e) - elapsed(r.q, r.t));
    });
    return out;
  }
  // checks that the sums agree with each other; returns a list of problems
  function check(g) {
    const b = tally(g), bad = [], last = g.plays[g.plays.length - 1];
    b.ids.forEach((id, i) => {
      const t = b.T[id], ps = Object.values(b.P).filter(p => p.tm === id), sum = k => ps.reduce((a, p) => a + p[k], 0);
      const eq = (a, c, w) => { if (a !== c) bad.push(`${id} ${w}: ${a} vs ${c}`); };
      eq(t.pts, last.s[i], 'final score'); eq(t.q.reduce((a, c) => a + c), t.pts, 'quarters'); eq(sum('ry'), t.ry, 'rush yds'); eq(sum('ra'), t.ra, 'rushes');
      eq(sum('py'), sum('rey'), 'pass = receiving yds'); eq(sum('pc'), sum('re'), 'completions = catches'); eq(sum('ptd'), sum('retd'), 'pass TD = catch TD');
      eq(t.fdr + t.fdp + t.fdx, t.fd, 'first downs'); const saf = b.scoring.filter(s => s.tm === id && s.how === 'SF').length; eq(sum('pts') + saf * 2, t.pts, 'player points');
    });
    g.plays.forEach((p, i) => { const n = g.plays[i + 1]; if (!n) return; if (n.q === p.q && sec(n.t) > sec(p.e)) bad.push('clock runs backward at ' + p.n); if (p.yl < 1 || p.yl > 99) bad.push('ball off the field at ' + p.n); });
    g.plays.forEach((p, i) => { const n = g.plays[i + 1]; if (n && !p.end && ['run', 'pass'].includes(p.k) && ['run', 'pass', 'punt', 'fg'].includes(n.k) && p.o === n.o && n.q === p.q) { const np = p.pen && p.pen.find(x => x.acc); if (!np && n.yl !== p.yl + p.y) bad.push('spot does not follow at ' + n.n); if (!np && !p.fd && n.dn !== p.dn + 1) bad.push('down does not follow at ' + n.n); } });
    return bad;
  }
  // everything a box score page needs, from the plays
  function summary(g) { const b = tally(g); return { ids: b.ids, n: g.plays.length, T: b.T, P: b.P, drives: b.drives, scoring: b.scoring.map(({ p, tm, pts, how, s }) => ({ q: p.q, t: p.e, tm, how, s, o: p.o, y: how === 'KR' || how === 'PR' || how === 'IR' ? p.ry : how === 'FR' ? p.fum.y || 0 : p.y, kd: p.kd, k: p.p.k, by: p.p.q, who: how === 'SF' ? p.p.q ?? p.p.r : pts === 6 ? scorer(p) : undefined, tk: p.p.t?.[0] })) }; }
  root.Box = { summary, tally, drives, check, sec, mmss, elapsed, scorer };
})(typeof window !== 'undefined' ? window : globalThis);
