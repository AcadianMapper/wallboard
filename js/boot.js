/* Fetches the shared data once, then loads the page code in order. */
(async () => {
  const j = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };
  try {
    const [core] = await Promise.all([j('data/core.json')]);
    Object.assign(App, { index: core.index, cats: core.cats, history: core.history, plain: core.plain, data: core });
    for (const f of ['box', 'art', 'wikitext', 'field', 'views', 'app']) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/${f}.js`; s.onload = ok; s.onerror = no; document.body.append(s); });
    await App.start();
  } catch (e) { console.error(e); document.getElementById('main').innerHTML = '<p>Wallboard could not be loaded. Check your connection and reload the page.</p>'; }
})();
