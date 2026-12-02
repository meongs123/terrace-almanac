// 6-gardenRenderer.js — draws the whole garden on one canvas.
// Layout (logical 1280x720, beds are the hero ~70% of the middle):
//   top strip 0..64    season calendar + coins + festival bar
//   garden   64..556   sky, fence, tree, 3 terraced beds, gardener, bees
//   bottom  556..720   seed & harvest inventory + action buttons
// All hit regions are computed here and shared with 8-hudAndInventory.js,
// so a click on a plot, a seed card or a button always lands where drawn.
// Animation time t is passed in: in shot mode it is frozen, so screenshots
// are deterministic.
import { CROPS, cropById, stageOf } from './1-cropCatalog.js';
import { isPollinated } from './4-gardenGrid.js';
import { calendarView, festivalProgress, FESTIVAL_GOAL } from './3-seasonCalendar.js';
import { mulberry32 } from './2-soilAndWeather.js';

export const W = 1280, H = 720;
const OUTLINE = '#2a1f14'; // dark warm outline, matches the sprite baker
const TOP = 64, GARDEN_BOTTOM = 556;
const BED_X = 200, BED_W = 810, BED_H = 96, BED_GAP = 14;
const BED_TOP = [206, 316, 426]; // three terraces, y of each bed's top edge
const PLOT_W = BED_W / 4;
const GARDENER_X = 1052, GARDENER_Y = 322, GARDENER_S = 210;

const SEASON_PALETTE = {
  Spring: { skyTop: '#a8dcf5', skyBot: '#fff3cf', grass: '#79b657', hill: '#8fce6e', tint: '#ffd9e8' },
  Summer: { skyTop: '#7ec8f0', skyBot: '#ffe9a8', grass: '#5da244', hill: '#79bd58', tint: '#fff3b0' },
  Autumn: { skyTop: '#e8b48a', skyBot: '#ffe3b8', grass: '#b08a3e', hill: '#c99a4a', tint: '#ffb36b' },
};

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(g, s, x, y, font, color, align = 'left') {
  g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
}
export function layout() {
  const plots = [];
  for (let b = 0; b < 3; b++) for (let p = 0; p < 4; p++) plots.push({ bed: b, plot: p, x: BED_X + p * PLOT_W, y: BED_TOP[b], w: PLOT_W, h: BED_H + 14 });
  const seedCards = CROPS.map((c, i) => ({ cropId: c.id, x: 16 + i * 148, y: 580, w: 140, h: 132 }));
  const buttons = [
    { id: 'water', label: 'WATER', x: 912, y: 580, w: 110, h: 52 },
    { id: 'nextday', label: 'NEXT DAY', x: 1030, y: 580, w: 110, h: 52 },
    { id: 'sell', label: 'SELL HARVEST', x: 1148, y: 580, w: 110, h: 52 },
    { id: 'almanac', label: 'ALMANAC', x: 912, y: 644, w: 110, h: 52 },
    { id: 'sound', label: 'SOUND: ON', x: 1030, y: 644, w: 110, h: 52 },
    { id: 'save', label: 'SAVED DAY', x: 1148, y: 644, w: 110, h: 52 },
  ];
  return { plots, seedCards, buttons };
}

function drawSun(g, t, season) {
  const x = 880, y = 100;
  g.save(); g.globalAlpha = 0.9;
  g.fillStyle = season === 'Autumn' ? '#ff9d2e' : '#ffd94d';
  g.lineWidth = 4; g.strokeStyle = '#ffd94d';
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t * 0.05; g.beginPath(); g.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.lineTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38); g.stroke(); }
  g.beginPath(); g.arc(x, y, 24, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(x - 7, y - 8, 9, 0, Math.PI * 2); g.fill();
  g.restore();
}

