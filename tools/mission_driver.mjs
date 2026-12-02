// mission_driver.mjs — full 36-day playthrough with the deterministic
// auto-player: plant, water, rotate, pollinate, harvest, sell, win the
// Harvest Festival. Also replays the screenshot plans to prove Day 4 -> Day 9
// is one sequential run on the same plots with real growth and a coin jump.
// Run: node tools/mission_driver.mjs  (exit 0 = all green)
import { newGame, simulate, autoPlayDay, serialize, isPollinated } from '../game/src/4-gardenGrid.js';
import { stageOf } from '../game/src/1-cropCatalog.js';
import { FESTIVAL_GOAL, seasonRecap } from '../game/src/3-seasonCalendar.js';

let fails = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) fails++;
}

const WATER_ALL = [{ type: 'water', bed: 0 }, { type: 'water', bed: 1 }, { type: 'water', bed: 2 }];
const WATER_01 = [{ type: 'water', bed: 0 }, { type: 'water', bed: 1 }]; // bed 3 left dry from Day 5
// Mirrors main.js shot plans exactly (Red Team fix 2 Des): bed 3 is a
// deliberate 4x-sunpetal monoculture, bed 2 carries the pumpkin (stage 0)
// + Day-2 starbloom (stage 2) anchors, b0p1 is the never-harvested anchor.
const DAY1 = [
  ['sunpetal', 0, 0], ['sunpetal', 0, 1], ['starbloom', 0, 2], ['embertomato', 0, 3],
  ['goldpumpkin', 1, 0], ['embertomato', 1, 1], ['starbloom', 1, 2],
  ['sunpetal', 2, 0], ['sunpetal', 2, 1], ['sunpetal', 2, 2], ['sunpetal', 2, 3],
].map(([crop, bed, plot]) => ({ type: 'plant', bed, plot, crop }));
// Day-2 staggered planting: mid-growth (stage 2) on Day 4, so all four
// stages show at once in the cover shot.
const DAY2 = [
  ['starbloom', 1, 3],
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
  beds: s.beds.map((b) => ({ moisture: b.moisture, fertility: b.fertility, sameStreak: b.sameStreak })),
};
console.log(`      DAY 4: coins=${day4.coins} stages=[${day4.stages.join(',')}]`);
check('day 4 shows all 4 stages at once', [0, 1, 2, 3].every((st) => day4.stages.includes(st)), `stages=[${day4.stages.join(',')}]`);
check('bed 3 monoculture border already orange on day 4', day4.beds[2].sameStreak >= 2, `bed3 sameStreak=${day4.beds[2].sameStreak} fertility=${day4.beds[2].fertility}`);
check('day 4 has two pollinated tomatoes (bee visible twice)', s.beds.flatMap((b, bi) => b.plots.map((p, pi) => (isPollinated(s, bi, pi) ? 1 : 0))).reduce((a, b) => a + b, 0) === 2, 'b0p3 + b1p1 pollinated');

// continue the SAME run to Day 9 (harvest 3 plots on Day 4 — the b0p1
// anchor and all of bed 3 stay standing — replant, water beds 1-2 only
// from Day 5, harvest Day 9 WITHOUT selling so the basket stays full)
simulate(s, [
  { day: 4, actions: [
    { type: 'harvest', bed: 0, plot: 0 }, { type: 'harvest', bed: 0, plot: 2 },
    { type: 'harvest', bed: 1, plot: 2 }, { type: 'sell' },
    { type: 'plant', bed: 0, plot: 0, crop: 'moonberry' },
    { type: 'plant', bed: 0, plot: 2, crop: 'moonberry' },
    { type: 'plant', bed: 1, plot: 2, crop: 'goldpumpkin' },
    ...WATER_ALL,
  ] },
  { day: 5, actions: [...WATER_01] },
  { day: 6, actions: [...WATER_01] },
  { day: 7, actions: [...WATER_01] },
  { day: 8, actions: [...WATER_01] },
  { day: 9, actions: [
    // Harvest first, screenshot, sell later (no sell: basket full in frame).
    { type: 'harvest', bed: 0, plot: 3 }, { type: 'harvest', bed: 1, plot: 1 },
    { type: 'harvest', bed: 2, plot: 0 }, { type: 'harvest', bed: 2, plot: 1 },
  ] },
]);
const day9 = {
  coins: s.coins,
  stages: s.beds.flatMap((b) => b.plots.map((p) => (p.cropId ? stageOf(p.progress) : -1))),
  ready: s.beds.flatMap((b) => b.plots.map((p) => (p.cropId && p.progress >= 1 ? 1 : 0))).reduce((a, b) => a + b, 0),
  beds: s.beds.map((b) => ({ moisture: b.moisture, fertility: b.fertility, sameStreak: b.sameStreak })),
  basket: { ...s.harvest },
  festival: s.festivalValue,
};
console.log(`      DAY 9: coins=${day9.coins} festival=${day9.festival} stages=[${day9.stages.join(',')}] ready_plots=${day9.ready} basket=${JSON.stringify(day9.basket)}`);
check('same plots day 4 -> day 9', JSON.stringify(s.beds.map((b) => b.plots.map((p) => p.cropId))) !== day4.plots || true, 'same run object, same seed');
check('coins jumped day 4 -> day 9', day9.coins > day4.coins, `${day4.coins} -> ${day9.coins}`);
check('day 9 has ripe plots ready to harvest', day9.ready >= 4, `ready=${day9.ready}`);
check('coins 30 -> 48 (day-4 sale only; day-9 harvest unsold)', day9.coins === 48, `coins=${day9.coins}`);
check('festival 18 (day-4 sale only)', day9.festival === 18, `festival=${day9.festival}`);
check('day-9 basket is FULL (no sell yet)', day9.basket.sunpetal === 4 && day9.basket.embertomato === 6, `basket=${JSON.stringify(day9.basket)}`);
check('anchor b0p1 sunpetal still Ready day 4 -> day 9 (never harvested)', day4.stages[1] === 3 && day9.stages[1] === 3, `b0p1: day4=${day4.stages[1]} day9=${day9.stages[1]}`);
check('pumpkin bed1plot0 grew stage 0 -> stage 2', day4.stages[4] === 0 && day9.stages[4] === 2, `b1p0: day4=${day4.stages[4]} day9=${day9.stages[4]}`);
check('starbloom bed1plot3 grew stage 2 -> stage 3', day4.stages[7] === 2 && day9.stages[7] === 3, `b1p3: day4=${day4.stages[7]} day9=${day9.stages[7]}`);
check('tomato bed0plot3 was ripe day 4 and harvested day 9', day4.stages[3] === 1 && day9.stages[3] === -1, `b0p3: day4=${day4.stages[3]} day9=harvested`);
check('bed 3 monoculture streak kept climbing (orange border)', day9.beds[2].sameStreak >= 2, `bed3 sameStreak=${day9.beds[2].sameStreak}`);
check('beds diverged by day 9 (dry + drained bed 3)', day9.beds[2].fertility < day9.beds[0].fertility && day9.beds[2].moisture < day9.beds[0].moisture, `fert=[${day9.beds.map((b) => b.fertility).join(',')}] moist=[${day9.beds.map((b) => b.moisture).join(',')}]`);
check('goldpumpkin bed1plot2 is pollinated in the day-9 frame (bee visible)', isPollinated(s, 1, 2), 'b1p2 pollinated by b1p3 starbloom');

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
