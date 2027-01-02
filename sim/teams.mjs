// Rosters come from data/rosters; depth charts and play-calling habits are set here per team and year.
import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
export function roster(id, year) {
  const o = {}; let i = 0;
  for (const l of fs.readFileSync(`${root}data/rosters/${year}-${id}.psv`, 'utf8').split('\n')) {
    if (!l || l[0] === '#') continue;
    const [no, name, pos, ht, wt, born, home, college, exp, salary, r, bio] = l.split('|'), [spd, pow, skl] = r.split('/').map(Number);
    o[no] = { no: +no, name, pos, ht, wt: +wt, born, home, college, exp, salary: +salary, spd, pow, skl, bio }; Object.defineProperty(o[no], 'at', { value: i++ });
  }
  return o;
}
const SETUP = {
  '1950-BUF': {
    base: 'T formation', strong: 'R', passRate: .445, deep: 1.1, quickKick: .03, directSnap: false, passer: 'QB',
    line: ['LT', 'LG', 'C', 'RG', 'RT'], LE: 'LE',
    depth: { QB: [12, 17], LH: [24, 31], RH: [26, 43], FB: [35, 39], LE: [80, 84], RE: [88, 84], LT: [74, 71], LG: [64, 63], C: [52, 58], RG: [66, 63], RT: [77, 71],
      LDE: [85, 89], LDT: [78, 71], MG: [67, 63], RDT: [70, 71], RDE: [81, 89], LLB: [55, 41], MLB: [53, 58], RLB: [41, 39], LDH: [21, 47], RDH: [28, 47], S: [46, 47],
      K: [35, 46], P: [46, 12], HOLD: [17, 12], TB: [12, 17] },
    passers: [[12, 92], [17, 8]], runners: [[35, 33], [24, 27], [31, 18], [26, 9], [39, 9], [43, 6]],
    targets: [[80, 30, ['middle', 'deep']], [26, 20, ['short', 'deep']], [88, 15, ['short']], [24, 13, ['flat', 'screen']], [35, 6, ['flat', 'screen']], [31, 6, ['flat', 'screen']], [84, 5, ['short']], [43, 4, ['flat', 'deep']]],
    runCalls: { FB: [['fullback dive', 5], ['trap', 4], ['off-tackle slant', 3], ['draw', 1.4]], any: [['quick dive', 4], ['off-tackle slant', 4], ['pitch-out wide', 3], ['end sweep', 2.6], ['counter trap', 2], ['end reverse', .6]] },
    forms: { normal: [['T formation', 58], ['T, right half flanked', 26], ['T, left half in motion', 12], ['Wing T', 4]], short: [['Tight T', 70], ['T formation', 30]] },
    defenses: { normal: [['5-3-2-1', 48], ['5-2-4 Eagle', 34], ['6-2-2-1', 18]], pass: [['5-2-4 Eagle', 64], ['5-3-2-1', 30], ['6-2-2-1', 6]], short: [['6-2-2-1', 62], ['5-3-2-1', 38]] },
    kr: [[24, 5], [43, 5], [31, 3]], pr: [[21, 5], [43, 4], [47, 1]], cover: [89, 71, 39, 55, 41, 47, 84, 63, 28, 58], blockers: [85, 81, 78, 28, 70]
  },
  '1950-MIN': {
    base: 'Single wing, unbalanced right', strong: 'R', passRate: .335, deep: .9, quickKick: .30, directSnap: true, passer: 'TB',
    line: ['LT', 'LG', 'C', 'RG', 'RT'], LE: 'LE',
    depth: { TB: [40, 33], FB: [36, 30], WB: [27, 20], BB: [15, 18], LE: [82, 83], RE: [87, 83], LT: [76, 72], LG: [61, 65], C: [50, 54], RG: [69, 65], RT: [75, 72],
      LDE: [86, 85], LDT: [79, 72], MG: [62, 65], RDT: [73, 72], RDE: [88, 85], LLB: [56, 45], MLB: [51, 54], RLB: [45, 18], LDH: [22, 42], RDH: [25, 42], S: [48, 42],
      K: [69, 33], P: [40, 48], HOLD: [33, 15], QB: [40, 33] },
    passers: [[40, 76], [33, 20], [36, 4]], runners: [[40, 32], [36, 27], [27, 16], [33, 9], [30, 12], [20, 4]],
    targets: [[82, 31, ['middle', 'short']], [87, 20, ['deep', 'middle']], [27, 22, ['flat', 'deep', 'short']], [15, 8, ['flat', 'screen']], [36, 6, ['screen', 'flat']], [30, 5, ['screen', 'flat']], [83, 4, ['short']], [20, 4, ['deep']]],
    runCalls: { FB: [['spinner', 5], ['buck up the middle', 5], ['trap', 3], ['wedge', 1.5]], WB: [['end reverse', 7], ['inside reverse', 4]], any: [['off-tackle smash', 6], ['end sweep', 4], ['cutback slant', 3], ['quick wide run', 1.5]] },
    forms: { normal: [['Single wing, unbalanced right', 66], ['Single wing, unbalanced left', 20], ['Short punt', 8], ['Double wing', 6]], short: [['Single wing, unbalanced right', 80], ['Single wing, unbalanced left', 20]] },
    defenses: { normal: [['6-2-2-1', 46], ['5-3-2-1', 42], ['5-2-4 Eagle', 12]], pass: [['5-3-2-1', 58], ['5-2-4 Eagle', 32], ['6-2-2-1', 10]], short: [['6-2-2-1', 75], ['5-3-2-1', 25]] },
    kr: [[27, 5], [20, 5], [30, 2]], pr: [[20, 6], [22, 4]], cover: [85, 72, 42, 18, 45, 65, 56, 83, 25, 54], blockers: [88, 86, 48, 79, 88]
  }
};
const FRONTS = ['5-3-2-1', '5-2-4 Eagle', '6-2-2-1'];
const calls = (n, p, s) => Object.fromEntries([['normal', n], ['pass', p], ['short', s]].map(([k, w]) => [k, FRONTS.map((d, i) => [d, w[i]]).filter(x => x[1])]));
// The six clubs below are described by role (LH is the first left half, LH2 the second). Numbers come from the roster.
// run: share of carries. to: share of throws and favorite routes.
const STYLE = {
  '1950-LOU': { // Dabney Rusk's split T: the quarterback runs along the line and keeps, pitches or hands off
    base: 'Split T', passRate: .325, deep: .95, quickKick: .08, passes: { QB: 80, QB2: 20 }, run: { LH: 26, FB: 24, QB: 20, RH: 15, LH2: 9, FB2: 5, RH2: 4 },
    to: { LE: [28, 'middle', 'short'], RE: [21, 'short'], RH: [18, 'deep', 'flat'], LH: [15, 'flat', 'screen'], FB: [7, 'flat'], E: [6, 'short'], LH2: [5, 'flat'] },
    calls: { QB: [['quarterback keeper', 8], ['quarterback sneak', 1.5]], FB: [['fullback dive', 6], ['off-tackle slant', 3], ['counter trap', 2]], any: [['quick dive', 6], ['option pitch', 4], ['off-tackle slant', 3], ['counter trap', 2], ['end reverse', .5]] },
    forms: [[['Split T', 82], ['Split T, right half flanked', 18]], [['Split T', 70], ['Tight T', 30]]], def: [[44, 30, 26], [32, 62, 6], [34, 0, 66]], K: 'C', P: 'S', HOLD: 'QB2', kr: ['LH', 'RH', 'LH2'], pr: ['LH', 'LDH', 'DB'] },
  '1950-PRO': { // Everett Coyle's box, out of his playing days: a direct snap to the left half
    base: 'Notre Dame box', passRate: .375, deep: .9, quickKick: .22, directSnap: true, passer: 'LH', passes: { LH: 72, LH2: 16, QB2: 8, FB: 4 }, run: { LH: 31, FB: 28, RH: 18, LH2: 10, FB2: 8, RH2: 5 },
    to: { LE: [29, 'middle', 'short'], RE: [22, 'short', 'deep'], RH: [22, 'flat', 'deep'], QB: [9, 'flat'], FB: [7, 'screen', 'flat'], E: [6, 'short'], RH2: [5, 'deep'] },
    calls: { FB: [['buck up the middle', 5], ['spinner', 3], ['trap', 3], ['wedge', 1.5]], any: [['off-tackle smash', 5], ['cutback slant', 4], ['end sweep', 3], ['end reverse', 1.6], ['inside reverse', 1.2]] },
    forms: [[['Notre Dame box, right', 54], ['Notre Dame box, left', 32], ['Short punt', 14]], [['Notre Dame box, right', 70], ['Notre Dame box, left', 30]]], def: [[34, 8, 58], [62, 22, 16], [18, 0, 82]], K: 'FB', P: 'S', HOLD: 'S', kr: ['LH2', 'RH2', 'RH'], pr: ['LDH', 'RH2', 'DB'] },
  '1950-TOL': { // Stu Wannamaker's high school playbook: a plain T with a wingback and too many reverses
    base: 'T formation', passRate: .425, deep: 1.0, quickKick: .05, passes: { QB: 91, QB2: 9 }, run: { LH: 30, FB: 29, RH: 12, LH2: 17, FB2: 7, RH2: 5 },
    to: { LE: [30, 'middle', 'deep'], RE: [17, 'short'], RH: [21, 'short', 'deep'], LH: [13, 'flat', 'screen'], LH2: [7, 'flat'], FB: [6, 'flat', 'screen'], E: [6, 'deep'] },
    calls: { FB: [['fullback dive', 5], ['trap', 4], ['off-tackle slant', 3], ['draw', 1]], any: [['quick dive', 4], ['end reverse', 2.6], ['inside reverse', 1.6], ['pitch-out wide', 3], ['off-tackle slant', 3], ['end sweep', 2.4], ['counter trap', 2]] },
    forms: [[['Wing T', 46], ['T formation', 40], ['T, left half in motion', 14]], [['T formation', 50], ['Tight T', 50]]], def: [[56, 26, 18], [44, 52, 4], [46, 0, 54]], K: 'RG', P: 'S', HOLD: 'QB2', kr: ['LH', 'RH2', 'LH2'], pr: ['DB', 'LH', 'LDH'] },
  '1950-HOU': { // Hollis Creel's passing game: two men flanked, and an end who never stops running
    base: 'T formation', passRate: .575, deep: 1.25, quickKick: .01, passes: { QB: 94, QB2: 6 }, run: { LH: 36, FB: 26, RH: 10, LH2: 15, FB2: 8, RH2: 5 },
    to: { LE: [31, 'deep', 'middle'], RH: [23, 'deep', 'short'], RE: [18, 'middle', 'short'], LH: [14, 'flat', 'screen'], E: [6, 'deep'], FB: [5, 'screen', 'flat'], RH2: [3, 'flat'] },
    calls: { FB: [['draw', 4], ['trap', 4], ['fullback dive', 4]], any: [['draw', 2.6], ['quick dive', 3.4], ['pitch-out wide', 3.4], ['counter trap', 2.4], ['off-tackle slant', 2.6], ['end sweep', 1.6]] },
    forms: [[['Spread T', 50], ['T, right half flanked', 32], ['T, left half in motion', 18]], [['T formation', 70], ['Tight T', 30]]], def: [[38, 52, 10], [20, 78, 2], [42, 0, 58]], K: 'FB2', P: 'S', HOLD: 'QB2', kr: ['LH', 'RH2', 'LH2'], pr: ['RH2', 'LDH', 'DB'] },
  '1950-KC': { // Merle Stoddard's Army football: the fullback, then the fullback
    base: 'T formation', passRate: .335, deep: .95, quickKick: .07, passes: { QB: 84, QB2: 16 }, run: { FB: 41, LH: 25, RH: 12, FB2: 9, LH2: 9, RH2: 4 },
    to: { RH: [25, 'deep', 'middle'], LE: [23, 'short'], RE: [22, 'short', 'middle'], LH: [14, 'flat', 'screen'], FB: [7, 'flat'], E: [5, 'deep'], LH2: [4, 'flat'] },
    calls: { FB: [['fullback dive', 6], ['off-tackle slant', 4], ['trap', 3], ['wedge', 1.2]], any: [['quick dive', 4], ['off-tackle slant', 4], ['end sweep', 3], ['pitch-out wide', 2], ['counter trap', 2]] },
    forms: [[['T formation', 62], ['Tight T', 26], ['T, right half flanked', 12]], [['Tight T', 86], ['T formation', 14]]], def: [[40, 14, 46], [56, 36, 8], [20, 0, 80]], K: 'RG', P: 'S', HOLD: 'QB2', kr: ['LH', 'RH2', 'LH2'], pr: ['DB', 'LDH', 'RH2'] },
  '1950-STL': { // Lew Kassabaum's stopwatch T: short throws on time, and motion to spoil the count
    base: 'T formation', passRate: .475, deep: .95, quickKick: .03, passes: { QB: 93, QB2: 7 }, run: { LH: 31, FB: 28, LH2: 18, RH: 11, FB2: 7, RH2: 5 },
    to: { LE: [30, 'short', 'middle'], RH: [20, 'short', 'deep'], RE: [18, 'short'], LH: [15, 'flat', 'screen'], FB: [6, 'flat'], E: [6, 'deep'], LH2: [5, 'flat', 'screen'] },
    calls: { FB: [['fullback dive', 4], ['trap', 5], ['off-tackle slant', 3], ['draw', 1.6]], any: [['quick dive', 5], ['off-tackle slant', 3.4], ['pitch-out wide', 3], ['end sweep', 2], ['counter trap', 2.4], ['end reverse', .5]] },
    forms: [[['T, left half in motion', 42], ['T formation', 34], ['T, right half flanked', 24]], [['T formation', 55], ['Tight T', 45]]], def: [[46, 42, 12], [26, 70, 4], [50, 0, 50]], K: 'RG', P: 'S', HOLD: 'QB2', kr: ['LH', 'RH2', 'LH2'], pr: ['RH2', 'DB', 'LDH'] }
};
function fromStyle(s, players) {
  const by = {}; for (const p of Object.values(players).sort((a, b) => a.at - b.at)) (by[p.pos] ??= []).push(p.no); const k = r => r.endsWith('2') ? by[r.slice(0, -1)][1] : by[r][0], w = o => Object.entries(o).map(([r, v]) => [k(r), v]);
  // the roster files list starters first at each position
  const E = by.E[0], T_ = by.T[0], G = by.G[0], C2 = by.C[1], DE = by.DE[0], DB = by.DB[0], depth = { QB: by.QB, LH: by.LH, RH: by.RH, FB: by.FB, LE: [k('LE'), E], RE: [k('RE'), E], LT: [k('LT'), T_], LG: [k('LG'), G], C: by.C, RG: [k('RG'), G], RT: [k('RT'), T_],
    LDE: [k('LDE'), DE], LDT: [k('LDT'), T_], MG: [k('MG'), G], RDT: [k('RDT'), T_], RDE: [k('RDE'), DE], LLB: [k('LLB'), k('RLB')], MLB: [k('MLB'), C2], RLB: [k('RLB'), k('FB2')], LDH: [k('LDH'), DB], RDH: [k('RDH'), DB], S: [k('S'), DB],
    K: [k(s.K), k('FB2') === k(s.K) ? k('FB') : k('FB2')], P: [k(s.P), k('QB')], HOLD: [k(s.HOLD), k('QB')] };
  depth.TB = depth[s.passer || 'QB'];
  return { base: s.base, strong: 'R', passRate: s.passRate, deep: s.deep, quickKick: s.quickKick, directSnap: !!s.directSnap, passer: s.passer || 'QB', line: ['LT', 'LG', 'C', 'RG', 'RT'], depth, passers: w(s.passes), runners: w(s.run),
    targets: Object.entries(s.to).map(([r, [v, ...routes]]) => [k(r), v, routes]), runCalls: s.calls, forms: { normal: s.forms[0], short: s.forms[1] }, defenses: calls(...s.def), kr: s.kr.map((r, i) => [k(r), [5, 4, 2][i]]), pr: s.pr.map((r, i) => [k(r), [5, 3, 2][i]]),
    cover: [DE, T_, k('FB2'), k('RLB'), DB, k('LLB'), E, G, k('RDH'), C2], blockers: [k('LDE'), k('RDE'), k('LDT'), k('RDT'), k('RDH')] };
}
// From 1951 on a club keeps last year's habits unless something is changed here. renumber: old jersey to new, for the two clubs set up by number.
const num = (s, m, extra) => { const f = n => m[n] ?? n, two = l => l.map(([n, ...r]) => [f(n), ...r]); return { ...s, depth: Object.fromEntries(Object.entries(s.depth).map(([k, l]) => [k, l.map(f)])), passers: two(s.passers), runners: two(s.runners), targets: two(s.targets), kr: two(s.kr), pr: two(s.pr), cover: s.cover.map(f), blockers: s.blockers.map(f), ...extra }; };
SETUP['1951-BUF'] = num(SETUP['1950-BUF'], { 17: 14, 39: 38, 84: 85, 85: 86, 74: 73, 63: 65, 89: 82, 47: 44 }, { passers: [[12, 84], [14, 16]] });
SETUP['1951-MIN'] = num(SETUP['1950-MIN'], { 33: 34, 36: 30, 30: 39, 20: 24, 15: 18, 18: 16, 83: 89, 65: 63, 42: 41 }, { passers: [[40, 74], [34, 24], [30, 2]] });
const change = (id, o) => { const s = STYLE[`1950-${id}`]; STYLE[`1951-${id}`] = { ...s, ...o }; };
change('LOU', { passes: { QB: 82, QB2: 18 } });
change('PRO', { passes: { LH: 64, LH2: 24, QB2: 9, FB: 3 }, run: { LH: 28, FB: 30, RH: 18, LH2: 12, FB2: 8, RH2: 4 } }); // Baldassari's work is divided
change('TOL', { passes: { QB: 60, QB2: 40 } }); // Raczko and Overstreet
change('HOU', { to: { ...STYLE['1950-HOU'].to, LE: [33, 'deep', 'middle'], RE: [23, 'middle', 'short'], RH: [17, 'deep', 'short'] } }); // Tillery gone
change('KC', { passes: { QB: 74, QB2: 26 } });
change('STL', { run: { LH: 31, FB: 28, LH2: 15, RH: 9, FB2: 7, RH2: 10 }, to: { ...STYLE['1950-STL'].to, LE: [28, 'short', 'middle'], RH2: [6, 'flat', 'deep'] } }); // room for Thibault
// 1952: fourteen games, ten clubs
SETUP['1952-BUF'] = num(SETUP['1951-BUF'], { 38: 36, 88: 85, 85: 84, 71: 74, 70: 72, 82: 89, 44: 47 }, {});
SETUP['1952-MIN'] = num(SETUP['1951-MIN'], { 30: 36, 39: 30, 76: 72, 72: 74, 89: 83, 54: 52, 63: 65, 85: 84 }, { runners: [[40, 29], [36, 26], [27, 16], [34, 9], [30, 16], [24, 4]] }); // Halvorsen and Baptiste share the work
const next = (id, o = {}) => { STYLE[`1952-${id}`] = { ...STYLE[`1951-${id}`], ...o }; };
next('LOU'); next('HOU'); next('STL');
next('PRO', { passes: { LH: 70, LH2: 18, QB2: 9, FB: 3 } });
next('TOL', { passes: { QB: 90, QB2: 10 } }); // Raczko alone again
next('KC', { passRate: .355, passes: { QB: 82, QB2: 18 } }); // Vandergriff ahead of Lancaster
STYLE['1952-BAL'] = { // Woody Garvin's troopship football: he does not like to punt, and there is always somebody in motion
  base: 'T formation', passRate: .44, deep: .95, quickKick: 0, passes: { QB: 80, QB2: 20 }, run: { LH: 31, FB: 25, RH: 13, LH2: 11, FB2: 11, RH2: 9 },
  to: { LE: [27, 'short', 'middle'], RE: [22, 'short'], RH: [18, 'flat', 'deep'], LH: [13, 'flat', 'screen'], FB: [7, 'flat', 'screen'], E: [7, 'short'], RH2: [6, 'deep'] },
  calls: { FB: [['fullback dive', 5], ['trap', 3], ['off-tackle slant', 3], ['draw', 1.4]], any: [['quick dive', 4], ['off-tackle slant', 3.4], ['pitch-out wide', 3], ['end sweep', 2.4], ['counter trap', 2], ['end reverse', 1]] },
  forms: [[['T, left half in motion', 46], ['T formation', 38], ['T, right half flanked', 16]], [['T formation', 60], ['Tight T', 40]]], def: [[44, 32, 24], [34, 60, 6], [40, 0, 60]], K: 'LG', P: 'S', HOLD: 'QB2', kr: ['LH2', 'RH2', 'RH'], pr: ['LDH', 'DB', 'RH2'] };
