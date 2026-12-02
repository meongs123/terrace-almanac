// 5-spriteBaker.js — OffscreenCanvas HD sprite baker (128x128, 2px dark
// outline, 3-tone cel-shading, warm botanical palette).
// PERMANENT RULE: no plain geometric shapes as art. Every sprite is built
// from layered, shaded, outlined real-world forms: leaves with veins, petals
// with folds, fruit with highlight + stem, a gardener with a straw hat and a
// copper watering can. The baker runs once at boot; the renderer only blits.
// v2.2: gardener redrawn expressive (big blue eyes, blond hair, plaid shirt,
// denim overalls) + farmstead scenery (windmill, farmhouse, barn, silo, apple
// tree, flowering bush, hay bale) — all procedural, mockup as style
// inspiration only; no pixels copied. Tomato trellis + pumpkin vine added.
import { CROPS } from './1-cropCatalog.js';

export const SPRITE = 128;
const OUTLINE = '#2a1f14'; // dark warm outline, 2px
const SKIN = '#e8b98a', SKIN_D = '#c98f5f', SKIN_L = '#f6d3a8';
const HAT = '#e9c46a', HAT_D = '#b98f2e', HAT_L = '#f6dd8f';
const SHIRT = '#c0392b', SHIRT_D = '#8f2418', SHIRT_L = '#e0785f';
const PANTS = '#5a6b8c', PANTS_D = '#3c4a63', PANTS_L = '#7d90b3';
const COPPER = '#c97b3d', COPPER_D = '#96521f', COPPER_L = '#f0a868';
const WOOD = '#8a5a33', WOOD_D = '#5f3c1e', WOOD_L = '#b0814f';

function cv() { const c = new OffscreenCanvas(SPRITE, SPRITE); return [c, c.getContext('2d')]; }
function ol(g, fn) { g.save(); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.lineJoin = 'round'; fn(); g.stroke(); g.restore(); }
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
    stem(g, cx, 58, base, [[cx - 3, 88, -0.7, 32], [cx + 3, 88, 0.7, 32], [cx, 76, 0, 26]]);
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
    bloomRing(g, cx, 46, 8, 30, 12, crop); disc(g, cx, 46, 12, '#8a5a12');
    g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(cx, 46, 12, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f7c948'; for (let i = 0; i < 6; i++) disc(g, cx - 6 + (i % 3) * 6, 42 + Math.floor(i / 3) * 8, 1.8, '#f7c948');
  } else if (crop.id === 'starbloom') {
    bloomRing(g, cx, 46, 5, 32, 12, crop, -Math.PI / 2); g.save(); g.globalAlpha = 0.35; disc(g, cx, 46, 22, '#ffe9a8'); g.restore(); // glow halo
  } else if (crop.id === 'goldpumpkin') {
    fruit(g, cx, 92, 26, crop.fruitColor, '#a85408', '#ffc46b');
    g.beginPath(); g.moveTo(cx - 18, 82); g.quadraticCurveTo(cx, 72, cx + 18, 82); g.moveTo(cx - 14, 96); g.quadraticCurveTo(cx, 88, cx + 14, 96); g.lineWidth = 2; g.strokeStyle = '#a85408'; g.stroke(); // ribs
    g.beginPath(); g.moveTo(cx + 20, 100); g.quadraticCurveTo(cx + 40, 108, cx + 52, 96); g.lineWidth = 3; g.strokeStyle = '#3d6b2a'; g.stroke(); // sprawling vine
    leaf(g, cx + 44, 100, -1.2, 16, 7, crop.leaf, crop.leafLight, crop.leafDark);
    bloomRing(g, cx, 40, 5, 18, 8, crop);
  } else if (crop.id === 'moonberry') { // lush purple bush: extra leaves
    fruit(g, cx - 16, 66, 11, crop.fruitColor, '#452a7a', '#a885e0'); fruit(g, cx + 16, 72, 11, crop.fruitColor, '#452a7a', '#a885e0'); fruit(g, cx, 88, 12, crop.fruitColor, '#452a7a', '#a885e0');
    leaf(g, cx - 10, 62, -2.4, 22, 9, crop.leaf, crop.leafLight, crop.leafDark); leaf(g, cx + 10, 60, 2.4, 22, 9, crop.leaf, crop.leafLight, crop.leafDark);
    bloomRing(g, cx, 42, 5, 15, 7, crop);
  } else { // ember tomato on a red wooden trellis
    g.beginPath(); g.moveTo(cx - 26, 102); g.lineTo(cx - 26, 52); g.moveTo(cx + 26, 102); g.lineTo(cx + 26, 52); g.moveTo(cx - 26, 60); g.lineTo(cx + 26, 60); g.lineWidth = 3; g.strokeStyle = '#8f2f1d'; g.stroke();
    fruit(g, cx - 17, 68, 12, crop.fruitColor, '#8f1d0c', '#ff7a5c'); fruit(g, cx + 17, 74, 12, crop.fruitColor, '#8f1d0c', '#ff7a5c'); fruit(g, cx, 90, 13, crop.fruitColor, '#8f1d0c', '#ff7a5c');
    bloomRing(g, cx, 42, 5, 14, 7, crop);
  }
  return c;
}

