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
node sim/play-season.mjs 1950            play every scheduled game that is not locked, in order
node tools/build.mjs                     rebuild data/core.json after any change to content or data
node tools/test.mjs                      check sums, locks, schedule rules and links
node tools/test-board.mjs                check the 1952 board maker (`wallroom.html`)
node tools/crawl.mjs http://localhost:8000   open every page at desktop and phone width (needs Playwright)
```

## Rules for the data

- A game in `locks.json` is final. `play-game.mjs` refuses to play it again, and the tests fail if its file changes.
- Scores, box scores, standings and leaders are added up from plays by `js/box.js`. Nothing is typed in.
- Each scheduled game has a `window` (an id in `data/windows.json`) and a list of `carriers`. In 1950 there is one window, Sunday afternoon. Later seasons add windows that belong to broadcasters.
- Rosters list the starter first at each position. `sim/teams.mjs` turns them into depth charts and holds each club's playing style.
- The September 24 opener was played with the simulator at commit `16ccaea`, before the 1950 rates were retuned. Its saved plays are the record. Do not expect its seed to give the same game now.
- Later 1950 games were played at commit `163a139`, the title game at the commit after it. Seeds are the date plus the game's place on the board, so nobody picks them.
- `data/seasons/<year>/cards.txt` holds each game's weather and hand-written asides. `stats.json` beside it is made by the build and fetched only by pages that show statistics.
- In the locked game of September 23, 1951, at Buffalo, plays 107 and 116 (two missed extra points) have the same sentence. The test knows about that one. Any other long sentence used twice in a game fails.
- A club that joins after 1950 has a `from` year in `data/teams.json`. It is left out of standings, boards and accounts before that year.
- What changes in the board maker each year is the first block of `js/board-rules.js` and the owners' letters.
- New eras are added to `sim/eras.mjs`. An era is left alone once its season has been played.
- Each year has its own `data/rosters/<year>-<club>.psv`. `data/moves/<year>.psv` lists every man who left a club before that season and `data/drafts/<year>.psv` the draft. The tests fail if a man disappears without a move. `data/money/<year>.json` holds ticket prices and costs; club accounts are worked out from attendance and the rosters.
- A player keeps one page for his whole career, made from his name.
