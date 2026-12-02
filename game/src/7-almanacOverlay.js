// 7-almanacOverlay.js — the in-game almanac (crop table + rotation guide)
// and the Harvest Festival summary screen (the WIN state, drawn large).
// Both are drawn on the same canvas as the garden, so they appear in
// screenshots exactly as the player sees them.
import { CROPS, cropById } from './1-cropCatalog.js';
import { FESTIVAL_GOAL } from './3-seasonCalendar.js';
import { seasonRecap } from './3-seasonCalendar.js';
import { calendarView } from './3-seasonCalendar.js';

function text(g, s, x, y, font, color, align = 'left') {
  g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// v2.2 luxury frame (visual only — every text position and value is
// untouched): parchment blotches, a carved dark-wood border with a gold
// inner line, and maple-leaf vine ornaments at the four corners.
function parchment(g, x, y, w, h) {
  g.fillStyle = 'rgba(201,160,107,0.16)';
  for (const [bx, by, br] of [[0.2, 0.25, 34], [0.75, 0.2, 26], [0.15, 0.75, 30], [0.8, 0.7, 36], [0.5, 0.5, 22]]) {
    g.beginPath(); g.arc(x + bx * w, y + by * h, br, 0, Math.PI * 2); g.fill();
  }
}
function leafShape(g, x, y, angle, len, col) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.4, 0, -len); g.quadraticCurveTo(-len * 0.5, -len * 0.4, 0, 0); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#5a3a18'; g.stroke(); g.restore();
}
function cornerOrnament(g, x, y, sx, sy, sc = 1) { // sc shrinks the ornament toward its corner (top pair 0.55: keeps clear of the title + close line)
  g.strokeStyle = '#6b4a2a'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(x + 26 * sx * sc, y + 26 * sy * sc, 14 * sc, 0, Math.PI * 1.5); g.stroke(); // curling vine
  for (const [lx, ly, la, ll, col] of [[14, 10, -0.6, 16, '#d9730d'], [26, 6, 0.2, 18, '#c9a227'], [8, 24, -1.2, 14, '#b5502e']]) {
    leafShape(g, x + lx * sx * sc, y + ly * sy * sc, la * sx * sy, ll * sc, col);
  }
}
function woodFrame(g, x, y, w, h) {
  g.lineWidth = 10; g.strokeStyle = '#5f3c1e'; rr(g, x - 5, y - 5, w + 10, h + 10, 20); g.stroke();
  g.lineWidth = 2; g.strokeStyle = '#e9c46a'; rr(g, x + 4, y + 4, w - 8, h - 8, 14); g.stroke();
  cornerOrnament(g, x, y, 1, 1, 0.55); cornerOrnament(g, x + w, y, -1, 1, 0.55);
  cornerOrnament(g, x, y + h, 1, -1); cornerOrnament(g, x + w, y + h, -1, -1);
}

const PANEL = { x: 220, y: 78, w: 840, h: 500 };

// Short notes for the table: the NOTES column is 220px wide, so each note
// stays under ~30 characters and never runs past the panel edge.
const SHORT_NOTE = {
  sunpetal: 'Fast spring gold',
  starbloom: 'Pollinator: x2 neighbours',
  embertomato: 'Summer fruit, ripens red',
  moonberry: 'Dearest summer berry',
  goldpumpkin: 'Autumn prize, slow + dear',
};