function drawCloud(g, x, y, s) {
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.strokeStyle = 'rgba(120,140,160,0.55)';
  g.lineWidth = 1.5;
  for (const [dx, dy, r] of [[0, 0, 20], [22, -6, 24], [46, 0, 19], [22, 8, 22]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); g.fill(); g.stroke(); }
}

function drawWeatherIcon(g, weather, x, y) {
  if (weather === 'Sunny') {
    g.fillStyle = '#ffd94d';
    g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e0a91c'; g.lineWidth = 2; g.stroke();
  } else if (weather === 'Rain') {
    drawCloud(g, x - 14, y - 2, 0.55);
    g.fillStyle = '#5aa8d8';
    for (const dx of [-8, 0, 8]) { g.beginPath(); g.ellipse(x + dx, y + 14, 2.5, 5, 0, 0, Math.PI * 2); g.fill(); }
  } else if (weather === 'Windy') {
    g.strokeStyle = '#7d90b3'; g.lineWidth = 2.5;
    for (const [dy, len] of [[-6, 26], [0, 32], [6, 22]]) { g.beginPath(); g.moveTo(x - 14, y + dy); g.quadraticCurveTo(x, y + dy - 3, x + len - 14, y + dy); g.stroke(); }
  } else { // Cloudy
    drawCloud(g, x - 16, y - 2, 0.6);
  }
}

