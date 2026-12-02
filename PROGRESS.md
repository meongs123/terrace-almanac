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
| `3d9bca3` | fix(redteam-1,4): gardener 170→200px, bigger copper can, water droplets 5×9 solid #1f8fd0; HUD 'Bonus:' → 'Season pick:' |
| `bb3ecf4` | fix(redteam-2,3): shot plan v2 — b0p1 anchor, bed 3 monoculture, bed 3 dry from Day 5, Day-9 harvest without sell (basket full); Day-9 coins 30→48, festival 18 |
| `330de44` | shots: re-capture all 4 after Red Team fixes; capture 2× sha256-identical, no console errors |
| `3ecd96b` | v2.2 art+plan: expressive gardener, farmstead scenery, trellis/vine; 5 species Day 4 (b0p0 moonberry), Day-9 sell (coins 40→98, festival 10→68); mission 28 checks green |
| `c9df3c3` | v2.2 renderer: golden-hour ridge+sunbeams, farmstead, cobblestone, 2.5D beds (bevel/pegs/furrows/AO), splash rings, pollen, bigger gardener |
| `9d7d241` | v2.2 overlay: luxury modal frames (parchment, carved wood, maple corners, laurel S badge, dark-wood recap bars, pumpkin pile) |
| `3ee4cd5` | v2.2 size trims: shot 01 273→261 KiB (cobble/pollen/sunbeam/furrow/ridge/gardener 210) — all 4 shots ≤256 KiB, capture 2× byte-identical |

## Modules (all < 350 lines)

| File | Lines | Job |
|---|---|---|
| game/src/1-cropCatalog.js | 83 | 5 crops, 4 stages, prices |
| game/src/2-soilAndWeather.js | 133 | seeded weather + soil carry-over |
| game/src/3-seasonCalendar.js | 72 | 3×12 calendar, festival goal + grades |
| game/src/4-gardenGrid.js | 268 | beds/plots, verbs, save, auto-player |
| game/src/5-spriteBaker.js | 348 | 128px sprites, 2px outline, 3-tone cel; v2.2 gardener + farmstead |
| game/src/6-gardenRenderer.js | 342 | canvas render + HUD strips; v2.2 golden hour, 2.5D beds, farmstead |
| game/src/7-almanacOverlay.js | 152 | almanac table + festival summary; v2.2 luxury wood frames |
| game/src/8-hudAndInventory.js | 159 | clicks + keys |
| game/src/9-synthAudio.js | 94 | WebAudio bleeps |
| game/src/main.js | 174 | boot + shot scenes; v2.2 shot plans (5 species, Day-9 sell) |
| game/index.html | 29 | loads modules in order |
| **Total game code** | **1,826** | |

## Probe results (all green, 2 Des 2026 ~21:4x WIB; v2.2 re-run ~22:xx WIB)

| Probe | Checks | Result |
|---|---|---|
| probe_growth | 12 | ALL GREEN — sunpetal 0>1>2>3 by Day 4; out-of-season 0.60×; dry soil 0.25×; weather + growth deterministic |
| probe_soil_carryover | 12 | ALL GREEN — moisture carries (80 + rain delta); rotation +8 / monoculture −8 / mixed 0 / fallow +4; rain waters free; starbloom +6 |
| probe_season_calendar | 27 | ALL GREEN — 36 = 3×12; bonus Spring Sunpetal / Summer Moonberry / Autumn Golden Pumpkin; grades C 400 / B 450 / A 550 / S 700; forecast stable |
| probe_inventory | 22 | ALL GREEN — plant/buy/harvest/sell rules; pollinated ×2 units (6 vs 3); save/load round-trip exact |
| mission_driver | 28 | ALL GREEN — Day 4 all 4 stages + all 5 species at once (moonberry leafy 0.41), bed 3 sameStreak 2, 2 pollinated tomatoes; Day 9 pre-sell coins 40, festival 10, basket Sunpetal ×4 + Tomato ×6 (58 value); post-sell coins 98, festival 68, basket empty; moonberry 0.41→0.996 (leafy→bloom), pumpkin 0→2, starbloom 2→3, anchor still Ready, bed 3 sameStreak 7 / fertility 0; full run WON grade S, festival 816/400, coins 663, 144 units, 12 pollinated, 48 rotations; 2× serialize byte-identical |

