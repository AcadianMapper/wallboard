# Wallboard

The encyclopedia of the Federal Football League (FFL), an invented pro football league founded in 1950. Fiction, and not affiliated with the NFL.

The repository root is the website. GitHub Pages can serve it as it is.

| Folder | What is in it |
|---|---|
| `content/` | Articles, one wikitext file each. `content/talk/` holds talk pages |
| `data/rosters/` | One file per team and year |
| `data/seasons/<year>/` | Schedule, game setup, locked games and their checksums |
| `data/core.json` | Made by the build. Do not edit |
| `sim/` | The play-by-play simulator |
| `js/`, `css/` | The site |
| `docs/TIMELINE.md` | Master timeline: what is real and what is ours |

## Commands

```
node sim/calibrate.mjs 1500              compare the simulator with the real NFL averages for the year
node sim/play-game.mjs <game id>         play a game once, save it and lock it
node tools/build.mjs                     rebuild data/core.json after any change to content or data
node tools/test.mjs                      check sums, locks, schedule rules and links
node tools/crawl.mjs http://localhost:8000   open every page at desktop and phone width (needs Playwright)
```

## Rules for the data

- A game in `locks.json` is final. `play-game.mjs` refuses to play it again, and the tests fail if its file changes.
- Scores, box scores, standings and leaders are added up from plays by `js/box.js`. Nothing is typed in.
- Each scheduled game has a `window` (an id in `data/windows.json`) and a list of `carriers`. In 1950 there is one window, Sunday afternoon. Later seasons add windows that belong to broadcasters.
- New eras are added to `sim/eras.mjs`. Old ones are left alone.
