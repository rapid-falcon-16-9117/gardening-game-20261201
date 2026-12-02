// shots.js — the four screenshot scenes. Each one stages the real game from a
// fresh state with scripted state (no hand-drawn poses): beds hold crops at
// several growth stages, the gardener holds the watering can, the seed and
// harvest inventories are stocked, and the season calendar is on screen.
// cover: spring morning, first watering. water: summer midday, beds half-grown.
// harvest: autumn afternoon, ripe crops and a full basket. winter: winter
// evening, snow, late crops, goal almost reached.
import { createGame, stepGame, CROPS, plotRect, emptyPlot } from './world.js';
import { emptyInput } from './input.js';

const STEP = 1 / 60;

function runSteps(game, n) {
  for (let i = 0; i < n; i += 1) stepGame(game, emptyInput(), STEP);
}

function setPlot(game, bed, plot, cropId, growth, water, weed = false) {
  const p = game.beds[bed].plots[plot];
  p.crop = cropId;
  p.growth = growth;
  p.stage = growth >= 0.8 ? 4 : Math.min(3, Math.floor(growth * 5));
  p.water = water;
  p.weed = weed;
}

function startPlay(game) {
  game.screen = 'play';
  game.messages = [];
  game.tool = 'can'; // watering can in hand in every shot
}

function stockSeeds(game, counts) {
  for (const c of CROPS) game.seeds[c.id] = counts[c.id] ?? 6;
}

function stockHarvest(game, counts) {
  for (const c of CROPS) game.harvest[c.id] = counts[c.id] ?? 0;
}

function waterSplash(game, bed, plot) {
  const r = plotRect(bed, plot);
  game.waterFx.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, t: 0.9 });
  game.player.swingT = 0.35;
}

function stageCover(game) {
  startPlay(game);
  game.day = 2;
  game.clockMin = 550; // 09:10
  game.weather = 'sunny';
  game.coins = 34;
  // bed 1: every stage on show
  setPlot(game, 0, 0, 'tomato', 0.88, 0.9);
  setPlot(game, 0, 1, 'carrot', 0.45, 0.7);
  setPlot(game, 0, 2, 'lettuce', 0.22, 0.5);
  setPlot(game, 0, 3, 'berry', 0.05, 0.4);
  // bed 2
  setPlot(game, 1, 0, 'corn', 0.66, 0.8);
  setPlot(game, 1, 1, 'pumpkin', 0.42, 0.6);
  setPlot(game, 1, 2, 'sunflower', 0.9, 0.9);
  setPlot(game, 1, 3, 'eggplant', 0.25, 0.3);
  // bed 3: young row
  setPlot(game, 2, 0, 'lettuce', 0.15, 0.6);
  setPlot(game, 2, 1, 'carrot', 0.3, 0.5);
  setPlot(game, 2, 2, 'tomato', 0.55, 0.7);
  // bed 4: one weed to show the system
  setPlot(game, 3, 0, 'berry', 0.6, 0.8, true);
  setPlot(game, 3, 1, 'corn', 0.35, 0.4);
  stockSeeds(game, { tomato: 5, carrot: 6, pumpkin: 4, corn: 5, berry: 6, lettuce: 7, sunflower: 4, eggplant: 3 });
  stockHarvest(game, { tomato: 2, carrot: 1 });
  game.player.x = 470;
  game.player.y = 330;
  game.player.facing = 1;
  waterSplash(game, 0, 1);
  game.messages.push({ text: 'Watered. Watch it grow!', t: 6 });
  runSteps(game, 20);
}

function stageWater(game) {
  startPlay(game);
  game.day = 5;
  game.clockMin = 820; // 13:40
  game.weather = 'sunny';
  game.coins = 71;
  setPlot(game, 0, 0, 'tomato', 0.95, 1);
  setPlot(game, 0, 1, 'tomato', 0.7, 0.9);
  setPlot(game, 0, 2, 'carrot', 0.85, 1);
  setPlot(game, 0, 3, 'berry', 0.6, 0.8);
  setPlot(game, 1, 0, 'corn', 0.92, 1);
  setPlot(game, 1, 1, 'corn', 0.55, 0.7);
  setPlot(game, 1, 2, 'sunflower', 0.88, 0.9);
  setPlot(game, 1, 3, 'pumpkin', 0.5, 0.6);
  setPlot(game, 2, 0, 'eggplant', 0.82, 0.9);
  setPlot(game, 2, 1, 'eggplant', 0.4, 0.5);
  setPlot(game, 2, 2, 'lettuce', 0.95, 1);
  setPlot(game, 2, 3, 'lettuce', 0.3, 0.4);
  setPlot(game, 3, 0, 'berry', 0.9, 1);
  setPlot(game, 3, 1, 'carrot', 0.65, 0.8);
  setPlot(game, 4, 0, 'pumpkin', 0.7, 0.85);
  setPlot(game, 4, 1, 'sunflower', 0.45, 0.6);
  stockSeeds(game, { tomato: 3, carrot: 4, pumpkin: 2, corn: 3, berry: 4, lettuce: 5, sunflower: 3, eggplant: 2 });
  stockHarvest(game, { tomato: 4, carrot: 3, lettuce: 2, berry: 1 });
  game.stats.planted = 18;
  game.stats.watered = 24;
  game.stats.harvested = 10;
  game.player.x = 640;
  game.player.y = 300;
  game.player.facing = -1;
  waterSplash(game, 1, 0);
  game.messages.push({ text: 'Summer sun — crops grow 1.25× faster!', t: 6 });
  runSteps(game, 20);
}

