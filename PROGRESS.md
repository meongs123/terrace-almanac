# PROGRESS.md — TERRACE ALMANAC build log

Bounty: `best-gardening-game-20261201-2200` (fee $0, pot $100, 50 paid places).
Target: Final, 3 Des 2026 05:00 WIB. R3 23:00 WIB released — quality over speed.
Repo: https://github.com/meongs123/terrace-almanac (public, MIT, created 2 Des 2026 ~20:28 WIB).

## Commits

| SHA | What |
|---|---|
| `b3dfab9` | scaffold: kit main.ts/vendor/LICENSE + .makefun/owner.json |
| `17f7c00` | logic: crop catalog, seeded soil+weather, season calendar, garden grid |
| `754e52a` | art: sprite baker 128px, 5 crops × 4 stages + gardener + scenery |
| `f2e5ffb` | render: garden renderer, terraced beds, HUD strips, pollinator glow |
| `db86cef` | game: almanac overlay, HUD clicks/keys, synth audio, main boot + shot scenes; fix soil rotation per-bed |
| `6348f2f` | probes: 5 suites green; stagger day-2 planting for 4 stages on day 4 |
| `ca066c5` | visual: fix strip overlaps, fence strip, almanac notes, cloud outlines; shot plan seeds fixed (coins 30→151) |

## Modules (all < 350 lines)

| File | Lines | Job |
|---|---|---|
| game/src/1-cropCatalog.js | 83 | 5 crops, 4 stages, prices |
| game/src/2-soilAndWeather.js | 133 | seeded weather + soil carry-over |
| game/src/3-seasonCalendar.js | 72 | 3×12 calendar, festival goal + grades |
| game/src/4-gardenGrid.js | 268 | beds/plots, verbs, save, auto-player |
| game/src/5-spriteBaker.js | 254 | 128px sprites, 2px outline, 3-tone cel |
| game/src/6-gardenRenderer.js | 329 | canvas render + HUD strips |
| game/src/7-almanacOverlay.js | 108 | almanac table + festival summary |
| game/src/8-hudAndInventory.js | 159 | clicks + keys |
| game/src/9-synthAudio.js | 94 | WebAudio bleeps |
| game/src/main.js | 155 | boot + shot scenes |
| game/index.html | 29 | loads modules in order |
| **Total game code** | **1,684** | |

## Probe results (all green, 2 Des 2026 ~21:4x WIB)

| Probe | Checks | Result |
|---|---|---|
| probe_growth | 12 | ALL GREEN — sunpetal 0>1>2>3 by Day 4; out-of-season 0.60×; dry soil 0.25×; weather + growth deterministic |
| probe_soil_carryover | 12 | ALL GREEN — moisture carries (80 + rain delta); rotation +8 / monoculture −8 / mixed 0 / fallow +4; rain waters free; starbloom +6 |
| probe_season_calendar | 26 | ALL GREEN — 36 = 3×12; bonus Spring Sunpetal / Summer Moonberry / Autumn Golden Pumpkin; grades C 400 / B 450 / A 550 / S 700; forecast stable |
| probe_inventory | 19 | ALL GREEN — plant/buy/harvest/sell rules; pollinated ×2 units (6 vs 3); save/load round-trip exact |
| mission_driver | 13 | ALL GREEN — Day 4 all 4 stages at once; Day 9 coins 30 → 151, 4 ripe plots, pumpkin 0→2; full run WON grade S, festival 816/400, coins 663, 144 units, 12 pollinated, 48 rotations; 2× serialize byte-identical |

## Screenshots (1280×720, real gameplay, seed 7)

| File | Bytes | SHA-256 (first 16) |
|---|---|---|
| 01-cover-garden.png | 179,018 (174.8 KiB) | 73a7e11fd9d36497 |
| 02-seed-almanac.png | 160,377 (156.6 KiB) | 84c8468803de948f |
| 03-harvest-growth.png | 176,412 (172.3 KiB) | 664b861bf5604fbd |
| 04-victory-summary.png | 138,871 (135.6 KiB) | 30182e156ec19338 |

All ≤ 256 KiB, no console errors on load. 768×480 + 300px readability captures in /tmp/terrace-shots/.

## Revisions during the build (transcript-visible)

1. Pollination bonus moved into the basket (units ×2 at pick, not at sale).
2. Soil rotation rule fixed from per-plot (+6×4 → 100% by Day 1) to per-bed (+8/−8/0).
3. Sprite baker rewritten from 389 → 254 lines (under the 350 cap).
4. Day-2 staggered planting added so Day 4 shows all 4 stages at once.
5. Shot plan fixed twice after the ledger showed silent failures (seeds spent, crops unripe) — coins now 30 → 151 as asserted.
6. Layout pass after looking at real captures: top/bottom strip overlaps, hidden fence, overflowing almanac notes, invisible cloud icon.
