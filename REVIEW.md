# REVIEW.md — self-review before handoff to QC / Red Team

Reviewed 2 Des 2026 ~22:xx WIB by the builder (v2.2), from the disk: probe logs,
screenshots at full size, 768×480 and 300px.

## Verified (with evidence, not claims)

- **Playable, end to end.** The mission driver plays 36 real days through
  the same verbs a player uses (plant/water/harvest/sell/endDay) and wins
  the festival: grade S, 816/400, coins 663. No console errors on any shot.
- **Probe suite + full-run numbers.** 103 PASS / 0 FAIL (growth 12, soil
  12, calendar 27, inventory 22, mission 30); full run: 144 units harvested,
  12 pollinated, 48 rotations; season recaps Spring 156 / Summer 378 /
  Autumn 282 (156 + 378 + 282 = 816).
- **All four required elements in shot 01.** Beds at four stages at once
  (Day-4 stage list `[1,3,3,1,0,1,3,2,3,3,3,3]` — stages 0, 1, 2, 3 all
  present) AND all five species at once (moonberry leafy at bed 1 plot 0,
  0.41 progress); gardener with copper can + visible water stream + splash
  rings; seed & harvest inventory strip; season calendar strip (Spring Day
  4/12, Today: Windy, Tomorrow: Cloudy, Season pick: Sunpetal).
- **Hook visible, not just claimed.** Shot 01: two tomato PLOTS are
  pollinated per `isPollinated` (b0p3 + b1p1) and carry the ×2 POLLINATED
  label + bee glow — but only b1p1 is a visible Ready tomato; b0p3 is a
  stage-1 sprout, so its pill floats ~40px above the sprout, over the bed
  above (see defect 1). Shot 03: the replanted Golden Pumpkin beside the
  Day-2 Starbloom carries it. Soil tags show moisture/fertility per bed;
  bed 3's soil-TAG pill outline is orange in both shots (sameStreak 2 on
  Day 4, 7 on Day 9; fertility 44% → 0%, moisture 82% → 65% while beds
  1–2 stay 82% / 58%) — the orange is ONLY the tag outline, NOT the bed
  frame, which is the same wood bevel as the other two beds.
- **Growth between shots is real.** Shots 01 and 03 are the same run
  (seed 7), same plots: pumpkin (bed 2) 0→2, starbloom (bed 2) 2→3,
  moonberry (bed 1) leafy→blooming (0.41→0.996, just short of ripe),
  sunpetal anchor still Ready in both frames, tomato 1→harvested,
  coins 30→98, festival 0→68 frame-to-frame (the HUD reads 0/400 in shot
  01 and 68/400 in shot 03; 10 is the post-Day-4-sale INTERNAL value,
  not visible in either frame). The Day-9 harvest basket (Sunpetal ×4 +
  Ember Tomato ×6, 58 value) was full just before the sell — asserted
  pre-sell by mission_driver — and is sold empty in the frame. Asserted
  by mission_driver, not eyeballed.
- **Determinism proved.** Two full 36-day runs serialize identically
  (3,250 bytes each); weather forecast stable across runs. Two consecutive
  full captures are byte-identical (4 PNGs, same sha256 twice).
- **Numbers true.** 5 crops, 4 stages, 36 days read from the catalog
  module by probe_growth. Festival formula and grade bands in README
  match the calendar module exactly. Shot numbers in README/DESIGN match
  the mission_driver log (v2.2: Day-4 sale 10, Day-9 sell 98/68).
- **Readability.** 300px cover still reads as a gardening game (beds +
  plants + gardener + can distinguishable, farmhouse/windmill silhouettes
  behind). 768×480 keeps every strip legible. No overlapping text in any
  of the four shots.
- **Gates (local).** 4 PNGs ≤ 256 KiB (shot 01: 261,571 bytes, 573 bytes
  under the cap); game/ is plain files, no symlinks, no network references
  (all scripts are relative paths under game/, favicon is a `data:` URI);
  every .js parses as an ES module (`node --check` clean); index.html < 1 MiB.
  Every module < 350 lines (max: spriteBaker 348, renderer 344).

## Known defects + judging cost (honest disclosure)

