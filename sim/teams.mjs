// Rosters come from data/rosters; depth charts and play-calling habits are set here per team and year.
import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
export function roster(id, year) {
  const o = {};
  for (const l of fs.readFileSync(`${root}data/rosters/${year}-${id}.psv`, 'utf8').split('\n')) {
    if (!l || l[0] === '#') continue;
    const [no, name, pos, ht, wt, born, home, college, exp, salary, r, bio] = l.split('|'), [spd, pow, skl] = r.split('/').map(Number);
    o[no] = { no: +no, name, pos, ht, wt: +wt, born, home, college, exp, salary: +salary, spd, pow, skl, bio };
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
export const team = (id, year) => ({ id, players: roster(id, year), ...SETUP[`${year}-${id}`] });
