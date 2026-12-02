# DESIGN.md — "THE BAR" for TERRACE ALMANAC

The bar this game has to clear before it is shown to anyone. Every line
below is a check the build was held to, not an aspiration.

## THE BAR

1. **A complete gardening game in the screenshots.** Beds with crops at
   several stages of growth, a watering can in hand, a seed and harvest
   inventory, and the season's calendar on screen — all four, in the game
   itself, in the first screenshot. An entry that is not a playable game
   loses to one that is.
2. **One systemic hook, not a theme.** Pollinator Synergy + Soil
   Carry-Over: a Starbloom beside a fruit crop doubles its pick, and
   moisture + fertility carry between days, restored by rotation and
   drained by monoculture. The hook must be *visible* (bee + ×2
   POLLINATED label; soil % tags; rotated vs drained beds in one
   frame), not just described in the README. NOTE (corrected): soil
   COLOUR does not carry the story in the shipped shots — every bed
   is wet (moisture ≥60%) so all three read #5f3c1e in both frames; the
   moisture/fertility story is carried by the % tags and the orange
   tag outline on the monoculture bed, not by the soil tint.
3. **A WIN state you can see from Day 1.** The Harvest Festival bar sits
   in the top strip from the first morning; Day 36 judges the total sold
   value into a grade (S/A/B/C). No festival, no game. Verified full run
   (seed 7): grade S, festival 816/400, coins 663, 144 units, 12 pollinated,
   48 rotations; season recaps Spring 156 / Summer 378 / Autumn 282;
   probes 103 PASS / 0 FAIL.
4. **Growth you can see happening between screenshots.** Shot 01 (Spring
   Day 4) and shot 03 (Spring Day 9) are the *same run, same plots*:
   seedlings become ripe plants, coins move 30 → 98 (festival 0 → 68
   frame-to-frame — the HUD reads 0/400 in shot 01, 68/400 in shot 03),
   and the Day-9 harvest (Sunpetal ×4 + Ember Tomato ×6, 58 value) is sold
   in the frame — the basket was full just before the sell, asserted
   pre-sell by mission_driver. If the two shots could be from different
   games, the bar is missed.
5. **Readable at judge size.** The cover must still read as a gardening
   game at 768×480 and at 300px wide: beds readable as the garden's core
   (measured ~28.5% of the frame — 810×330px of 1280×720 — NOT the
   "~70% of the middle" this bar used to claim), gardener + copper can +
   water visible, HUD as thin strips that never cover the plants. No
   overlapping text anywhere, at any size.
6. **Art: layered real-world forms, never plain geometry.** OffscreenCanvas
   HD sprite baker, 128×128, 2px dark outline, 3-tone cel-shading, warm
   botanical palette. A gardener with a straw hat and a copper can; five
   species distinguishable by silhouette + colour + fruit at stages 2–3
   (at stage 0 all species are the same sprout, at stage 1 they differ
   only by leaf tint + tag — the old "at every stage" claim was wrong);
   a wooden fence, a swaying leafy tree, a butterfly, watering droplets.
   A triangle tree or a circle tomato is a fail.
7. **Structure the judge can outline.** One file, one job, named for what
   it does, loaded in order: cropCatalog → soilAndWeather →
   seasonCalendar → gardenGrid → spriteBaker → gardenRenderer →
   almanacOverlay → hudAndInventory → synthAudio → main. Each under 350
   lines. No build step, no network, no library.
8. **Deterministic.** Weather is seeded (seed, day) — never random, never
   clock. Two full runs serialize byte-identically. The claim is proved by
   a probe, not asserted.
9. **Numbers that are true.** The title's numbers (5 crops, 4 stages,
   36 days = 3 seasons × 12) are read from the code, not typed into it.
   Every parameter the README quotes lives in a table the probes check.
10. **Honest about defects.** Anything known-broken is written in
    REVIEW.md with its judging cost before any submit. A hidden defect is
    worse than a visible one.

## Layout (1280×720)

- Top strip (0–64): title | season + Day X/12 | coins; subtitle |
  today / tomorrow weather | season pick | festival bar.
- Garden (64–556): sky, fence, tree, three terraced beds (the hero),
  gardener at right with the copper can, butterfly, bees on pollinated
  plants. Soil colour encodes moisture in principle (dry #c9a06b / mid
  #8a5a33 / wet #5f3c1e) but in the shipped shots every bed is wet, so
  all three read #5f3c1e; the bed tag carries the numbers (💧 moisture % · 🌱 fertility %).
- Bottom strip (556–720): five seed cards (click to select, click again
  to buy when empty) | harvest basket | WATER / NEXT DAY / SELL /
  ALMANAC / SOUND / SAVE.

## What this game is not

- Not a demo: 36 days, three seasons, save per day, festival grade,
  restart. Not a clone: every name, sprite and line of code is original
  and procedural. Not a staged picture: the screenshots are frozen frames
  of real simulated runs (`?shot=N&seed=7`), built from the same verbs a
  player uses.

## Lessons from the dev run (kept, per the winners' recipe)

- **The rotation bug.** The first soil rule gave +6 fertility *per plot*,
  so a bed hit 100% fertility on Day 1 and rotation meant nothing. Fixed
  to a per-bed rule (+8 rotated / −8 monoculture / 0 mixed) — and the
  probe caught it, not a human.
- **The silent plan failures.** The first screenshot plan harvested crops
  that were not ripe yet and replanted seeds the pouch did not hold. The
  game refused silently (correctly); the plan was fixed to use only seeds
  in hand and only ripe plots. The mission driver now asserts the ledger.
- **The strip collisions.** The first capture had the weather text over
  the title and the inventory header over the seed cards. Fixed by
  giving every strip two rows with measured spacing — and by looking at
  the screenshots instead of trusting the layout math.
