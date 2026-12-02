// 1-cropCatalog.js — the five seasonal crops: identity, growth schedule, prices.
// Every number here is the source of truth for the title, the README tables and the
// almanac overlay. Nothing in this file touches the DOM: probes import it in Node.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Bloom', 'Ready'];
export const STAGE_COUNT = 4; // 4 growth stages, verified from this array's length.

// A crop is one row of the almanac. daysToGrow is the base schedule at full
// moisture / full fertility / in-season; the real rate is computed in
// 2-soilAndWeather.js. yield is units per harvest; price is coins per unit.
// season is the crop's home season (bonus). fruit=true crops can be pollinated.
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', season: 'Spring', fruit: false,
    daysToGrow: 3, yield: 2, price: 4, seedCost: 2,
    blurb: 'Fast spring gold. Petals open wide; sells quick, earns small.',
    leaf: '#4d8f3a', leafDark: '#35682a', leafLight: '#7cb85e',
    bloom: '#f7c948', bloomDark: '#d99e1f', bloomLight: '#ffe08a',
    fruitColor: '#f7c948', soilEffect: -4, // light feeder: drains 4 fertility per harvest
  },
  {
    id: 'starbloom', name: 'Starbloom', season: 'Spring', fruit: false,
    daysToGrow: 3, yield: 1, price: 5, seedCost: 3,
    blurb: 'Pollinator flower. Blooms glow and bees carry pollen to neighbours.',
    leaf: '#3f7d5a', leafDark: '#2c5a40', leafLight: '#6fae86',
    bloom: '#f6f0ff', bloomDark: '#c9a7e8', bloomLight: '#ffffff',
    fruitColor: '#e8d5ff', soilEffect: +6, // nitrogen-fixer: RESTORES 6 fertility
    pollinator: true, // the hook: neighbours with fruit get x2 POLLINATED
  },
  {
    id: 'embertomato', name: 'Ember Tomato', season: 'Summer', fruit: true,
    daysToGrow: 4, yield: 3, price: 7, seedCost: 4,
    blurb: 'Summer fruit. Loves heat; ripens red and heavy on the vine.',
    leaf: '#3e7d32', leafDark: '#2a5722', leafLight: '#66a854',
    bloom: '#ffd94d', bloomDark: '#e0a91c', bloomLight: '#ffec99',
    fruitColor: '#d63a1f', soilEffect: -8, // heavy feeder
  },
  {
    id: 'moonberry', name: 'Moonberry', season: 'Summer', fruit: true,
    daysToGrow: 5, yield: 3, price: 8, seedCost: 5,
    blurb: 'Summer vine fruit. Slow, but the dearest berry on the terrace.',
    leaf: '#2f6b4f', leafDark: '#1f4a36', leafLight: '#5d9c7a',
    bloom: '#e8e2ff', bloomDark: '#b3a1e6', bloomLight: '#ffffff',
    fruitColor: '#6a3fb5', soilEffect: -8, // heavy feeder
  },
  {
    id: 'goldpumpkin', name: 'Golden Pumpkin', season: 'Autumn', fruit: true,
    daysToGrow: 7, yield: 2, price: 20, seedCost: 10,
    blurb: 'Autumn prize. One big golden gourd — slow, dear, worth the wait.',
    leaf: '#4a7a2e', leafDark: '#33541f', leafLight: '#7aa854',
    bloom: '#ff9d2e', bloomDark: '#d9730d', bloomLight: '#ffc46b',
    fruitColor: '#e07b12', soilEffect: -12, // hungriest crop on the terrace
  },
];

export const CROP_COUNT = CROPS.length; // 5 species, verified from this array.

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Stage 0..3 from growth progress 0..1 (progress >= 1 means ready to harvest).
export function stageOf(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.66) return 2;
  if (progress >= 0.33) return 1;
  return 0;
}

// Festival value of one harvest: yield x price, doubled when pollinated.
export function harvestValue(crop, pollinated) {
  return crop.yield * crop.price * (pollinated ? 2 : 1);
}

// The 36-day season: 3 seasons x 12 days. Exported so the title's "36-Day"
// and the calendar module agree on one source of truth.
export const DAYS_PER_SEASON = 12;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 36

// Register for the browser build (modules load in order, main.js boots last).
const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.cropCatalog = { CROPS, CROP_COUNT, STAGE_NAMES, STAGE_COUNT, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS, cropById, stageOf, harvestValue };
