// Turns play records into sentences. Each bank remembers what it used last, so wording does not repeat close together.
import { makeRng } from './rng.mjs';
const W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export function narrate(g, teams, opts = {}) {
  const R = makeRng(g.seed ^ 0x5eed), used = new Map(), seen = new Set(), ids = [g.away, g.home], colour = (opts.colour || []).slice();
  const city = id => teams[id].city, nick = id => teams[id].nick;
  let clock = 0;
  const say = (bank, list) => { // least recently used first, with some luck
    const c = list.map((x, i) => [x, used.get(bank + i) ?? -999 + R() * 5, i]).sort((a, b) => a[1] - b[1]).slice(0, Math.max(2, Math.ceil(list.length / 3)));
    const x = c[Math.floor(R() * c.length)]; used.set(bank + x[2], ++clock); return x[0];
  };
  const nm = (tm, no) => { const p = teams[tm].players[no], k = tm + no; if (!seen.has(k)) { seen.add(k); return p.name; } return p.name.split(' ').pop(); };
  const num = n => n < 10 ? W[n] : String(n), yd = n => n === 1 ? 'a yard' : `${num(n)} yards`, Cap = s => s[0].toUpperCase() + s.slice(1);
  const spotOf = (tm, yl) => { const o = tm === ids[0] ? ids[1] : ids[0]; return yl === 50 ? 'midfield' : yl < 50 ? `the ${city(tm)} ${yl}` : `the ${city(o)} ${100 - yl}`; };
  const side = { L: 'left', R: 'right', M: 'middle' };

  function tackle(p, def, y) {
    const t = (p.p.t || []); if (!t.length) return '';
    const a = nm(def, t[0]), b = t[1] != null ? nm(def, t[1]) : null;
    if (b) return say('tk2', [`${a} and ${b} shared the tackle`, `${a} and ${b} closed on him together`, `${a} held him until ${b} arrived`, `${a} had the legs and ${b} the shoulders`, `it took ${a} and ${b} to put him down`, `${a} hit first and ${b} finished it`, `${a} got there with ${b} a step behind`, `${b} helped ${a} with the stop`, `${a} slowed him and ${b} drove him back`, `${a} and ${b} were both in on it`]);
    if (y >= 12) return say('tkd', [`${a} finally ran him down`, `${a} saved a good deal more with a tackle from behind`, `${a} cut him off at the angle`, `${a} caught him by the heel`, `only ${a} stood between him and a longer one`, `${a} pushed him off balance and fell on him`, `${a} had the last clear shot at him and took it`, `${a} ran him out of room`, `${a} caught up with him`, `${a} came across the field to get him`, `${a} dragged him down from the side`, `${a} made the last-man tackle`]);
    if (y <= 0) return say('tks', [`${a} was there when the ball was`, `${a} beat his man and never broke stride`, `${a} shot the gap`, `${a} met him in the backfield`, `${a} stood him up`, `${a} threw off a block to make the play`, `${a} had read it from the start`, `${a} came in untouched`, `${a} filled the hole`]);
    return say('tk', [`${a} made the tackle`, `${a} brought him down`, `${a} stopped him`, `${a} wrapped him up at the knees`, `${a} got him by the jersey and hung on`, `${a} came up to make the stop`, `${a} put a shoulder into him`, `${a} rolled him over`, `${a} tripped him up`, `${a} was waiting`, `${a} worked off his block and got him`, `${a} tackled him high`, `${a} pulled him down from behind`, `${a} closed the door`]);
  }
  const gainFor = (y, spot) => y === 0 ? 'for no gain' : y < 0 ? say('fl', [`for a loss of ${num(-y)}`, `, a loss of ${yd(-y)}`]) : y < 10 ? say('fg', [`for ${yd(y)}`, `for a gain of ${num(y)}`, `, good for ${num(y)}`]) : say('fB', [`for ${y} yards to ${spot}`, `, a run of ${y} yards to ${spot}`]);
  const gainTxt = (y, spot) => y === 0 ? say('g0', ['for no gain', 'and got nothing', 'and was stopped at the line', 'and went nowhere', 'without moving the ball']) : y < 0 ? say('gl', [`and lost ${num(-y) === 'one' ? 'a yard' : yd(-y)}`, `for a loss of ${num(-y)}`, `and was dropped ${-y === 1 ? 'a yard' : yd(-y)} behind the line`, `and gave back ${yd(-y)}`]) :
    y < 4 ? say('gs', [`for ${yd(y)}`, `and made ${yd(y)}`, `and squeezed out ${yd(y)}`, `for ${num(y)}`, `and picked up ${yd(y)}`, `and fell forward for ${num(y)}`]) :
    y < 10 ? say('gm', [`for ${yd(y)}`, `and picked up ${num(y)}`, `for ${num(y)} to ${spot}`, `and made ${yd(y)}`, `for a gain of ${num(y)}`, `and carried to ${spot}, a gain of ${num(y)}`, `and had ${num(y)} before anyone touched him`]) :
    say('gb', [`and broke loose for ${y} yards to ${spot}`, `and was gone for ${y} yards before he was caught at ${spot}`, `for ${y} yards to ${spot}`, `and ran ${y} yards to ${spot}`, `and covered ${y} yards to ${spot}`]);
  function runOpen(p, r, tm) {
    const s = side[p.dir], b = p.p.b ? nm(tm, p.p.b) : null, hole = p.dir === 'M' ? say('hm', ['the middle', 'center', 'the heart of the line']) : say('h' + p.dir, [`${s} tackle`, `${s} guard`, `the ${s} side`]);
    const by = b ? say('blk', [` behind ${b}`, ` off ${b}'s block`, ` with ${b} leading`, ` in the space ${b} made`, ` as ${b} moved his man`, '', '', '']) : '';
    const banks = {
      'fullback dive': [`${r} went straight ahead at ${hole}${by}`, `${r} put his head down and hit ${hole}${by}`, `${r} took a quick handoff into ${hole}${by}`, `${r} plowed into ${hole}${by}`],
      trap: [`On a trap, ${r} slipped through ${hole}${by}`, `The defense was let through and ${r} ran under it at ${hole}${by}`, `${r} ran the trap at ${hole}${by}`],
      draw: [`After showing pass, the ball went to ${r} on a delay up the middle~`, `${r} waited, took the ball late and ran the draw`],
      'quick dive': [`${r} hit ${hole} almost before the linemen were up${by}`, `${r} took a quick opener at ${hole}${by}`, `${r} darted into ${hole}${by}`, `The handoff went to ${r}, diving at ${hole}${by}~`],
      'off-tackle slant': [`${r} slanted off ${s === 'middle' ? 'tackle' : s + ' tackle'}${by}`, `${r} bent his run outside tackle${by}`, `${r} went off tackle on the ${s} side${by}`],
      'off-tackle smash': [`${r} followed the whole wedge off ${s} tackle`, `The ${nick(tm)}' bread-and-butter play, ${r} off ${s} tackle${by}~`, `${r} smashed off ${s} tackle${by}`, `${r} took the direct snap and drove off ${s} tackle${by}`, `${r} kept it off ${s} tackle${by}`],
      'pitch-out wide': [`The pitch went wide to ${r} on the ${s}~`, `${r} took a pitch-out around the ${s} side${by}`, `${r} caught the toss on the run and turned ${s} end`],
      'end sweep': [`${r} swept ${s} end${by}`, `${r} ran wide to the ${s}${by}`, `Both guards pulled for ${r} around ${s} end~`, `${r} tried to turn the ${s} corner${by}`, `${r} circled ${s} end${by}`],
      'quick wide run': [`${r} ran for the ${s} sideline${by}`, `${r} went wide ${s} without waiting for his guards`],
      'counter trap': [`${r} started one way and came back at ${hole}${by}`, `${r} cut against the flow into ${hole}${by}`],
      'end reverse': [`The reverse went to ${r}, coming back around ${s} end~`, `${r} took the ball on an end reverse to the ${s}${by}`, `With everyone chasing the fake, ${r} had the ball on the reverse`, `${r} came around on the reverse, ${s} side${by}`],
      'inside reverse': [`${r} took an inside reverse at ${hole}${by}`, `${r} got it on the inside reverse and cut up${by}`],
      spinner: [`${r} spun with his back to the line, kept the ball and hit ${hole}${by}`, `${r} faked to two men on the spinner and carried into ${hole}`, `The spinner again, and ${r} had it himself at ${hole}${by}`, `${r} turned a full circle and came out with the ball at ${hole}${by}`],
      'buck up the middle': [`${r} bucked ${hole}${by}`, `${r} took the snap and ran over center${by}`, `${r} hammered at ${hole}${by}`, `${r} drove straight into ${hole}${by}`],
      wedge: [`The line locked together and ${r} pushed in behind it`, `${r} rode the wedge`], 'cutback slant': [`${r} started ${s} and cut back${by}`, `${r} slanted ${s}, saw it closed and cut back${by}`],
      'quarterback keeper': [`${r} rode along the line, pulled the ball back and kept it at ${hole}${by}`, `${r} faked the handoff and turned up at ${hole}${by}`, `Nobody covered ${r}, who kept the ball on the option and cut in at ${hole}`, `${r} slid down the line, saw the end go wide and kept it${by}`, `${r} showed the ball to his halfback and ran with it himself${by}`],
      'quarterback sneak': [`${r} sneaked behind his center`, `${r} took the snap and lunged straight ahead`, `${r} burrowed in over the guard`],
      'option pitch': [`The ball was pitched at the last moment to ${r}, going ${s}~`, `${r} trailed the play, took the late pitch and ran ${s}${by}`, `With the end drawn in, the option pitch went to ${r} on the ${s}~`, `${r} got the pitch a step from the sideline and turned up${by}`],
      scramble: [`${r} looked to throw, found nobody, went ${s}`, `Flushed from his spot, ${r} tucked the ball away`, `${r} had no one open and took off to the ${s}`],
      kneel: [`${r} took the snap and fell on the ball`, `${r} went to one knee behind his line`, `${r} sat down with the ball and let the clock run`]
    };
    return say('r' + p.c, banks[p.c] || [`${r} carried at ${hole}${by}`]);
  }
  const rN = { screen: 'screen pass', flat: 'pass in the flat', short: 'short pass', middle: 'pass over the middle', deep: 'long pass' };
  function sentence(p) {
    const o = p.o, d = ids[0] === o ? ids[1] : ids[0], x = p.p, out = [], end = Math.min(99, p.yl + (p.y || 0)), sp = spotOf(o, end), pen = p.pen?.find(f => f.acc), dec = p.pen?.find(f => !f.acc);
    if (p.w2) out.push('Two-minute warning.'); if (p.to) out.push(`Time out, ${city(p.to)}.`);
    const fumTail = f => {
      if (f.snap) return '';
      const a = f.ff != null ? nm(f.tm === o ? d : o, f.ff) : null, r = nm(f.rt, f.rec);
      const how = a ? say('ff', [`${a} jarred the ball loose`, `The ball popped out when ${a} hit him`, `${a} got a hand on the ball and it came free`, `He lost the ball under ${a}'s tackle`]) : 'The ball got away from him';
      if (a && f.ff === f.rec && f.rt !== f.tm) return `${a} ${say('fs', ['tore the ball away from him and fell on it', 'knocked the ball loose and beat everyone to it', 'had the ball as well as the man'])} for ${city(f.rt)}${f.y ? `, then ran ${yd(f.y)}` : ''}${p.td ? ' for a touchdown' : ''}.`;
      if (f.rt === f.tm) return `${how}, but ${f.rec === f.by ? say('fo', ['he fell on it himself', 'he recovered his own fumble', 'he got it back at the bottom of the pile']) : `${r} ${say('fb', ['covered it', 'dropped on it', 'saved it for ' + city(f.tm)])}`}.`;
      return `${how} and ${r} ${say('fr', ['fell on it', 'recovered', 'came out of the pile with it', 'picked it up'])} for ${city(f.rt)}${f.y ? `, returning it ${yd(f.y)}` : ''}${p.td ? ' all the way for a touchdown' : ''}.`;
    };
    const penLive = f => { const who = f.no != null ? nm(f.tm, f.no) : null; return who ? `${who} was called for ${f.c.toLowerCase()}` : `${city(f.tm)} was called for ${f.c.toLowerCase()}`; };
    if (p.k === 'ko' || p.k === 'free') {
      const k = nm(o, x.k);
      if (p.on) { const r = nm(p.rt, x.r); out.push(`${k} squibbed an onside kick ${p.kd} yards, and ${r} ${p.rt === o ? `dug it out for ${city(o)}` : `covered it for ${city(d)}`} at ${spotOf(p.end[0], p.end[1])}.`); }
      else if (p.tb) out.push(say('kotb', [`${k} kicked off through the end zone.`, `${k}'s kickoff carried over the goal line and was not returned. Touchback.`, `${k} drove the kickoff into the end zone for a touchback.`, `${k} put the kickoff out of reach, and ${city(d)} took it at the 20.`]));
      else {
        const r = nm(d, x.r), land = 100 - p.yl - p.kd, from = land <= 0 ? 'the goal line' : `the ${land}`, e = p.fum && p.fum.rt !== d ? null : p.end;
        out.push((p.k === 'free' ? `After the safety ${k} kicked from his own 20. ` : '') + (p.td ? `${r} took ${k}'s kickoff at ${from} and ran it all the way back, ${p.ry} yards, for a touchdown.` : say('ko', [`${k} kicked off to ${r}, who brought it back ${p.ry} yards from ${from}.`, `${r} gathered ${k}'s kickoff at ${from} and returned it ${p.ry} yards.`, `${k}'s kickoff came down at ${from}, where ${r} took it and ran ${p.ry} yards.`, `${r} fielded the kickoff at ${from} and made ${p.ry} yards with it.`, `The kick went to ${r} at ${from}. He found ${p.ry} yards behind his wedge.`])));
        if (!p.td && x.t?.length) out.push(Cap(tackle(p, o, p.ry)) + '.');
      }
      if (p.fum) out.push(fumTail(p.fum));
    } else if (p.k === 'pat') {
      const k = nm(o, x.k), h = nm(o, x.h); out.push(p.ok ? say('xp', [`${k}'s placement was good.`, `${h} spotted the ball and ${k} kicked the point.`, `${k} added the extra point.`, `${k} converted.`, `The point was good, ${k} kicking from ${h}'s hold.`]) : p.blk ? say('xpb', [`${nm(d, p.blk)} came through and blocked ${k}'s try for the point.`, `${k}'s try for the point struck ${nm(d, p.blk)} in the chest and went no farther.`, `${nm(d, p.blk)} got a forearm on ${k}'s placement. No point.`]) : p.miss === 'low' ? say('xplow', [`${k} topped the kick for the point and it never rose above the crossbar.`, `${k}'s try for the point went into the line, low, and stayed there.`, `${k} caught the top of the ball and the point was lost under the crossbar.`]) : say('xpw', [`${k} missed the point, ${p.miss} of the posts.`, `${k}'s try for the point went by on the ${p.miss}.`]));
    } else if (p.k === 'fg') {
      const k = nm(o, x.k); out.push(p.ok ? say('fgg', [`${k} kicked a ${p.kd}-yard field goal.`, `${k}'s placement from ${p.kd} yards was good.`, `From ${p.kd} yards out, ${k} put it through.`]) : p.blk ? `${nm(d, p.blk)} blocked ${k}'s field goal try from ${p.kd} yards.` : p.miss === 'short' ? `${k} tried a field goal from ${p.kd} yards and was well short.` : `${k}'s field goal try from ${p.kd} yards slid ${p.miss}.`);
    } else if (p.k === 'punt') {
      const k = nm(o, x.k), to = p.end, at = to ? spotOf(to[0], to[1]) : '';
      if (p.blk) out.push(`${nm(d, p.blk)} blocked ${k}'s punt${p.sf ? ', and the ball rolled out of the end zone for a safety' : `. ${city(d)} had the ball at ${at}`}.`);
      else {
        const land = 100 - p.yl - p.kd, L = land <= 0 ? 'the goal line' : spotOf(d, land);
        if (p.qk) out.push(say('qk', [`${k} took the snap and quick-kicked over everybody's head, ${p.kd} yards with the roll.`, `Without warning ${k} quick-kicked. It traveled ${p.kd} yards, most of them on the ground.`, `${k} caught the defense up close with a quick kick of ${p.kd} yards.`]) + (p.tb ? ' It ran into the end zone for a touchback.' : ` It was downed at ${at}.`));
        else if (p.tb) out.push(say('ptb', [`${k} punted ${p.kd} yards into the end zone. Touchback.`, `${k}'s punt bounced over the goal line, ${p.kd} yards off, and came out to the 20.`]));
        else if (p.fc) out.push(say('pfc', [`${nm(d, x.r)} signaled for a fair catch of ${k}'s ${p.kd}-yard punt at ${at}.`, `${k} punted ${p.kd} yards, high enough that ${nm(d, x.r)} called for the fair catch at ${at}.`]));
        else if (p.oob) out.push(say('poob', [`${k} punted ${p.kd} yards out of bounds at ${at}.`, `${k} aimed for the sideline and put it out at ${at}, a punt of ${p.kd} yards.`, `${k}'s punt went ${p.kd} yards and over the chalk at ${at}.`]));
        else if (p.down) out.push(say('pd', [`${k}'s punt rolled dead at ${at}, ${p.kd} yards away.`, `${k} punted ${p.kd} yards and ${city(o)} downed it at ${at}.`, `Nobody touched ${k}'s punt until it stopped at ${at}. It was good for ${p.kd} yards.`]));
        else if (p.muff) out.push(`${nm(d, x.r)} got under ${k}'s ${p.kd}-yard punt at ${L} and dropped it. ${p.fum.rt === d ? 'He fell on the ball before anyone else could.' : `${nm(o, p.fum.rec)} had it for ${city(o)} before he could turn around.`}`);
        else if (p.td) out.push(`${nm(d, x.r)} took ${k}'s ${p.kd}-yard punt at ${L} and went the distance, ${p.ry} yards, for a touchdown.`);
        else { const r = nm(d, x.r), e = `${p.ry > 0 ? `returned it ${yd(p.ry)}` : p.ry < 0 ? `lost ${yd(-p.ry)} trying to get outside` : 'was hit as he caught it'}`; out.push(say('pr', [`${k} punted ${p.kd} yards to ${r} at ${L}, who ${e}.`, `${r} took ${k}'s ${p.kd}-yard punt at ${L} and ${e}.`, `${k}'s punt carried ${p.kd} yards. ${r}, at ${L}, ${e}.`, `${k} got off a ${p.kd}-yarder; ${r} caught it at ${L} and ${e}.`])); if (x.t?.length && p.ry > 3) out.push(Cap(tackle(p, o, p.ry)) + '.'); if (p.fum) out.push(fumTail(p.fum)); }
      }
    } else if (p.k === 'pen') {
      const f = p.pen[0], who = f.no != null ? nm(f.tm, f.no) : null, y = f.y === 1 ? 'one yard' : `${num(f.y)} yards`;
      out.push(f.c === 'Backfield in motion' ? say('pm', [`${who} left early and ${city(f.tm)} was penalized ${y} for backfield in motion.`, `Backfield in motion against ${who}. ${city(f.tm)} went back ${y}.`, `${who} leaned before the snap. Backfield in motion, ${y}.`]) : f.c === 'Too much time' ? say('tmt', [`${city(f.tm)} took too long in the huddle and was set back ${y}.`, `The referee ran out of patience with the ${city(f.tm)} huddle. Too much time, ${y}.`, `${city(f.tm)} was still talking it over when the whistle blew. Too much time, ${y}.`]) : f.tm === o ? say('po', [`${who} was across the line too soon. Offside, ${y} against ${city(f.tm)}.`, `${city(f.tm)} was offside, ${who} the guilty man. ${Cap(y)}.`]) : say('pd2', [`${who} jumped, and ${city(f.tm)} was offside. ${Cap(y)}.`, `${who} lined up in the neutral zone. ${city(f.tm)} gave up ${y} for offside.`, `${who} could not wait for the snap. Offside, ${y}.`]));
      if (p.fd) out.push('That was enough for a first down.');
    } else if (p.c === 'snap') {
      const f = p.fum; out.push(`${say('sn', ['The snap got away from', 'The ball came back wild past', 'The exchange went wrong for'])} ${nm(o, f.by)}, and ${f.rt === o ? `he fell on it ${-p.y === 1 ? 'a yard' : yd(-p.y)} back` : `${nm(d, f.rec)} beat him to it${f.y ? ` and ran ${yd(f.y)}` : ''}${p.td ? ' for a touchdown' : ` ${f.y ? 'to' : 'at'} ${spotOf(p.end[0], p.end[1])}`}`}.`); if (p.sf) out.push('It was a safety.');
    } else if (pen?.np && p.was != null) { // wiped out
      const live = p.p0 ? (p.was ? `${Math.abs(p.was) === 8 || Math.abs(p.was) === 11 || Math.abs(p.was) === 18 ? 'An' : 'A'} ${num(Math.abs(p.was))}-yard ${p.was < 0 ? 'loss' : 'completion'} by ${nm(o, x.q)}` : `An incomplete pass by ${nm(o, x.q)}`) : p.was > 0 ? `${[8, 11, 18].includes(p.was) ? 'An' : 'A'} ${num(p.was)}-yard run by ${nm(o, x.r)}` : p.was < 0 ? `A ${num(-p.was)}-yard loss by ${nm(o, x.r)}` : `A run by ${nm(o, x.r)} that gained nothing`;
      const half = pen.tm === o && pen.y < 15 ? `half the distance, ${yd(pen.y)}` : yd(pen.y); out.push(say('wp', [`Flag down. ${penLive(pen)}, which took back ${live[0].toLowerCase() + live.slice(1)} and cost ${half}.`, `${penLive(pen)}. That wiped out ${live[0].toLowerCase() + live.slice(1)} and cost ${half}.`, `${live} came back. ${penLive(pen)}, ${half}.`, `${live} was called back. ${penLive(pen)}, ${half}.`, `${live} did not count. ${penLive(pen)} and ${city(pen.tm)} gave up ${yd(pen.y)}.`, `The officials wiped out ${live[0].toLowerCase() + live.slice(1)}: ${penLive(pen)}, ${half}.`])); if (p.fdp) out.push('It gave them a first down.');
    } else if (pen?.c === 'Pass interference') {
      out.push(say('pi', [`${nm(d, pen.no)} ran into ${nm(o, x.c)} before the ball came down. Interference, ${yd(pen.y)} and a first down.`, `${nm(o, x.q)} threw for ${nm(o, x.c)}, who was held off by ${nm(d, pen.no)}. Interference gave ${city(o)} the ball ${yd(pen.y)} downfield.`]));
    } else if (p.k === 'run') {
      const r = nm(o, x.r), op0 = runOpen(p, r, o), odd = op0.endsWith('~'), op = op0.replace('~', '');
      if (p.c === 'kneel') out.push(op + '.');
      else if (p.td && p.sc[0] === o && odd) out.push(`${op}, ${p.y === 1 ? 'one yard' : yd(p.y)} and a touchdown.`);
      else if (p.td && p.sc[0] === o) out.push(p.y >= 15 ? say('rtdl', [`${op} and was gone, ${p.y} yards for the touchdown.`, `${op}, broke into the open and ran ${p.y} yards for a touchdown.`]) : say('rtd', [`${op} and scored from ${p.y === 1 ? 'the one' : `${num(p.y)} yards out`}.`, `${op} and did not stop until he was over. Touchdown, ${p.y === 1 ? 'one yard' : yd(p.y)}.`, `${op} and crossed the goal line from the ${num(p.y)}.`]));
      else {
        const t = tackle(p, d, p.y), g = odd ? gainFor(p.y, sp) : gainTxt(p.y, sp);
        if (p.fum && p.fum.ff === (x.t || [])[0]) out.push(`${op} ${g}.`); else out.push(p.oob ? `${op} ${g} before ${say('ob', ['he was run out of bounds', 'stepping over the sideline', 'going out of bounds'])}.` : t && R() < .72 ? say('join', [`${op} ${g}. ${Cap(t)}.`, `${op} ${g}. ${Cap(t)}.`, `${op} ${g}; ${t}.`]) : `${op} ${g}.`);
        if (p.sf) out.push('He was downed behind his own goal line. Safety.'); if (p.fum) out.push(fumTail(p.fum));
      }
      if (pen) out.push(`${penLive(pen)} at the end of it, and ${yd(pen.y)} were added.`);
    } else {
      const q = nm(o, x.q);
      if (p.c === 'sack') {
        const s = nm(d, x.t[0]), y = yd(-p.y); out.push(say('sk', [`${s} got to ${q} before he could throw and dropped him for a loss of ${num(-p.y)}.`, `${q} went back to pass and was buried by ${s}, ${y} behind the line.`, `${q} held the ball too long. ${s} had him for ${y} in losses.`, `${s} ran ${q} down from behind, a loss of ${num(-p.y)}.`, `Nobody picked up ${s}, who threw ${q} for a ${-p.y}-yard loss.`, `${q} ducked one man and ran into ${s}. He lost ${y}.`])); if (p.sf) out.push('It was a safety.'); if (p.fum) out.push(fumTail(p.fum));
      } else if (p.int) {
        const c = nm(o, x.c), i = nm(d, x.i), at = spotOf(d, Math.max(1, 100 - p.yl - p.air)); out.push(say('int', [`${i} stepped in front of ${c} and intercepted ${q}'s ${rN[p.rt_]} at ${at}`, `${q} threw for ${c}, but ${i} got there first and intercepted at ${at}`, `${q}'s ${rN[p.rt_]} was tipped up in the air and ${i} took it away at ${at}`, `${q} never saw ${i}, who picked off the ${rN[p.rt_]} at ${at}`, `${i} went up with ${c} at ${at} and came down with ${q}'s pass`]).replace(/ at the \w+( \w+)* [-\d]+$/, m => p.tb ? ' in the end zone' : m) + (p.tb ? '. Touchback.' : p.td ? ` and ran it back ${p.ry} yards for a touchdown.` : p.ry ? ` and returned it ${yd(p.ry)}.` : '.'));
        if (!p.td && !p.tb && p.ry > 7 && x.t) out.push(Cap(tackle(p, o, p.ry)) + '.');
      } else if (p.cmp) {
        const c = nm(o, x.c), s = p.dir === 'M' ? 'over the middle' : `on the ${side[p.dir]}`, yac = p.y - p.air;
        const op = { screen: [`${q} let the rush come and dumped a screen to ${c}`, `A screen pass from ${q} to ${c} ${s}`, `${q} lofted the ball over two linemen to ${c} on a screen`], flat: [`${q} found ${c} in the flat`, `${q} threw quickly to ${c} ${s}`, `${q} tossed a short one to ${c} ${s}`, `${q} dropped it off to ${c}`, `${q} flipped the ball out to ${c}`], short: [`${q} hit ${c} ${s}`, `${q} completed to ${c} on a hook`, `${q} threw to ${c}, who had turned back for the ball`, `${c} took ${q}'s pass ${s}`, `${q} to ${c} ${s}`, `${q} put it in ${c}'s stomach`], middle: [`${q} threw a strike to ${c} ${s}`, `${c} got behind the linebackers and ${q} found him`, `${q} waited for ${c} to clear and hit him in stride`, `${q} completed to ${c} ${s}`, `${c} reached up for ${q}'s pass ${s}`], deep: [`${q} threw long for ${c}, who had a step`, `${q} heaved it deep and ${c} ran under it`, `${c} took ${q}'s long throw over his shoulder`, `${q} went for everything and ${c} pulled it down`] }[p.rt_] || [`${q} completed to ${c}`];
        const a = say('c' + p.rt_, op);
        if (p.td) out.push(say('ptd', [`${a} for a ${p.y}-yard touchdown.`, `${a}, and the play went ${p.y} yards for a touchdown.`, `${a}. Touchdown, ${p.y === 1 ? 'one yard' : yd(p.y)}.`]));
        else {
          const g = p.y > 0 ? say('cg', [`for ${yd(p.y)}`, `, good for ${yd(p.y)}`, `for a gain of ${num(p.y)}`, `, a gain of ${num(p.y)} to ${sp}`, `for ${p.y < 10 ? num(p.y) : p.y} to ${sp}`]) : p.y === 0 ? 'for no gain' : `but it lost ${yd(-p.y)}`; const t = tackle(p, d, p.y);
          out.push((a + ' ' + g).replace(' ,', ',') + (p.oob ? say('cob', [', out of bounds.', ' before he stepped out.']) : yac > 12 && p.rt_ !== 'screen' ? `. He ran the last ${yac} himself.` : '.')); if (!p.oob && t && R() < .62) out.push(Cap(t) + '.'); if (p.fum) out.push(fumTail(p.fum));
        }
        if (pen) out.push(`${penLive(pen)}, and ${yd(pen.y)} more were added.`);
      } else {
        const c = nm(o, x.c), n = rN[p.rt_] || 'pass';
        if (p.pd) { const b = nm(d, p.pd); out.push(say('pdx', [`${b} knocked down ${q}'s ${n} for ${c}.`, `${q} threw for ${c}, but ${b} got a hand in.`, `${b} arrived with the ball and batted it away from ${c}.`, `${q}'s ${n} to ${c} was broken up by ${b}.`, `${c} had his hands on it until ${b} hit him. Incomplete.`, `${b} nearly intercepted ${q}'s throw to ${c}.`])); }
        else if (p.drop) out.push(say('dr', [`${c} dropped ${q}'s ${n}.`, `${q} put the ball on ${c}'s hands and it bounced away.`, `${c} was open and looked upfield before he had ${q}'s pass. Incomplete.`]));
        else if (p.off === 'hurried' && (x.t?.length || pen)) { const h = x.t?.length ? nm(d, x.t[0]) : 'the rush'; out.push(say('hur', [`With ${h} in his face, ${q} threw the ball away.`, `${h} hurried ${q}, and the pass for ${c} fell short.`, `${q} got rid of it just ahead of ${h}. Nobody was near it.`]).replace(/^the/, 'The')); }
        else out.push(say('inc', { high: [`${q}'s ${n} sailed over ${c}'s head.`, `${q} threw too high for ${c}.`], low: [`${q} threw into the ground in front of ${c}.`, `${c} went to his knees for ${q}'s pass and could not hold it off the grass.`, `${q}'s ${n} died at ${c}'s feet.`, `${q} threw it short of ${c} on one hop.`], wide: [`${q} missed ${c} ${p.dir === 'M' ? 'over the middle' : `on the ${side[p.dir]}`}.`, `${q}'s ${n} for ${c} was wide.`], long: [`${q} overthrew ${c}.`, `${q} led ${c} by too much.`], behind: [`${q} threw behind ${c}.`, `${q}'s ${n} was at ${c}'s back hip, and he could only slap at it as he went by.`, `${c} was a stride past the ball when ${q}'s ${n} got there.`, `${c} had to reach back for ${q}'s pass and could not get it.`] }[p.off] || [`${q}'s pass for ${c} was incomplete.`]));
        if (pen) out.push(`${penLive(pen)}, ${yd(pen.y)} and a first down.`);
      }
    }
    if (dec) out.push(say('dec', [`${city(dec.tm === o ? d : o)} declined a penalty for ${dec.c.toLowerCase()} on ${nm(dec.tm, dec.no)}.`, `${nm(dec.tm, dec.no)} was guilty of ${dec.c.toLowerCase()}, but the penalty was refused.`]));
    if (pen && pen.c === 'Clipping' && pen.live) out.push(`${nm(pen.tm, pen.no)} was caught clipping and it cost ${yd(pen.y)}.`);
    if (p.inj) { const w = nm(p.inj.tm, p.inj.no), h = p.inj.what; out.push(h === 'wind knocked out' ? `${w} had the wind knocked out of him and sat out a few plays.` : p.inj.sev === 'short' ? `${w} ${['knee','ankle','thigh'].includes(h) ? 'limped off' : 'went off holding'} ${['knee','ankle','thigh'].includes(h) ? 'favoring ' : ''}his ${h} but was back shortly.` : p.inj.sev === 'quarter' ? `${w} left with ${h === 'ribs' ? 'sore ribs' : 'a sore ' + h} and was taped on the bench.` : `${w} was helped off with ${h === 'ribs' ? 'injured ribs' : 'an injured ' + h} and did not return.`); }
    if ((p.k === 'run' || p.k === 'pass') && !pen && !p.td && !p.int && !(p.fum && p.fum.rt !== o)) {
      if (p.tod) out.push(say('tod', [`${city(d)} took over on downs.`, `The ball went over on downs at ${sp}.`]));
      else if (p.fd && p.dn >= 3) out.push(say('fd3', ['First down.', 'It was enough for the first down.', `That moved the chains on ${p.dn === 4 ? 'fourth' : 'third'} down.`, 'First down, with a little to spare.', 'The officials measured and signaled first down.']));
      else if (p.fd && p.dn > 0 && R() < .4) out.push(say('fd', ['First down.', `First down at ${sp}.`, `${city(o)} had a first down.`]));
    }
    const c = colour.findIndex(c => c.q === p.q && p.e.split(':')[0] * 1 <= c.before && (!c.k || c.k === p.k)); if (c >= 0) { out.push(colour[c].x); colour.splice(c, 1); }
    return out.join(' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').replace(/\.\./g, '.').replace(/the one yards/g, 'one yard').replace(/\ba (?=(8|11|18|8\d)-yard)/g, 'an ').replace(/(before (?:he was caught|anyone touched him)[^.;]*?) before (?:he was run out of bounds|stepping over the sideline|going out of bounds)/g, '$1, and then went out of bounds');
  }
  const told = new Set(); // no sentence is used twice in one game
  for (const p of g.plays) for (let i = 0; i < 25; i++) {
    const c = colour.slice(), n = [...seen]; p.x = sentence(p); if (!told.has(p.x) || i === 24) { told.add(p.x); break; }
    colour.splice(0, colour.length, ...c); seen.clear(); n.forEach(k => seen.add(k));
  }
  return g;
}
