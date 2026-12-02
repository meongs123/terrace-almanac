// 5-spriteBaker.js — OffscreenCanvas HD sprite baker (128x128, 2px dark
// outline, 3-tone cel-shading, warm botanical palette).
// PERMANENT RULE: no plain geometric shapes as art. Every sprite is built
// from layered, shaded, outlined real-world forms: leaves with veins, petals
// with folds, fruit with highlight + stem, a gardener with a straw hat and a
// copper watering can. The baker runs once at boot; the renderer only blits.
import { CROPS } from './1-cropCatalog.js';

export const SPRITE = 128;
const OUTLINE = '#2a1f14'; // dark warm outline, 2px
const SKIN = '#e8b98a', SKIN_D = '#c98f5f', SKIN_L = '#f6d3a8';
const HAT = '#e9c46a', HAT_D = '#b98f2e', HAT_L = '#f6dd8f';
const SHIRT = '#5b8c5a', SHIRT_D = '#3d6b3e', SHIRT_L = '#82b381';
const PANTS = '#5a6b8c', PANTS_D = '#3c4a63', PANTS_L = '#7d90b3';
const COPPER = '#c97b3d', COPPER_D = '#96521f', COPPER_L = '#f0a868';
const WOOD = '#8a5a33', WOOD_D = '#5f3c1e', WOOD_L = '#b0814f';

function cv() { const c = new OffscreenCanvas(SPRITE, SPRITE); return [c, c.getContext('2d')]; }
function ol(g, fn) { g.save(); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.lineJoin = 'round'; fn(); g.restore(); }
function disc(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }

// One leaf: two quadratic curves meeting at a tip, a light inner face, a vein.
function leaf(g, x, y, angle, len, wid, base, light, dark) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(wid, -len * 0.45, 0, -len);
  g.quadraticCurveTo(-wid, -len * 0.45, 0, 0); g.closePath();
  g.fillStyle = base; g.fill(); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.stroke();
  g.beginPath(); g.moveTo(0, -4);
  g.quadraticCurveTo(wid * 0.45, -len * 0.5, 0, -len + 5);
  g.quadraticCurveTo(-wid * 0.45, -len * 0.5, 0, -4); g.closePath();
  g.fillStyle = light; g.fill();
  g.beginPath(); g.moveTo(0, -6); g.lineTo(0, -len + 6);
  g.lineWidth = 1.5; g.strokeStyle = dark; g.stroke(); g.restore();
}
// One petal: a shaded, outlined teardrop. Petals overlap into a bloom.
function petal(g, x, y, angle, len, wid, color, light) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(wid, -len * 0.4, 0, -len);
  g.quadraticCurveTo(-wid, -len * 0.4, 0, 0); g.closePath();
  g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.stroke();
  g.beginPath(); g.moveTo(0, -len * 0.25);
  g.quadraticCurveTo(wid * 0.4, -len * 0.6, 0, -len + 3);
  g.quadraticCurveTo(-wid * 0.4, -len * 0.6, 0, -len * 0.25); g.closePath();
  g.fillStyle = light; g.fill(); g.restore();
}
// One fruit: shaded sphere with highlight crescent, stem and leaf.
function fruit(g, x, y, r, color, dark, light) {
  disc(g, x, y, r, color);
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = 0.75; disc(g, x - r * 0.35, y - r * 0.4, r * 0.45, light); g.globalAlpha = 0.55;
  disc(g, x + r * 0.4, y + r * 0.45, r * 0.5, dark); g.globalAlpha = 1;
  g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + 3, y - r - 7, x + 7, y - r - 9);
  g.lineWidth = 2.5; g.strokeStyle = '#3d6b2a'; g.stroke();
  leaf(g, x + 4, y - r - 2, -0.9, 12, 5, '#4d8f3a', '#7cb85e', '#35682a');
}
function stem(g, x, yTop, yBase, leaves) {
  g.beginPath(); g.moveTo(x, yBase);
  g.quadraticCurveTo(x - 4, (yBase + yTop) / 2, x, yTop);
  g.lineWidth = 4; g.strokeStyle = '#3d6b2a'; g.stroke();
  for (const [lx, ly, ang, len] of leaves) leaf(g, lx, ly, ang, len, len * 0.42, '#4d8f3a', '#7cb85e', '#35682a');
}
function bloomRing(g, cx, cy, n, len, wid, crop, tilt = 0) {
  for (let i = 0; i < n; i++) petal(g, cx, cy, (i / n) * Math.PI * 2 + tilt, len, wid, crop.bloom, crop.bloomLight);
  disc(g, cx, cy, 9, crop.bloomDark);
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.stroke();
  disc(g, cx - 3, cy - 3, 3, crop.bloomLight);
}