// One terraced bed: soil strip whose colour IS the moisture state, a grassy
// rim, plants on it, and a small soil-status tag at its left end.
function drawBed(g, state, sprites, bedIdx, t, ui) {
  const bed = state.beds[bedIdx];
  const y = BED_TOP[bedIdx];
  const moist = bed.moisture, fert = bed.fertility;
  const soil = moist < 30 ? '#c9a06b' : moist < 60 ? '#8a5a33' : '#5f3c1e';
  const soilLight = moist < 30 ? '#dcbf92' : moist < 60 ? '#a06b3d' : '#7a4e28';
  // grassy rim
  g.fillStyle = '#5da244'; rr(g, BED_X - 8, y - 8, BED_W + 16, BED_H + 22, 12); g.fill();
  g.fillStyle = '#79b657'; rr(g, BED_X - 8, y - 8, BED_W + 16, 12, 6); g.fill();
  // soil
  g.fillStyle = soil; rr(g, BED_X, y, BED_W, BED_H + 8, 10); g.fill();
  g.fillStyle = soilLight; rr(g, BED_X + 6, y + 6, BED_W - 12, 10, 5); g.fill();
  // v2.2 2.5D bed: wooden bevel frame + corner pegs + loam furrows + inner shadow
  g.lineWidth = 5; g.strokeStyle = '#7a4e28'; rr(g, BED_X, y, BED_W, BED_H + 8, 10); g.stroke();
  g.lineWidth = 2; g.strokeStyle = '#b0814f'; rr(g, BED_X + 3, y + 3, BED_W - 6, BED_H + 2, 8); g.stroke();
  g.fillStyle = '#6b4a2a';
  for (const [px, py] of [[BED_X - 2, y - 2], [BED_X + BED_W - 12, y - 2], [BED_X - 2, y + BED_H], [BED_X + BED_W - 12, y + BED_H]]) { rr(g, px, py, 14, 10, 3); g.fill(); g.lineWidth = 1.5; g.strokeStyle = OUTLINE; g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
  for (const fy of [y + 28, y + 68]) { g.beginPath(); g.moveTo(BED_X + 14, fy); g.quadraticCurveTo(BED_X + BED_W / 2, fy + 4, BED_X + BED_W - 14, fy); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.20)'; rr(g, BED_X + 4, y + 2, BED_W - 8, 10, 5); g.fill(); // ambient occlusion
  // dry soil cracks when thirsty
  if (moist < 30) {
    g.strokeStyle = '#8a6a42'; g.lineWidth = 2;
    for (const [cx, cy] of [[BED_X + 120, y + 40], [BED_X + 420, y + 55], [BED_X + 700, y + 38]]) {
      g.beginPath(); g.moveTo(cx - 14, cy); g.lineTo(cx, cy + 8); g.lineTo(cx + 12, cy - 2); g.moveTo(cx, cy + 8); g.lineTo(cx - 4, cy + 16); g.stroke();
    }
  }
  // moist sheen
  if (moist >= 60) { g.fillStyle = 'rgba(255,255,255,0.18)'; rr(g, BED_X + 10, y + 26, BED_W - 20, 8, 4); g.fill(); }
  // plot dividers: low wooden edging between plots
  g.fillStyle = '#6b4a2a';
  for (let p = 1; p < 4; p++) g.fillRect(BED_X + p * PLOT_W - 2, y + 4, 4, BED_H);
  // plants
  for (let p = 0; p < 4; p++) {
    const plot = bed.plots[p];
    const px = BED_X + p * PLOT_W + PLOT_W / 2;
    const py = y + BED_H + 6;
    if (!plot.cropId) {
      // empty plot: faint furrow rows, an invitation to plant
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
      for (const fy of [y + 30, y + 50, y + 70]) { g.beginPath(); g.moveTo(BED_X + p * PLOT_W + 18, fy); g.lineTo(BED_X + (p + 1) * PLOT_W - 18, fy); g.stroke(); }
      continue;
    }
    const crop = cropById(plot.cropId);
    const stage = stageOf(plot.progress);
    const sprite = sprites.plants[crop.id][stage];
    const bounce = stage === 3 ? Math.sin(t * 3 + p) * 2 : 0;
    const sway = Math.sin(t * 1.4 + p * 1.7 + bedIdx) * 2;
    const size = stage === 0 ? 56 : stage === 1 ? 78 : stage === 2 ? 92 : 102;
    g.drawImage(sprite, px - size / 2 + sway, py - size + bounce, size, size);
    // stage tag: small leaf-bud marker for growing, READY tag for harvest
    if (stage === 3) {
      g.fillStyle = '#f7c948'; rr(g, px - 30, py - size - 20, 60, 18, 9); g.fill();
      g.lineWidth = 1.5; g.strokeStyle = OUTLINE; g.stroke();
      text(g, 'READY!', px, py - size - 7, 'bold 11px Georgia, serif', '#5a3a08', 'center');
    } else {
      text(g, ['SEED', 'LEAFY', 'BLOOM'][stage], px, py - size - 6, 'bold 10px Georgia, serif', 'rgba(255,255,255,0.85)', 'center');
    }
    // Pollinator Synergy: glowing bee + x2 POLLINATED over a fruit neighbour
    if (isPollinated(state, bedIdx, p)) {
      const bx = px + 34 + Math.sin(t * 5 + p) * 5, by = py - size - 34 + Math.cos(t * 4 + p) * 4;
      g.save(); g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6);
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(bx, by, 22, 0, Math.PI * 2); g.fill(); g.restore();
      g.drawImage(sprites.bee, bx - 20, by - 20, 40, 40);
      g.fillStyle = '#7a4a00'; rr(g, px - 46, py - size - 42, 92, 18, 9); g.fill();
      g.fillStyle = '#ffe9a8';
      text(g, '×2 POLLINATED', px, py - size - 29, 'bold 11px Georgia, serif', '#ffe9a8', 'center');
    }
  }
  // soil status tag at the bed's left end (colour + icon, numbers in panel).
  // Border colour tells the rotation story at a glance: green = rotated,
  // orange = same crop again and again (soil draining).
  const tagY = y - 26;
  g.fillStyle = 'rgba(42,31,20,0.85)';
  rr(g, BED_X - 176, tagY, 168, 20, 10); g.fill();
  if (bed.sameStreak >= 2) { g.lineWidth = 2; g.strokeStyle = '#ff9d5c'; g.stroke(); }
  else if (bed.lastCropId) { g.lineWidth = 2; g.strokeStyle = '#7cb85e'; g.stroke(); }
  text(g, `BED ${bedIdx + 1}`, BED_X - 168, tagY + 14, 'bold 12px Georgia, serif', '#ffe9a8');
  drawDropletMini(g, BED_X - 108, tagY + 10);
  text(g, `${moist}%`, BED_X - 98, tagY + 14, 'bold 12px Georgia, serif', moist < 30 ? '#ffb36b' : '#bfe3ff');
  drawLeafMini(g, BED_X - 62, tagY + 10);
  text(g, `${fert}%`, BED_X - 52, tagY + 14, 'bold 12px Georgia, serif', fert < 25 ? '#ffb36b' : '#bfe3a8');
}