NOTE on counts: the v2.1 table listed calendar 26 / inventory 19 — the probe files are unchanged since 6348f2f; the executed PASS counts measured now are 27 / 22 (the v2.1 table was hand-counted short). Mission grew 24 → 28 with the v2.2 checks (5 species, moonberry growth, pre-sell basket, sell jump, empty basket).

## Screenshots (1280×720, real gameplay, seed 7)

| File | Bytes | SHA-256 (first 16) |
|---|---|---|
| 01-cover-garden.png | 260,930 (254.8 KiB) | 759c6edf705e6dca |
| 02-seed-almanac.png | 211,849 (206.9 KiB) | 37290eea64ab8af0 |
| 03-harvest-growth.png | 241,491 (235.8 KiB) | 6e98a11a413d6dda |
| 04-victory-summary.png | 201,739 (197.0 KiB) | c6fd0e835319aca6 |

All ≤ 256 KiB (shot 01 only 1,214 bytes under the cap — no headroom left for more cover art), no console errors on load, capture 2× sha256-identical. 768×480 + 300px readability captures in /tmp/terrace-shots/.

## Revisions during the build (transcript-visible)

1. Pollination bonus moved into the basket (units ×2 at pick, not at sale).
2. Soil rotation rule fixed from per-plot (+6×4 → 100% by Day 1) to per-bed (+8/−8/0).
3. Sprite baker rewritten from 389 → 254 lines (under the 350 cap).
4. Day-2 staggered planting added so Day 4 shows all 4 stages at once.
5. Shot plan fixed twice after the ledger showed silent failures (seeds spent, crops unripe) — coins now 30 → 151 as asserted.
6. Layout pass after looking at real captures: top/bottom strip overlaps, hidden fence, overflowing almanac notes, invisible cloud icon.
7. Red Team fixes (2 Des): gardener 170→200px + bigger can + solid water droplets; HUD label 'Bonus:' → 'Season pick:'; shot plan v2 (b0p1 anchor, bed-3 monoculture, bed 3 dry from Day 5, Day-9 harvest without sell) — Day-9 numbers superseded: coins 30→48 (was 151), festival 18/400 (was 121), basket Sunpetal ×4 + Ember Tomato ×6. README 'careless ~250' corrected to 'neglected ~50' per Red Team simulation (48–63).
8. v2.2 visual overhaul (2 Des ~21:13–22:xx WIB): gardener redrawn expressive (blue eyes, blond hair, plaid shirt, denim overalls, 210px); farmstead scenery (windmill, farmhouse, barn, silo, apple tree, bush, hay bales, cobblestone path, purple ridge, sunbeams, pollen, splash rings); beds 2.5D (wood bevel, corner pegs, loam furrows, AO); luxury modal frames (parchment, carved wood, maple corners, laurel S badge, dark-wood recap bars). `ol()` fixed to actually stroke — v2.1's gardener/fence/basket had no outlines.
9. v2.2 plan change (user order 21:18 WIB): b0p0 Moonberry Day 1 → all 5 species on Day 4 (leafy 0.41); Day-4 sale 18→10 (two starblooms only); Day-9 harvest + SELL → coins 30→98, festival 68/400, basket sold empty (was 48/18 unsold). Bed-3 monoculture story untouched. Full 36-day run UNCHANGED (816/400, 663, 144, 12, 48). Shot 01 needed 4 size trims to fit 256 KiB (254.8 KiB, 1,214 bytes headroom).