// ---- The gardener: big expressive face, straw hat, plaid shirt, denim
// overalls, copper can. v2.2 redraw from the style mockup (procedural
// only — no pixels copied): blond messy hair, big blue eyes, wide smile,
// light stubble, checked shirt, brass buttons, shiny copper can.
function bakeGardener(watering) {
  const [c, g] = cv();
  g.fillStyle = '#6b4a2a'; // boots + denim legs
  ol(g, () => { g.beginPath(); g.roundRect(44, 106, 18, 10, 3); g.fill(); });
  ol(g, () => { g.beginPath(); g.roundRect(66, 106, 18, 10, 3); g.fill(); });
  g.fillStyle = PANTS;
  ol(g, () => { g.beginPath(); g.roundRect(48, 80, 12, 28, 4); g.fill(); });
  ol(g, () => { g.beginPath(); g.roundRect(68, 80, 12, 28, 4); g.fill(); });
  g.fillStyle = SHIRT; // red plaid shirt + white checks
  ol(g, () => { g.beginPath(); g.roundRect(38, 50, 52, 36, 8); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (const cx of [50, 64, 78]) g.fillRect(cx, 51, 5, 34);
  g.fillRect(39, 62, 50, 5); g.fillRect(39, 74, 50, 5);
  g.fillStyle = 'rgba(120,20,10,0.45)';
  for (const cx of [57, 71]) g.fillRect(cx, 51, 2, 34);
  g.fillStyle = PANTS; // denim bib, pocket, brass buttons
  ol(g, () => { g.beginPath(); g.roundRect(52, 62, 24, 24, 5); g.fill(); });
  g.fillStyle = PANTS_L; g.fillRect(54, 64, 20, 4);
  ol(g, () => { g.beginPath(); g.roundRect(58, 74, 12, 9, 2); g.fill(); });
  disc(g, 54, 66, 1.8, '#d8c26a'); disc(g, 74, 66, 1.8, '#d8c26a');
  disc(g, 64, 38, 15, SKIN); // head
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(64, 38, 15, 0, Math.PI * 2); g.stroke();
  g.save(); g.globalAlpha = 0.32; g.fillStyle = '#a8763e'; g.beginPath(); g.ellipse(64, 49, 11, 5.5, 0, 0, Math.PI); g.fill(); g.restore(); // stubble
  for (const ex of [58, 70]) { disc(g, ex, 39, 4.6, '#fff'); disc(g, ex, 39, 3, '#2f7fd0'); disc(g, ex, 39, 1.5, '#1c2f4a'); disc(g, ex - 1, 38, 1, '#fff'); } // big blue eyes
  g.lineWidth = 2; g.strokeStyle = '#8a5a22'; g.beginPath(); g.moveTo(54, 33); g.lineTo(62, 32); g.moveTo(66, 32); g.lineTo(74, 33); g.stroke(); // brows
  g.beginPath(); g.moveTo(64, 41); g.lineTo(63, 45); g.lineWidth = 1.5; g.strokeStyle = SKIN_D; g.stroke(); // nose
  g.beginPath(); g.arc(64, 46, 6, 0.1 * Math.PI, 0.9 * Math.PI); g.lineWidth = 2; g.strokeStyle = '#7a3a1a'; g.stroke(); // wide smile
  g.globalAlpha = 0.5; disc(g, 52, 45, 3, '#f08080'); disc(g, 76, 45, 3, '#f08080'); g.globalAlpha = 1; // blush
  g.fillStyle = HAT; // straw hat: wide brim, dome, band, weave
  ol(g, () => { g.beginPath(); g.ellipse(64, 26, 28, 8, 0, 0, Math.PI * 2); g.fill(); });
  ol(g, () => { g.beginPath(); g.arc(64, 24, 14, Math.PI, 0); g.closePath(); g.fill(); });
  g.beginPath(); g.ellipse(64, 26, 28, 8, 0, 0, Math.PI); g.fillStyle = HAT_D; g.fill();
  g.fillStyle = '#8a5a33'; g.fillRect(50, 20, 28, 4); // brown band
  g.strokeStyle = HAT_D; g.lineWidth = 1.2;
  for (const wx of [56, 64, 72]) { g.beginPath(); g.moveTo(wx, 13); g.lineTo(wx, 20); g.stroke(); }
  g.fillStyle = '#d9a441'; // messy blond hair tufts poking out under the brim
  for (const [hx, hy, hr] of [[46, 34, 5], [82, 34, 5], [50, 30, 3.5], [78, 30, 3.5]]) { g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.moveTo(40, 58); g.quadraticCurveTo(30, 66, 36, 78); g.lineWidth = 7; g.strokeStyle = SHIRT; g.lineCap = 'round'; g.stroke(); // left arm, hand on hip
  disc(g, 37, 80, 4, SKIN);
  const armY = watering ? 56 : 64; // right arm + copper can, held out
  g.beginPath(); g.moveTo(88, armY); g.lineTo(98, armY + 6); g.lineWidth = 7; g.strokeStyle = SHIRT; g.stroke();
  disc(g, 98, armY + 6, 4, SKIN);
  const canX = 94, canY = armY + 14, spoutY = canY - (watering ? 2 : 6);
  g.fillStyle = COPPER;
  ol(g, () => { g.beginPath(); g.roundRect(canX, canY, 24, 18, 5); g.fill(); });
  g.fillStyle = COPPER_L; g.fillRect(canX + 3, canY + 3, 17, 5);
  g.fillStyle = COPPER_D; g.fillRect(canX + 3, canY + 14, 17, 3);
  g.beginPath(); g.moveTo(canX + 24, canY + 4); g.lineTo(canX + 30, spoutY); g.lineWidth = 4; g.strokeStyle = COPPER_D; g.stroke();
  disc(g, canX + 30, spoutY, 4, COPPER);
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(canX + 30, spoutY, 4, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(canX + 4, canY + 2, 7, Math.PI * 0.6, Math.PI * 1.5); g.lineWidth = 3; g.strokeStyle = COPPER_D; g.stroke();
  if (watering) { g.fillStyle = '#5aa8d8'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(canX + 24 + i * 2, canY + 16 + i * 10, 3.5, 6, 0.2, 0, Math.PI * 2); g.fill(); } } // spout stream
  return c;
}

// ---- Scenery sprites ----
function bakeTree(apples) {
  const [c, g] = cv();
  g.fillStyle = WOOD;
  ol(g, () => { g.beginPath(); g.moveTo(56, 118); g.quadraticCurveTo(54, 84, 60, 66); g.quadraticCurveTo(66, 84, 72, 118); g.closePath(); g.fill(); });
  g.lineWidth = 5; g.strokeStyle = WOOD;
  g.beginPath(); g.moveTo(64, 84); g.quadraticCurveTo(58, 66, 48, 58); g.moveTo(64, 80); g.quadraticCurveTo(70, 64, 80, 56); g.stroke();
  for (const [x, y, r] of [[64, 44, 30], [40, 58, 22], [88, 58, 22], [52, 30, 20], [78, 30, 20], [64, 62, 24]]) {
    disc(g, x, y, r, '#4d8f3a');
    g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }
  for (const [x, y, r] of [[56, 36, 9], [76, 40, 8], [44, 54, 7]]) disc(g, x, y, r, '#7cb85e');
  if (apples) for (const [x, y] of [[52, 38], [76, 42], [44, 58], [88, 58], [64, 54], [58, 28]]) {
    disc(g, x, y, 4.5, '#d63a1f'); disc(g, x - 1.5, y - 1.5, 1.5, '#ff7a5c');
  }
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

// ---- v2.2 farmstead scenery: windmill, farmhouse, barn, silo, bush, hay ----
function bakeWindmill() {
  const [c, g] = cv();
  g.fillStyle = WOOD; // tapered timber tower + plank lines
  ol(g, () => { g.beginPath(); g.moveTo(44, 118); g.lineTo(54, 38); g.lineTo(74, 38); g.lineTo(84, 118); g.closePath(); g.fill(); });
  g.strokeStyle = WOOD_D; g.lineWidth = 2;
  for (const py of [58, 78, 98]) { g.beginPath(); g.moveTo(48, py); g.lineTo(80, py); g.stroke(); }
  g.fillStyle = '#f7e3a8'; // little window + cross frame
  ol(g, () => { g.beginPath(); g.roundRect(58, 66, 12, 12, 2); g.fill(); });
  g.beginPath(); g.moveTo(64, 66); g.lineTo(64, 78); g.moveTo(58, 72); g.lineTo(70, 72); g.lineWidth = 1.5; g.strokeStyle = WOOD_D; g.stroke();
  g.fillStyle = WOOD_D; ol(g, () => { g.beginPath(); g.roundRect(58, 96, 12, 22, 3); g.fill(); }); disc(g, 67, 107, 1.5, '#d8c26a'); // door
  g.fillStyle = '#a8543a'; ol(g, () => { g.beginPath(); g.moveTo(50, 40); g.lineTo(64, 26); g.lineTo(78, 40); g.closePath(); g.fill(); }); // peaked cap
  for (let i = 0; i < 4; i++) { // four lattice sails around the hub
    g.save(); g.translate(64, 46); g.rotate(i * Math.PI / 2 + 0.5); g.fillStyle = '#e8d9b0';
    ol(g, () => { g.beginPath(); g.roundRect(-5, -42, 11, 34, 2); g.fill(); });
    g.strokeStyle = WOOD_D; g.lineWidth = 1.5;
    for (const sy of [-34, -20]) { g.beginPath(); g.moveTo(-5, sy); g.lineTo(6, sy); g.stroke(); }
    g.restore();
  }
  disc(g, 64, 46, 5, COPPER_D); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(64, 46, 5, 0, Math.PI * 2); g.stroke(); // hub cap
  return c;
}
function bakeFarmhouse() {
  const [c, g] = cv();
  for (const [sx, sy, sr] of [[92, 22, 6], [96, 14, 8], [90, 6, 5]]) disc(g, sx, sy, sr, 'rgba(200,200,200,0.7)'); // chimney smoke
  g.fillStyle = '#a8543a'; ol(g, () => { g.beginPath(); g.roundRect(86, 26, 10, 30, 2); g.fill(); }); // chimney
  g.fillStyle = '#f2e3c2'; ol(g, () => { g.beginPath(); g.roundRect(26, 60, 76, 58, 3); g.fill(); }); // cream walls
  g.fillStyle = '#b5502e'; ol(g, () => { g.beginPath(); g.moveTo(18, 64); g.lineTo(64, 30); g.lineTo(110, 64); g.closePath(); g.fill(); }); // gable roof
  g.strokeStyle = '#7e3418'; g.lineWidth = 2;
  for (const [x1, y1, x2, y2] of [[34, 52, 94, 52], [46, 42, 82, 42]]) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } // tile lines
  g.beginPath(); g.moveTo(22, 61); g.lineTo(64, 32); g.lineWidth = 3; g.strokeStyle = '#d06a42'; g.stroke(); // roof highlight
  g.fillStyle = '#7a4e28'; ol(g, () => { g.beginPath(); g.roundRect(58, 88, 14, 30, 6); g.fill(); }); disc(g, 68, 104, 1.8, '#d8c26a'); // door + knob
  for (const wx of [36, 84]) { // windows, warm glass + cross frame
    g.fillStyle = '#ffe9a8'; ol(g, () => { g.beginPath(); g.roundRect(wx, 74, 14, 14, 2); g.fill(); });
    g.beginPath(); g.moveTo(wx + 7, 74); g.lineTo(wx + 7, 88); g.moveTo(wx, 81); g.lineTo(wx + 14, 81); g.lineWidth = 1.5; g.strokeStyle = WOOD_D; g.stroke();
  }
  g.fillStyle = '#4d8f3a'; ol(g, () => { g.beginPath(); g.roundRect(34, 90, 18, 6, 2); g.fill(); }); disc(g, 38, 89, 2, '#ff9ec6'); disc(g, 43, 89, 2, '#fff'); disc(g, 48, 89, 2, '#ff9ec6'); // flower box
  g.fillStyle = '#c9b18a'; g.fillRect(26, 112, 76, 6); // stone foundation
  return c;
}
function bakeBarn() {
  const [c, g] = cv();
  g.fillStyle = '#b03a2a'; ol(g, () => { g.beginPath(); g.roundRect(24, 58, 80, 60, 3); g.fill(); }); // red body
  g.fillStyle = '#7e2a1e'; ol(g, () => { g.beginPath(); g.moveTo(16, 62); g.lineTo(32, 40); g.lineTo(64, 30); g.lineTo(96, 40); g.lineTo(112, 62); g.closePath(); g.fill(); }); // gambrel roof
  g.beginPath(); g.moveTo(20, 58); g.lineTo(34, 40); g.lineWidth = 3; g.strokeStyle = '#c65a40'; g.stroke(); // slope highlight
  g.fillStyle = '#ffe9a8'; ol(g, () => { g.beginPath(); g.roundRect(58, 44, 12, 12, 2); g.fill(); }); // loft window
  g.beginPath(); g.moveTo(64, 44); g.lineTo(64, 56); g.moveTo(58, 50); g.lineTo(70, 50); g.lineWidth = 1.5; g.strokeStyle = WOOD_D; g.stroke();
  g.fillStyle = '#5f3c1e'; ol(g, () => { g.beginPath(); g.roundRect(50, 78, 28, 40, 3); g.fill(); }); // big door + white X brace
  g.beginPath(); g.moveTo(52, 80); g.lineTo(76, 116); g.moveTo(76, 80); g.lineTo(52, 116); g.lineWidth = 3; g.strokeStyle = '#fff3cf'; g.stroke();
  return c;
}
function bakeSilo() {
  const [c, g] = cv();
  g.fillStyle = '#c8ccd4'; ol(g, () => { g.beginPath(); g.roundRect(44, 44, 40, 74, 8); g.fill(); }); // ribbed cylinder
  g.fillStyle = '#e8ebf0'; g.fillRect(48, 46, 6, 70); g.fillStyle = '#9aa0ac'; g.fillRect(74, 46, 8, 70); // light + shade
  g.fillStyle = '#8a8f9a'; ol(g, () => { g.beginPath(); g.arc(64, 44, 20, Math.PI, 0); g.closePath(); g.fill(); }); // dome cap
  g.strokeStyle = '#6a6f7a'; g.lineWidth = 2;
  for (const by of [64, 84, 104]) { g.beginPath(); g.moveTo(45, by); g.lineTo(83, by); g.stroke(); } // bands
  return c;
}
function bakeBush() {
  const [c, g] = cv();
  for (const [x, y, r] of [[34, 88, 26], [64, 76, 30], [94, 88, 26], [48, 66, 20], [80, 66, 20]]) {
    disc(g, x, y, r, '#4d8f3a'); g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }
  for (const [x, y, r] of [[52, 66, 8], [76, 72, 7], [64, 58, 6]]) disc(g, x, y, r, '#7cb85e');
  for (const [x, y, col] of [[40, 78, '#ff9ec6'], [58, 84, '#fff'], [72, 64, '#ff9ec6'], [88, 80, '#ffd9e8'], [48, 60, '#fff']]) disc(g, x, y, 3.5, col);
  return c;
}
function bakeHayBale() {
  const [c, g] = cv();
  disc(g, 64, 64, 44, '#d9a441');
  g.lineWidth = 2; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(64, 64, 44, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#a8763e'; g.lineWidth = 2;
  for (const r of [34, 20]) { g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2); g.stroke(); }
  return c;
}

export function bakeAll() {
  const plants = {};
  for (const crop of CROPS) plants[crop.id] = [0, 1, 2, 3].map((s) => bakePlant(crop, s));
  return {
    plants, gardenerIdle: bakeGardener(false), gardenerWatering: bakeGardener(true),
    tree: bakeTree(), appleTree: bakeTree(true), fence: bakeFence(), bee: bakeBee(),
    butterfly: bakeButterfly(), droplet: bakeDroplet(), basket: bakeBasket(),
    windmill: bakeWindmill(), farmhouse: bakeFarmhouse(), barn: bakeBarn(),
    silo: bakeSilo(), bush: bakeBush(), hayBale: bakeHayBale(),
  };
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.spriteBaker = { SPRITE, bakeAll, bakePlant, bakeGardener };
