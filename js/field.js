/* The field diagram: the teams lined up, the play drawn over it. Buffalo's (the home) goal is always on the left. */
const Field = (() => {
  // offense spots: [yards behind the ball, yards from center, + is the offense's right]
  const LINE = [[1, -6.4], [1, -3.2], [1, 0], [1, 3.2], [1, 6.4]];
  const OFF = {
    'T formation': [[1, -9.6], [1, 9.6], [2.2, 0], [6, -4], [6.4, 0], [6, 4]], 'Tight T': [[1, -8.8], [1, 8.8], [2.2, 0], [5, -3.2], [5.2, 0], [5, 3.2]],
    'T, right half flanked': [[1, -9.6], [1, 9.6], [2.2, 0], [6, -4], [6.4, 0], [2, 17]], 'T, left half in motion': [[1, -9.6], [1, 9.6], [2.2, 0], [5, -13], [6.4, 0], [6, 4]], 'Wing T': [[1, -9.6], [1, 9.6], [2.2, 0], [6, -4], [6.4, 0], [2.4, 11.5]],
    'Split T': [[1, -12], [1, 12], [1.9, 0], [4.6, -5], [5, 0], [4.6, 5]], 'Split T, right half flanked': [[1, -12], [1, 12], [1.9, 0], [4.6, -5], [5, 0], [2, 19]], 'Spread T': [[1, -15], [1, 9.6], [2.2, 0], [6, -4], [2, -20], [2, 18]],
    'Notre Dame box, right': [[1, -9.6], [1, 9.6], [2.6, 2], [6.6, -1], [6.2, 3.6], [2.4, 11.6]], 'Notre Dame box, left': [[1, 9.6], [1, -9.6], [2.6, -2], [6.6, 1], [6.2, -3.6], [2.4, -11.6]],
    'Notre Dame box': [[1, -9.6], [1, 9.6], [2.6, 2], [6.6, -1], [6.2, 3.6], [2.4, 11.6]], 'Single wing, unbalanced right': [[1, -6.4], [1, 12.8], [3, 4], [6.8, 2.6], [7.4, -1], [2.4, 15]], 'Single wing, unbalanced left': [[1, 6.4], [1, -12.8], [3, -4], [6.8, -2.6], [7.4, 1], [2.4, -15]],
    'Short punt': [[1, -9.6], [1, 9.6], [4, 3], [5, -3.5], [10, 0], [3, 7]], 'Double wing': [[1, -9.6], [1, 9.6], [3, 3], [2.4, -12], [7, 0], [2.4, 12]], 'Punt formation': [[1, -9.6], [1, 9.6], [5, -3], [5, 3], [7, 2], [13, 0]], 'Placement': [[1, -9], [1, 9], [2, -11], [2, 11], [7, 0], [9, -1.5]]
  };
  const DEF = {
    '5-3-2-1': [[1, -9], [1, -4], [1, 0], [1, 4], [1, 9], [4, -5.5], [4.4, 0], [4, 5.5], [8, -14], [8, 14], [13, 0]], '5-2-4 Eagle': [[1, -9], [1, -4.5], [1, 0], [1, 4.5], [1, 9], [4, -5], [4, 5], [7, -15], [7, 15], [11, -6], [11, 6]],
    '6-2-2-1': [[1, -10], [1, -6], [1, -2], [1, 2], [1, 6], [1, 10], [4, -4], [4, 4], [8, -14], [8, 14], [13, 0]], 'Goal-line 7-diamond': [[1, -11], [1, -7.5], [1, -3.8], [1, 0], [1, 3.8], [1, 7.5], [1, 11], [3, 0], [3.5, -8], [3.5, 8], [6, 0]],
    'Return formation': [[1, -9], [1, -4], [1, 0], [1, 4], [1, 9], [5, -6], [5, 6], [9, -13], [9, 13], [34, -5], [36, 5]], 'Seven-man rush': [[1, -11], [1, -7], [1, -3.5], [1, 0], [1, 3.5], [1, 7], [1, 11], [4, -5], [4, 5], [8, -9], [8, 9]]
  };
  function draw(p, g, teams) {
    const H = 53.3, home = g.home, L = p.o === home, hc = teams[home], ac = teams[g.away];
    const X = yl => L ? yl : 100 - yl, lat = { L: 17.8, M: H / 2, R: H - 17.8 }[p.h || 'M'];
    const sgn = L ? 1 : -1, cy = L ? lat : H - lat, Y = off => Math.max(1.2, Math.min(H - 1.2, cy + off * sgn)); // offense's right is down the page when moving right
    const x0 = X(p.yl), ot = teams[p.o], dt = teams[p.o === home ? g.away : home];
    let s = `<svg class="fld" viewBox="-11 -2 122 ${H + 4}" role="img" aria-label="Field diagram of the play"><rect x="-11" y="-2" width="122" height="${H + 4}" fill="var(--turf2)"/>`;
    for (let i = 0; i < 10; i++) s += `<rect x="${i * 10}" y="0" width="10" height="${H}" fill="var(--turf${i % 2 ? '2' : ''})"/>`;
    s += `<rect x="-10" y="0" width="10" height="${H}" fill="${hc.c1}"/><rect x="100" y="0" width="10" height="${H}" fill="${ac.c1}"/>`;
    s += `<text transform="translate(-3.4 ${H / 2}) rotate(-90)" text-anchor="middle" font-size="5" font-weight="700" letter-spacing=".8" fill="${hc.c2}" font-family="Georgia,serif">${hc.city.toUpperCase()}</text><text transform="translate(103.4 ${H / 2}) rotate(90)" text-anchor="middle" font-size="5" font-weight="700" letter-spacing=".8" fill="${ac.c2}" font-family="Georgia,serif">${ac.city.toUpperCase()}</text>`;
    s += '<g stroke="var(--chalk)" stroke-width=".3">'; for (let x = 0; x <= 100; x += 5) s += `<path d="M${x} 0V${H}" ${x % 10 ? 'opacity=".45"' : ''}/>`; for (let x = 1; x < 100; x++) s += `<path d="M${x} 17.300v1M${x} ${H - 18.3}v1" stroke-width=".2"/>`; s += `<path d="M0 0H100V${H}H0z" fill="none" stroke-width=".5"/></g>`;
    for (let x = 10; x < 100; x += 10) { const n = x > 50 ? 100 - x : x; s += `<text x="${x}" y="${H - 2.4}" text-anchor="middle" font-size="3.4" fill="var(--chalk)" font-family="Georgia,serif">${n}</text><text transform="translate(${x} 2.4) rotate(180)" text-anchor="middle" font-size="3.4" fill="var(--chalk)" font-family="Georgia,serif">${n}</text>`; }
    for (const x of [0, 100]) s += `<path d="M${x} ${H / 2 - 3.1}v6.2" stroke="#f4d35e" stroke-width=".9"/>`; // posts on the goal line
    const kick = p.k === 'ko' || p.k === 'free';
    if (!kick) s += `<path d="M${x0} 0V${H}" stroke="#9cc9ff" stroke-width=".5"/>`;
    if (p.dn && p.yl + p.ds < 100) s += `<path d="M${X(p.yl + p.ds)} 0V${H}" stroke="#ffd84a" stroke-width=".5"/>`;
    const dot = (x, y, t, ring) => `<circle cx="${x}" cy="${y}" r="1.15" fill="${t.c1}" stroke="${ring || '#fff'}" stroke-width=".35"/>`;
    if (!kick && p.k !== 'pen') {
      const f = OFF[p.f] || OFF['T formation'], ub = /unbalanced/.test(p.f) ? (/right/.test(p.f) ? 3.2 : -3.2) : 0;
      LINE.forEach(([b, o]) => s += dot(x0 - b * sgn, Y(o + ub), ot)); f.forEach(([b, o]) => s += dot(x0 - b * sgn, Y(o), ot));
      const dd = DEF[p.df] || DEF['5-3-2-1']; dd.forEach(([b, o]) => { const x = x0 + b * sgn; s += `<path d="M${x - .900} ${Y(o) - .900}l1.8 1.800m0-1.800l-1.8 1.8" stroke="${x < -9 || x > 109 ? 'none' : '#fff'}" stroke-width=".55"/>`; });
    }
    // the play
    const line = (x1, y1, x2, y2, c, dash, bend = 0) => { const mx = (x1 + x2) / 2, my = Math.max(.500, Math.min(H - .500, (y1 + y2) / 2 + bend)); return `<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width=".95" ${dash ? 'stroke-dasharray="1.7 1.3"' : ''} stroke-linecap="round"/>`; };
    const ball = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="1.05" fill="#8a4b20" stroke="#fff" stroke-width=".4"/>`, W = '#fff', dirY = { L: -13, M: 0, R: 13 }[p.dir || 'M'];
    let end = [x0, cy];
    if (p.k === 'run') { const e = X(p.yl + p.y), y = Y(dirY * .800); s += line(x0 - (p.c === 'kneel' ? 1 : 5) * sgn, cy, e, y, W, 0, dirY * sgn * .500); end = [e, y]; }
    else if (p.k === 'pass' && p.c === 'sack') { end = [X(p.yl + p.y), cy]; s += line(x0 - sgn, cy, ...end, '#ffb3a6'); }
    else if (p.k === 'pass' && p.air != null) { const q = x0 - 6 * sgn, a = X(Math.min(109, p.yl + p.air)), y = Y(dirY || 2); s += line(q, cy, a, y, p.cmp ? W : '#ffb3a6', 1, -4); end = [a, y]; if (p.cmp) { const e = X(p.yl + p.y); s += line(a, y, e, Y(dirY * .900), W); end = [e, Y(dirY * .900)]; } else if (p.int) { const e = X(p.yl + p.air - (p.ry || 0)); s += line(a, y, e, H / 2, '#ffd84a'); end = [e, H / 2]; } else s += `<path d="M${a - 1.3} ${y - 1.3}l2.6 2.600m0-2.600l-2.6 2.6" stroke="#ffb3a6" stroke-width=".8"/>`; }
    else if (kick || p.k === 'punt') { if (p.blk) end = [x0 - 8 * sgn, cy]; else { const a = X(Math.min(106, p.yl + p.kd)), y = H / 2 - 5; s += line(x0 - (kick ? 0 : 12) * sgn, cy, a, y, W, 1, -9); end = [a, y]; if (p.ry) { const e = X(p.yl + p.kd - p.ry); s += line(a, y, e, H / 2 + 6, '#ffd84a'); end = [e, H / 2 + 6]; } } }
    else if (p.k === 'fg' || p.k === 'pat') { const a = X(p.ok ? 108 : p.blk ? p.yl + 1 : p.miss === 'short' ? 96 : 107), y = H / 2 + (p.ok || p.blk ? 0 : p.miss === 'left' ? -7 * sgn : p.miss === 'right' ? 7 * sgn : 0); s += line(x0 - 7 * sgn, cy, a, y, p.ok ? W : '#ffb3a6', 1); end = [a, y]; }
    return s + ball(...end) + '</svg>';
  }
  return { draw };
})();
