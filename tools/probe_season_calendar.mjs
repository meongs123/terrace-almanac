// probe_season_calendar.mjs — 3 seasons x 12 days = 36, bonus crop,
// tomorrow's weather, festival goal + grades.
// Run: node tools/probe_season_calendar.mjs  (exit 0 = all green)
import { calendarView, gradeFor, festivalProgress, FESTIVAL_GOAL, GRADE_BANDS, bonusCropOfSeason, seasonRecap } from '../game/src/3-seasonCalendar.js';
import { seasonOfDay, weatherForDay } from '../game/src/2-soilAndWeather.js';
import { TOTAL_DAYS, DAYS_PER_SEASON, SEASONS } from '../game/src/1-cropCatalog.js';

let fails = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) fails++;
}

check('36 days total', TOTAL_DAYS === 36, `TOTAL_DAYS=${TOTAL_DAYS}`);
check('3 seasons x 12 days', SEASONS.length === 3 && DAYS_PER_SEASON === 12, `${SEASONS.join('/')}`);
check('day 1 is Spring', seasonOfDay(1) === 'Spring');
check('day 12 is Spring', seasonOfDay(12) === 'Spring');
check('day 13 is Summer', seasonOfDay(13) === 'Summer');
check('day 24 is Summer', seasonOfDay(24) === 'Summer');
check('day 25 is Autumn', seasonOfDay(25) === 'Autumn');
check('day 36 is Autumn', seasonOfDay(36) === 'Autumn');

// calendarView on Day 4 (the cover shot's day)
{
  const v = calendarView(7, 4);
  check('day 4: Spring, day 4/12', v.season === 'Spring' && v.dayInSeason === 4, `${v.season} ${v.dayInSeason}/12`);
  check('day 4: bonus is Sunpetal', v.bonusCropName === 'Sunpetal', `bonus=${v.bonusCropName}`);
  check('tomorrow weather matches seeded forecast', v.weatherTomorrow === weatherForDay(7, 5), `tomorrow=${v.weatherTomorrow}`);
  check('day 4: 32 days left', v.daysLeft === 32, `daysLeft=${v.daysLeft}`);
  check('day 36 is festival day', calendarView(7, 36).isFestivalDay === true);
}

check('bonus Spring = sunpetal', bonusCropOfSeason('Spring').id === 'sunpetal');
check('bonus Summer = moonberry', bonusCropOfSeason('Summer').id === 'moonberry');
check('bonus Autumn = goldpumpkin', bonusCropOfSeason('Autumn').id === 'goldpumpkin');

check('festival goal is 400', FESTIVAL_GOAL === 400, `goal=${FESTIVAL_GOAL}`);
check('grade C at 400', gradeFor(400) === 'C');
check('grade B at 450', gradeFor(450) === 'B');
check('grade A at 550', gradeFor(550) === 'A');
check('grade S at 700', gradeFor(700) === 'S');
check('no grade below goal', gradeFor(399) === null, `gradeFor(399)=${gradeFor(399)}`);
check('progress 0.5 at half goal', festivalProgress(200) === 0.5);

// season recap sums daily values
{
  const daily = { 1: 10, 2: 20, 13: 30, 25: 40 };
  check('spring recap sums days 1-12', seasonRecap(daily, 'Spring').value === 30, `spring=${seasonRecap(daily, 'Spring').value}`);
  check('summer recap sums days 13-24', seasonRecap(daily, 'Summer').value === 30, `summer=${seasonRecap(daily, 'Summer').value}`);
  check('autumn recap sums days 25-36', seasonRecap(daily, 'Autumn').value === 40, `autumn=${seasonRecap(daily, 'Autumn').value}`);
}

// weather is seeded, never random: full 36-day forecast is stable
{
  const f1 = Array.from({ length: 36 }, (_, i) => weatherForDay(7, i + 1)).join(',');
  const f2 = Array.from({ length: 36 }, (_, i) => weatherForDay(7, i + 1)).join(',');
  check('36-day forecast stable across runs', f1 === f2);
  const counts = {};
  for (const w of f1.split(',')) counts[w] = (counts[w] || 0) + 1;
  console.log(`      forecast seed 7: ${JSON.stringify(counts)}`);
}

console.log(fails === 0 ? 'PROBE_CALENDAR: ALL GREEN' : `PROBE_CALENDAR: ${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
