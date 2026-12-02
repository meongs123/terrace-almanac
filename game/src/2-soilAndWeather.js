// 2-soilAndWeather.js — seeded weather + soil carry-over.
// Determinism contract: weather for a day is a pure function of (seed, day).
// No Math.random, no Date, no clock anywhere in this file. The same seed
// always grows the same garden, which is what makes the 2-run byte-identical
// dossier claim and the Day 4 -> Day 9 screenshot pair reproducible.
// mulberry32: small fast seeded PRNG. Seed is a 32-bit integer.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WEATHERS = ['Sunny', 'Cloudy', 'Rain', 'Windy'];

// Weather table per season: weights sum to 1. Rain waters the beds for free;
// sun dries them out; wind dries a little and scatters petals.
const WEATHER_TABLE = {
  Spring: [['Sunny', 0.35], ['Cloudy', 0.25], ['Rain', 0.30], ['Windy', 0.10]],
  Summer: [['Sunny', 0.55], ['Cloudy', 0.20], ['Rain', 0.15], ['Windy', 0.10]],
  Autumn: [['Sunny', 0.30], ['Cloudy', 0.35], ['Rain', 0.20], ['Windy', 0.15]],
};

export function seasonOfDay(day) {
  // day is 1-based, 1..36 -> Spring 1..12, Summer 13..24, Autumn 25..36.
  if (day <= 12) return 'Spring';
  if (day <= 24) return 'Summer';
  return 'Autumn';
}

export function weatherForDay(seed, day) {
  const rng = mulberry32((seed * 7919 + day * 104729) >>> 0);
  const roll = rng();
  const table = WEATHER_TABLE[seasonOfDay(day)];
  let acc = 0;
  for (const [name, w] of table) {
    acc += w;
    if (roll < acc) return name;
  }
  return 'Sunny';
}

// Moisture change overnight for one weather, before the gardener waters.
export function moistureDelta(weather) {
  if (weather === 'Rain') return +25;
  if (weather === 'Sunny') return -18;
  if (weather === 'Windy') return -14;
  return -10; // Cloudy
}

// Growth multiplier from soil state. Dry or starved soil visibly slows growth.
export function growthFactors(moisture, fertility) {
  const m = moisture >= 40 ? 1 : moisture >= 20 ? 0.6 : 0.25;
  const f = fertility >= 50 ? 1 : fertility >= 25 ? 0.75 : 0.5;
  return { moisture: m, fertility: f };
}

export function seasonFactor(cropSeason, currentSeason) {
  return cropSeason === currentSeason ? 1 : 0.6;
}

export function weatherFactor(weather) {
  if (weather === 'Rain') return 1.2;
  if (weather === 'Cloudy') return 0.9;
  if (weather === 'Windy') return 0.8;
  return 1; // Sunny
}

// One day of growth for a plot, in progress units (1.0 = ready to harvest).
export function growthPerDay(crop, moisture, fertility, season, weather) {
  const gf = growthFactors(moisture, fertility);
  const rate = gf.moisture * gf.fertility * seasonFactor(crop.season, season) * weatherFactor(weather);
  return rate / crop.daysToGrow;
}

// ---- Soil carry-over (the hook) ----
// A bed remembers what grew in it last (lastCropId) and how many days in a
// row the same species occupied it (sameStreak). Rotation restores fertility;
// monoculture drains it. Moisture and fertility CARRY between days: what you
// do today is still there tomorrow morning.
export function newBed() {
  return { moisture: 55, fertility: 60, lastCropId: null, sameStreak: 0 };
}

// Overnight soil step for one bed, given today's weather and the crop ids
// currently planted in it (empty beds recover slowly on their own).
export function soilOvernight(bed, weather, plantedIds) {
  const next = { ...bed };
  next.moisture = clamp(Math.round(bed.moisture + moistureDelta(weather)), 0, 100);
  if (plantedIds.length === 0) {
    next.fertility = clamp(bed.fertility + 4, 0, 100); // fallow bed recovers
    next.sameStreak = 0;
    return next;
  }
  // Rotation check, judged per BED (not per plot): the bed as a whole either
  // rotated to new species (+8), stayed monoculture (-8), or mixed (0).
  // First planting has no history to compare: 0.
  let delta = 0;
  if (bed.lastCropId === null) delta = 0;
  else if (plantedIds.every((id) => id === bed.lastCropId)) delta = -8; // monoculture drains
  else if (plantedIds.every((id) => id !== bed.lastCropId)) delta = 8; // full rotation restores
  else delta = 0; // mixed bed: holds steady
  next.fertility = clamp(bed.fertility + delta, 0, 100);
  next.lastCropId = plantedIds[plantedIds.length - 1];
  next.sameStreak = plantedIds.every((id) => id === bed.lastCropId) ? bed.sameStreak + 1 : 0;
  return next;
}

// Watering one bed: +25 moisture, never above 100. Returns the new moisture.
export function waterBed(bed) {
  return clamp(bed.moisture + 25, 0, 100);
}

// Harvest changes the soil too: a crop takes its nutrients with it.
export function soilAfterHarvest(bed, crop) {
  const next = { ...bed };
  next.fertility = clamp(bed.fertility + crop.soilEffect, 0, 100);
  return next;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.soilAndWeather = {
  mulberry32, WEATHERS, seasonOfDay, weatherForDay, moistureDelta,
  growthFactors, seasonFactor, weatherFactor, growthPerDay,
  newBed, soilOvernight, waterBed, soilAfterHarvest, clamp,
};