// ---- One crop, one stage ----
function bakePlant(crop, stage) {
  const [c, g] = cv();
  const cx = 64, base = 118;
  if (stage === 0) { // seedling: two fresh leaves breaking the soil
    stem(g, cx, 96, base, [[cx - 2, 104, -2.4, 16], [cx + 2, 104, 2.4, 16]]);
    g.fillStyle = '#6b4a2a';
    for (const [sx, sy, sr] of [[52, 114, 3], [74, 116, 2.5], [64, 112, 2]]) disc(g, sx, sy, sr, '#6b4a2a');
    return c;
  }
  if (stage === 1) { // leafy youth: tall stem, broad leaves, no flower yet
    stem(g, cx, 52, base, [[cx - 3, 96, -2.2, 26], [cx + 3, 92, 2.2, 26], [cx - 3, 74, -2.6, 24], [cx + 3, 70, 2.6, 24]]);
    leaf(g, cx, 54, 0, 26, 11, crop.leaf, crop.leafLight, crop.leafDark);
    return c;
  }
  if (stage === 2) { // in bloom: full leaves + the crop's flower
    stem(g, cx, 48, base, [[cx - 3, 100, -2.2, 26], [cx + 3, 96, 2.2, 26], [cx - 3, 78, -2.6, 24], [cx + 3, 74, 2.6, 24]]);
    bloomRing(g, cx, 52, crop.id === 'starbloom' ? 5 : 6, 26, 11, crop);
    return c;
  }
  // Stage 3 — ready: fruit on the plant, distinct per species.
  stem(g, cx, 44, base, [[cx - 3, 102, -2.2, 26], [cx + 3, 98, 2.2, 26], [cx - 3, 80, -2.6, 24], [cx + 3, 76, 2.6, 24]]);
  if (crop.id === 'sunpetal') {
    bloomRing(g, cx, 46, 8, 30, 12, crop);
    disc(g, cx, 46, 12, '#8a5a12');
    g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(cx, 46, 12, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f7c948';
    for (let i = 0; i < 6; i++) disc(g, cx - 6 + (i % 3) * 6, 42 + Math.floor(i / 3) * 8, 1.8, '#f7c948');
  } else if (crop.id === 'starbloom') {
    bloomRing(g, cx, 46, 5, 32, 12, crop, -Math.PI / 2);
    g.save(); g.globalAlpha = 0.35; disc(g, cx, 46, 22, '#ffe9a8'); g.restore(); // glow halo
  } else if (crop.id === 'goldpumpkin') {
    fruit(g, cx, 92, 26, crop.fruitColor, '#a85408', '#ffc46b');
    g.beginPath();
    g.moveTo(cx - 18, 82); g.quadraticCurveTo(cx, 72, cx + 18, 82);
    g.moveTo(cx - 14, 96); g.quadraticCurveTo(cx, 88, cx + 14, 96);
    g.lineWidth = 2; g.strokeStyle = '#a85408'; g.stroke();
    bloomRing(g, cx, 40, 5, 18, 8, crop);
  } else if (crop.id === 'moonberry') {
    fruit(g, cx - 16, 66, 11, crop.fruitColor, '#452a7a', '#a885e0');
    fruit(g, cx + 16, 72, 11, crop.fruitColor, '#452a7a', '#a885e0');
    fruit(g, cx, 88, 12, crop.fruitColor, '#452a7a', '#a885e0');
    bloomRing(g, cx, 42, 5, 15, 7, crop);
  } else { // ember tomato: three red tomatoes on the vine
    fruit(g, cx - 17, 68, 12, crop.fruitColor, '#8f1d0c', '#ff7a5c');
    fruit(g, cx + 17, 74, 12, crop.fruitColor, '#8f1d0c', '#ff7a5c');
    fruit(g, cx, 90, 13, crop.fruitColor, '#8f1d0c', '#ff7a5c');
    bloomRing(g, cx, 42, 5, 14, 7, crop);
  }
  return c;
}

// ---- The gardener: straw hat, shirt, overalls, boots, copper can ----
function bakeGardener(watering) {
  const [c, g] = cv();
  g.fillStyle = PANTS;
  ol(g, () => { g.beginPath(); g.roundRect(50, 84, 10, 26, 4); g.fill(); });
  ol(g, () => { g.beginPath(); g.roundRect(68, 84, 10, 26, 4); g.fill(); });
  g.fillStyle = '#6b4a2a';
  ol(g, () => { g.beginPath(); g.roundRect(46, 106, 16, 9, 3); g.fill(); });
  ol(g, () => { g.beginPath(); g.roundRect(66, 106, 16, 9, 3); g.fill(); });
  g.fillStyle = SHIRT;
  ol(g, () => { g.beginPath(); g.roundRect(44, 52, 40, 36, 8); g.fill(); });
  g.fillStyle = PANTS;
  ol(g, () => { g.beginPath(); g.roundRect(52, 66, 24, 22, 5); g.fill(); });
  disc(g, 64, 74, 3, COPPER);
  disc(g, 64, 38, 14, SKIN);
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(64, 38, 14, 0, Math.PI * 2); g.stroke();
  disc(g, 59, 36, 1.8, '#3a2a18'); disc(g, 69, 36, 1.8, '#3a2a18');
  g.beginPath(); g.arc(64, 44, 4, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 1.5; g.strokeStyle = '#3a2a18'; g.stroke();
  g.fillStyle = HAT;
  ol(g, () => { g.beginPath(); g.ellipse(64, 28, 26, 7, 0, 0, Math.PI * 2); g.fill(); });
  ol(g, () => { g.beginPath(); g.arc(64, 26, 13, Math.PI, 0); g.closePath(); g.fill(); });
  g.beginPath(); g.ellipse(64, 28, 26, 7, 0, 0, Math.PI); g.fillStyle = HAT_D; g.fill();
  const armY = watering ? 58 : 66; // arm + copper watering can, held out right
  g.beginPath(); g.moveTo(82, armY); g.lineTo(96, armY + 6);
  g.lineWidth = 7; g.strokeStyle = SHIRT; g.lineCap = 'round'; g.stroke();
  disc(g, 96, armY + 6, 4, SKIN);
  const canX = 98, canY = armY + 14, spoutY = canY - (watering ? 2 : 6);
  g.fillStyle = COPPER;
  ol(g, () => { g.beginPath(); g.roundRect(canX, canY, 24, 18, 5); g.fill(); });
  g.fillStyle = COPPER_L; g.fillRect(canX + 3, canY + 3, 17, 5);
  g.beginPath(); g.moveTo(canX + 24, canY + 4); g.lineTo(canX + 30, spoutY);
  g.lineWidth = 4; g.strokeStyle = COPPER_D; g.stroke();
  disc(g, canX + 30, spoutY, 4, COPPER);
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(canX + 30, spoutY, 4, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(canX + 4, canY + 2, 7, Math.PI * 0.6, Math.PI * 1.5);
  g.lineWidth = 3; g.strokeStyle = COPPER_D; g.stroke();
  if (watering) { // water stream falling from the spout tip (kept inside
    // the 128px sprite so it survives the bake; the renderer arc continues it)
    g.fillStyle = '#5aa8d8';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(canX + 24 + i * 2, canY + 16 + i * 10, 3.5, 6, 0.2, 0, Math.PI * 2); g.fill(); }
  }
  return c;
}

// ---- Scenery sprites ----
function bakeTree() {
  const [c, g] = cv();
  g.fillStyle = WOOD;
  ol(g, () => { g.beginPath(); g.moveTo(56, 118); g.quadraticCurveTo(54, 84, 60, 66); g.quadraticCurveTo(66, 84, 72, 118); g.closePath(); g.fill(); });
  g.beginPath(); g.moveTo(64, 84); g.quadraticCurveTo(58, 66, 48, 58);
  g.lineWidth = 5; g.strokeStyle = WOOD; g.stroke();
  g.beginPath(); g.moveTo(64, 80); g.quadraticCurveTo(70, 64, 80, 56);
  g.lineWidth = 5; g.strokeStyle = WOOD; g.stroke();
  for (const [x, y, r] of [[64, 44, 30], [40, 58, 22], [88, 58, 22], [52, 30, 20], [78, 30, 20], [64, 62, 24]]) {
    disc(g, x, y, r, '#4d8f3a');
    g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }
  for (const [x, y, r] of [[56, 36, 9], [76, 40, 8], [44, 54, 7]]) disc(g, x, y, r, '#7cb85e');
  return c;
}
function bakeFence() {
  const [c, g] = cv();
  g.fillStyle = WOOD;
  for (const px of [18, 92]) {
    ol(g, () => { g.beginPath(); g.roundRect(px, 52, 12, 66, 3); g.fill(); });
    g.beginPath(); g.moveTo(px + 6, 52); g.lineTo(px + 6, 44);
    g.lineWidth = 2; g.strokeStyle = WOOD_D; g.stroke();
  }
  for (const py of [62, 88]) {
    ol(g, () => { g.beginPath(); g.roundRect(8, py, 112, 10, 3); g.fill(); });
    g.fillStyle = WOOD_L; g.fillRect(10, py + 2, 108, 3); g.fillStyle = WOOD;
  }
  return c;
}
function bakeBee() {
  const [c, g] = cv();
  g.fillStyle = '#fff8d6'; g.globalAlpha = 0.85;
  g.beginPath(); g.ellipse(54, 56, 12, 7, -0.5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(74, 56, 12, 7, 0.5, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
  disc(g, 64, 66, 9, '#f7c948');
  g.save(); g.beginPath(); g.ellipse(64, 66, 12, 9, 0, 0, Math.PI * 2); g.clip();
  g.fillStyle = OUTLINE; g.fillRect(60, 58, 3, 16); g.fillRect(67, 58, 3, 16); g.restore();
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.ellipse(64, 66, 12, 9, 0, 0, Math.PI * 2); g.stroke();
  return c;
}
function bakeButterfly() {
  const [c, g] = cv();
  const wing = (x, y, s, col) => {
    g.beginPath(); g.ellipse(x, y, 14 * s, 10 * s, -0.5, 0, Math.PI * 2);
    g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.stroke();
  };
  wing(50, 56, 1, '#ff9ec6'); wing(78, 56, 1, '#ff9ec6');
  wing(52, 76, 0.75, '#ffc46b'); wing(76, 76, 0.75, '#ffc46b');
  g.fillStyle = OUTLINE;
  ol(g, () => { g.beginPath(); g.roundRect(61, 58, 6, 22, 3); g.fill(); });
  return c;
}
function bakeDroplet() {
  const [c, g] = cv();
  g.beginPath(); g.moveTo(64, 44);
  g.quadraticCurveTo(78, 66, 78, 80); g.quadraticCurveTo(78, 96, 64, 96);
  g.quadraticCurveTo(50, 96, 50, 80); g.quadraticCurveTo(50, 66, 64, 44); g.closePath();
  g.fillStyle = '#7ec8e8'; g.fill(); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.stroke();
  g.beginPath(); g.ellipse(58, 78, 4, 8, 0.3, 0, Math.PI * 2); g.fillStyle = '#d6f0ff'; g.fill();
  return c;
}
function bakeBasket() {
  const [c, g] = cv();
  g.fillStyle = '#b0814f';
  ol(g, () => { g.beginPath(); g.moveTo(34, 78); g.lineTo(94, 78); g.lineTo(86, 112); g.quadraticCurveTo(64, 120, 42, 112); g.closePath(); g.fill(); });
  g.strokeStyle = WOOD_D; g.lineWidth = 2;
  for (const y of [88, 98, 108]) { g.beginPath(); g.moveTo(38, y); g.lineTo(90, y); g.stroke(); }
  fruit(g, 52, 72, 9, '#d63a1f', '#8f1d0c', '#ff7a5c');
  fruit(g, 72, 70, 9, '#6a3fb5', '#452a7a', '#a885e0');
  fruit(g, 62, 62, 9, '#e07b12', '#a85408', '#ffc46b');
  return c;
}

export function bakeAll() {
  const plants = {};
  for (const crop of CROPS) plants[crop.id] = [0, 1, 2, 3].map((s) => bakePlant(crop, s));
  return {
    plants,
    gardenerIdle: bakeGardener(false), gardenerWatering: bakeGardener(true),
    tree: bakeTree(), fence: bakeFence(), bee: bakeBee(),
    butterfly: bakeButterfly(), droplet: bakeDroplet(), basket: bakeBasket(),
  };
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.spriteBaker = { SPRITE, bakeAll, bakePlant, bakeGardener };