1. **Pollinated labels float over the bed above.** A tall plant's ×2
   POLLINATED label sits ~40px above its flower, which lands on the soil
   of the bed above. The bee glow ties the label to its plant, but a
   fast judge could briefly misattribute it. Cost: small — one glance of
   confusion on criterion 2, not a loss.
2. **Stage-0 seedlings are tiny.** A seedling is a 56px sprout in a
   200px-wide plot; at 300px it is a green speck. The SEED tag carries
   the meaning, but the sprout itself is easy to miss. Cost: small —
   criterion 1 still shows four stages clearly through the tags + the
   bigger plants.
   FIXED by the v2.2 fixer (Red Team C1, commit 2b9b213): the sprout was
   measured at ~10px tall in the frame (sprite only 22px tall, leaves
   pointing down into the soil) — stem raised to y58 with three
   up-pointing leaves, now ~30px tall in the 1280×720 frame (b1p0 shot
   01, b2p0 shot 03: 29px). Shot 01 still fits the cap (261,571 B).
3. **The fence reads as floating rails.** The fence strip is cropped by
   the top bed, so its posts look like short stubs behind the soil. It
   reads as a fence, but not a handsome one. Cost: tiny — scenery, not a
   criterion.
4. **Autumn palette is unproven in screenshots.** All four shots are
   Spring (Day 4/9) or the festival (Autumn Day 36, but the festival
   panel covers the garden). The autumn sky/grass tint is only visible
   at the panel edges of shot 04. A judge never sees a full autumn
   garden. Cost: small — criterion 4 (look) is carried by the Spring
   shots, which are strong.
5. **No in-game tutorial beyond the hint line.** A first-time player gets
   one hint line under the garden and the almanac. The loop is simple
   (click seed → click plot → water → next day), but a judge who never
   clicks only sees the shots, which is what matters here. Cost: tiny
   for judging; real players learn in under a minute.
6. **Auto-player reaches grade S (816).** A near-optimal bot wins the
   top grade, so the festival goal (400) is easy for perfect play. A
   human who never rotates or waters lands near 50 (no grade), so the
   skill gap is real — but the ceiling could be higher. Cost: small —
   criterion 2 rewards the systems, not the difficulty; the grade bands
   are honest about it in the README.
7. **Shot 03's basket is empty (sold).** The user asked for the coin jump
   (30→98), so the Day-9 harvest is sold in the frame and no screenshot
   shows a full basket anymore. The full basket (Sunpetal ×4 + Tomato ×6,
   58 value) is proven pre-sell in the mission_driver log, not in a
   frame. Cost: small — the harvest evidence moved from the picture to
   the probe log; a judge who only looks at shot 03 sees "basket empty".
8. **Shot 01 is 255.4 KiB — 573 bytes under the cap.** The v2.2 scenery
   pushed the cover to the limit; four size trims were needed to fit
   (cobble/pollen/sunbeam/furrow/ridge/gardener). The v2.2 fixer round
   (C1 sprout + tint) spent most of the remaining headroom (260,930 →
   261,571 B). Any future art added to the cover risks breaching 256 KiB.
   Cost: tiny — the gate passes, but there is no headroom left.
9. **Moonberry on Day 4 is only stage 1 (leafy).** A Summer crop planted
   in Spring grows at 0.6×, so it cannot be more than leafy by Day 4 —
   a casual judge may not name the 5th species from the seedling alone.
   Its dark teal leaves, the LEAFY tag, and the almanac's Moonberry row
   carry the identification. Cost: small — the five-species claim is
   literally true (asserted), but the 5th species is the quietest plant
   in the frame. The mockup's mature Day-4 pumpkin is impossible
   gameplay (7-day crop) and was correctly NOT faked.
   PARTLY FIXED by the v2.2 fixer (Red Team C1, commit 2b9b213): the
   moonberry leaf is now teal-blue #2e6b8a — measured B-channel gap vs
   tomato leaf 84 at 768px (was <20 in every channel), so the leafy
   moonberry is now visibly distinct from the leafy tomato beside it.
10. **The silo is mostly hidden behind the fence.** Only its dome and a
    sliver show above the fence line at the terrace's right end. Cost:
    tiny — scenery, not a criterion; it reads as a silo behind the fence.
