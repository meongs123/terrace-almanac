// probe_growth.mjs — growth stages, rates, determinism.
// Run: node tools/probe_growth.mjs  (exit 0 = all green)
import { newGame, plant, water, endDay } from '../game/src/4-gardenGrid.js';
import { stageOf, CROPS } from '../game/src/1-cropCatalog.js';
import { growthPerDay, weatherForDay } from '../game/src/2-soilAndWeather.js';

let fails = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) fails++;
}

// 1. Sunpetal (3-day crop) planted Day 1, watered daily, is READY by Day 4.
{
  const s = newGame(7);
  plant(s, 0, 0, 'sunpetal');
  water(s, 0);
  const stages = [stageOf(s.beds[0].plots[0].progress)];
  for (let d = 1; d <= 3; d++) { endDay(s); water(s, 0); stages.push(stageOf(s.beds[0].plots[0].progress)); }
  check('sunpetal ready by day 4', s.beds[0].plots[0].progress >= 1, `progress=${s.beds[0].plots[0].progress.toFixed(2)} stages=${stages.join('>')}`);
  check('all 4 stages observed 0>1>2>3', stages.join(',') === '0,1,2,3', `stages=${stages.join(',')}`);
}

// 2. Every crop shows all 4 stages when grown to ready (via growth curve).
{
  for (const crop of CROPS) {
    const seen = new Set([0]);
    let p = 0;
    for (let i = 0; i < 40 && p < 1; i++) { p = Math.min(1, p + growthPerDay(crop, 80, 60, crop.season, 'Sunny')); seen.add(stageOf(p)); }
    check(`${crop.id} reaches all 4 stages`, seen.size === 4, `stages=${[...seen].sort().join(',')}`);
  }
}

// 3. Out-of-season grows slower: pumpkin in Spring < pumpkin in Autumn.
{
  const spring = growthPerDay(CROPS.find((c) => c.id === 'goldpumpkin'), 80, 60, 'Spring', 'Sunny');
  const autumn = growthPerDay(CROPS.find((c) => c.id === 'goldpumpkin'), 80, 60, 'Autumn', 'Sunny');
  check('out-of-season slower', spring < autumn, `spring=${spring.toFixed(3)} autumn=${autumn.toFixed(3)} ratio=${(spring / autumn).toFixed(2)}`);
}

// 4. Dry soil slows growth: moisture 10 vs 80.
{
  const dry = growthPerDay(CROPS[0], 10, 60, 'Spring', 'Sunny');
  const wet = growthPerDay(CROPS[0], 80, 60, 'Spring', 'Sunny');
  check('dry soil slows growth', dry < wet, `dry=${dry.toFixed(3)} wet=${wet.toFixed(3)}`);
}

// 5. Determinism: same seed/day weather twice; same run twice = same progress.
{
  const w1 = weatherForDay(7, 5), w2 = weatherForDay(7, 5);
  check('weather deterministic', w1 === w2, `day5=${w1}`);
  const run = () => {
    const s = newGame(7);
    plant(s, 0, 0, 'sunpetal'); water(s, 0);
    for (let d = 1; d <= 3; d++) { endDay(s); water(s, 0); }
    return s.beds[0].plots[0].progress;
  };
  const a = run(), b = run();
  check('growth run deterministic', a === b, `progress=${a.toFixed(4)} both runs`);
}

// 6. Title numbers come from the code: 5 crops, 4 stages, 36 days.
{
  const { CROP_COUNT, STAGE_COUNT, TOTAL_DAYS } = await import('../game/src/1-cropCatalog.js');
  check('title numbers verified from code', CROP_COUNT === 5 && STAGE_COUNT === 4 && TOTAL_DAYS === 36, `crops=${CROP_COUNT} stages=${STAGE_COUNT} days=${TOTAL_DAYS}`);
}

console.log(fails === 0 ? 'PROBE_GROWTH: ALL GREEN' : `PROBE_GROWTH: ${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