function stageHarvest(game) {
  startPlay(game);
  game.day = 8;
  game.clockMin = 980; // 16:20
  game.weather = 'sunny';
  game.coins = 118;
  setPlot(game, 0, 0, 'pumpkin', 0.95, 0.8);
  setPlot(game, 0, 1, 'pumpkin', 0.9, 0.7);
  setPlot(game, 0, 2, 'eggplant', 0.92, 0.8);
  setPlot(game, 0, 3, 'tomato', 0.85, 0.6);
  setPlot(game, 1, 0, 'corn', 0.9, 0.7);
  setPlot(game, 1, 1, 'sunflower', 0.95, 0.8);
  setPlot(game, 1, 2, 'berry', 0.88, 0.7);
  setPlot(game, 1, 3, 'carrot', 0.6, 0.5);
  setPlot(game, 2, 0, 'pumpkin', 0.5, 0.6);
  setPlot(game, 2, 1, 'lettuce', 0.9, 0.9);
  setPlot(game, 2, 2, 'tomato', 0.45, 0.5);
  setPlot(game, 3, 0, 'eggplant', 0.55, 0.6);
  setPlot(game, 3, 1, 'corn', 0.35, 0.4);
  setPlot(game, 4, 0, 'berry', 0.3, 0.5);
  stockSeeds(game, { tomato: 2, carrot: 3, pumpkin: 1, corn: 2, berry: 3, lettuce: 4, sunflower: 2, eggplant: 1 });
  stockHarvest(game, { tomato: 6, carrot: 5, pumpkin: 3, corn: 4, berry: 4, lettuce: 3, sunflower: 2, eggplant: 2 });
  game.stats.planted = 31;
  game.stats.watered = 47;
  game.stats.harvested = 29;
  game.stats.earned = 96;
  game.player.x = 560;
  game.player.y = 330;
  game.player.facing = 1;
  waterSplash(game, 0, 2);
  game.messages.push({ text: 'Harvested a Pumpkin! Sell it with S.', t: 6 });
  runSteps(game, 20);
}

function stageWinter(game) {
  startPlay(game);
  game.day = 11;
  game.clockMin = 1085; // 18:05
  game.weather = 'snow';
  game.coins = 141;
  setPlot(game, 0, 0, 'pumpkin', 0.9, 0.5);
  setPlot(game, 0, 1, 'eggplant', 0.85, 0.4);
  setPlot(game, 0, 2, 'carrot', 0.7, 0.5);
  setPlot(game, 0, 3, 'lettuce', 0.5, 0.4);
  setPlot(game, 1, 0, 'corn', 0.82, 0.5);
  setPlot(game, 1, 1, 'tomato', 0.6, 0.4);
  setPlot(game, 1, 2, 'sunflower', 0.88, 0.6);
  setPlot(game, 1, 3, 'berry', 0.4, 0.3);
  setPlot(game, 2, 0, 'pumpkin', 0.65, 0.5);
  setPlot(game, 2, 1, 'lettuce', 0.9, 0.6);
  setPlot(game, 3, 0, 'carrot', 0.9, 0.7);
  setPlot(game, 3, 1, 'berry', 0.55, 0.4);
  setPlot(game, 4, 0, 'eggplant', 0.3, 0.3);
  stockSeeds(game, { tomato: 1, carrot: 2, pumpkin: 1, corn: 1, berry: 2, lettuce: 3, sunflower: 1, eggplant: 1 });
  stockHarvest(game, { tomato: 8, carrot: 7, pumpkin: 5, corn: 6, berry: 5, lettuce: 6, sunflower: 4, eggplant: 4 });
  game.stats.planted = 42;
  game.stats.watered = 68;
  game.stats.harvested = 45;
  game.stats.earned = 121;
  game.stats.weedsRemoved = 6;
  game.player.x = 700;
  game.player.y = 330;
  game.player.facing = -1;
  waterSplash(game, 1, 2);
  game.messages.push({ text: 'Snow is falling. Growth is slow in winter.', t: 6 });
  runSteps(game, 20);
}

const SCENES = { cover: stageCover, water: stageWater, harvest: stageHarvest, winter: stageWinter };

export function stageScene(game, name) {
  const fn = SCENES[name];
  if (!fn) throw new Error(`unknown shot scene: ${name}`);
  fn(game);
}

// Re-exported for tests: a fresh game staged into a scene, without a browser.
export function stagedGame(seed, name) {
  const game = createGame(seed);
  stageScene(game, name);
  return game;
}
