// 8-hudAndInventory.js — clicks and keys: the Seed & Harvest Inventory is
// click-responsive, and so is everything else on screen.
//   seed card click -> select that seed (or buy one more if the pouch is empty)
//   plot click      -> harvest if ripe, else plant the selected seed
//   WATER           -> water all three beds (the can animation plays)
//   NEXT DAY        -> end the day, grow, save
//   SELL HARVEST    -> basket to coins + festival score
//   ALMANAC / A     -> open or close the almanac overlay
//   SOUND           -> mute / unmute the synth
//   1-5 select a seed, W water, N next day, S sell, R restart (after festival)
import { CROPS, cropById } from './1-cropCatalog.js';
import { buySeed, harvest, plant, sellHarvest, water, endDay, saveGame, newGame } from './4-gardenGrid.js';
import { layout } from './6-gardenRenderer.js';

export function newUi() {
  return {
    selectedSeed: 'sunpetal', almanacOpen: false, waterAnim: 0,
    toast: null, toastUntil: 0, soundOn: true,
    hoverButton: null, hoverPlot: null, hoverSeed: null,
  };
}

function toast(ui, text, t) {
  ui.toast = { text, until: t + 2.6 };
}

function inside(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

export function createHud(state, audio) {
  const ui = newUi();
  const L = layout();
  let current = state;

  function setState(s) { current = s; }

  function doWater(t) {
    for (let b = 0; b < 3; b++) water(current, b);
    ui.waterAnim = 1;
    audio.play('water');
    toast(ui, 'Watered all beds — moisture up, soil happy', t);
  }

  function doNextDay(t) {
    const res = endDay(current);
    saveGame(current);
    audio.play(res.festival ? (res.won ? 'win' : 'lose') : 'day');
    if (res.festival) {
      toast(ui, res.won ? `Festival! Grade ${res.grade} — value ${res.value}` : 'Festival over — below the goal', t);
    } else {
      toast(ui, `Day ${res.day} — ${res.weather}. Saved.`, t);
    }
  }

  function doSell(t) {
    const res = sellHarvest(current);
    if (res.value > 0) {
      audio.play('sell');
      toast(ui, `Sold the harvest for ${res.value} coins — festival ${current.festivalValue}`, t);
    } else {
      toast(ui, 'Basket is empty — harvest ripe crops first', t);
    }
  }

  function clickSeed(card, t) {
    const crop = cropById(card.cropId);
    if (current.seeds[card.cropId] > 0) {
      ui.selectedSeed = card.cropId;
      audio.play('click');
      toast(ui, `${crop.name} selected — click a plot to plant it`, t);
      return;
    }
    const res = buySeed(current, card.cropId, 1);
    if (res.ok) {
      ui.selectedSeed = card.cropId;
      audio.play('buy');
      toast(ui, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins`, t);
    } else {
      audio.play('deny');
      toast(ui, `Not enough coins for ${crop.name} seeds — sell the harvest first`, t);
    }
  }

  function clickPlot(region, t) {
    const plot = current.beds[region.bed].plots[region.plot];
    if (ui.almanacOpen) return;
    if (plot.cropId && plot.progress >= 1) {
      const res = harvest(current, region.bed, region.plot);
      if (res.ok) {
        audio.play('harvest');
        toast(ui, `Harvested ${cropById(res.cropId).name}${res.pollinated ? ' — x2 POLLINATED!' : ''} (+${res.value})`, t);
      }
      return;
    }
    if (plot.cropId) {
      toast(ui, 'Still growing — water it and wait for tomorrow', t);
      return;
    }
    const res = plant(current, region.bed, region.plot, ui.selectedSeed);
    if (res.ok) {
      audio.play('plant');
      toast(ui, `Planted ${cropById(ui.selectedSeed).name} in bed ${region.bed + 1}`, t);
    } else {
      audio.play('deny');
      toast(ui, res.why === 'no seeds' ? `No ${cropById(ui.selectedSeed).name} seeds — click its card to buy` : 'That plot is busy', t);
    }
  }

  function handleClick(x, y, t) {
    if (ui.almanacOpen) { ui.almanacOpen = false; return; }
    for (const b of L.buttons) {
      if (!inside(x, y, b)) continue;
      if (b.id === 'water') return doWater(t);
      if (b.id === 'nextday') return doNextDay(t);
      if (b.id === 'sell') return doSell(t);
      if (b.id === 'almanac') { ui.almanacOpen = true; audio.play('click'); return; }
      if (b.id === 'sound') { ui.soundOn = !ui.soundOn; audio.setEnabled(ui.soundOn); return; }
      if (b.id === 'save') { saveGame(current); toast(ui, `Saved — Day ${current.day} of 36`, t); return; }
    }
    for (const card of L.seedCards) if (inside(x, y, card)) return clickSeed(card, t);
    for (const region of L.plots) if (inside(x, y, region)) return clickPlot(region, t);
  }

  function handleMove(x, y) {
    ui.hoverButton = null; ui.hoverPlot = null; ui.hoverSeed = null;
    for (const b of L.buttons) if (inside(x, y, b)) ui.hoverButton = b.id;
    for (const region of L.plots) if (inside(x, y, region)) ui.hoverPlot = region;
    for (const card of L.seedCards) if (inside(x, y, card)) ui.hoverSeed = card.cropId;
  }

  function handleKey(key, t) {
    const k = key.toLowerCase();
    if (k === 'a' || k === 'escape') { ui.almanacOpen = !ui.almanacOpen; return; }
    if (ui.almanacOpen) return;
    if (k >= '1' && k <= '5') {
      const crop = CROPS[Number(k) - 1];
      ui.selectedSeed = crop.id;
      toast(ui, `${crop.name} selected — click a plot to plant it`, t);
      return;
    }
    if (k === 'w') return doWater(t);
    if (k === 'n') return doNextDay(t);
    if (k === 's') return doSell(t);
    if (k === 'r' && (current.won || current.lost)) {
      const fresh = newGame(current.seed);
      setState(fresh);
      toast(ui, 'A new 36-day season begins', t);
    }
  }

  function update(dt) {
    if (ui.waterAnim > 0) ui.waterAnim = Math.max(0, ui.waterAnim - dt / 1.1);
  }

  return { ui, setState, handleClick, handleMove, handleKey, update, getState: () => current };
}

const G = typeof globalThis !== 'undefined' ? globalThis : self;
G.TA = G.TA || {};
G.TA.hudAndInventory = { newUi, createHud };
