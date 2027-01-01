// Small seeded generator (mulberry32). The same seed always plays the same game.
export function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.chance = p => r() < p;
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.exp = m => -Math.log(1 - r()) * m;
  r.norm = (m, s) => m + s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  r.pick = a => a[Math.floor(r() * a.length)];
  // entries: [value, weight]
  r.weighted = e => { let t = 0; for (const x of e) t += Math.max(0, x[1]); let v = r() * t; for (const x of e) { v -= Math.max(0, x[1]); if (v < 0) return x[0]; } return e[e.length - 1][0]; };
  return r;
}
