// Rules and league-wide rates by era. Later eras are added here, never by editing an old one.
export const ERAS = {
  1950: {
    quarter: 900, kickoffFrom: 40, patFrom: 2, touchback: 20, goalPost: 0, timeouts: 3,
    sack: 0.083, int: 0.077, passShare: .925,
    // spread of a club's day-to-day form, home advantage, and [runs, completions] inside the 20
    form: 3.2, home: .9, nearGoal: [1.0, .125],
    // route: [share of throws, completion rate, mean gain]
    routes: { screen: [.07, .58, 6.5], flat: [.24, .55, 7.2], short: [.27, .495, 10.5], middle: [.25, .425, 16.5], deep: [.17, .30, 31] },
    runMean: 4.35, breakaway: .068,
    fumbleRun: .032, fumbleCatch: .034, fumbleSack: .14, fumbleReturn: .034, muffPunt: .040, badSnap: .006,
    patGood: .915, puntGross: 41, defRecover: .56,
    pen: { pre: .037, off: .037, def: .031, ret: .085 },
    runPlayClock: [25, 37], incClock: [5, 8]
  }
};
// 1951: the same game. The NFL's new bar on linemen catching passes changes nothing here, since no lineman is ever thrown to.
ERAS[1951] = ERAS[1950];
// 1952: no change to the rules or the rates.
ERAS[1952] = ERAS[1951];
