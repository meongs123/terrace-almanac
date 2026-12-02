// main.js — boots TERRACE ALMANAC: bakes sprites, loads the save (or a fresh
// seeded game), wires mouse + keyboard, runs the frame loop.
// Shot mode (?shot=1..4&seed=N) builds a REAL gameplay state by replaying
// the same verbs a player uses (simulate/autoPlayDay) — never staged art —
// freezes animation time, renders once, and raises window.__shotReady for
// the capture script. Shot 1 and shot 3 are the SAME run, Day 4 then Day 9,
// on the same plots: growth you can see happening between screenshots.
const TA = window.TA;
const G = TA.gardenGrid;
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = TA.gardenRenderer.W;
canvas.height = TA.gardenRenderer.H;

function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * s)}px`;
  canvas.style.height = `${Math.floor(720 * s)}px`;
}
window.addEventListener('resize', fit);
fit();

// ---- Shot plans: real verbs, same seed, same plots ----
const WATER_ALL = [{ type: 'water', bed: 0 }, { type: 'water', bed: 1 }, { type: 'water', bed: 2 }];
const DAY1_PLANT = [
  { type: 'plant', bed: 0, plot: 0, crop: 'sunpetal' },
  { type: 'plant', bed: 0, plot: 1, crop: 'sunpetal' },
  { type: 'plant', bed: 0, plot: 2, crop: 'starbloom' },
  { type: 'plant', bed: 0, plot: 3, crop: 'embertomato' },
  { type: 'plant', bed: 1, plot: 0, crop: 'moonberry' },
  { type: 'plant', bed: 1, plot: 1, crop: 'embertomato' },
  { type: 'plant', bed: 1, plot: 2, crop: 'sunpetal' },
  { type: 'plant', bed: 2, plot: 0, crop: 'goldpumpkin' },
  { type: 'plant', bed: 2, plot: 1, crop: 'moonberry' },
  { type: 'plant', bed: 2, plot: 2, crop: 'sunpetal' },
];
// Day-2 staggered planting: these are mid-growth (stage 2) on Day 4, so all
// four stages show at once in the cover shot.
const DAY2_PLANT = [
  { type: 'plant', bed: 1, plot: 3, crop: 'starbloom' },
  { type: 'plant', bed: 2, plot: 3, crop: 'embertomato' },
];
const PLAN_DAY4 = [
  { day: 1, actions: [...DAY1_PLANT, ...WATER_ALL] },
  { day: 2, actions: [...DAY2_PLANT, ...WATER_ALL] },
  { day: 3, actions: [...WATER_ALL] },
  { day: 4, actions: [] },
];
const PLAN_DAY9 = [
  ...PLAN_DAY4,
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
];

function buildShotState(n) {
  if (n === '1' || n === '2') {
    const s = G.newGame(seed);
    G.simulate(s, PLAN_DAY4);
    return s;
  }
  if (n === '3') {
    const s = G.newGame(seed);
    G.simulate(s, PLAN_DAY9);
    return s;
  }
  // shot 4: the auto-player's full 36-day run, festival judged
  const s = G.newGame(seed);
  while (s.day < 36 && !s.won && !s.lost) G.autoPlayDay(s);
  if (s.day >= 36 && !s.won && !s.lost) G.finishFestival(s);
  return s;
}

const sprites = TA.spriteBaker.bakeAll();
let state;
if (shot) state = buildShotState(shot);
else state = G.loadGame() || G.newGame(seed);

const audio = TA.synthAudio.createAudio();
const hud = TA.hudAndInventory.createHud(state, audio);
const ui = hud.ui;

if (shot === '2') ui.almanacOpen = true;
if (shot) ui.waterAnim = 0.7; // gardener mid-water in every shot: can + stream visible

// ---- Input: mouse + keyboard ----
function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * 1280,
    y: ((e.clientY - r.top) / r.height) * 720,
  };
}
canvas.addEventListener('click', (e) => {
  audio.unlock();
  const p = toLogical(e);
  hud.handleClick(p.x, p.y, performance.now() / 1000);
});
canvas.addEventListener('mousemove', (e) => {
  const p = toLogical(e);
  hud.handleMove(p.x, p.y);
});
window.addEventListener('keydown', (e) => {
  if (e.key === ' ' ) { e.preventDefault(); hud.handleKey('n', performance.now() / 1000); return; }
  hud.handleKey(e.key, performance.now() / 1000);
});

// ---- Frame loop ----
const statusEl = document.getElementById('status');
let last = performance.now();
function frame(now) {
  const t = now / 1000;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  hud.update(dt);
  const s = hud.getState();
  TA.gardenRenderer.render(ctx, s, sprites, ui, t);
  if (ui.almanacOpen) TA.almanacOverlay.drawAlmanac(ctx, s, sprites);
  if (s.won || s.lost) TA.almanacOverlay.drawFestival(ctx, s, sprites);
  const cal = TA.seasonCalendar.calendarView(s.seed, s.day);
  statusEl.textContent = `Terrace Almanac, ${cal.season} day ${cal.dayInSeason} of 12, ${s.coins} coins, festival ${s.festivalValue} of 400.`;
  requestAnimationFrame(frame);
}

if (shot) {
  // Shot mode: one frozen frame at t = 1.6s (bees mid-flight, water mid-air),
  // then signal the capture script. No loop, no drift: deterministic.
  const t = 1.6;
  TA.gardenRenderer.render(ctx, state, sprites, ui, t);
  if (ui.almanacOpen) TA.almanacOverlay.drawAlmanac(ctx, state, sprites);
  if (state.won || state.lost) TA.almanacOverlay.drawFestival(ctx, state, sprites);
  window.__shotReady = true;
  window.__TA = { state, ui, sprites };
} else {
  window.__TA = { get state() { return hud.getState(); }, ui, sprites };
  requestAnimationFrame(frame);
}
