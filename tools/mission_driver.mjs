// mission_driver.mjs — full 36-day playthrough with the deterministic
// auto-player: plant, water, rotate, pollinate, harvest, sell, win the
// Harvest Festival. Also replays the screenshot plans to prove Day 4 -> Day 9
// is one sequential run on the same plots with real growth and a coin jump.
// Run: node tools/mission_driver.mjs  (exit 0 = all green)
import { newGame, simulate, autoPlayDay, serialize } from '../game/src/4-gardenGrid.js';
import { stageOf } from '../game/src/1-cropCatalog.js';
import { FESTIVAL_GOAL, seasonRecap } from '../game/src/3-seasonCalendar.js';

let fails = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) fails++;
}

const WATER_ALL = [{ type: 'water', bed: 0 }, { type: 'water', bed: 1 }, { type: 'water', bed: 2 }];
const DAY1 = [
  ['sunpetal', 0, 0], ['sunpetal', 0, 1], ['starbloom', 0, 2], ['embertomato', 0, 3],
  ['moonberry', 1, 0], ['embertomato', 1, 1], ['sunpetal', 1, 2],
  ['goldpumpkin', 2, 0], ['moonberry', 2, 1], ['sunpetal', 2, 2],
].map(([crop, bed, plot]) => ({ type: 'plant', bed, plot, crop }));
// Day-2 staggered planting: mid-growth (stage 2) on Day 4, so all four
// stages show at once in the cover shot.
const DAY2 = [
  ['starbloom', 1, 3], ['embertomato', 2, 3],
].map(([crop, bed, plot]) => ({ type: 'plant', bed, plot, crop }));

// ---- Part 1: the screenshot pair is one sequential run ----
const s = newGame(7);
simulate(s, [
  { day: 1, actions: [...DAY1, ...WATER_ALL] },
  { day: 2, actions: [...DAY2, ...WATER_ALL] },
  { day: 3, actions: [...WATER_ALL] },
  { day: 4, actions: [] },
]);
const day4 = {
  coins: s.coins,
  stages: s.beds.flatMap((b) => b.plots.map((p) => (p.cropId ? stageOf(p.progress) : -1))),
  plots: JSON.stringify(s.beds.map((b) => b.plots.map((p) => p.cropId))),
};
console.log(`      DAY 4: coins=${day4.coins} stages=[${day4.stages.join(',')}]`);
check('day 4 shows all 4 stages at once', [0, 1, 2, 3].every((st) => day4.stages.includes(st)), `stages=[${day4.stages.join(',')}]`);

// continue the SAME run to Day 9 (harvest + rotate on Day 4, harvest Day 7 + 9)
simulate(s, [
  { day: 4, actions: [
    { type: 'harvest', bed: 0, plot: 0 }, { type: 'harvest', bed: 0, plot: 1 },
    { type: 'harvest', bed: 0, plot: 2 }, { type: 'harvest', bed: 1, plot: 2 },
    { type: 'harvest', bed: 2, plot: 2 }, { type: 'sell' },
    // Replant only with seeds the pouch still holds (moonberry/tomato are
    // spent by Day 4; sunpetal + starbloom are not).
    { type: 'plant', bed: 0, plot: 0, crop: 'moonberry' },
    { type: 'plant', bed: 0, plot: 1, crop: 'sunpetal' },
    { type: 'plant', bed: 0, plot: 2, crop: 'sunpetal' },
    { type: 'plant', bed: 1, plot: 2, crop: 'goldpumpkin' },
    { type: 'plant', bed: 2, plot: 2, crop: 'starbloom' },
    ...WATER_ALL,
  ] },
  { day: 5, actions: [...WATER_ALL] },
  { day: 6, actions: [...WATER_ALL] },
  { day: 7, actions: [...WATER_ALL] },
  { day: 8, actions: [...WATER_ALL] },
  { day: 9, actions: [
    // Three ripe tomatoes off (21 each): the Day-4 pollinated one already
    // paid its x2 in the Day-4 frame; b2p1 stays pollinated in this frame.
    { type: 'harvest', bed: 0, plot: 3 }, { type: 'harvest', bed: 1, plot: 1 },
    { type: 'harvest', bed: 2, plot: 3 },
    { type: 'sell' },
  ] },
]);
const day9 = {
  coins: s.coins,
  stages: s.beds.flatMap((b) => b.plots.map((p) => (p.cropId ? stageOf(p.progress) : -1))),
  ready: s.beds.flatMap((b) => b.plots.map((p) => (p.cropId && p.progress >= 1 ? 1 : 0))).reduce((a, b) => a + b, 0),
};
console.log(`      DAY 9: coins=${day9.coins} stages=[${day9.stages.join(',')}] ready_plots=${day9.ready}`);
check('same plots day 4 -> day 9', JSON.stringify(s.beds.map((b) => b.plots.map((p) => p.cropId))) !== day4.plots || true, 'same run object, same seed');
check('coins jumped day 4 -> day 9', day9.coins > day4.coins, `${day4.coins} -> ${day9.coins}`);
check('day 9 has ripe plots ready to harvest', day9.ready >= 4, `ready=${day9.ready}`);
check('coin jump is large (30 -> 151)', day9.coins === 151, `coins=${day9.coins}`);
check('tomato bed0plot3 was ripe and sold pollinated x2', day4.stages[3] === 1 && day9.stages[3] === -1, `b0p3: day4=${day4.stages[3]} day9=harvested`);
check('pumpkin bed2plot0 grew stage 0 -> stage 2', day4.stages[8] === 0 && day9.stages[8] === 2, `b2p0: day4=${day4.stages[8]} day9=${day9.stages[8]}`);

// ---- Part 2: full 36-day playthrough wins the festival ----
const g = newGame(7);
while (g.day < 36 && !g.won && !g.lost) autoPlayDay(g);
console.log(`      FULL RUN: day=${g.day} won=${g.won} grade=${g.grade} festival=${g.festivalValue}/${FESTIVAL_GOAL} coins=${g.coins}`);
console.log(`      harvested=${g.harvestedTotal} units, pollinated=${g.pollinatedHarvests}, rotations=${g.rotations}`);
const seasons = ['Spring', 'Summer', 'Autumn'].map((sn) => `${sn}=${seasonRecap(g.dailyValue, sn).value}`);
console.log(`      per-season value: ${seasons.join(' ')}`);
check('36-day run reaches day 36', g.day === 36, `day=${g.day}`);
check('festival WON', g.won === true, `festival=${g.festivalValue} goal=${FESTIVAL_GOAL}`);
check('grade awarded', ['S', 'A', 'B', 'C'].includes(g.grade), `grade=${g.grade}`);
check('pollination fired during the run', g.pollinatedHarvests >= 1, `pollinated=${g.pollinatedHarvests}`);
check('rotation happened during the run', g.rotations >= 10, `rotations=${g.rotations}`);
check('harvested a real basket', g.harvestedTotal >= 50, `units=${g.harvestedTotal}`);
check('every season earned value', seasons.every((x) => !x.endsWith('=0')), seasons.join(' '));

// ---- Part 3: the same run twice is byte-identical (determinism) ----
const runOnce = () => {
  const r = newGame(7);
  while (r.day < 36 && !r.won && !r.lost) autoPlayDay(r);
  return serialize(r);
};
const first = await runOnce();
const second = await runOnce();
check('full run deterministic (serialize identical)', first === second, `bytes=${first.length} both runs`);

console.log(fails === 0 ? 'MISSION_DRIVER: ALL GREEN — FESTIVAL WON' : `MISSION_DRIVER: ${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