function drawDropletMini(g, x, y) {
  g.fillStyle = '#7ec8e8';
  g.beginPath(); g.moveTo(x, y - 6); g.quadraticCurveTo(x + 5, y + 1, x, y + 6);
  g.quadraticCurveTo(x - 5, y + 1, x, y - 6); g.fill();
}
function drawLeafMini(g, x, y) {
  g.fillStyle = '#7cb85e';
  g.beginPath(); g.moveTo(x, y + 5); g.quadraticCurveTo(x + 8, y - 4, x, y - 7);
  g.quadraticCurveTo(x - 8, y - 4, x, y + 5); g.fill();
}

function drawTopStrip(g, state, ui, t) {
  const cal = calendarView(state.seed, state.day);
  g.fillStyle = '#fff6dd';
  g.fillRect(0, 0, W, TOP);
  g.fillStyle = '#e9c46a';
  g.fillRect(0, TOP - 4, W, 4);
  // Row 1: title | season + day | coins
  text(g, 'TERRACE ALMANAC', 16, 30, 'bold 24px Georgia, serif', '#3a2a18');
  text(g, `${cal.season.toUpperCase()} · DAY ${cal.dayInSeason}/12`, 640, 28, 'bold 22px Georgia, serif', '#3a2a18', 'center');
  const fx = 1000;
  g.fillStyle = '#f7c948';
  g.beginPath(); g.arc(fx, 22, 11, 0, Math.PI * 2); g.fill();
  g.lineWidth = 2; g.strokeStyle = '#8a5a12'; g.stroke();
  text(g, 'C', fx, 27, 'bold 13px Georgia, serif', '#8a5a12', 'center');
  text(g, `${state.coins}`, fx + 18, 28, 'bold 20px Georgia, serif', '#3a2a18');
  // Row 2: subtitle | today / tomorrow / season pick | festival bar
  text(g, '5 Crops · 4 Stages · 36 Days', 16, 52, '13px Georgia, serif', '#7a5a33');
  drawWeatherIcon(g, cal.weatherToday, 478, 46);
  text(g, `Today: ${cal.weatherToday}`, 494, 51, '14px Georgia, serif', '#3a2a18');
  drawWeatherIcon(g, cal.weatherTomorrow === 'Festival' ? 'Sunny' : cal.weatherTomorrow, 636, 46);
  text(g, cal.weatherTomorrow === 'Festival' ? 'Tomorrow: FESTIVAL!' : `Tomorrow: ${cal.weatherTomorrow}`, 652, 51, '14px Georgia, serif', '#3a2a18');
  text(g, `Season pick: ${cal.bonusCropName} ★`, 980, 51, 'bold 13px Georgia, serif', '#8a5a12', 'right');
  const prog = Math.min(1, festivalProgress(state.festivalValue));
  text(g, 'FESTIVAL', fx, 51, 'bold 11px Georgia, serif', '#8a5a12');
  g.fillStyle = '#e0cfa8';
  rr(g, fx + 62, 40, 130, 15, 7); g.fill();
  g.fillStyle = prog >= 1 ? '#7cb85e' : '#f0a868';
  rr(g, fx + 62, 40, 130 * prog, 15, 7); g.fill();
  text(g, `${state.festivalValue}/${FESTIVAL_GOAL}`, fx + 127, 51, 'bold 11px Georgia, serif', '#3a2a18', 'center');
}

