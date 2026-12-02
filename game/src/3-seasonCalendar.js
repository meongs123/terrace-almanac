// 3-seasonCalendar.js — the 36-day calendar, the bonus crop of the season,
// and the Harvest Festival goal (the WIN state).
// The calendar is the player's planner: it shows today, tomorrow's weather
// (seeded, so it never lies), and which crop the season rewards.
import { CROPS, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS } from './1-cropCatalog.js';
import { seasonOfDay, weatherForDay } from './2-soilAndWeather.js';

// Festival goal: total harvest value (coins earned from selling) by Day 36.
// Tuned against the mission driver: a neglected run lands ~50, a good
// rotation run ~450-550, a great pollinated run ~700+. See README.
export const FESTIVAL_GOAL = 400;
export const GRADE_BANDS = [
  { grade: 'S', min: 700 },
  { grade: 'A', min: 550 },
  { grade: 'B', min: 450 },
  { grade: 'C', min: 400 },
];

export function gradeFor(totalValue) {
  for (const band of GRADE_BANDS) {
    if (totalValue >= band.min) return band.grade;
  }
  return null; // below the goal: no festival grade, the terrace stays quiet
}

// One season's bonus crop: the crop whose home season this is and which the
// calendar highlights. Spring has two home crops; the earlier-planted one
// (Sunpetal) leads, Starbloom follows as the pollinator.
const BONUS_BY_SEASON = { Spring: 'sunpetal', Summer: 'moonberry', Autumn: 'goldpumpkin' };

export function bonusCropOfSeason(season) {
  return CROPS.find((c) => c.id === BONUS_BY_SEASON[season]) || null;
}

// Full calendar view for one day: everything the top strip renders.
export function calendarView(seed, day) {
  const season = seasonOfDay(day);
  const dayInSeason = ((day - 1) % DAYS_PER_SEASON) + 1;
  const tomorrow = day < TOTAL_DAYS ? weatherForDay(seed, day + 1) : 'Festival';
  const bonus = bonusCropOfSeason(season);
  return {
    day, totalDays: TOTAL_DAYS, season, dayInSeason, daysPerSeason: DAYS_PER_SEASON,
    seasonIndex: SEASONS.indexOf(season), seasons: SEASONS,
    weatherToday: weatherForDay(seed, day),
    weatherTomorrow: tomorrow,
    bonusCropId: bonus ? bonus.id : null,
    bonusCropName: bonus ? bonus.name : null,
    isFestivalDay: day === TOTAL_DAYS,
    daysLeft: TOTAL_DAYS - day,
  };
}

// Festival progress: how close the player is to the goal, 0..1 (can exceed 1).
export function festivalProgress(totalValue) {
  return totalValue / FESTIVAL_GOAL;
}

// Season-end recap: harvest value earned during one season, for the summary.
export function seasonRecap(days, season) {
  const first = season === 'Spring' ? 1 : season === 'Summer' ? 13 : 25;
  const last = first + DAYS_PER_SEASON - 1;
  let value = 0;
  for (let d = first; d <= last; d++) value += days[d] || 0;
  return { season, first, last, value };
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.seasonCalendar = {
  FESTIVAL_GOAL, GRADE_BANDS, gradeFor, bonusCropOfSeason,
  calendarView, festivalProgress, seasonRecap,
};
