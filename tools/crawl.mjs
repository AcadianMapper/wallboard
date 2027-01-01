// Opens every page in a browser at phone and desktop width. Needs Playwright. node tools/crawl.mjs http://localhost:8000
import { createRequire } from 'node:module'; const { chromium } = createRequire(process.env.PW || import.meta.url)('playwright');
const base = process.argv[2], b = await chromium.launch(), bad = [];
await Promise.all([[1280, 900, 0, 4], [1280, 900, 1, 4], [1280, 900, 2, 4], [1280, 900, 3, 4], [375, 800, 0, 2], [375, 800, 1, 2]].map(async ([w, h, part, of]) => {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => bad.push(`${w} ${p.url()} ${e.message}`)); p.on('console', m => m.type() === 'error' && bad.push(`${w} ${p.url()} ${m.text()}`));
  await p.goto(base); await p.waitForFunction(() => App.ready); const slugs = await p.evaluate(() => [...Object.keys(App.index), ...[...new Set(Object.keys(App.cats))].map(c => 'Category-' + c.replace(/[^A-Za-z0-9 ]/g, '').replace(/ +/g, '-'))]), all = w > 500 ? slugs.flatMap(s => /^(Category|Play-s|League-l|All-p|Minneapolis-at)/.test(s) ? [s] : [s, 'Talk-' + s, 'History-' + s, 'Source-' + s]) : slugs; const mine = all.filter((_, i) => i % of === part);
  for (const s of mine) {
    await p.evaluate(s => { App.ready = 0; location.hash = s; }, s); await p.waitForFunction(() => App.ready, null, { timeout: 8000 }).catch(() => bad.push(`${w} ${s} did not load`));
    const r = await p.evaluate(() => ({ t: document.getElementById('main').innerText, o: document.documentElement.scrollWidth - innerWidth, miss: [...document.querySelectorAll('.missing')].map(x => x.textContent), dead: [...document.querySelectorAll('#main a[href^="#"],#side a')].map(a => a.getAttribute('href').slice(1)).filter(h => h && h !== 'Random-page' && !App.index[h.replace(/^(Talk|Source|History)-/, '')] && !/^Category-/.test(h)) }));
    if (!/^Source-/.test(s) && /undefined|NaN|\[object|Unknown template|could not be loaded|does not have a page|\{\{|\]\]|'''/.test(r.t)) bad.push(`${w} ${s} text: ${r.t.match(/.{0,40}(undefined|NaN|\[object|Unknown template|could not|does not have a page|\{\{|\]\]|''').{0,30}/)[0]}`); if (r.o > 0) bad.push(`${w} ${s} is ${r.o}px too wide`); if (r.miss.length) bad.push(`${s} missing ${r.miss}`); if (r.dead.length) bad.push(`${s} dead ${[...new Set(r.dead)]}`);
  }
  console.log(w, mine.length, 'pages opened'); await p.close();
}));
await b.close(); console.log(bad.length ? [...new Set(bad)].slice(0, 40).join('\n') : 'No problems.'); process.exit(bad.length ? 1 : 0);
