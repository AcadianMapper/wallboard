// Play-by-play engine. Input: two teams with depth charts, an era, a seed. Output: a list of plays.
// Nothing here writes totals: scores, box scores and standings are added up from the plays (js/box.js).
import { makeRng } from './rng.mjs';
import { ERAS } from './eras.mjs';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DIRS = ['L', 'M', 'R'];

export function simulate({ home, away, era = 1950, seed, light = () => 1, firstReceiver, unavailable = [], overtime = false }) {
  const R = makeRng(seed), E = ERAS[era];
  const T = { [home.id]: home, [away.id]: away }, other = id => id === home.id ? away.id : home.id;
  const plays = [], out = new Set(unavailable);
  const S = { q: 1, clk: E.quarter, score: { [home.id]: 0, [away.id]: 0 }, poss: null, yl: 0, dn: 0, ds: 0, hash: 'M', drive: 0, to: {}, running: false, warned: false };
  let p; // play being built
  // how each club turned up that day: a good or bad afternoon, and a little for playing at home
  const form = { [home.id]: R.norm(E.home, E.form), [away.id]: R.norm(-E.home, E.form) }, edgeOf = tm => form[tm] - form[other(tm)];

  // ---- personnel
  const pl = (tm, no) => T[tm].players[no];
  const up = (tm, slot) => { const d = T[tm].depth[slot]; return d.find(n => !out.has(tm + n)) ?? d[d.length - 1]; };
  const rate = (tm, no, k) => pl(tm, no)[k];
  const line = tm => { const s = T[tm].line.map(x => pl(tm, up(tm, x))); return s.reduce((a, x) => a + x.skl * .6 + x.pow * .4, 0) / s.length; };
  const front = tm => { const s = ['LDE', 'LDT', 'MG', 'RDT', 'RDE'].map(x => pl(tm, up(tm, x))); return s.reduce((a, x) => a + x.skl * .55 + x.pow * .45, 0) / s.length; };
  const backers = tm => { const s = ['LLB', 'MLB', 'RLB'].map(x => pl(tm, up(tm, x))); return s.reduce((a, x) => a + x.skl, 0) / s.length; };
  const secondary = tm => { const s = ['LDH', 'RDH', 'S'].map(x => pl(tm, up(tm, x))); return s.reduce((a, x) => a + x.skl * .6 + x.spd * .4, 0) / s.length; };
  const healthy = (tm, arr) => { const h = arr.filter(([n]) => !out.has(tm + n)); return h.length ? h : arr; };
  function tacklers(tm, where, dir) {
    const w = { line: { LDE: 3, LDT: 4, MG: 3.4, RDT: 4, RDE: 3, LLB: 3.4, MLB: 4, RLB: 3.2, LDH: .5, RDH: .5, S: .4 }, second: { LDE: .8, LDT: .9, MG: .6, RDT: .9, RDE: .8, LLB: 4, MLB: 4.6, RLB: 4, LDH: 2.4, RDH: 2.4, S: 2.2 }, deep: { LLB: .8, MLB: .7, RLB: .8, LDH: 5, RDH: 5, S: 5 } }[where];
    const side = { L: { RDE: 2, RDT: 1.6, RLB: 1.7, RDH: 1.9 }, R: { LDE: 2, LDT: 1.6, LLB: 1.7, LDH: 1.9 }, M: { MG: 1.5, MLB: 1.5, S: 1.3 } }[dir] || {};
    const e = Object.entries(w).map(([s, v]) => [up(tm, s), v * (side[s] || 1)]);
    const a = R.weighted(e), res = [a];
    if (R.chance(where === 'deep' ? .22 : .38)) { const b = R.weighted(e.filter(x => x[0] !== a)); if (b !== a) res.push(b); }
    return res;
  }
  const kickTackler = tm => { const t = T[tm].cover.filter(n => !out.has(tm + n)); return [R.pick(t)]; };

  // ---- clock
  const key = () => `${Math.floor(S.clk / 60)}:${String(S.clk % 60).padStart(2, '0')}`;
  function burn(sec) { S.clk = Math.max(0, S.clk - Math.round(sec)); }
  function runoff() { // time between plays while the clock runs
    if (!S.running) return;
    const d = S.score[S.poss] - S.score[other(S.poss)], late = (S.q === 4 || S.q === 2) && S.clk < 130;
    let t = R.int(...E.runPlayClock);
    if (late && d <= 0 && !(S.q === 2 && S.yl < 25)) t = R.int(13, 21);
    if (S.q === 4 && S.clk < 300 && d > 0) t = R.int(33, 40);
    // the trailing team stops the clock when it can
    if (S.clk < 120 && S.clk > 15 && (S.q === 2 || S.q === 4)) {
      const who = d < 0 ? S.poss : (S.q === 4 && d > 0 && d <= 16 ? other(S.poss) : (S.q === 2 && S.yl > 40 ? S.poss : null));
      if (who && S.to[who] > 0 && R.chance(.75)) { S.to[who]--; t = R.int(3, 6); S.pendingTO = who; }
    }
    if ((S.q === 2 || S.q === 4) && !S.warned && S.clk > 120 && S.clk - t <= 120) { S.warned = true; S.clk = 120; S.running = false; S.twoMin = true; return; }
    burn(t);
  }
  const expired = () => S.clk <= 0;

  // ---- records
  function begin(kind) {
    p = { n: plays.length + 1, d: S.drive, q: S.q, t: key(), o: S.poss, k: kind, dn: S.dn, ds: S.ds, yl: S.yl, h: S.hash, p: {} };
    if (S.twoMin) { p.w2 = 1; S.twoMin = false; }
    if (S.pendingTO) { p.to = S.pendingTO; S.pendingTO = null; }
    return p;
  }
  function commit() {
    p.e = key(); p.s = [S.score[away.id], S.score[home.id]];
    plays.push(p); return p;
  }
  function score(tm, pts, what) { S.score[tm] += pts; p.sc = [tm, pts, what]; }
  function injure(tm, nos, risk) {
    for (const no of nos) if (no != null && R.chance(risk)) {
      const sev = R.weighted([['short', 62], ['quarter', 24], ['game', 14]]);
      const part = R.pick(['knee', 'ankle', 'shoulder', 'ribs', 'hand', 'thigh', 'wind']);
      const what = part === 'wind' ? 'wind knocked out' : part;
      p.inj = { tm, no, what, sev: part === 'wind' ? 'short' : sev };
      const k = tm + no; out.add(k);
      back.push({ k, at: p.inj.sev === 'short' ? plays.length + R.int(3, 9) : p.inj.sev === 'quarter' ? plays.length + R.int(28, 50) : 9999 });
      return;
    }
  }
  const back = [];
  const recoverMen = () => { for (let i = back.length - 1; i >= 0; i--) if (back[i].at <= plays.length) { out.delete(back[i].k); back.splice(i, 1); } };

  // ---- field position helpers. yl is yards from the offense's own goal line.
  function newDrive(tm, yl, h = 'M') { S.poss = tm; S.yl = clamp(Math.round(yl), 1, 99); S.dn = 1; S.ds = Math.min(10, 100 - S.yl); S.hash = h; S.drive++; S.running = false; }
  const hashAfter = (dir, y) => R.chance(.3) ? S.hash : dir === 'L' ? 'L' : dir === 'R' ? 'R' : R.pick(DIRS);

  // after a live play by the offense that ended at yl `to`, in possession of the offense
  function advance(to, stopClock) {
    const gain = to - p.yl;
    S.yl = to; S.running = !stopClock;
    if (gain >= S.ds) { p.fd = 1; S.dn = 1; S.ds = Math.min(10, 100 - to); }
    else { S.dn++; S.ds -= gain; if (S.dn > 4) { p.tod = 1; const t = other(S.poss); commit(); newDrive(t, 100 - to, S.hash); return true; } }
    return false;
  }

  // ---- kicks
  function kickoff(tm, from = E.kickoffFrom, free) {
    S.poss = tm; S.dn = 0; S.ds = 0; S.yl = from; S.hash = 'M';
    const rec = other(tm), k = up(tm, 'K'), deficit = S.score[rec] - S.score[tm];
    begin(free ? 'free' : 'ko'); p.d = S.drive + 1; p.p.k = k; p.f = 'Kickoff';
    if (!free && S.q === 4 && S.clk < 240 && deficit > 0 && deficit < 17) { // onside
      const got = R.chance(.18), y = R.int(10, 15); p.on = 1; p.kd = y; burn(R.int(3, 6));
      p.rt = got ? tm : rec; p.p.r = got ? R.pick(T[tm].cover) : up(rec, 'FB'); p.ry = 0; p.end = [p.rt, got ? from + y : 100 - from - y];
      commit(); newDrive(p.rt, p.end[1]); S.fresh = true; return;
    }
    let dist = R.norm(52 + (rate(tm, k, 'pow') - 80) * .25 + (free ? 4 : 0), 7), land = clamp(Math.round(from + dist), from + 18, 112);
    p.kd = Math.min(land, 100) - from;
    if (land >= 103 || (land >= 100 && R.chance(.6))) { p.tb = 1; commit(); newDrive(rec, E.touchback); S.fresh = true; return; }
    land = Math.min(land, 100);
    const r = R.weighted(healthy(rec, T[rec].kr)); p.p.r = r; p.rt = rec;
    let ry = Math.round(clamp(R.norm(20 + (rate(rec, r, 'spd') - 78) * .3, 7) + (R.chance(.05) ? R.exp(22) : 0), 2, 110));
    const start = 100 - land; let end = start + ry;
    burn(R.int(4, 6) + ry / 9);
    if (end >= 100) { p.ry = 100 - start; p.end = [rec, 100]; p.td = 1; score(rec, 6, 'KR'); S.drive++; commit(); pat(rec); return; }
    p.ry = ry; p.p.t = kickTackler(tm);
    returnEnd(rec, tm, r, end, start);
  }
  // shared ending for kick and punt returns: fumbles, clipping, injuries
  function returnEnd(rec, kicking, r, end, start) {
    if (R.chance(E.fumbleReturn * (2 - light(S)))) {
      const lost = R.chance(.45); p.fum = { by: r, tm: rec, ff: p.p.t[0], rec: lost ? R.pick(T[kicking].cover) : r, rt: lost ? kicking : rec, y: 0 };
      if (lost) { S.drive++; p.end = [kicking, 100 - end]; commit(); S.drive--; newDrive(kicking, 100 - end); S.fresh = true; return; }
    }
    if (end > start + 8 && R.chance(E.pen.ret)) {
      const y = Math.min(15, Math.floor(end / 2)); end -= y; p.pen = [{ tm: rec, no: R.pick(T[rec].cover), c: 'Clipping', y, acc: 1, live: 1 }];
    }
    injure(rec, [r], .010);
    p.end = [rec, end]; commit(); newDrive(rec, end, R.pick(DIRS)); S.fresh = true;
  }
  function pat(tm) {
    if (S.q > 4) { S.next = null; return; } // sudden death: the touchdown ended it
    const k = up(tm, 'K'), h = up(tm, 'HOLD'); S.poss = tm; S.dn = 0; S.ds = 0; S.yl = 98; S.hash = 'M';
    begin('pat'); p.f = 'Placement'; p.p.k = k; p.p.h = h; p.df = 'Seven-man rush';
    const v = R(), g = E.patGood + (rate(tm, k, 'skl') - 68) * .002 - (1 - light(S)) * .05;
    if (v < g) { p.ok = 1; score(tm, 1, 'PAT'); } else if (v > .965) { p.blk = R.weighted(T[other(tm)].blockers.map(n => [n, 1])); } else p.miss = R.pick(['left', 'right', 'low']);
    commit();
    if (!expired() || S.q === 1 || S.q === 3) S.next = ['ko', tm]; else S.next = null;
  }
  function punt(quick) {
    const tm = S.poss, rec = other(tm), k = quick ? up(tm, 'TB') : up(tm, 'P');
    runoff(); if (expired()) return;
    begin('punt'); p.f = quick ? T[tm].base : 'Punt formation'; p.p.k = k; if (quick) p.qk = 1;
    p.df = quick ? callD(tm) : 'Return formation';
    if (!quick && R.chance(.017)) {
      const b = R.weighted(T[rec].blockers.map(n => [n, 1])); p.blk = b; burn(6);
      let spot = clamp(S.yl - R.int(6, 13), 0, 90);
      if (spot <= 0) { p.end = [tm, 0]; p.sf = 1; score(rec, 2, 'SF'); commit(); S.next = ['free', tm]; return; }
      p.end = [rec, 100 - spot]; commit(); newDrive(rec, 100 - spot); return;
    }
    const aim = Math.min(E.puntGross + (rate(tm, k, 'skl') - 74) * .25 + (quick ? 2 : 0), 112 - S.yl);
    let d = Math.round(clamp(R.norm(aim, quick ? 11 : 8), 12, 75));
    burn(R.int(5, 8)); p.kd = d;
    let land = S.yl + d;
    if (land >= 100) { p.kd = 100 - S.yl; p.tb = 1; p.end = [rec, 20]; commit(); newDrive(rec, E.touchback); return; }
    const start = 100 - land, style = quick ? 'dead' : R.weighted([['ret', start < 6 ? 2 : 52], ['fc', 14], ['oob', 17], ['dead', 17]]);
    if (style !== 'ret') {
      if (quick) { const roll = Math.min(R.int(0, 12), start - 1); p.kd += Math.max(0, roll); land += Math.max(0, roll); }
      p[style === 'dead' ? 'down' : style] = 1;
      if (style === 'fc') p.p.r = R.weighted(healthy(rec, T[rec].pr));
      p.end = [rec, 100 - land]; commit(); newDrive(rec, 100 - land, style === 'oob' ? R.pick(['L', 'R']) : 'M'); return;
    }
    const r = R.weighted(healthy(rec, T[rec].pr)); p.p.r = r; p.rt = rec;
    if (R.chance(E.muffPunt * (2.4 - 1.4 * light(S)))) { // dropped catch
      const lost = R.chance(.5); p.p.t = []; p.ry = 0; p.muff = 1;
      p.fum = { by: r, tm: rec, ff: null, rec: lost ? R.pick(T[tm].cover) : r, rt: lost ? tm : rec, y: 0 };
      if (lost) { p.end = [tm, land]; commit(); newDrive(tm, land); } else { p.end = [rec, start]; commit(); newDrive(rec, start); }
      return;
    }
    let ry = Math.round(Math.max(-2, R.norm(6, 6) + (R.chance(.07) ? R.exp(24) : 0) + (rate(rec, r, 'spd') - 78) * .12));
    let end = start + ry; burn(Math.max(0, ry) / 8);
    if (end >= 100) { p.ry = 100 - start; p.end = [rec, 100]; p.td = 1; S.drive++; score(rec, 6, 'PR'); commit(); pat(rec); return; }
    end = Math.max(1, end); p.ry = end - start; p.p.t = kickTackler(tm); returnEnd(rec, tm, r, end, start);
  }
  function fieldGoal() {
    const tm = S.poss, rec = other(tm), k = up(tm, 'K'); runoff(); if (expired()) return;
    begin('fg'); p.f = 'Placement'; p.df = 'Seven-man rush'; p.p.k = k; p.p.h = up(tm, 'HOLD');
    const len = 100 - S.yl + 7; p.kd = len; burn(5);
    const g = clamp(1.16 - len * .0195 + (rate(tm, k, 'skl') - 68) * .008 - (1 - light(S)) * .2, .04, .95);
    if (R.chance(.05)) { p.blk = R.weighted(T[rec].blockers.map(n => [n, 1])); p.end = [rec, clamp(100 - S.yl + 7, 1, 99)]; commit(); newDrive(rec, p.end[1]); return; }
    if (R.chance(g)) { p.ok = 1; score(tm, 3, 'FG'); commit(); S.next = ['ko', tm]; return; }
    p.miss = len > 42 ? R.pick(['short', 'short', 'left', 'right']) : R.pick(['left', 'right']);
    p.end = [rec, 20]; commit(); newDrive(rec, 20);
  }

  // ---- defensive call
  function callD(tm) {
    const d = T[other(tm)].defenses; if (S.yl >= 96) return 'Goal-line 7-diamond';
    const long = S.ds >= 8 && S.dn >= 2; return R.weighted(long ? d.pass : S.ds <= 2 ? d.short : d.normal);
  }

  // ---- scrimmage
  function scrimmage() {
    recoverMen();
    const tm = S.poss, df = other(tm), t = T[tm];
    const d = S.score[tm] - S.score[df], toGo = 100 - S.yl, secs = S.clk, lt = light(S);
    const desperate = (S.q === 4 && d < 0 && secs < 420) || (S.q === 2 && secs < 110 && S.yl > 30);
    // a last-seconds placement to tie or win, on any down
    if (S.q === 4 && S.clk <= 12 && d <= 0 && d >= -3 && toGo + 7 <= 44) return fieldGoal();
    if (S.dn === 4) {
      const must = S.q === 4 && d < 0 && secs < 260 && !(d >= -3 && toGo < 32);
      const hopeless = d <= -17 && S.q >= 3; // a field goal is no use to a side that far behind
      const sneak = S.ds <= 1 && toGo > 1 && toGo < 48 && R.chance(.42);
      const fgLen = toGo + 7;
      if (!must && !sneak) {
        if (fgLen <= 39 && !hopeless && !(d < -3 && S.q === 4 && secs < 400) && R.chance(toGo <= 2 ? .3 : .75)) return fieldGoal();
        if (toGo > 36 || (toGo > 31 && S.ds > 6)) return punt();
      }
    }
    if (S.dn === 3 && S.ds >= 9 && S.yl < 45 && t.quickKick && !desperate && !(S.q === 4 && (d <= 0 || secs < 240)) && !(S.q === 2 && secs < 120) && R.chance(t.quickKick)) return punt(true);
    runoff(); if (expired()) return;
    // kneel it out: the quarterback falls on the ball
    if (S.q === 4 && d > 0 && S.clk < 75 && S.dn < 4 && T[df] && S.to[df] === 0) {
      begin('run'); p.f = t.base; p.df = 'Goal-line 7-diamond'; p.dir = 'M'; p.c = 'kneel'; p.p.r = up(tm, t.passer); p.p.t = []; p.y = Math.max(1, S.yl - 1) - S.yl; burn(4);
      if (!advance(Math.max(1, S.yl - 1), false)) commit(); return;
    }
    begin('run');
    p.f = R.weighted(S.yl >= 95 || S.ds <= 1 ? t.forms.short : t.forms.normal); p.df = callD(tm);
    // ---- before the snap
    if (R.chance(E.pen.pre)) {
      const offn = R.chance(.58), g = offn ? tm : df, c = offn ? R.weighted([['Backfield in motion', 5], ['Offside', 4], ['Too much time', 1.3]]) : 'Offside';
      let y = offn ? Math.min(5, Math.floor(S.yl / 2)) : Math.min(5, Math.floor(toGo / 2)); if (y < 1) y = 1;
      const no = c === 'Backfield in motion' ? R.weighted(healthy(tm, t.runners)) : offn ? up(tm, R.pick(t.line)) : up(df, R.pick(['LDE', 'LDT', 'MG', 'RDT', 'RDE']));
      p.k = 'pen'; p.y = 0; p.pen = [{ tm: g, no: c === 'Too much time' ? null : no, c, y, acc: 1, np: 1 }]; S.running = false;
      penaltyYards(offn ? -y : y); commit(); return;
    }
    // ---- the call
    let passP = t.passRate * E.passShare + (S.dn === 2 && S.ds >= 8 ? .12 : 0) + (S.dn === 3 ? (S.ds >= 7 ? .42 : S.ds >= 4 ? .22 : -.16) : 0) + (S.ds <= 2 && S.dn > 1 ? -.12 : 0) + (toGo < 6 ? -.12 : 0) + (S.yl < 12 ? -.17 : 0);
    if (S.dn === 4) passP = S.ds <= 2 ? .2 : .85;
    if (desperate) passP = Math.max(passP, d < -8 || secs < 150 ? .82 : .62); if (S.q === 4 && d > 0 && secs < 420) passP *= .35;
    passP -= (1 - lt) * .16;
    const isPass = R.chance(clamp(passP, .03, .95)), def5 = /5-2|Umbrella/.test(p.df);
    if (R.chance(E.badSnap * (t.directSnap ? 1.7 : 1) * (2 - lt))) return loose('snap');
    if (isPass) pass(tm, df, def5, lt); else run(tm, df, def5);
  }
  function penaltyYards(y, auto) { // from the previous spot, same down
    S.yl = clamp(S.yl + y, 1, 99);
    if (auto || y >= S.ds) { S.dn = 1; S.ds = Math.min(10, 100 - S.yl); p.fd = p.fd || 1; p.fdp = 1; } else S.ds = Math.min(S.ds - y, 100 - S.yl);
  }
  function loose(kind) { // bad snap
    const tm = S.poss, df = other(tm), who = up(tm, T[tm].passer), back = R.int(3, 11), spot = S.yl - back; p.c = 'snap'; p.p.r = who; p.p.t = [];
    burn(5); const lost = R.chance(.5), pick = lost ? up(df, R.pick(['LDE', 'LDT', 'MG', 'RDT', 'RDE', 'LLB'])) : who;
    p.y = Math.max(spot, 0) - S.yl; p.fum = { by: who, tm, ff: null, rec: pick, rt: lost ? df : tm, y: 0, snap: 1 }; finishGround(tm, df, Math.max(0, spot), false);
  }

  function run(tm, df, def5) {
    const t = T[tm], r = R.weighted(healthy(tm, t.runners.map(([n, w]) => [n, S.ds <= 2 && pl(tm, n).pos === 'FB' ? w * 1.9 : w]))), P = pl(tm, r);
    const c = R.weighted(t.runCalls[P.pos] || t.runCalls.any), dir = /dive|sneak|wedge|trap|draw/.test(c) ? R.weighted([['M', 5], ['L', 2], ['R', 2]]) : R.weighted([['L', t.strong === 'L' ? 6 : 4], ['R', t.strong === 'R' ? 6 : 4]]);
    const wide = /sweep|reverse|pitch|wide/.test(c);
    p.c = c; p.dir = dir; p.p.r = r;
    if (!wide || R.chance(.5)) { const side = dir === 'L' ? [t.line[0], t.line[1]] : dir === 'R' ? [t.line[3], t.line[4]] : [t.line[1], t.line[2], t.line[3]]; p.p.b = up(tm, wide ? R.pick([t.line[1], t.line[3], 'FB']) : R.pick(side)); if (p.p.b === r) delete p.p.b; }
    const edge = (line(tm) - front(df)) * .06 + edgeOf(tm) * .09 + (P.skl * .5 + (wide ? P.spd : P.pow) * .5 - 72) * .04 + (def5 ? .55 : -.15) + (S.yl >= 85 ? E.nearGoal[0] : 0);
    let y, u = R();
    const stuff = clamp(.185 - edge * .05 + (wide ? .05 : 0), .07, .4);
    if (u < stuff) y = -Math.round(R.exp(wide ? 3 : 1.6)); else if (u < stuff + .09) y = 0;
    else { y = Math.max(1, Math.round(.6 + R.exp(E.runMean + edge + (wide ? .9 : 0)))); if (R.chance(E.breakaway + (P.spd - 74) * .0012)) y += Math.round(6 + R.exp(13)); }
    y = clamp(y, -9, 100 - S.yl);
    burn(4 + Math.max(0, y) / 7);
    p.p.t = tacklers(df, y <= 3 ? 'line' : y <= 11 ? 'second' : 'deep', dir);
    liveFoul(tm, df, y, 'run', () => {
      let to = S.yl + y; p.y = y;
      const fz = E.fumbleRun * (1.9 - .9 * light(S)) * (1 + (70 - P.skl) * .012);
      if (to < 100 && R.chance(fz)) { const lost = R.chance(E.defRecover); p.fum = { by: r, tm, ff: p.p.t[0], rec: lost ? p.p.t[1] ?? R.pick(['LLB', 'MLB', 'RLB', 'MG', 'LDT'].map(s => up(df, s))) : up(tm, R.pick(t.line)), rt: lost ? df : tm, y: 0 }; }
      if (wide && to < 100 && R.chance(.16)) p.oob = 1;
      S.hash = hashAfter(dir, y); finishGround(tm, df, to, p.oob);
    });
  }
  // fumbles, touchdowns, safeties and ordinary tackles, for runs, catches and sacks
  function finishGround(tm, df, to, oob) {
    const f = p.fum;
    if (to >= 100) { p.y = 100 - p.yl; p.td = 1; p.p.t = []; if (!p.pen) delete p.fum; score(tm, 6, p.k === 'pass' ? 'PASS' : 'RUN'); p.fd = 1; commit(); pat(tm); return; }
    if (to <= 0) {
      p.y = -p.yl;
      if (f && f.rt === df) { p.end = [df, 100]; p.td = 1; score(df, 6, 'FR'); commit(); S.drive++; pat(df); return; }
      p.sf = 1; score(df, 2, 'SF'); commit(); S.next = ['free', tm]; return;
    }
    if (f && f.rt === df) {
      let adv = R.chance(.3) ? Math.round(R.exp(9)) : 0; adv = Math.min(adv, to); f.y = adv; burn(2 + adv / 7);
      if (to - adv <= 0) { f.y = to; p.end = [df, 100]; p.td = 1; score(df, 6, 'FR'); commit(); S.drive++; pat(df); return; }
      const ny = 100 - to + adv; p.end = [df, ny]; commit(); newDrive(df, ny, R.pick(DIRS)); return;
    }
    injure(tm, [p.p.r ?? p.p.c ?? p.p.q], .011); if (!p.inj) injure(df, p.p.t || [], .007);
    if (!advance(to, oob)) commit();
  }

  function pass(tm, df, def5, lt) {
    const t = T[tm], q = R.weighted(healthy(tm, t.passers)), Q = pl(tm, q), need = S.ds; p.k = 'pass'; p.p.q = q; p.c = 'pass';
    const rush = front(df), prot = line(tm), toGo = 100 - S.yl;
    const sackP = clamp(E.sack + (rush - prot) * .005 - edgeOf(tm) * .002 + (t.directSnap ? -.006 : 0), .03, .2);
    if (R.chance(sackP)) {
      const y = -Math.min(S.yl, Math.max(1, Math.round(R.norm(8, 3.6)))); p.c = 'sack'; p.y = y; p.dir = 'M'; burn(6);
      const s = R.weighted([['LDE', 4], ['RDE', 4], ['LDT', 2.6], ['RDT', 2.4], ['MG', 2], ['LLB', 1], ['RLB', 1]].map(([x, w]) => [up(df, x), w * (pl(df, up(df, x)).skl / 72) ** 3])); p.p.t = [s]; p.p.r = null; delete p.p.r;
      if (R.chance(E.fumbleSack * (1.6 - .6 * lt))) { const lost = R.chance(.55); p.fum = { by: q, tm, ff: s, rec: lost ? up(df, R.pick(['LDT', 'RDT', 'MG', 'LLB', 'MLB'])) : up(tm, R.pick([...t.line, 'FB'])), rt: lost ? df : tm, y: 0 }; }
      finishGround(tm, df, S.yl + y, false); return;
    }
    // now and then the passer runs for it
    if (R.chance(.045 + (Q.spd - 55) * .002)) { p.k = 'run'; p.c = 'scramble'; delete p.p.q; p.p.r = q; p.dir = R.pick(['L', 'R']); const y = clamp(Math.round(R.exp(6.5)) - 1, -2, toGo); p.p.t = tacklers(df, y < 4 ? 'line' : 'second', p.dir); p.y = y; burn(7); if (R.chance(.25) && y < toGo) p.oob = 1; finishGround(tm, df, S.yl + y, p.oob); return; }
    const E_ = E.routes, rt = R.weighted(Object.entries(E_).map(([k, v]) => [k, v[0] * (k === 'deep' ? (toGo < 25 ? .1 : lt) * (t.deep || 1) : k === 'middle' ? (toGo < 14 ? .3 : 1) : 1) * (need >= 10 && S.dn === 3 && (k === 'middle' || k === 'deep') ? 1.5 : 1)]));
    const c = R.weighted(healthy(tm, t.targets.map(([n, w, pref]) => [n, w * (pref && pref.includes(rt) ? 2.2 : 1)]))), C = pl(tm, c);
    p.rt_ = rt; p.dir = R.weighted([['L', 4], ['R', 4], ['M', rt === 'flat' ? .2 : 2.6]]);
    p.p.c = c;
    const edge = (Q.skl - 73) * .007 + (C.skl - 74) * .006 - (secondary(df) - 74) * .008 + edgeOf(tm) * .007 + (toGo <= 20 ? E.nearGoal[1] : 0) + (def5 ? -.03 : .03) - (1 - lt) * .13;
    const comp = clamp(E_[rt][1] + edge, .08, .85);
    const intP = clamp(E.int * (rt === 'deep' ? 1.5 : rt === 'middle' ? 1.2 : rt === 'short' ? .95 : .55) - (Q.skl - 73) * .0016 - edgeOf(tm) * .0014 + (1 - lt) * .02 + (S.q === 4 && S.score[tm] < S.score[df] && S.clk < 300 ? .025 : 0), .015, .25);
    const air = Math.min({ screen: -2, flat: R.int(0, 5), short: R.int(5, 11), middle: R.int(11, 20), deep: R.int(23, 42) }[rt], toGo + 6), u = R();
    if (u < intP) {
      burn(6); const back = { screen: ['LDE', 'RDE', 'MG', 'LLB'], flat: ['LLB', 'RLB', 'LDH', 'RDH'], short: ['LLB', 'MLB', 'RLB', 'LDH', 'RDH'], middle: ['MLB', 'S', 'LDH', 'RDH'], deep: ['S', 'S', 'LDH', 'RDH'] }[rt];
      const i = up(df, R.pick(back)); p.int = 1; p.p.i = i; p.y = 0; p.air = Math.max(air, -3);
      const spot = S.yl + p.air; // offense yards
      if (spot >= 100) { p.ry = 0; p.tb = 1; p.end = [df, 20]; commit(); newDrive(df, 20); return; }
      let ry = Math.max(0, Math.round(R.exp(rt === 'deep' ? 9 : 12) + (R.chance(.07) ? R.exp(28) : 0))), st = 100 - spot, en = st + ry; burn(ry / 7);
      if (en >= 100) { p.ry = 100 - st; p.end = [df, 100]; p.td = 1; score(df, 6, 'IR'); commit(); S.drive++; pat(df); return; }
      p.ry = ry; p.p.t = [R.weighted([[c, 3], [q, 1.2], [up(tm, t.line[2]), 1], [up(tm, 'FB'), 1.3], [up(tm, t.line[0]), 1]])]; p.end = [df, en]; commit(); newDrive(df, en, R.pick(DIRS)); return;
    }
    // interference, called at the spot
    if (rt !== 'screen' && R.chance(.011 + (rt === 'deep' ? .02 : 0))) {
      const no = up(df, R.pick(['LDH', 'RDH', 'S', 'RLB'])), y = clamp(air, 3, toGo - 1); p.air = air; p.y = 0; p.inc = 1; p.pen = [{ tm: df, no, c: 'Pass interference', y, acc: 1, np: 1 }]; burn(6); S.running = false;
      penaltyYards(y, true); commit(); return;
    }
    if (u < intP + comp) {
      const mean = E_[rt][2], yac = Math.round(R.exp({ screen: 8.5, flat: 4.6, short: 3.4, middle: 3.8, deep: 9 }[rt] * (C.spd / 74)) + (R.chance(.06) ? R.exp(20) : 0));
      let y = clamp(air + yac, -4, toGo); if (rt === 'screen' && R.chance(.2)) y = -R.int(0, 4);
      burn(6 + Math.max(0, y) / 8);
      p.p.t = tacklers(df, y < 5 ? 'second' : 'deep', p.dir);
      liveFoul(tm, df, y, 'pass', () => {
        p.y = y; p.cmp = 1; p.air = Math.min(air, y); const to = S.yl + y;
        if (to < 100 && R.chance(E.fumbleCatch * (1.6 - .6 * lt))) { const lost = R.chance(E.defRecover); p.fum = { by: c, tm, ff: p.p.t[0], rec: lost ? p.p.t[1] ?? R.pick(['LDH', 'RDH', 'S', 'MLB'].map(s => up(df, s))) : c, rt: lost ? df : tm, y: 0 }; }
        if (to < 100 && p.dir !== 'M' && R.chance(.24)) p.oob = 1;
        S.hash = hashAfter(p.dir, y); finishGround(tm, df, to, p.oob);
      }); return;
    }
    burn(R.int(...E.incClock));
    liveFoul(tm, df, 0, 'inc', () => {
      p.y = 0; p.inc = 1; p.air = air; const v = R();
      if (v < .30) { p.pd = up(df, R.pick(rt === 'deep' ? ['LDH', 'RDH', 'S'] : ['LDH', 'RDH', 'LLB', 'MLB', 'RLB'])); } else if (v < .40) p.drop = 1; else p.off = R.pick(['high', 'low', 'wide', 'long', 'behind', 'hurried']);
      if (p.off === 'hurried') p.p.t = [up(df, R.pick(['LDE', 'RDE', 'LDT', 'RDT']))]; else delete p.p.t;
      S.running = false; if (S.dn === 4) { p.tod = 1; const nyl = 100 - S.yl; commit(); newDrive(df, nyl, S.hash); } else { S.dn++; commit(); }
    });
  }

  // a foul during the play: the other captain takes whichever outcome helps his side
  function liveFoul(tm, df, y, kind, normal) {
    const toGo = 100 - S.yl, t = T[tm];
    if (R.chance(E.pen.off)) {
      const c = kind === 'run' ? R.weighted([['Holding', 6], ['Clipping', 2], ['Illegal use of hands', 2]]) : R.weighted([['Holding', 7], ['Ineligible receiver downfield', 1.5]]);
      const amt = Math.min(15, Math.max(1, Math.floor(S.yl / 2))), no = up(tm, R.pick(t.line));
      if (kind === 'inc' ? S.dn < 3 && R.chance(.6) : y > -3) { // taken; the play does not count
        p.y = 0; p.was = y; if (kind !== 'run') p.p0 = 1; p.pen = [{ tm, no, c, y: amt, acc: 1, np: 1 }]; S.running = false; penaltyYards(-amt); commit(); return;
      }
      p.pen = [{ tm, no, c, y: amt, acc: 0 }]; return normal();
    }
    if (R.chance(E.pen.def)) {
      const c = kind === 'run' ? R.weighted([['Offside', 5], ['Unnecessary roughness', 2.4]]) : R.weighted([['Offside', 4], ['Defensive holding', 3], ['Roughing the passer', 1.6]]);
      const big = /rough/i.test(c), hold = c === 'Defensive holding', amt = Math.max(1, Math.min(big ? 15 : 5, Math.floor((toGo - (big ? Math.max(y, 0) : 0)) / 2)));
      const no = hold ? up(df, R.pick(['LDH', 'RDH', 'S', 'LLB'])) : up(df, R.pick(['LDE', 'LDT', 'MG', 'RDT', 'RDE', 'MLB']));
      if (!big) {
        if (y >= Math.max(5, Math.min(S.ds, 5)) || y >= S.ds) { p.pen = [{ tm: df, no, c, y: amt, acc: 0 }]; return normal(); }
        p.y = 0; p.was = y; if (kind !== 'run') p.p0 = 1; p.pen = [{ tm: df, no, c, y: amt, acc: 1, np: 1 }]; S.running = false; penaltyYards(amt, hold); commit(); return;
      }
      if (kind !== 'inc' && S.yl + y >= 100) return normal();
      // fifteen from where the play ended, and a first down
      const end = S.yl + Math.max(y, 0); p.y = y; if (kind === 'pass') { p.cmp = 1; p.air = y; } else if (kind === 'inc') { p.inc = 1; p.off = 'hurried'; p.y = 0; }
      const gain = kind === 'inc' ? 0 : y; p.pen = [{ tm: df, no, c, y: amt, acc: 1 }]; S.running = false; if (gain >= S.ds) p.fd = 1; else p.fdp = 1; p.fd = 1;
      S.yl = clamp((kind === 'inc' ? S.yl : S.yl + gain) + amt, 1, 99); S.dn = 1; S.ds = Math.min(10, 100 - S.yl); commit(); return;
    }
    normal();
  }

  // ---- the game
  const rec = firstReceiver, kicker = other(rec);
  for (S.q = 1; S.q <= 4; S.q++) {
    S.clk = E.quarter;
    if (S.q === 1 || S.q === 3) { S.to = { [home.id]: E.timeouts, [away.id]: E.timeouts }; S.warned = false; S.running = false; S.next = ['ko', S.q === 1 ? kicker : rec]; }
    else S.running = false;
    let guard = 0;
    while (guard++ < 400) {
      if (S.next) { if (expired()) { if (S.q === 2 || S.q === 4) { S.next = null; break; } break; } const [k, tm] = S.next; S.next = null; kickoff(tm, k === 'free' ? 20 : E.kickoffFrom, k === 'free'); continue; }
      if (expired()) break;
      scrimmage();
    }
  }
  // title and playoff games only: first score wins, after a new toss
  if (overtime) for (; S.score[home.id] === S.score[away.id]; S.q++) { // S.q is already 5
    S.clk = E.quarter; S.to = { [home.id]: E.timeouts, [away.id]: E.timeouts }; S.warned = false; S.running = false; S.next = ['ko', R.pick([home.id, away.id])];
    while (S.score[home.id] === S.score[away.id] && !expired()) { if (S.next) { const [k, tm] = S.next; S.next = null; kickoff(tm, E.kickoffFrom, k === 'free'); } else scrimmage(); }
  }
  return { plays, score: { ...S.score } };
}
