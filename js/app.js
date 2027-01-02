/* Loads the shared data, then shows whatever page the address asks for. */
App.start = async function () {
  const A = App, D = A.data, main = document.getElementById('main'), $ = s => document.querySelector(s), esc = Wiki.esc;
  document.getElementById('logo').insertAdjacentHTML('afterbegin', Art.logo);
  const fetchText = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.text(); }, cache = {};
  const unpack = async id => { // plays are stored gzipped, one file per game
    if (A.plain) return (await fetch(`data/seasons/${id.slice(0, 4)}/games/${id}.json`)).json();
    const r = await fetch(`data/seasons/${id.slice(0, 4)}/games/${id}.json.gz`); if (!r.ok) throw new Error(id); const b = new Uint8Array(await r.arrayBuffer());
    if (b[0] !== 0x1f) return JSON.parse(new TextDecoder().decode(b)); // some servers unpack it for us
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  };
  A.full = {}; A.game = id => cache[id] ??= unpack(id).then(g => { A.full[id] = Box.summary(g); return g; });
  A.head = (title, sub = 'From Wallboard, the pro football encyclopedia') => { document.title = title === 'Main Page' ? 'Wallboard' : title + ' - Wallboard'; main.insertAdjacentHTML('beforeend', `<h1>${title}</h1><p class="sub">${sub}</p>`); };
  A.sortable = root => root.querySelectorAll('table.sortable:not([data-s])').forEach(t => { t.dataset.s = 1; t.querySelectorAll('thead th').forEach((th, i) => { th.classList.add('s'); th.tabIndex = 0; const go = () => { const up = th.classList.contains('dn'), v = r => { const x = r.cells[i].textContent.trim().replace(/−/g, '-').replace(/[$,]/g, ''); return x !== '' && !isNaN(x) ? +x : x; }; t.querySelectorAll('th').forEach(x => x.classList.remove('up', 'dn')); th.classList.add(up ? 'up' : 'dn'); [...t.tBodies[0].rows].sort((a, b) => { const x = v(a), y = v(b), c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y)); return up ? c : -c; }).forEach(r => t.tBodies[0].append(r)); }; th.onclick = go; th.onkeydown = e => { if (e.key === 'Enter') go(); }; }); });
  const navbox = () => `<div class="navbox"><b class="t">Federal Football League</b><div><span>League</span><span><a href="#Federal-Football-League">History</a><a href="#List-of-FFL-teams">Teams</a><a href="#FFL-and-NFL-in-1950">FFL and NFL in 1950</a><a href="#FFL-and-NFL-in-1951">in 1951</a><a href="#August-Dressel">August Dressel</a></span></div><div><span>Eastern</span><span>${Object.values(D.teams).filter(t => t.div === 'Eastern').map(t => `<a href="#${t.slug}">${t.city}</a>`).join('')}</span></div><div><span>Western</span><span>${Object.values(D.teams).filter(t => t.div === 'Western').map(t => `<a href="#${t.slug}">${t.city}</a>`).join('')}</span></div><div><span>Schedule</span><span><a href="#Schedule-board">The board</a><a href="#Nell-Garrity">Nell Garrity</a><a href="#1950-FFL-schedule">1950 board</a><a href="#1951-FFL-schedule">1951 board</a><a href="#1952-FFL-schedule">1952 board</a></span></div><div><span>1950</span><span><a href="#1950-FFL-season">Season</a><a href="#1950-FFL-opening-game">Opening game</a><a href="#1950-FFL-Championship-Game">Championship game</a><a href="#Minneapolis-at-Buffalo-1950-09-24">Gamebook</a></span></div><div><span>1951</span><span><a href="#1951-FFL-off-season">Off-season</a><a href="#1951-FFL-draft">Draft</a><a href="#1951-FFL-season">Season</a><a href="#1951-FFL-Western-playoff">Western playoff</a><a href="#1951-FFL-Championship-Game">Championship game</a></span></div><div><span>1952</span><span><a href="#1952-FFL-off-season">Off-season</a><a href="#1952-FFL-expansion">Expansion</a><a href="#1952-FFL-draft">Draft</a></span></div></div>`;
  const catSlug = c => 'Category-' + c.replace(/[^A-Za-z0-9 ]/g, '').replace(/ +/g, '-');
  const foot = () => `<footer>Wallboard is a work of fiction and is not affiliated with the NFL. <a href="#About-Wallboard">About Wallboard</a>. Game statistics are added up from the plays in each gamebook.</footer>`;
  function tabs(slug, mode) {
    const art = A.index[slug]?.src || A.index[slug]?.k === 'Player', T = (h, t, on) => `<a href="#${h}"${on ? ' class="on"' : ''}>${t}</a>`, sp = !art;
    const l = sp ? T(slug, 'Special page', 1) : T(slug, slug === 'Main-Page' ? 'Main page' : 'Article', mode !== 'Talk') + T('Talk-' + slug, 'Talk', mode === 'Talk'), r = sp ? '' : T(slug, 'Read', !mode) + T('Source-' + slug, 'View source', mode === 'Source') + T('History-' + slug, 'View history', mode === 'History');
    $('#tabs').innerHTML = l; $('#tabs2').innerHTML = r; return `<div id="mtabs">${l}${r}</div>`;
  }
  async function source(slug) { const e = A.index[slug]; if (e.src) return fetchText(`content/${slug}.wiki`); return `{{title|${e.t}}}\n{{player|${e.t}}}\n${[...new Set(Object.values(e.y).map(x => x[0]))].map(t => `[[Category:${View.full(t)} players]]`).join(' ')} [[Category:People from ${e.home}]]`; }
  W.mainpage = () => {
    const ps = Object.keys(A.index).filter(k => A.index[k].k === 'Player').length, n = Object.keys(A.index).length, g = D.summary.games['1951-12-09-MIN-BUF'];
    return `<div class="mp"><div class="full wel"><h1>Welcome to Wallboard</h1><p>The encyclopedia of the <a href="#Federal-Football-League">Federal Football League</a>, kept the way its schedules are: by hand. ${n} pages and ${Object.values(D.summary.games).reduce((a, x) => a + x.n, 0)} plays so far.</p>${Art.board.replace('0 0 340 172', '0 12 340 48')}</div>
    <div><h2>Featured article</h2><figure class="thumb" style="width:min(230px,50%);clear:none"><div id="mpf" style="aspect-ratio:122/57;background:var(--turf2)"></div>Drozd goes 26 yards</figure><p><b><a href="#1951-FFL-Championship-Game">The 1951 FFL Championship Game</a></b> was played in rain and then sleet at <a href="#Civic-Stadium">Civic Stadium</a>, the field where Minneapolis had spoiled Buffalo's first afternoon a year earlier. Minneapolis blocked a punt and scored first again. Buffalo scored the next five touchdowns, and <a href="#August-Dressel">August Dressel</a>, who had started the league, won it on the second try, 35–14.</p><p><a href="#Minneapolis-at-Buffalo-1951-12-09">Open the gamebook</a> to follow all ${g.n} plays on the field.</p></div>
    <div><h2>Did you know…</h2><ul><li>… that <a href="#Nell-Garrity">Nell Garrity</a> scheduled grain boats before she scheduled football teams?</li><li>… that the hook for Toledo's sixth Sunday has been crooked on every <a href="#Schedule-board">schedule board</a>?</li><li>… that <a href="#Otis-Bell">Otis Bell</a> corrected the drains at <a href="#Civic-Stadium">Civic Stadium</a> before he played a game there?</li><li>… that the 1951 <a href="#1951-FFL-Western-playoff">Western playoff</a> was sent to Minneapolis by a coin?</li><li>… that <a href="#Mel-Stroud">Mel Stroud</a> intercepted five passes in one game and lost it by 20 points?</li><li>… that <a href="#Kenny-Ostby">Kenny Ostby</a>, who ran for 110 yards in the 1951 playoff, was a champion ski jumper?</li></ul></div>
    <div><h2>Latest games</h2>${W.latest()}</div>
    <div><h2>Look things up</h2><ul><li><a href="#Play-search">Search every play</a> by player, down, type or yards</li><li><a href="#League-leaders">League leaders</a></li><li>Standings and results: <a href="#1951-FFL-season">1951</a>, <a href="#1950-FFL-season">1950</a></li><li>Schedule boards: <a href="#1952-FFL-schedule">1952</a>, <a href="#1951-FFL-schedule">1951</a>, <a href="#1950-FFL-schedule">1950</a></li><li><a href="#1952-FFL-expansion">Two new clubs for 1952</a></li><li><a href="#1952-FFL-off-season">The 1952 off-season</a> and <a href="#1952-FFL-draft">draft</a></li><li><a href="#All-pages">All pages</a></li></ul><p class="muted">Wallboard is fiction. <a href="#About-Wallboard">What is real and what is not</a>.</p></div>
    <div class="full"><h2>The teams</h2>${W.marks()}</div></div>`;
  };
  // fetches the statistics or gamebooks a page needs before it is drawn
  A.needStats = async () => A.stats ??= Object.assign({}, ...(await Promise.all(D.seasons.map(y => fetchText(`data/seasons/${y}/stats.json`)))).map(t => JSON.parse(t)));
  async function need(src, slug) { if (/\{\{(leaders|player)/.test(src)) await A.needStats(); for (const i of new Set(src.match(/\{\{(?:box|scoring) \S+?(?=[}|])/g)?.map(x => x.split(' ')[1]))) await A.game(i); }
  const special = {
    'Play-search': m => View.search(m),
    'League-leaders': async m => { await A.needStats(); A.head('League leaders', 'Special page'); m.insertAdjacentHTML('beforeend', `<p>Regular season games only. Playoffs and title games are left out, as the league left them out.</p><h2>Career</h2>${W.leaders('')}${D.seasons.slice().reverse().map(y => `<h2>${y}</h2>${W.leaders(y)}`).join('')}`); },
    'All-pages': m => { A.head('All pages', 'Special page'); const by = {}; for (const [s, e] of Object.entries(A.index)) (by[e.k] ??= []).push([s, e.t]); m.insertAdjacentHTML('beforeend', Object.entries(by).map(([k, v]) => `<h2>${k === 'Article' ? 'Articles' : k + 's'}</h2><ul style="columns:3 190px">${v.sort((a, b) => a[1].localeCompare(b[1])).map(([s, t]) => `<li><a href="#${s}">${esc(t)}</a></li>`).join('')}</ul>`).join('')); }
  };
  let pending = 0, seq = 0; A.open = (slug, play) => { pending = play; if (location.hash === '#' + slug) route(); else location.hash = slug; };
  async function route() {
    const my = ++seq; let slug = decodeURIComponent(location.hash.slice(1)) || 'Main-Page', mode = ''; const mm = slug.match(/^(Talk|Source|History)-(.+)$/); if (mm && A.index[mm[2]]) { mode = mm[1]; slug = mm[2]; }
    if (slug === 'Random-page') { const k = Object.keys(A.index).filter(s => A.index[s].src || A.index[s].k === 'Player'); location.replace('#' + k[Math.floor(Math.random() * k.length)]); return; }
    const play = pending; pending = 0; $('#side').classList.remove('open'); main.innerHTML = tabs(slug, mode); scrollTo(0, 0);
    const put = h => main.insertAdjacentHTML('beforeend', h), e = A.index[slug], gid = Object.keys(D.summary.games).find(i => D.summary.games[i].meta.book === slug);
    try {
      if (gid) await View.gamebook(main, gid, play);
      else if (special[slug]) await special[slug](main);
      else if (/^Category-/.test(slug)) { const c = Object.keys(A.cats).find(x => catSlug(x) === slug); if (c) { A.head('Category: ' + esc(c), 'Pages in this category'); put(`<ul style="columns:2 220px">${A.cats[c].map(s => `<li><a href="#${s}">${esc(A.index[s].t)}</a></li>`).join('')}</ul>`); } else missing(slug); }
      else if (!e) missing(slug);
      else if (mode === 'Source') { const s = await source(slug); if (my !== seq) return; A.head('View source for ' + esc(e.t), 'You do not have permission to edit this page. You can read its source.'); put(`<pre class="src">${esc(s)}</pre>`); }
      else if (mode === 'History') { A.head(esc(e.t) + ': Revision history', 'Newest first'); const h = A.history[slug]; put(h ? `<ul class="hist">${h.map(r => `<li>${r[0]} <b>${esc(r[1])}</b> <span class="${r[2][0] === '-' ? 'ng' : 'pg'}">(${r[2]})</span> <i>${esc(r[3])}</i></li>`).join('')}</ul>` : `<p>This page has had one version since it was made from the press books.</p>`); }
      else if (mode === 'Talk') { A.head('Talk: ' + esc(e.t), 'Discussion about improving the article'); if (e.talk) { const r = Wiki.parse(await fetchText(`content/talk/${slug}.wiki`), W); if (my !== seq) return; put(Wiki.toc(r.heads) + r.html); } else put('<p>Nobody has started a discussion about this page.</p>'); }
      else {
        const src = await source(slug); await need(src, slug); if (my !== seq) return; const gf = Object.keys(D.summary.games).find(i => D.summary.games[i].meta.article === slug), gameFor = gf && { ...D.summary.games[gf], ...A.full[gf] }; const WW = { ...W, drive: (a, f, c) => W.drive(a, f, { ...c, game: gameFor }) }, r = Wiki.parse(src, WW);
        if (slug !== 'Main-Page') A.head(r.title || esc(e.t)); else document.title = 'Wallboard'; let h = r.html; const i = h.search(/<h2 /); if (i > 0) h = h.slice(0, i) + Wiki.toc(r.heads) + h.slice(i);
        put(h); if (slug !== 'Main-Page') put(navbox() + `<div class="cats">Categories: ${r.cats.map(c => `<a href="#${catSlug(c)}">${esc(c)}</a>`).join('')}</div>`); r.after.forEach(f => f());
        if (slug === 'Main-Page') A.game('1951-12-09-MIN-BUF').then(g => { const m = $('#mpf'); if (m) m.innerHTML = Field.draw(g.plays[53], g, D.teams); });
      }
    } catch (x) { console.error(x); if (my === seq) put('<div class="note">This page could not be loaded. Check your connection and try again.</div>'); }
    put(foot()); A.sortable(main); A.ready = slug;
  }
  const missing = s => { A.head(esc(s.replace(/-/g, ' '))); main.insertAdjacentHTML('beforeend', `<p>Wallboard does not have a page with this name. Try the search box or <a href="#All-pages">all pages</a>.</p>`); };
  // clicks inside an article: contents box, references, board tags, links into a gamebook
  document.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'), rf = e.target.closest('[data-ref]'), g = e.target.closest('[data-g]'), pb = e.target.closest('a[data-play]');
    if (go) { e.preventDefault(); document.getElementById(go.dataset.go).scrollIntoView(); }
    if (rf) { e.preventDefault(); const r = document.getElementById('ref' + rf.dataset.ref); document.querySelectorAll('.refs .hit').forEach(x => x.classList.remove('hit')); r.classList.add('hit'); r.scrollIntoView({ block: 'center' }); }
    if (pb) { e.preventDefault(); A.open(pb.getAttribute('href').slice(1), +pb.dataset.play); }
    if (g) { const on = g.classList.contains('hit'); document.querySelectorAll('.board .hit').forEach(x => x.classList.remove('hit')); const msg = $('.boardmsg'); if (on) { msg.textContent = ''; return; } document.querySelectorAll(`[data-g="${g.dataset.g}"]`).forEach(x => x.classList.add('hit')); const [w, k] = g.dataset.g.split('-').map(Number), W_ = D.schedule[g.dataset.y].weeks[w - 1], x = W_.games[k], s = x.id && D.summary.games[x.id]; msg.innerHTML = `${View.full(x.away)} at ${View.full(x.home)}, ${new Date(W_.date + 'T12:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })}, ${D.teams[x.home].park}. ${s ? `<a href="#${s.meta.book}">Gamebook</a>` : ''}`; }
    if (!e.target.closest('#search')) $('#sug').style.display = 'none'; if (!e.target.closest('#side,#menu')) $('#side').classList.remove('open');
  });
  $('#menu').onclick = () => $('#side').classList.toggle('open');
  const q = $('#q'), sug = $('#sug'); let act = -1;
  q.oninput = () => { const v = q.value.trim().toLowerCase(); act = -1; if (!v) { sug.style.display = 'none'; return; } const r = Object.entries(A.index).map(([s, x]) => { const t = x.t.toLowerCase(), i = t.indexOf(v); return [i === 0 ? 0 : i > 0 && t[i - 1] === ' ' ? 1 : i > 0 ? 2 : (x.d || '').toLowerCase().includes(v) ? 3 : 9, s, x]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[2].t.localeCompare(b[2].t)).slice(0, 9); sug.innerHTML = r.map(x => `<a href="#${x[1]}">${esc(x[2].t)}<small>${esc(x[2].d || x[2].k)}</small></a>`).join('') || '<a href="#All-pages">No matching page<small>See all pages</small></a>'; sug.style.display = 'block'; };
  q.onkeydown = e => { const l = [...sug.querySelectorAll('a')]; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l.forEach((x, i) => x.classList.toggle('act', i === act)); } else if (e.key === 'Enter' && l.length) { location.hash = l[Math.max(0, act)].getAttribute('href'); q.value = ''; sug.style.display = 'none'; q.blur(); } else if (e.key === 'Escape') sug.style.display = 'none'; };
  sug.onclick = () => { q.value = ''; };
  addEventListener('hashchange', route); await route();
};
