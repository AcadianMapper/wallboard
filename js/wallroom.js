/* The page where a person makes the next board. Progress is kept in this browser only. */
(async () => {
  const B = Board, $ = i => document.getElementById(i), KEY = 'wallboard-' + B.YEAR, T = await (await fetch('data/teams.json')).json();
  const day = (w, o = { month: 'short', day: 'numeric' }) => new Date(B.DATES[w] + 'T12:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' }), long = w => day(w, { month: 'long', day: 'numeric' });
  const keep = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: v => { try { localStorage.setItem(KEY, v); } catch { /* private window */ } } };
  const given = B.read(location.hash.slice(1)), saved = B.read(keep.get() || '');
  let b = B.sound(given) ? given : B.sound(saved) ? saved : B.GAMES.map(() => null), past = [], sel = null, revealed = false, sign = '', armed = 0, order = [], job = 0;
  const set = (n, msg = '') => { past.push(b); b = n; revealed = false; armed = 0; keep.set(B.code(b)); $('say').textContent = msg; draw(); };
  const other = (i, t) => B.GAMES[i].find(x => x !== t), home = (i, t) => B.GAMES[i][1] === t;
  const RULES = [
    ['park', 'Ask the ballpark first', 'Baseball has Louisville, Kansas City, Minneapolis and St. Louis through September 28, so they start with two road games. The Packers are using Milwaukee\'s park on October 5, October 12 and November 2.', x => `${T[x.teams[0]].city} on ${day(x.week)}`],
    ['three', 'Nobody sits at home, or away from it, three weeks running', '', x => `${T[x.teams[0]].city} ${x.side === 'H' ? 'home' : 'away'}, to ${day(x.week)}`],
    ['twice', 'Nobody plays the same club two Sundays in a row', '', x => `${x.teams.map(t => T[t].city).join(' and ')}, ${day(x.week)}`],
    ['last', 'The last Sunday belongs to neighbors', 'Each division has five clubs, so on December 21 one game has to cross. The other four stay inside a division.', x => `${x.teams.map(t => T[t].city).join(' at ')}`]
  ];
  function text() {
    const bad = B.broken(b), yes = B.LETTERS.filter(l => l.ok(b) === true).map(l => T[l.team].city), no = B.LETTERS.filter(l => l.ok(b) === false).map(l => T[l.team].city);
    return `${B.YEAR} board\n${B.DATES.map((_, w) => `${day(w)}: ${B.GAMES.filter((g, i) => b[i] === w).map(g => g.join(' at ')).join(', ')}`).join('\n')}\nRules broken: ${bad.length ? RULES.flatMap(r => bad.filter(x => x.rule === r[0]).map(x => `${r[1].toLowerCase()} (${r[3](x)})`)).join('; ') : 'none'}\nLetters granted: ${yes.join(', ') || 'none'}\nLetters refused: ${no.join(', ') || 'none'}\nSigned: ${sign || 'unsigned'}\nCode: ${B.code(b)}`;
  }
  function draw() {
    const left = b.filter(w => w == null).length, bad = B.broken(b), full = !left;
    $('cnt').textContent = full ? 'Every tag is up' : `${left} ${left === 1 ? 'tag' : 'tags'} left in the tray`; $('undo').disabled = !past.length; $('fin').disabled = $('hint').disabled = full; $('clr').disabled = left === B.GAMES.length; $('clr').textContent = armed ? 'Really take it all down?' : 'Take everything down';
    const dead = new Set(B.stuck(b).map(x => x.join())), hot = (t, w) => bad.some(x => x.teams.includes(t) && (x.rule === 'three' ? w <= x.week && w > x.week - 3 : x.rule === 'twice' ? w === x.week || w === x.week - 1 : w === x.week));
    $('wall').innerHTML = `<table><thead><tr><th class="d">${B.YEAR}</th>${B.TEAMS.map(t => `<th>${Art.mark(t, T)}<span>${t}</span></th>`).join('')}</tr></thead><tbody>${B.DATES.map((_, w) => `<tr><th class="d">${day(w)}</th>${B.TEAMS.map(t => { const i = B.at(b, w, t), s = sel && sel[0] === t && sel[1] === w ? ' sel' : '', cr = t === 'TOL' && w === 5 ? ' cr' : ''; return `<td>${i < 0 ? `<button class="hk empty${s}${cr}${dead.has(t + ',' + w) ? ' no' : ''}${B.TAKEN[t]?.includes(w) ? ' rd' : ''}" data-t="${t}" data-w="${w}" aria-label="${T[t].city}, ${long(w)}, empty hook${B.TAKEN[t]?.includes(w) ? ', park taken' : ''}"></button>` : `<button class="hk tg${home(i, t) ? '' : ' a'}${hot(t, w) ? ' bad' : ''}${s}${cr}" data-t="${t}" data-w="${w}" aria-label="${T[t].city} ${home(i, t) ? 'home to' : 'at'} ${T[other(i, t)].city}, ${long(w)}">${other(i, t)}</button>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
    $('rules').innerHTML = RULES.map(([k, n, d, f]) => { const x = bad.filter(y => y.rule === k); return `<li class="${x.length ? 'n' : full ? 'y' : ''}">${n}${d ? `<small>${d}</small>` : ''}${x.length ? `<small style="color:var(--red)">${x.map(f).join('; ')}</small>` : ''}</li>`; }).join('');
    $('let').innerHTML = B.LETTERS.map(l => { const r = l.ok(b); return `<li class="${r ? 'y' : r === false ? 'n' : ''}">${l.text}<small>${l.from}${r ? '. Granted.' : r === false ? '. Refused.' : ''}</small></li>`; }).join('');
    pick(); out(full);
  }
  function pick() {
    const p = $('pick'); if (!sel) { p.innerHTML = b.includes(null) ? '<b>The tray</b><br>Choose a hook on the board to see which tags can hang there.' : '<b>The tray is empty.</b> Choose a tag on the board to take it down.'; return; }
    const [t, w] = sel, i = B.at(b, w, t);
    if (i >= 0) { const [a, h] = B.GAMES[i]; p.innerHTML = `<b>${long(w)}: ${T[a].city} at ${T[h].city}</b><div class="tray"><button data-down="${i}">Take it down</button></div>`; return; }
    const mine = B.GAMES.map((_, k) => k).filter(k => b[k] == null && B.GAMES[k].includes(t)), can = mine.filter(k => B.at(b, w, other(k, t)) < 0), had = B.broken(b).length;
    const moves = B.GAMES.map((_, k) => k).filter(k => { if (b[k] == null || !B.GAMES[k].includes(t) || B.at(b, w, other(k, t)) >= 0) return false; const c = b.slice(); c[k] = w; return B.broken(c).length <= had; });
    const my = ++job; setTimeout(() => { if (my !== job) return; if (B.finish(b, { ms: 500 }) !== null) peek(my, can, w); else p.insertAdjacentHTML('beforeend', '<p style="margin:10px 0 0"><b>The board is stuck as it stands.</b> Press Hint to see what has to move.</p>'); }, 20);
    const tags = can.map(k => { const c = b.slice(); c[k] = w; return [k, B.broken(c).length > had]; }).sort((x, y) => x[1] - y[1]);
    p.innerHTML = `<b>${T[t].city}, ${long(w)}</b>${tags.length ? `<div class="tray">${tags.map(([k, r]) => `<button class="${home(k, t) ? '' : 'a'}${r ? ' w' : ''}" data-hang="${k}">${home(k, t) ? '' : 'at '}${T[other(k, t)].city}<small>${r ? 'breaks a rule' : home(k, t) ? 'home' : 'road'}</small></button>`).join('')}</div>` : `<p>${mine.length ? `Every club ${T[t].city} still has to play is busy that day. Take something down to make room.` : `${T[t].city} has no tags left.`}</p>`}${moves.length ? `<p class="muted" style="margin:10px 0 0">Already up on another Sunday. Choose one to move it here.</p><div class="tray">${moves.map(k => `<button class="${home(k, t) ? '' : 'a'}" data-hang="${k}">${home(k, t) ? '' : 'at '}${T[other(k, t)].city}<small>from ${day(b[k])}</small></button>`).join('')}</div>` : ''}`;
  }
  // looks ahead, one tag at a time, and marks the tags that leave no way to finish
  function peek(my, list, w) {
    const k = list.find(x => !peek.seen?.[my]?.has(x)); (peek.seen = { [my]: peek.seen?.[my] || new Set() }); if (my !== job || k == null) return; peek.seen[my].add(k);
    const c = b.slice(); c[k] = w; const r = B.finish(c, { ms: 250 }), e = $('pick').querySelector(`[data-hang="${k}"]`);
    if (!r && e) { if (r === null) e.classList.add('z'); const s = e.querySelector('small'); if (!/breaks/.test(s.textContent)) s.textContent = r === null ? 'gets you stuck' : 'not sure'; } setTimeout(() => peek(my, list, w), 0);
  }
  function out(full) {
    const o = $('out'), w = $('wall'); o.hidden = !full || !revealed; $('pick').hidden = full && !revealed && !sel; w.classList.toggle('cov', full); if (!full) return;
    if (!revealed && !sel) { const s = document.createElement('button'); s.className = 'sheet'; s.textContent = 'The board is finished. Pull the sheet.'; s.onclick = () => { s.classList.add('off'); revealed = true; $('say').textContent = `That is the ${B.YEAR} season.`; setTimeout(draw, 1250); }; w.append(s); }
    if (!revealed) return;
    o.innerHTML = `<h2>Send it in</h2><p>Nothing is final yet. Sign the log, copy the board and paste it to Claude in the project. Broken rules go in the history as your mistakes.</p><div class="bar"><label>Initials <input id="sg" maxlength="12"></label><button class="btn go" id="cp">Copy the board</button></div><textarea id="tx" readonly aria-label="The board as text"></textarea>`;
    $('sg').value = sign; $('tx').value = text(); $('sg').oninput = e => { sign = e.target.value.trim(); $('tx').value = text(); };
    $('cp').onclick = async () => { try { await navigator.clipboard.writeText(text()); $('cp').textContent = 'Copied'; } catch { $('tx').focus(); $('tx').select(); $('cp').textContent = 'Selected. Press copy.'; } };
  }
  $('wall').onclick = e => { const k = e.target.closest('.hk'); if (!k) return; const n = [k.dataset.t, +k.dataset.w]; sel = sel && sel[0] === n[0] && sel[1] === n[1] ? null : n; $('say').textContent = ''; draw(); $('wall').querySelector(`[data-t="${n[0]}"][data-w="${n[1]}"]`)?.focus({ preventScroll: true }); $('wall').querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); };
  $('pick').onclick = e => { const h = e.target.closest('[data-hang]'), d = e.target.closest('[data-down]'); if (h) { const n = b.slice(), i = +h.dataset.hang, w = sel[1]; n[i] = w; sel = null; order = [i, ...order.filter(x => x !== i)]; set(n, `${T[B.GAMES[i][0]].city} at ${T[B.GAMES[i][1]].city}, ${long(w)}.`); } else if (d) { const n = b.slice(); n[+d.dataset.down] = null; set(n); } };
  $('undo').onclick = () => { b = past.pop(); sel = null; revealed = false; keep.set(B.code(b)); $('say').textContent = ''; draw(); };
  $('clr').onclick = () => { if (!armed) { armed = 1; draw(); return; } sel = null; set(B.GAMES.map(() => null)); };
  $('fin').onclick = () => { $('say').textContent = 'Nell is looking at it…'; $('fin').disabled = true; setTimeout(() => { const r = B.finish(b, { ms: 2500 }); sel = null; if (r) set(r, B.broken(r).length ? 'She hung the rest and left your broken rule where it was.' : 'She hung the rest without breaking a rule.'); else { $('say').textContent = 'Nell cannot find a way to finish from here. Press Hint to see what has to move.'; $('fin').disabled = false; } }, 30); };
  $('hint').onclick = () => { $('say').textContent = 'Nell is looking at it…'; setTimeout(() => {
    const r = B.finish(b, { ms: 1200 }), name = i => `${T[B.GAMES[i][0]].city} at ${T[B.GAMES[i][1]].city}`; let m;
    if (r) { let best = null; for (let w = 0; w <= B.LAST; w++) for (const t of B.TEAMS) if (B.at(b, w, t) < 0) { const n = B.options(b, w, t).length; if (!best || n < best.n) best = { n, w, t }; }
      sel = [best.t, best.w]; const i = B.at(r, best.w, best.t); m = `Try ${name(i)} on ${long(best.w)}. The board can be finished from there.`; draw(); $('pick').querySelector(`[data-hang="${i}"]`)?.classList.add('tip'); }
    else { const all = [...order.filter(x => b[x] != null), ...b.map((w, i) => w == null ? -1 : i).filter(i => i >= 0 && !order.includes(i))], l = B.loosen(b, all), i = l ? l[0] : all[0], say = k => `${name(k)} on ${long(b[k])}`;
      m = !l ? `This needs a few changes. Start by taking down ${say(i)}, then ask again.` : l.length > 1 ? `Take down ${say(i)}, and then ${say(l[1])}. That opens it up again.` : `Take down ${say(i)}. That opens it up again.`; sel = [B.GAMES[i][1], b[i]]; draw(); }
    $('say').textContent = m; $('wall').querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); }, 30); };
  draw(); document.body.dataset.ready = 1;
})();
