// 4-gardenGrid.js — the garden itself: 3 terraced beds x 4 plots, the game
// state, and every verb the player can do: plant, water, harvest, sell,
// end the day. Pure logic, no DOM, no canvas: probes drive it in Node and
// the renderer only reads the state it returns.
import { CROPS, cropById, harvestValue, stageOf, TOTAL_DAYS } from './1-cropCatalog.js';
import {
  growthPerDay, newBed, soilAfterHarvest, soilOvernight, waterBed,
  weatherForDay, seasonOfDay,
} from './2-soilAndWeather.js';
import { FESTIVAL_GOAL, gradeFor } from './3-seasonCalendar.js';

export const BEDS = 3;
export const PLOTS_PER_BED = 4;
export const START_COINS = 30;
export const SAVE_KEY = 'terrace-almanac-save-v1';

export function newPlot() {
  return { cropId: null, progress: 0, wateredToday: false };
}

export function newBedState() {
  return { ...newBed(), plots: [newPlot(), newPlot(), newPlot(), newPlot()] };
}

// A fresh game. seed drives weather (and nothing else) — the same seed is
// the same 36 days for everyone.
export function newGame(seed = 7) {
  const state = {
    seed, day: 1, coins: START_COINS,
    beds: [newBedState(), newBedState(), newBedState()],
    seeds: {}, harvest: {}, // seed counts / harvested units per crop id
    selectedSeed: 'sunpetal',
    festivalValue: 0, // total harvest value sold, the festival score
    dailyValue: {}, // day -> value sold that day (for recaps + screenshots)
    harvestedTotal: 0,
    wateredBedsToday: 0,
    rotations: 0, // how many times a rotated-in species was planted
    pollinatedHarvests: 0,
    won: false, lost: false, grade: null,
    log: [],
  };
  for (const c of CROPS) { state.seeds[c.id] = c.id === 'sunpetal' ? 6 : 3; state.harvest[c.id] = 0; }
  return state;
}

// ---- Pollinator Synergy (the hook) ----
// A plot is pollinated when a neighbour in the same bed (left or right) holds
// a Starbloom at stage >= 2 (in bloom) and this plot holds a fruit crop.
// Pollination doubles the harvest value and draws the glowing bee.
export function isPollinated(state, bedIdx, plotIdx) {
  const plot = state.beds[bedIdx].plots[plotIdx];
  if (!plot.cropId) return false;
  const crop = cropById(plot.cropId);
  if (!crop || !crop.fruit) return false;
  const bed = state.beds[bedIdx];
  for (const n of [plotIdx - 1, plotIdx + 1]) {
    if (n < 0 || n >= PLOTS_PER_BED) continue;
    const nb = bed.plots[n];
    if (nb.cropId === 'starbloom' && stageOf(nb.progress) >= 2) return true;
  }
  return false;
}

// ---- Verbs ----
export function plant(state, bedIdx, plotIdx, cropId) {
  const crop = cropById(cropId);
  const plot = state.beds[bedIdx].plots[plotIdx];
  if (!crop || plot.cropId) return { ok: false, why: 'plot busy' };
  if (state.seeds[cropId] <= 0) return { ok: false, why: 'no seeds' };
  const bed = state.beds[bedIdx];
  if (bed.lastCropId !== null && cropId !== bed.lastCropId) state.rotations++;
  state.seeds[cropId]--;
  plot.cropId = cropId;
  plot.progress = 0;
  plot.wateredToday = false;
  state.log.push(`Day ${state.day}: planted ${crop.name} in bed ${bedIdx + 1}`);
  return { ok: true };
}

export function buySeed(state, cropId, n = 1) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, why: 'unknown crop' };
  const cost = crop.seedCost * n;
  if (state.coins < cost) return { ok: false, why: 'not enough coins' };
  state.coins -= cost;
  state.seeds[cropId] += n;
  return { ok: true };
}

export function water(state, bedIdx) {
  const bed = state.beds[bedIdx];
  const before = bed.moisture;
  bed.moisture = waterBed(bed);
  for (const p of bed.plots) p.wateredToday = true;
  state.wateredBedsToday++;
  return { ok: true, before, after: bed.moisture };
}

export function harvest(state, bedIdx, plotIdx) {
  const plot = state.beds[bedIdx].plots[plotIdx];
  if (!plot.cropId) return { ok: false, why: 'empty plot' };
  if (plot.progress < 1) return { ok: false, why: 'not ready' };
  const crop = cropById(plot.cropId);
  const pollinated = isPollinated(state, bedIdx, plotIdx);
  const value = harvestValue(crop, pollinated);
  // Pollination doubles the PICK: twice the units land in the basket, so the
  // x2 shows up in coins and in the festival score when the basket is sold.
  const units = pollinated ? crop.yield * 2 : crop.yield;
  state.harvest[crop.id] += units;
  state.harvestedTotal += units;
  if (pollinated) state.pollinatedHarvests++;
  const bed = state.beds[bedIdx];
  state.beds[bedIdx] = { ...soilAfterHarvest(bed, crop), plots: bed.plots };
  plot.cropId = null;
  plot.progress = 0;
  plot.wateredToday = false;
  state.log.push(`Day ${state.day}: harvested ${crop.name}${pollinated ? ' x2 POLLINATED' : ''} (+${value})`);
  return { ok: true, cropId: crop.id, units, value, pollinated };
}

