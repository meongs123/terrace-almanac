# TERRACE ALMANAC — 5 Seasonal Crops, 4 Growth Stages, 36-Day Soil-Rotation Harvest

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/meongs123/terrace-almanac/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/meongs123/terrace-almanac/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete gardening game for the [make.fun best-gardening-game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200): tend three terraced beds across 36 days (Spring, Summer, Autumn — 12 days each), rotate crops to keep the soil alive, invite pollinators, and win the Harvest Festival on Day 36. 100% original, vanilla JS + canvas, zero dependencies, zero network requests.

## How to play

1. **Read the calendar** (top strip): season, Day X/12, today's weather, tomorrow's weather, the season pick crop.
2. **Click a seed card**, then **click a plot** to plant it. Click a ripe crop to harvest it.
3. **WATER** raises every bed's moisture. Rain waters for free. (Water itself is free and unlimited — see REVIEW defect 12 — so there is no watering to "waste".)
4. **SELL HARVEST** banks coins and fills the festival bar. **NEXT DAY** grows the crops, steps the soil overnight, and saves.
5. **ALMANAC** opens the crop table + rotation guide. Keys: `1–5` select seed, `W` water, `N` next day, `S` sell, `A` almanac, `R` restart after the festival.

## The hook: Pollinator Synergy + Soil Carry-Over

- **Pollinator Synergy.** Plant a Starbloom beside a fruit crop and, once it blooms, bees arrive and the neighbour pays **×2 POLLINATED** — twice the units in the basket.
- **Soil Carry-Over.** Moisture % and fertility % **carry between days**. Water today, the soil is still damp tomorrow. Rotate to a different species in a bed and fertility recovers **+8**; plant the same species again and again and it drains **−8**; a fallow bed recovers **+4**. Starbloom restores **+6** when harvested.
- **A real choice every morning:** fast cheap crops before the season turns, or slow dear ones that need rich soil and time.

## Score formula (the festival)

```
harvest value of one pick = yield × price × (2 if pollinated else 1)
festival value            = total value of everything sold by Day 36
festival goal             = 400
grade                     = S ≥ 700 · A ≥ 550 · B ≥ 450 · C ≥ 400
```

A neglected run lands near 50 (no grade). The deterministic auto-player wins at 816 (grade S). A good human rotation run lands 450–550.

## The five crops

| Crop | Season | Grows | Yield | Sells | Seed | Soil on harvest |
|---|---|---|---|---|---|---|
| Sunpetal | Spring | 3 days | ×2 | 4c | 2c | −4 |
| Starbloom | Spring | 3 days | ×1 | 5c | 3c | **+6** (pollinator) |
| Ember Tomato | Summer | 4 days | ×3 | 7c | 4c | −8 |
| Moonberry | Summer | 5 days | ×3 | 8c | 5c | −8 |
| Golden Pumpkin | Autumn | 7 days | ×2 | 20c | 10c | −12 |

Out-of-season crops grow at 0.6×. Dry soil (moisture < 20) grows at 0.25×; starved soil (fertility < 25) at 0.5×. Rain grows at 1.2× and waters +25.

## Determinism

Weather is a pure function of `(seed, day)` (mulberry32) — no `Math.random`, no clock. The same seed grows the same 36 days for everyone. Two full 36-day auto-play runs serialize byte-identically (verified in `tools/mission_driver.mjs`).

## Structure

```
game/
  index.html            — loads the modules in order, no build step
  src/
    1-cropCatalog.js    — the 5 crops, 4 stages, prices (source of the title's numbers)
    2-soilAndWeather.js — seeded weather + soil carry-over
    3-seasonCalendar.js — 3×12-day calendar, festival goal + grades
    4-gardenGrid.js     — beds, plots, plant/water/harvest/sell, save, auto-player
    5-spriteBaker.js    — OffscreenCanvas 128px sprites, 2px outline, 3-tone cel
    6-gardenRenderer.js — canvas render: beds, gardener, HUD strips
    7-almanacOverlay.js — almanac table + festival summary screen
    8-hudAndInventory.js— clicks + keys
    9-synthAudio.js     — WebAudio bleeps, no audio files
    main.js             — boot + shot scenes (?shot=1..4&seed=7)
tools/                  — probe suite (all green) + screenshot capture
screenshots/            — 4 real gameplay shots, 1280×720, ≤256 KiB
```

## Probes (all green)

```
node tools/probe_growth.mjs            # stages, rates, determinism
node tools/probe_soil_carryover.mjs    # moisture/fertility carry, rotation
node tools/probe_season_calendar.mjs   # 3×12 calendar, season pick, grades
node tools/probe_inventory.mjs         # seeds, plant/harvest/sell, x2
node tools/mission_driver.mjs          # full 36-day playthrough, festival WON
node tools/capture_shots.mjs           # Playwright capture of the 4 shots
```

Result: **103 PASS / 0 FAIL** — growth 12, soil 12, calendar 27, inventory 22, mission 30. Full 36-day run (seed 7): grade S, festival 816/400, coins 663, 144 units harvested, 12 pollinated, 48 rotations; season recaps Spring 156 / Summer 378 / Autumn 282.

## Screenshots (real gameplay, seed 7, one sequential run)

- `01-cover-garden.png` — Spring Day 4: all four growth stages at once, all five species at once (Moonberry leafy in bed 1's first plot, now teal-blue #2e6b8a), gardener watering, two pollinated tomato plots (b0p3 is only a stage-1 sprout — its ×2 pill floats ~40px above it; b1p1 is Ready), bed 3's soil-tag outline already orange (monoculture).
- `02-seed-almanac.png` — the almanac open over Day 4: crop table + rotation guide, in the carved-wood frame.
- `03-harvest-growth.png` — Spring Day 9, the same plots: pumpkin 0→2, starbloom 2→3, moonberry leafy→blooming (0.41→0.996), sunpetal anchor still Ready, coins 30 → 98, festival 0 → 68/400 across the two frames — the Day-9 harvest (Sunpetal ×4 + Ember Tomato ×6, 58 value) is sold in the frame, basket empty after the sale; two harvested plots replanted (tomato + sunpetal sprouts, stage 0), so only 2 plots stand empty. Rain day: rain streaks across the garden, no sun.
- `04-victory-summary.png` — Day 36 Harvest Festival: grade S, 816/400, coins 663, 144 units harvested, 12 pollinated, 48 rotations, season recaps Spring 156 / Summer 378 / Autumn 282, in the carved-wood frame with laurel; the basket line now reads "empty", matching the HUD.

## Run it

```
node serve.ts            # http://localhost:8080 — play in the browser
node tools/mission_driver.mjs   # or watch the auto-player win in the terminal
```

## License

MIT. All art is procedural (drawn in code by the sprite baker); no copied assets, names, or text.