export function drawAlmanac(g, state, sprites) {
  const cal = calendarView(state.seed, state.day);
  g.fillStyle = 'rgba(30,20,10,0.55)';
  g.fillRect(0, 0, 1280, 720);
  g.fillStyle = '#fff6dd';
  rr(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); g.fill();
  parchment(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  woodFrame(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  text(g, 'TERRACE ALMANAC', PANEL.x + 28, PANEL.y + 42, 'bold 28px Georgia, serif', '#3a2a18');
  text(g, `${cal.season} · Day ${cal.day} of 36  —  plan today from the calendar, not from guessing`, PANEL.x + 28, PANEL.y + 66, '14px Georgia, serif', '#7a5a33');
  text(g, 'Click ALMANAC again (or press A) to close', PANEL.x + PANEL.w - 28, PANEL.y + 42, '13px Georgia, serif', '#7a5a33', 'right');
  // crop table
  let y = PANEL.y + 100;
  text(g, 'CROP', PANEL.x + 28, y, 'bold 13px Georgia, serif', '#8a5a12');
  text(g, 'SEASON', PANEL.x + 200, y, 'bold 13px Georgia, serif', '#8a5a12');
  text(g, 'GROWS', PANEL.x + 300, y, 'bold 13px Georgia, serif', '#8a5a12');
  text(g, 'YIELD', PANEL.x + 380, y, 'bold 13px Georgia, serif', '#8a5a12');
  text(g, 'SELLS', PANEL.x + 460, y, 'bold 13px Georgia, serif', '#8a5a12');
  text(g, 'SOIL', PANEL.x + 540, y, 'bold 13px Georgia, serif', '#8a5a12');
  text(g, 'NOTES', PANEL.x + 620, y, 'bold 13px Georgia, serif', '#8a5a12');
  y += 8;
  g.strokeStyle = '#c9a06b'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(PANEL.x + 28, y); g.lineTo(PANEL.x + PANEL.w - 28, y); g.stroke();
  y += 26;
  for (const crop of CROPS) {
    g.drawImage(sprites.plants[crop.id][2], PANEL.x + 28, y - 22, 44, 44);
    text(g, crop.name, PANEL.x + 80, y + 6, 'bold 15px Georgia, serif', '#3a2a18');
    text(g, crop.season + (cal.season === crop.season ? ' ★' : ''), PANEL.x + 200, y + 6, '14px Georgia, serif', '#3a2a18');
    text(g, `${crop.daysToGrow} days`, PANEL.x + 300, y + 6, '14px Georgia, serif', '#3a2a18');
    text(g, `×${crop.yield}`, PANEL.x + 380, y + 6, '14px Georgia, serif', '#3a2a18');
    text(g, `${crop.price}c`, PANEL.x + 460, y + 6, '14px Georgia, serif', '#3a2a18');
    const eff = crop.soilEffect;
    text(g, eff > 0 ? `+${eff}` : `${eff}`, PANEL.x + 540, y + 6, '14px Georgia, serif', eff > 0 ? '#3d6b3e' : '#a33a1f');
    text(g, crop.id === 'starbloom' ? 'Pollinator: x2 neighbours' : SHORT_NOTE[crop.id], PANEL.x + 620, y + 6, '12px Georgia, serif', '#5a4a33');
    y += 46;
  }
  // rotation guide
  y += 6;
  g.fillStyle = '#f0e2c0';
  rr(g, PANEL.x + 28, y, PANEL.w - 56, 74, 10); g.fill();
  text(g, 'SOIL ROTATION — the terrace remembers', PANEL.x + 44, y + 22, 'bold 14px Georgia, serif', '#3a2a18');
  text(g, 'Plant a different species in a bed and its fertility recovers (+8). Plant the same species', PANEL.x + 44, y + 44, '13px Georgia, serif', '#5a4a33');
  text(g, 'again and again and the soil drains (−8). Starbloom restores +6 when harvested. Rain waters free.', PANEL.x + 44, y + 62, '13px Georgia, serif', '#5a4a33');
}

// ---- Harvest Festival summary (WIN screen) ----
export function drawFestival(g, state, sprites) {
  const cal = calendarView(state.seed, state.day);
  g.fillStyle = 'rgba(30,20,10,0.45)';
  g.fillRect(0, 0, 1280, 720);
  const px = 240, py = 70, pw = 800, ph = 560;
  g.fillStyle = '#fff6dd';
  rr(g, px, py, pw, ph, 18); g.fill();
  parchment(g, px, py, pw, ph);
  woodFrame(g, px, py, pw, ph);
  text(g, 'HARVEST FESTIVAL', px + pw / 2, py + 52, 'bold 30px Georgia, serif', '#8a5a12', 'center');
  text(g, 'Day 36 — the terrace is judged', px + pw / 2, py + 78, '15px Georgia, serif', '#7a5a33', 'center');
  // grade, big
  const grade = state.grade || '—';
  const gradeColor = grade === 'S' ? '#c9a227' : grade === 'A' ? '#5da244' : grade === 'B' ? '#5aa8d8' : '#8a5a33';
  g.fillStyle = gradeColor;
  rr(g, px + pw / 2 - 55, py + 100, 110, 110, 20); g.fill();
  g.lineWidth = 3; g.strokeStyle = '#3a2a18'; g.stroke();
  text(g, grade, px + pw / 2, py + 182, 'bold 72px Georgia, serif', '#fff6dd', 'center');
  // laurel branches flanking the grade badge
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) leafShape(g, px + pw / 2 + s * 80, py + 132 + i * 20, s * (0.5 + i * 0.25), 16, '#8a9a3a');
  text(g, state.won ? 'FESTIVAL GOAL MET!' : 'Below the festival goal', px + pw / 2, py + 238, 'bold 18px Georgia, serif', state.won ? '#3d6b3e' : '#a33a1f', 'center');
  text(g, `Festival value: ${state.festivalValue} / ${FESTIVAL_GOAL}  ·  Coins: ${state.coins}`, px + pw / 2, py + 266, '16px Georgia, serif', '#3a2a18', 'center');
  // per-season recap
  let y = py + 300;
  text(g, 'SEASON RECAP', px + 40, y, 'bold 14px Georgia, serif', '#8a5a12');
  y += 24;
  for (const season of ['Spring', 'Summer', 'Autumn']) {
    const r = seasonRecap(state.dailyValue, season);
    g.fillStyle = '#5f3c1e'; // dark wood plank bar
    rr(g, px + 40, y, pw - 80, 26, 8); g.fill();
    g.fillStyle = '#7a4e28'; g.fillRect(px + 40, y, pw - 80, 3);
    text(g, season, px + 56, y + 18, 'bold 14px Georgia, serif', '#ffe9a8');
    text(g, `Days ${r.first}–${r.last}`, px + 200, y + 18, '13px Georgia, serif', '#d8c9a8');
    text(g, `${r.value} value`, px + pw - 60, y + 18, 'bold 14px Georgia, serif', '#ffe9a8', 'right');
    y += 34;
  }
  // harvest totals + soil health
  y += 8;
  text(g, `Total harvested: ${state.harvestedTotal} units  ·  Pollinated harvests: ${state.pollinatedHarvests}  ·  Rotations: ${state.rotations}`, px + 40, y, '14px Georgia, serif', '#3a2a18');
  y += 26;
  const soilAvg = Math.round(state.beds.reduce((s, b) => s + b.fertility, 0) / 3);
  text(g, `Final soil health: ${soilAvg}% fertility across the three beds`, px + 40, y, '14px Georgia, serif', '#3a2a18');
  y += 40;
  g.drawImage(sprites.basket, px + 40, y - 10, 64, 64);
  g.drawImage(sprites.plants['goldpumpkin'][3], px + pw - 104, y - 10, 64, 64); // pumpkin pile by the basket
  text(g, 'The basket is empty and the terrace rests. Play again: rotate better, grade higher.', px + 120, y + 22, '14px Georgia, serif', '#7a5a33');
  text(g, 'Press R to start a new 36-day season', px + pw / 2, py + ph - 22, 'bold 14px Georgia, serif', '#8a5a12', 'center');
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.almanacOverlay = { drawAlmanac, drawFestival, PANEL };