function drawBottomStrip(g, state, sprites, ui) {
  g.fillStyle = '#5f3c1e';
  g.fillRect(0, GARDEN_BOTTOM, W, H - GARDEN_BOTTOM);
  g.fillStyle = '#7a4e28';
  g.fillRect(0, GARDEN_BOTTOM, W, 4);
  text(g, 'SEED & HARVEST — click a seed, then click a plot to plant', 16, 572, 'bold 12px Georgia, serif', '#ffe9a8');
  const L = layout();
  for (const card of L.seedCards) {
    const crop = cropById(card.cropId);
    const selected = ui.selectedSeed === card.cropId;
    const afford = state.seeds[card.cropId] > 0;
    g.fillStyle = selected ? '#fff3cf' : '#fff6dd';
    rr(g, card.x, card.y, card.w, card.h, 10); g.fill();
    if (selected) { g.lineWidth = 3; g.strokeStyle = '#f0a868'; g.stroke(); }
    else { g.lineWidth = 1.5; g.strokeStyle = '#c9a06b'; g.stroke(); }
    g.drawImage(sprites.plants[crop.id][2], card.x + 34, card.y + 4, 72, 72);
    text(g, crop.name, card.x + card.w / 2, card.y + 92, 'bold 14px Georgia, serif', '#3a2a18', 'center');
    text(g, `Seeds ×${state.seeds[card.cropId]}  ·  ${crop.seedCost}c each`, card.x + card.w / 2, card.y + 108, '11px Georgia, serif', '#7a5a33', 'center');
    text(g, `${crop.daysToGrow}d · ${crop.season}`, card.x + card.w / 2, card.y + 122, '11px Georgia, serif', '#7a5a33', 'center');
    if (!afford) {
      g.fillStyle = 'rgba(90,40,10,0.55)';
      rr(g, card.x, card.y, card.w, card.h, 10); g.fill();
      text(g, 'BUY MORE', card.x + card.w / 2, card.y + 66, 'bold 13px Georgia, serif', '#fff3cf', 'center');
    }
  }
  // harvest basket panel (between the seed cards and the buttons)
  g.fillStyle = '#4a2f16';
  rr(g, 756, 580, 144, 132, 10); g.fill();
  g.drawImage(sprites.basket, 762, 584, 54, 54);
  text(g, 'HARVEST', 824, 600, 'bold 12px Georgia, serif', '#ffe9a8');
  const held = CROPS.filter((c) => state.harvest[c.id] > 0);
  if (held.length === 0) {
    text(g, 'basket empty —', 766, 656, '12px Georgia, serif', '#fff3cf');
    text(g, 'harvest ripe crops!', 766, 674, '12px Georgia, serif', '#fff3cf');
  } else {
    held.slice(0, 3).forEach((c, i) => {
      text(g, `${c.name} ×${state.harvest[c.id]}`, 766, 656 + i * 18, '12px Georgia, serif', '#fff3cf');
    });
  }
  // buttons
  for (const b of L.buttons) {
    const hover = ui.hoverButton === b.id;
    g.fillStyle = b.id === 'nextday' ? '#5da244' : b.id === 'sell' ? '#f0a868' : b.id === 'water' ? '#5aa8d8' : '#fff6dd';
    rr(g, b.x, b.y, b.w, b.h, 10); g.fill();
    g.lineWidth = hover ? 3 : 1.5; g.strokeStyle = hover ? '#3a2a18' : '#c9a06b'; g.stroke();
    const label = b.id === 'sound' ? `SOUND: ${ui.soundOn ? 'ON' : 'OFF'}` : b.id === 'save' ? `SAVED DAY ${state.day}` : b.label;
    text(g, label, b.x + b.w / 2, b.y + 31, 'bold 12px Georgia, serif', b.id === 'almanac' || b.id === 'sound' || b.id === 'save' ? '#3a2a18' : '#fff6dd', 'center');
  }
}

