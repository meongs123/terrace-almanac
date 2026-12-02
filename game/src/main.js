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
// Red Team fix (2 Des): bed 3 (index 2) is a deliberate monoculture —
// 4x Sunpetal from Day 1, never replanted with anything else, never
// watered after Day 4 — so its fertility drains 60 -> 0 and its orange
// sameStreak border (sameStreak 2 on Day 4, 7 on Day 9) is visible in
// both shots. Bed 2 (index 1) carries the stage-0 anchor (pumpkin) and
// the stage-2 anchor (Day-2 Starbloom -> Ready by Day 9). Bed 1 (index 0)
// holds the growth anchor: the Day-1 Sunpetal at b0p1 is NEVER harvested
// on Day 4 — it stands Ready in both shots, picked only after the
// Day-9 screenshot in the story (here it simply stays: no withering).
const WATER_ALL = [{ type: 'water', bed: 0 }, { type: 'water', bed: 1 }, { type: 'water', bed: 2 }];
const WATER_01 = [{ type: 'water', bed: 0 }, { type: 'water', bed: 1 }]; // bed 3 left dry from Day 5
// v2.2: b0p0 is a Moonberry (Summer, planted Day 1 out of season, 0.6x) so
// ALL FIVE species show on Day 4: moonberry leafy (stage 1) beside the
// sunpetal/starbloom/tomato/pumpkin. Bed 3 stays a 4x-sunpetal monoculture.
const DAY1_PLANT = [
  { type: 'plant', bed: 0, plot: 0, crop: 'moonberry' },
  { type: 'plant', bed: 0, plot: 1, crop: 'sunpetal' },
  { type: 'plant', bed: 0, plot: 2, crop: 'starbloom' },
  { type: 'plant', bed: 0, plot: 3, crop: 'embertomato' },
  { type: 'plant', bed: 1, plot: 0, crop: 'goldpumpkin' },
  { type: 'plant', bed: 1, plot: 1, crop: 'embertomato' },
  { type: 'plant', bed: 1, plot: 2, crop: 'starbloom' },
  { type: 'plant', bed: 2, plot: 0, crop: 'sunpetal' },
  { type: 'plant', bed: 2, plot: 1, crop: 'sunpetal' },
  { type: 'plant', bed: 2, plot: 2, crop: 'sunpetal' },
  { type: 'plant', bed: 2, plot: 3, crop: 'sunpetal' },
];
// Day-2 staggered planting: mid-growth (stage 2) on Day 4, so all four
// stages show at once in the cover shot.
const DAY2_PLANT = [
  { type: 'plant', bed: 1, plot: 3, crop: 'starbloom' },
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
    // Harvest 2 ripe starblooms only — b0p0 moonberry is still leafy (0.41)
    // and stays growing; b0p1 (the anchor) and all of bed 3 stay standing
    // Ready. Sell the two blooms, then replant with seeds the pouch holds.
    { type: 'harvest', bed: 0, plot: 2 },
    { type: 'harvest', bed: 1, plot: 2 }, { type: 'sell' },
    { type: 'plant', bed: 0, plot: 2, crop: 'moonberry' },
    { type: 'plant', bed: 1, plot: 2, crop: 'goldpumpkin' },
    ...WATER_ALL,
  ] },
  { day: 5, actions: [...WATER_01] },
  { day: 6, actions: [...WATER_01] },
  { day: 7, actions: [...WATER_01] },
  { day: 8, actions: [...WATER_01] },
  { day: 9, actions: [
    // Harvest 4 ripe plots, then SELL: the Day-9 frame shows the coin jump
    // (40 -> 98, festival 10 -> 68) the user asked for, basket sold empty.
    // The basket was full just before the sell (Sunpetal x4 + Tomato x6,
    // 58 value) — asserted pre-sell by mission_driver.
    { type: 'harvest', bed: 0, plot: 3 }, { type: 'harvest', bed: 1, plot: 1 },
    { type: 'harvest', bed: 2, plot: 0 }, { type: 'harvest', bed: 2, plot: 1 },
    { type: 'sell' },
    // C5 replant (Red Team): 2 harvested plots replanted with seeds in hand
    // (sunpetal x1, tomato x1) so shot 03 has 2 empty plots, not 4.
    // Planting costs no coins and sells nothing: coins/festival stay 98/68.
    { type: 'plant', bed: 0, plot: 3, crop: 'embertomato' },
    { type: 'plant', bed: 2, plot: 0, crop: 'sunpetal' },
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