// Sell everything in the harvest basket. Coins and festival score rise.
export function sellHarvest(state) {
  let value = 0;
  for (const c of CROPS) {
    value += state.harvest[c.id] * c.price;
    state.harvest[c.id] = 0;
  }
  // The basket sells at list price; pollination already doubled the units
  // picked, so the festival score counts exactly what the player banked.
  state.coins += value;
  state.festivalValue += value;
  state.dailyValue[state.day] = (state.dailyValue[state.day] || 0) + value;
  return { ok: true, value };
}

// ---- The day loop ----
// Advance one day: weather waters/dries the soil, crops grow from the soil
// state, rotation updates fertility, and the festival is judged on Day 36.
export function endDay(state) {
  if (state.day >= TOTAL_DAYS) return finishFestival(state);
  const today = state.day;
  const weather = weatherForDay(state.seed, today);
  const season = seasonOfDay(today);
  const nextDay = today + 1;
  for (let b = 0; b < BEDS; b++) {
    const bed = state.beds[b];
    const plantedIds = bed.plots.filter((p) => p.cropId).map((p) => p.cropId);
    // Crops grow from TODAY's soil, then the soil steps overnight.
    for (const plot of bed.plots) {
      if (!plot.cropId) continue;
      const crop = cropById(plot.cropId);
      plot.progress = Math.min(1, plot.progress + growthPerDay(crop, bed.moisture, bed.fertility, season, weather));
      plot.wateredToday = false;
    }
    const stepped = soilOvernight(bed, weather, plantedIds);
    state.beds[b] = { ...stepped, plots: bed.plots };
  }
  state.day = nextDay;
  state.wateredBedsToday = 0;
  state.log.push(`Day ${nextDay}: ${seasonOfDay(nextDay)}, tomorrow ${weatherForDay(state.seed, nextDay + 1)}`);
  if (nextDay === TOTAL_DAYS) return finishFestival(state);
  return { ok: true, day: nextDay, weather: weatherForDay(state.seed, nextDay) };
}

export function finishFestival(state) {
  state.won = state.festivalValue >= FESTIVAL_GOAL;
  state.lost = !state.won;
  state.grade = gradeFor(state.festivalValue);
  return { ok: true, festival: true, won: state.won, grade: state.grade, value: state.festivalValue };
}

// ---- Save / load (one save per day, seeded) ----
export function serialize(state) {
  const { log, ...rest } = state;
  return JSON.stringify({ ...rest, log: log.slice(-40) });
}

export function deserialize(json) {
  const s = JSON.parse(json);
  if (!s || typeof s.day !== 'number' || !Array.isArray(s.beds)) throw new Error('bad save');
  return s;
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, serialize(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? deserialize(raw) : null;
  } catch {
    return null;
  }
}

// Deterministic auto-player: the same greedy gardener the mission driver
// and the festival screenshot use. Harvest ripe, sell, water dry beds,
// plant empty plots (Starbloom beside fruit, otherwise the best in-season
// fruit, rotating away from yesterday's species), then end the day.
export function autoPlayDay(state) {
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const plot = state.beds[b].plots[p];
      if (plot.cropId && plot.progress >= 1) harvest(state, b, p);
    }
  }
  sellHarvest(state);
  for (let b = 0; b < BEDS; b++) if (state.beds[b].moisture < 65) water(state, b);
  const season = seasonOfDay(state.day);
  for (let b = 0; b < BEDS; b++) {
    const bed = state.beds[b];
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      if (bed.plots[p].cropId) continue;
      const neighbour = (n) => n >= 0 && n < PLOTS_PER_BED ? bed.plots[n] : null;
      const fruitNeighbour = [p - 1, p + 1].some((n) => {
        const nb = neighbour(n);
        return nb && nb.cropId && cropById(nb.cropId).fruit;
      });
      const starbloomNear = [p - 1, p + 1].some((n) => {
        const nb = neighbour(n);
        return nb && nb.cropId === 'starbloom' && stageOf(nb.progress) >= 2;
      });
      let choice;
      if (fruitNeighbour && !starbloomNear) choice = 'starbloom';
      else {
        const inSeason = CROPS.filter((c) => c.season === season && c.fruit)
          .sort((a, z) => (z.yield * z.price / z.daysToGrow) - (a.yield * a.price / a.daysToGrow));
        choice = (inSeason.find((c) => c.id !== bed.lastCropId) || inSeason[0] || {}).id
          || (bed.lastCropId === 'sunpetal' ? 'starbloom' : 'sunpetal');
      }
      if (state.seeds[choice] <= 0 && !buySeed(state, choice, 1).ok) continue;
      plant(state, b, p, choice);
    }
  }
  return endDay(state);
}

// Deterministic fast-forward: replay the same verbs the player would use,
// so a screenshot state is real gameplay state, not a staged picture.
// plan: array of {day, actions:[{type:'plant'|'water'|'harvest'|'sell'|'buy', ...}]}
export function simulate(state, plan) {
  for (const step of plan) {
    while (state.day < step.day && state.day < TOTAL_DAYS) endDay(state);
    for (const a of step.actions || []) {
      if (a.type === 'plant') plant(state, a.bed, a.plot, a.crop);
      else if (a.type === 'water') water(state, a.bed);
      else if (a.type === 'harvest') harvest(state, a.bed, a.plot);
      else if (a.type === 'sell') sellHarvest(state);
      else if (a.type === 'buy') buySeed(state, a.crop, a.n || 1);
    }
  }
  return state;
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.gardenGrid = {
  BEDS, PLOTS_PER_BED, START_COINS, SAVE_KEY,
  newPlot, newBedState, newGame, isPollinated, plant, buySeed, water,
  harvest, sellHarvest, endDay, finishFestival, autoPlayDay, serialize, deserialize,
  saveGame, loadGame, simulate,
};
