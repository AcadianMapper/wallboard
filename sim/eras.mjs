// Rules and league-wide rates by era. Later eras are added here, never by editing an old one.
export const ERAS = {
  1950: {
    quarter: 900, kickoffFrom: 40, patFrom: 2, touchback: 20, goalPost: 0, timeouts: 3,
    sack: 0.086, int: 0.076,
    // route: [share of throws, completion rate, mean gain]
    routes: { screen: [.07, .58, 6.5], flat: [.24, .55, 7.2], short: [.27, .505, 10.5], middle: [.25, .425, 16.5], deep: [.17, .30, 31] },
    runMean: 4.7, breakaway: .056,
    fumbleRun: .029, fumbleCatch: .031, fumbleSack: .14, fumbleReturn: .034, muffPunt: .040, badSnap: .006,
    patGood: .915, puntGross: 41, defRecover: .56,
    pen: { pre: .037, off: .037, def: .031, ret: .085 },
    runPlayClock: [25, 37], incClock: [5, 8]
  }
};