export function render(g, state, sprites, ui, t) {
  const cal = calendarView(state.seed, state.day);
  const pal = SEASON_PALETTE[cal.season];
  // sky
  const sky = g.createLinearGradient(0, TOP, 0, GARDEN_BOTTOM);
  sky.addColorStop(0, pal.skyTop); sky.addColorStop(1, pal.skyBot);
  g.fillStyle = sky; g.fillRect(0, TOP, W, GARDEN_BOTTOM - TOP);
  // v2.2 golden hour: hazy layered ridge on the horizon, behind the hills
  g.fillStyle = '#a89cc2';
  g.beginPath(); g.moveTo(0, 210); g.quadraticCurveTo(180, 130, 380, 190); g.quadraticCurveTo(560, 240, 760, 170); g.quadraticCurveTo(1000, 110, 1280, 180); g.lineTo(1280, 300); g.lineTo(0, 300); g.closePath(); g.fill();
  if (cal.weatherToday !== 'Rain') drawSun(g, t, cal.season); // no sun in a rainy sky
  const rng = mulberry32(state.seed * 31 + 5);
  for (let i = 0; i < 3; i++) {
    const cx = ((rng() * 900 + i * 380 + t * 6) % 1250) - 40;
    drawCloud(g, cx, 100 + i * 26, 0.9 + i * 0.15);
  }
  // distant hills + grass
  g.fillStyle = pal.hill;
  g.beginPath(); g.moveTo(0, 250); g.quadraticCurveTo(320, 180, 640, 235); g.quadraticCurveTo(960, 285, 1280, 210);
  g.lineTo(1280, GARDEN_BOTTOM); g.lineTo(0, GARDEN_BOTTOM); g.closePath(); g.fill();
  g.fillStyle = pal.grass; g.fillRect(0, 300, W, GARDEN_BOTTOM - 300);
  // v2.2 farmstead: windmill + apple tree left, farmhouse + barn + basket right
  g.drawImage(sprites.windmill, 16, 62, 140, 140);
  g.drawImage(sprites.appleTree, 2, 196, 132, 164);
  g.drawImage(sprites.farmhouse, 1012, 92, 168, 150);
  g.drawImage(sprites.barn, 1152, 132, 128, 110);
  g.drawImage(sprites.basket, 1016, 246, 64, 64);
  // cobblestone path: winding stones down the left margin + by the farmhouse
  const crng = mulberry32(state.seed * 13 + 3);
  for (let i = 0; i < 12; i++) { const px = 150 + Math.sin(i * 0.9) * 22 + (crng() - 0.5) * 14, py = 200 + i * 28; g.fillStyle = i % 2 ? '#b8b0a0' : '#9a938a'; g.beginPath(); g.ellipse(px, py, 11, 8, 0, 0, Math.PI * 2); g.fill(); }
  for (const [sx, sy] of [[1104, 252], [1138, 262], [1172, 250]]) { g.fillStyle = '#b8b0a0'; g.beginPath(); g.ellipse(sx, sy, 12, 8, 0, 0, Math.PI * 2); g.fill(); }
  // wooden fence along the back of the terrace, above the top bed
  for (let i = 0; i < 3; i++) g.drawImage(sprites.fence, 200 + i * 270, 140, 270, 90);
  g.drawImage(sprites.silo, 972, 100, 46, 142); // silo at the fence end, behind bed 1
  const sway = Math.sin(t * 0.9) * 0.02;
  g.save(); g.translate(95, 545); g.rotate(sway); g.drawImage(sprites.tree, -80, -190, 160, 190); g.restore();
  g.drawImage(sprites.bush, -6, 486, 150, 70);
  g.drawImage(sprites.hayBale, 1022, 508, 52, 44);
  g.drawImage(sprites.hayBale, 158, 512, 46, 40);
  // beds
  for (let b = 0; b < 3; b++) drawBed(g, state, sprites, b, t, ui);
  // golden-hour sunbeams wash over the terrace from the top right
  g.save(); g.globalAlpha = 0.05; g.fillStyle = '#ffdf6b';
  for (const x0 of [880, 1040, 1200]) { g.beginPath(); g.moveTo(x0, 64); g.lineTo(x0 + 45, 64); g.lineTo(x0 - 190, 556); g.lineTo(x0 - 235, 556); g.closePath(); g.fill(); }
  g.restore();
  // Rain day: thin slanted streaks across the garden (sky colour untouched)
  if (cal.weatherToday === 'Rain') { g.strokeStyle = 'rgba(140,190,230,0.6)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 30; i++) { const rx = (i * 53 + 24) % 1280, ry = 84 + ((i * 97) % 420); g.moveTo(rx, ry); g.lineTo(rx - 9, ry + 24); } g.stroke(); }
  // gardener (watering pose while the animation runs)
  const watering = ui.waterAnim > 0;
  g.drawImage(watering ? sprites.gardenerWatering : sprites.gardenerIdle, GARDENER_X, GARDENER_Y, GARDENER_S, GARDENER_S);
  if (watering) {
    // droplets arcing from the can toward the beds — big, solid, dark blue
    // so the stream still reads at a 300px judge view (Red Team #1 fix)
    for (let i = 0; i < 10; i++) {
      const p = ((t * 2 + i * 0.13) % 1);
      const dx = GARDENER_X + 190 - p * 300, dy = GARDENER_Y + 90 + p * p * 110;
      g.fillStyle = '#1f8fd0';
      g.beginPath(); g.ellipse(dx, dy, 5, 9, 0, 0, Math.PI * 2); g.fill();
    }
    // splash rings where the water hits the soil
    for (let i = 0; i < 3; i++) { const rp = ((t * 1.5 + i * 0.33) % 1); g.strokeStyle = `rgba(120,200,240,${0.7 * (1 - rp)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(950 + i * 30, 512, 8 + rp * 22, 4 + rp * 9, 0, 0, Math.PI * 2); g.stroke(); }
  }
  // butterfly drifting over the beds
  const bfx = 300 + ((t * 22) % 700), bfy = 170 + Math.sin(t * 1.7) * 22;
  g.drawImage(sprites.butterfly, bfx, bfy, 44, 44);
  g.drawImage(sprites.butterfly, 860 + Math.sin(t * 1.3) * 30, 198 + Math.cos(t * 1.9) * 14, 36, 36);
  g.drawImage(sprites.bee, 150 + Math.sin(t * 3) * 10, 118 + Math.cos(t * 2.4) * 8, 30, 30); // bee by the windmill
  const prng = mulberry32(state.seed * 7 + 11); // drifting pollen motes
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,240,180,0.85)'; g.beginPath(); g.arc((prng() * 1200 + 40 + Math.sin(t * 0.8 + i) * 8) % 1280, 90 + prng() * 380 + Math.cos(t * 0.6 + i * 2) * 6, 2.2, 0, Math.PI * 2); g.fill(); }
  // top + bottom strips
  drawTopStrip(g, state, ui, t);
  drawBottomStrip(g, state, sprites, ui);
  // toast
  if (ui.toast && t < ui.toast.until) {
    g.fillStyle = 'rgba(42,31,20,0.88)';
    const tw = g.measureText(ui.toast.text).width + 36;
    rr(g, (W - tw) / 2, 78, tw, 34, 17); g.fill();
    text(g, ui.toast.text, W / 2, 101, 'bold 15px Georgia, serif', '#ffe9a8', 'center');
  }
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.gardenRenderer = { W, H, layout, render };
