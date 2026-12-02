// probe_soil_carryover.mjs — moisture + fertility carry between days,
// rotation restores, monoculture drains, watering caps.
// Run: node tools/probe_soil_carryover.mjs  (exit 0 = all green)
import { newGame, plant, water, endDay, harvest } from '../game/src/4-gardenGrid.js';
import { newBed, soilOvernight, waterBed, soilAfterHarvest, weatherForDay, moistureDelta } from '../game/src/2-soilAndWeather.js';

let fails = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) fails++;
}

// 1. Moisture carries: water Day 1, next morning = 80 + weather delta (seeded).
{
  const s = newGame(7);
  water(s, 0); // 55 -> 80
  const weather = weatherForDay(7, 1);
  endDay(s);
  const expect = Math.max(0, Math.min(100, 80 + moistureDelta(weather)));
  check('moisture carries to next day', s.beds[0].moisture === expect, `weather=${weather} moisture=${s.beds[0].moisture} expect=${expect}`);
}

// 2. Watering caps at 100, never above.
{
  const bed = { ...newBed(), moisture: 90 };
  check('water caps at 100', waterBed(bed) === 100, `90+25 -> ${waterBed(bed)}`);
}

// 3. Rotation restores +8, monoculture drains -8, mixed 0, fallow +4.
{
  const base = { ...newBed(), lastCropId: 'sunpetal', fertility: 60 };
  check('rotation +8', soilOvernight({ ...base }, 'Sunny', ['moonberry', 'embertomato']).fertility === 68);
  check('monoculture -8', soilOvernight({ ...base }, 'Sunny', ['sunpetal', 'sunpetal']).fertility === 52);
  check('mixed 0', soilOvernight({ ...base }, 'Sunny', ['sunpetal', 'moonberry']).fertility === 60);
  check('fallow +4', soilOvernight({ ...base }, 'Sunny', []).fertility === 64);
  check('first planting 0', soilOvernight({ ...newBed(), lastCropId: null }, 'Sunny', ['sunpetal']).fertility === 60);
}

// 4. Rain waters for free: moisture rises overnight on a rainy day.
{
  // find a rainy day in the seed-7 calendar
  let rainy = null;
  for (let d = 1; d <= 36; d++) if (weatherForDay(7, d) === 'Rain') { rainy = d; break; }
  const s = newGame(7);
  while (s.day < rainy) endDay(s);
  const before = s.beds[0].moisture;
  endDay(s);
  check('rain waters beds overnight', s.beds[0].moisture > before, `day ${rainy}: ${before} -> ${s.beds[0].moisture}`);
}

// 5. Harvest drains fertility by the crop's soilEffect; Starbloom restores.
{
  const bed = { ...newBed(), fertility: 60 };
  const tomato = { soilEffect: -8 };
  const star = { soilEffect: 6 };
  check('tomato harvest -8', soilAfterHarvest(bed, tomato).fertility === 52);
  check('starbloom harvest +6', soilAfterHarvest(bed, star).fertility === 66);
}

// 6. Full-game soil memory: same species 3 days running drains the bed.
{
  const s = newGame(7);
  plant(s, 0, 0, 'sunpetal');
  const start = s.beds[0].fertility;
  for (let d = 1; d <= 3; d++) { water(s, 0); endDay(s); }
  check('monoculture drains over days', s.beds[0].fertility < start, `${start} -> ${s.beds[0].fertility} after 3 days sunpetal`);
  // and the same bed rotated recovers
  const s2 = newGame(7);
  plant(s2, 0, 0, 'sunpetal');
  for (let d = 1; d <= 2; d++) { water(s2, 0); endDay(s2); }
  const drained = s2.beds[0].fertility;
  // harvest, replant a different species, wait ONE night: fertility must rise
  s2.beds[0].plots[0].progress = 1;
  harvest(s2, 0, 0);
  plant(s2, 0, 0, 'moonberry');
  water(s2, 0);
  endDay(s2);
  check('rotation recovers drained soil', s2.beds[0].fertility > drained, `${drained} -> ${s2.beds[0].fertility} after one night rotated to moonberry`);
}

console.log(fails === 0 ? 'PROBE_SOIL: ALL GREEN' : `PROBE_SOIL: ${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