11. **Sunbeams are a hint, not a blaze.** After the size trims the beams
    run at 0.05 alpha and 45px wide — the golden-hour wash is subtle at
    full size and barely visible at 300px. Cost: tiny — atmosphere, not
    a criterion; the ridge + warm palette carry the golden hour.

## Systemic defects restored from v2.1 (Red Team C4 — these were dropped
## from the v2.2 rewrite; they still apply, none was fixed)

12. **Water is free and unlimited (MEDIUM, criterion #2).** `water()`
    costs nothing and has no limit, so watering is not a decision: the
    optimal play is to water every bed every day. The README line about
    "don't waste a watering the day before rain" was already removed
    because it is false under free water. Fixing it means changing the
    economy (a water budget or cost) + a full re-probe — Red Team judged
    the risk higher than the value. Cost: medium — the watering verb
    carries no tension, and a judge who plays will notice.
13. **No calendar grid (LOW–MEDIUM, criterion #1).** The calendar is a
    top strip (Day X/12 + tomorrow's weather + season pick), not a grid
    a player can plan on. It meets the letter of RULES.txt, but loses
    against entries with a real calendar grid. Cost: low–medium.
14. **No wilting / no harvest-time pressure (LOW).** A Ready crop can sit
    unharvested forever with no penalty, so there is no reason to harvest
    on time. Cost: low — the festival clock still pushes the player
    forward, but the day-to-day loop has no urgency.
15. **The beds are not the hero (LOW, criterion #4).** The three beds
    cover ~28.5% of the frame (810×330px of 1280×720); the top + bottom
    strips take 32% of the height and the scenery takes the rest. DESIGN
    bar 5 used to claim "~70% of the middle" — that was wrong and is now
    corrected to the measured 28.5%. Cost: low — the beds still read
    clearly at 768×480 and 300px, but they do not dominate the frame.
16. **The pollinator bees are almost invisible (LOW).** The hook is
    visualised by the ×2 POLLINATED badge and the bee glow, not by the
    bees themselves: one 40px bee per pollinated plot plus one 30px bee
    by the windmill, all small against the beds. A judge sees the badge
    first and the bee second, if at all. Cost: low — the badge carries
    the hook, the bee is decoration.
17. **The victory screen shows off damaged soil (LOW).** Shot 04 reads
    "Final soil health: 12% fertility across the three beds" over a
    bare, harvested-out garden — the WIN screen celebrates a terrace the
    player has just exhausted. Cost: low — the grade S badge dominates,
    but the closing image is a depleted garden, not a thriving one.
18. **Stage-label inconsistency (LOW).** The catalog calls the stages
    Seed / Sprout / Bloom / Ready while the renderer tags them SEED /
    LEAFY / BLOOM / READY! — stage 1 is "Sprout" in the almanac's
    vocabulary and "LEAFY" on the plot. A judge cross-checking the two
    sees different words for the same stage. Cost: low — the tags are
    consistent with each other, just not with the catalog names.

## Not defects (checked and cleared)

- The 404 in early captures was only the favicon; fixed with a `data:`
  URI favicon, captures now report zero console errors.
- `node --check` warnings about `MODULE_TYPELESS_PACKAGE_JSON` are
  Node's own reparsing notice, not code errors; probes exit 0.
- Shot 03's empty plots are harvested plots (furrows visible), not a
  rendering bug — the ledger accounts for every harvest. (v2.2 fixer:
  2 of the 4 harvested plots were replanted with seeds in hand, so shot
  03 now shows 2 empty plots + 2 stage-0 sprouts; mission_driver
  asserts the replant and that coins/festival stayed 98/68.)
- v2.1's `ol()` helper set the stroke style but never called `stroke()`,
  so the gardener, fence, basket and tree trunk had no outlines despite
  DESIGN bar 6 promising 2px outlines. v2.2 fixed `ol()` to fill +
  stroke; the new outlines are the intended look, not a regression.
- Module 8 (hudAndInventory) draws nothing — all HUD visuals live in
  the renderer — so the v2.2 "7+8 visual" scope correctly changed only
  module 7; module 8 is untouched.