STYLE['1952-MIL'] = { // Ray Zastrow's shop-class T: few plays, measured twice
  base: 'T formation', passRate: .375, deep: 1.0, quickKick: .06, passes: { QB: 88, QB2: 12 }, run: { FB: 32, LH: 27, RH: 15, LH2: 11, FB2: 9, RH2: 6 },
  to: { RE: [28, 'middle', 'deep'], LE: [25, 'short', 'middle'], RH: [19, 'flat', 'deep'], LH: [13, 'flat', 'screen'], FB: [7, 'flat'], E: [8, 'deep', 'short'] },
  calls: { FB: [['fullback dive', 6], ['off-tackle slant', 4], ['trap', 3], ['wedge', 1]], any: [['quick dive', 4], ['off-tackle slant', 4], ['end sweep', 2.4], ['pitch-out wide', 2], ['counter trap', 1.6]] },
  forms: [[['T formation', 70], ['Wing T', 18], ['Tight T', 12]], [['Tight T', 74], ['T formation', 26]]], def: [[52, 18, 30], [50, 44, 6], [34, 0, 66]], K: 'RG', P: 'S', HOLD: 'QB2', kr: ['RH', 'LH2', 'RH2'], pr: ['LDH', 'RH', 'DB'] };
export const team = (id, year) => { const players = roster(id, year), k = `${year}-${id}`; return { id, players, ...(SETUP[k] || fromStyle(STYLE[k], players)) }; };
