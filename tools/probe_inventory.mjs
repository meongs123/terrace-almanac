// probe_inventory.mjs — seeds, planting, harvesting, selling, pollination
// doubling, save/load round-trip.
// Run: node tools/probe_inventory.mjs  (exit 0 = all green)
import { newGame, plant, buySeed, water, endDay, harvest, sellHarvest, isPollinated, serialize, deserialize } from '../game/src/4-gardenGrid.js';
import { stageOf } from '../game/src/1-cropCatalog.js';

let fails = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) fails++;
}

// planting consumes a seed; busy plot and empty pouch refuse
{
  const s = newGame(7);
  const before = s.seeds.sunpetal;
  const r1 = plant(s, 0, 0, 'sunpetal');
  check('plant ok', r1.ok === true);
  check('seed consumed', s.seeds.sunpetal === before - 1, `${before} -> ${s.seeds.sunpetal}`);
  check('busy plot refuses', plant(s, 0, 0, 'sunpetal').ok === false);
  s.seeds.starbloom = 0;
  check('empty pouch refuses', plant(s, 0, 1, 'starbloom').ok === false);
}

// buying seeds costs coins; broke players cannot buy
{
  const s = newGame(7);
  s.coins = 3;
  const r = buySeed(s, 'goldpumpkin', 1); // costs 10
  check('broke buy refuses', r.ok === false && s.coins === 3);
  const r2 = buySeed(s, 'sunpetal', 1); // costs 2
  check('buy deducts coins', r2.ok === true && s.coins === 1 && s.seeds.sunpetal === 7, `coins=${s.coins} seeds=${s.seeds.sunpetal}`);
}

// harvest: unripe refuses, ripe pays, basket fills, sell banks coins + festival
{
  const s = newGame(7);
  plant(s, 0, 0, 'sunpetal');
  check('unripe harvest refuses', harvest(s, 0, 0).ok === false);
  water(s, 0);
  for (let d = 1; d <= 3; d++) { endDay(s); water(s, 0); }
  check('sunpetal ripe day 4', s.beds[0].plots[0].progress >= 1);
  const h = harvest(s, 0, 0);
  check('harvest ok, 2 units', h.ok === true && h.units === 2, `units=${h.units} value=${h.value}`);
  check('basket holds 2', s.harvest.sunpetal === 2);
  const coinsBefore = s.coins;
  const sold = sellHarvest(s);
  check('sell banks 8 coins (2 x 4c)', sold.value === 8 && s.coins === coinsBefore + 8, `sold=${sold.value} coins=${s.coins}`);
  check('festival score rises', s.festivalValue === 8, `festival=${s.festivalValue}`);
  check('basket empties after sell', s.harvest.sunpetal === 0);
}

// pollination doubles the pick: starbloom beside a fruit crop.
// Tomato is out-of-season in Spring (0.6x), so grow until ripe, not a fixed
// number of days.
{
  const s = newGame(7);
  plant(s, 0, 0, 'embertomato');
  plant(s, 0, 1, 'starbloom');
  let guard = 0;
  while (s.beds[0].plots[0].progress < 1 && guard++ < 14) { water(s, 0); endDay(s); }
  check('tomato ripened', s.beds[0].plots[0].progress >= 1, `after ${guard} days`);
  check('starbloom in bloom', stageOf(s.beds[0].plots[1].progress) >= 2);
  check('tomato pollinated', isPollinated(s, 0, 0) === true);
  const h = harvest(s, 0, 0);
  check('pollinated harvest is x2 units', h.pollinated === true && h.units === 6, `units=${h.units} (base 3) value=${h.value}`);
  // control: same tomato without a starbloom neighbour is not pollinated
  const s2 = newGame(7);
  plant(s2, 0, 0, 'embertomato');
  let guard2 = 0;
  while (s2.beds[0].plots[0].progress < 1 && guard2++ < 14) { water(s2, 0); endDay(s2); }
  check('no neighbour, no pollination', isPollinated(s2, 0, 0) === false);
  check('unpollinated harvest is base units', harvest(s2, 0, 0).units === 3);
}

// save / load round-trip is exact
{
  const s = newGame(7);
  plant(s, 0, 0, 'sunpetal');
  water(s, 0);
  endDay(s);
  const json = serialize(s);
  const back = deserialize(json);
  check('save/load round-trips', JSON.stringify(back) === JSON.stringify(JSON.parse(json)), `day=${back.day} coins=${back.coins}`);
  check('loaded state keeps the plant', back.beds[0].plots[0].cropId === 'sunpetal');
}

// starting pouch: 6 sunpetal + 3 of each other = 18 seeds, 30 coins
{
  const s = newGame(7);
  const total = Object.values(s.seeds).reduce((a, b) => a + b, 0);
  check('starting pouch 18 seeds / 30 coins', total === 18 && s.coins === 30, `seeds=${total} coins=${s.coins}`);
}

console.log(fails === 0 ? 'PROBE_INVENTORY: ALL GREEN' : `PROBE_INVENTORY: ${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
