// world.js — Sunnybrook Garden: data, layout and rules (no rendering here).
// Original game: plant, water and harvest 8 crops across 4 seasons in 12 days.

export const CROPS = [
  { id: 'tomato', name: 'Tomato', seed: 3, price: 8, growDays: 2, season: 'Summer', color: '#e23b2e', leaf: '#2e7d32', fruit: 'round' },
  { id: 'carrot', name: 'Carrot', seed: 2, price: 5, growDays: 2, season: 'Spring', color: '#f47c20', leaf: '#43a047', fruit: 'cone' },
  { id: 'pumpkin', name: 'Pumpkin', seed: 4, price: 12, growDays: 3, season: 'Autumn', color: '#ff8c1a', leaf: '#558b2f', fruit: 'round' },
  { id: 'corn', name: 'Corn', seed: 3, price: 9, growDays: 3, season: 'Summer', color: '#ffd54f', leaf: '#7cb342', fruit: 'tall' },
  { id: 'berry', name: 'Strawberry', seed: 4, price: 10, growDays: 2, season: 'Spring', color: '#e91e63', leaf: '#388e3c', fruit: 'round' },
  { id: 'lettuce', name: 'Lettuce', seed: 2, price: 4, growDays: 1, season: 'Spring', color: '#8bc34a', leaf: '#689f38', fruit: 'leaf' },
  { id: 'sunflower', name: 'Sunflower', seed: 3, price: 7, growDays: 3, season: 'Summer', color: '#ffeb3b', leaf: '#33691e', fruit: 'tall' },
  { id: 'eggplant', name: 'Eggplant', seed: 4, price: 11, growDays: 3, season: 'Autumn', color: '#7b1fa2', leaf: '#2e7d32', fruit: 'round' },
];

export const SEASONS = [
  { name: 'Spring', color: '#81c784', mult: 1.0, sky: '#bfe3c0' },
  { name: 'Summer', color: '#ffb74d', mult: 1.25, sky: '#cfe8a8' },
  { name: 'Autumn', color: '#ff8a65', mult: 1.0, sky: '#e8d5a8' },
  { name: 'Winter', color: '#90caf9', mult: 0.6, sky: '#dfe9f2' },
];

export const DAYS_PER_SEASON = 3;
export const TOTAL_DAYS = 12;
export const GOAL_COINS = 150;
export const DAY_SECONDS = 100; // one in-game day lasts 100 real seconds
export const DAY_START_MIN = 360; // 06:00
export const DAY_END_MIN = 1200; // 20:00
export const TOOLS = [
  { id: 'trowel', name: 'Trowel', key: '1', hint: 'plant / weed' },
  { id: 'can', name: 'Watering Can', key: '2', hint: 'water' },
  { id: 'shears', name: 'Shears', key: '3', hint: 'harvest / weed' },
];

// ---- layout (shared by render + input hit-testing) ----
export const VIEW = { w: 1280, h: 720 };
export const BED = { x0: 200, y0: 100, w: 280, h: 215, gapX: 14, gapY: 16, margin: 12 };
export const PANEL = { left: { x: 8, y: 64, w: 184, h: 556 }, right: { x: 1085, y: 64, w: 187, h: 556 } };
export const TOPBAR = { h: 56 };
export const BOTTOMBAR = { y: 632, h: 80 };

export function bedRect(i) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return { x: BED.x0 + col * (BED.w + BED.gapX), y: BED.y0 + row * (BED.h + BED.gapY), w: BED.w, h: BED.h };
}

export function plotRect(bedIdx, plotIdx) {
  const b = bedRect(bedIdx);
  const pw = (b.w - BED.margin * 3) / 2;
  const ph = (b.h - BED.margin * 3) / 2;
  const col = plotIdx % 2;
  const row = Math.floor(plotIdx / 2);
  return { x: b.x + BED.margin + col * (pw + BED.margin), y: b.y + BED.margin + row * (ph + BED.margin), w: pw, h: ph };
}

export function toolButtonRect(i) {
  return { x: 210 + i * 150, y: BOTTOMBAR.y + 10, w: 138, h: 58 };
}

export function sellButtonRect() {
  return { x: PANEL.right.x + 10, y: PANEL.right.y + PANEL.right.h - 52, w: PANEL.right.w - 20, h: 38 };
}

export function seedRowRect(i) {
  return { x: PANEL.left.x + 8, y: PANEL.left.y + 34 + i * 30, w: PANEL.left.w - 16, h: 27 };
}

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

// ---- deterministic RNG ----
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function clockText(min) {
  const h = Math.floor(min / 60);
  const m = Math.floor(min % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function emptyPlot() {
  return { crop: null, stage: 0, growth: 0, water: 0, weed: false };
}

export function createGame(seed) {
  const rng = mulberry32(seed);
  const beds = [];
  for (let i = 0; i < 6; i += 1) {
    const plots = [];
    for (let j = 0; j < 4; j += 1) plots.push(emptyPlot());
    beds.push({ plots });
  }
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) { seeds[c.id] = 6; harvest[c.id] = 0; }
  return {
    seed, rng,
    screen: 'title', // title | play | win | lose
    day: 1,
    clockMin: DAY_START_MIN,
    coins: 20,
    goal: GOAL_COINS,
    tool: 'can',
    selectedSeed: 0,
    seeds, harvest,
    beds,
    player: { x: 640, y: 610, facing: 1, moving: false, swingT: 0 },
    weather: 'sunny', // sunny | rain | snow
    rainT: 0,
    weedTimer: 18,
    bees: [
      { x: 320, y: 180, a: 0.4, s: 0.9 },
      { x: 700, y: 320, a: 2.1, s: 1.1 },
      { x: 980, y: 200, a: 4.4, s: 0.8 },
    ],
    messages: [],
    waterFx: [], // {x, y, t}
    stats: { planted: 0, watered: 0, harvested: 0, weedsRemoved: 0, earned: 0, sold: 0 },
    elapsed: 0,
    over: false,
  };
}

export function addMessage(game, text) {
  game.messages.push({ text, t: 6 });
  if (game.messages.length > 3) game.messages.shift();
}

export function growthRate(game, plot) {
  const crop = cropById(plot.crop);
  const season = seasonOfDay(game.day);
  let rate = 1 / (crop.growDays * DAY_SECONDS);
  rate *= season.mult;
  if (crop.season === season.name) rate *= 1.5;
  return rate;
}

export function stageOf(plot) {
  if (!plot.crop) return 0;
  if (plot.growth >= 0.8) return 4;
  return Math.min(3, Math.floor(plot.growth * 5));
}

// Apply the current tool to a plot. Returns a short event name for sound/feedback.
export function applyTool(game, bedIdx, plotIdx) {
  const plot = game.beds[bedIdx].plots[plotIdx];
  const tool = game.tool;
  if (tool === 'trowel') {
    if (plot.weed) {
      plot.weed = false;
      game.stats.weedsRemoved += 1;
      addMessage(game, 'Weed pulled out.');
      return 'weed';
    }
    if (plot.crop) { addMessage(game, 'That plot is already planted.'); return 'error'; }
    const crop = CROPS[game.selectedSeed];
    if (game.seeds[crop.id] <= 0) { addMessage(game, `No ${crop.name} seeds left — press B to buy.`); return 'error'; }
    game.seeds[crop.id] -= 1;
    plot.crop = crop.id; plot.growth = 0; plot.stage = 0; plot.water = 0.3;
    game.stats.planted += 1;
    addMessage(game, `${crop.name} planted. Water it!`);
    return 'plant';
  }
  if (tool === 'can') {
    if (!plot.crop) { addMessage(game, 'Nothing planted here to water.'); return 'error'; }
    if (plot.water > 0.95) { addMessage(game, 'Already soaked.'); return 'error'; }
    plot.water = 1;
    game.stats.watered += 1;
    const r = plotRect(bedIdx, plotIdx);
    game.waterFx.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, t: 0.9 });
    addMessage(game, 'Watered. Watch it grow!');
    return 'water';
  }
  // shears
  if (plot.weed) {
    plot.weed = false;
    game.stats.weedsRemoved += 1;
    addMessage(game, 'Weed cut away.');
    return 'weed';
  }
  if (!plot.crop) { addMessage(game, 'Nothing to harvest here.'); return 'error'; }
  if (stageOf(plot) < 4) { addMessage(game, `${cropById(plot.crop).name} is not ripe yet (stage ${stageOf(plot)}/4).`); return 'error'; }
  const crop = cropById(plot.crop);
  game.harvest[crop.id] += 1;
  game.stats.harvested += 1;
  game.beds[bedIdx].plots[plotIdx] = emptyPlot();
  addMessage(game, `Harvested a ${crop.name}! Sell it with S.`);
  return 'harvest';
}

export function buySeeds(game) {
  const crop = CROPS[game.selectedSeed];
  if (game.coins < crop.seed) { addMessage(game, `Not enough coins for ${crop.name} seeds (${crop.seed}c).`); return 'error'; }
  game.coins -= crop.seed;
  game.seeds[crop.id] += 3;
  addMessage(game, `Bought 3 ${crop.name} seeds for ${crop.seed} coins.`);
  return 'buy';
}

export function sellHarvest(game) {
  let total = 0;
  let count = 0;
  for (const c of CROPS) {
    const n = game.harvest[c.id];
    if (n > 0) { total += n * c.price; count += n; game.harvest[c.id] = 0; }
  }
  if (count === 0) { addMessage(game, 'Harvest basket is empty — nothing to sell.'); return 'error'; }
  game.coins += total;
  game.stats.earned += total;
  game.stats.sold += count;
  addMessage(game, `Sold ${count} crops for ${total} coins!`);
  if (game.coins >= game.goal && game.screen === 'play') {
    game.screen = 'win';
    game.over = true;
  }
  return 'sell';
}

function rollWeather(game) {
  const r = game.rng();
  const season = seasonOfDay(game.day);
  if (season.name === 'Winter') {
    game.weather = r < 0.3 ? 'snow' : 'sunny';
  } else {
    game.weather = r < 0.25 ? 'rain' : 'sunny';
  }
  if (game.weather === 'rain') {
    for (const bed of game.beds) for (const p of bed.plots) if (p.crop) p.water = 1;
    addMessage(game, 'Rain! Every planted plot is watered for free.');
  } else if (game.weather === 'snow') {
    addMessage(game, 'Snow is falling. Growth is slow in winter.');
  }
}

function nextDay(game) {
  game.day += 1;
  game.clockMin = DAY_START_MIN;
  if (game.day > TOTAL_DAYS) {
    game.screen = game.coins >= game.goal ? 'win' : 'lose';
    game.over = true;
    return;
  }
  rollWeather(game);
  const season = seasonOfDay(game.day);
  addMessage(game, `Day ${game.day} — ${season.name}, day ${dayInSeason(game.day)} of ${DAYS_PER_SEASON}.`);
}

function spawnWeed(game) {
  const planted = [];
  for (let b = 0; b < 6; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      const plot = game.beds[b].plots[p];
      if (plot.crop && !plot.weed) planted.push([b, p]);
    }
  }
  const weeds = game.beds.flatMap((bed) => bed.plots).filter((p) => p.weed).length;
  if (planted.length === 0 || weeds >= 4) return;
  const [b, p] = planted[Math.floor(game.rng() * planted.length)];
  game.beds[b].plots[p].weed = true;
  addMessage(game, 'A weed sprouted! Pull it with the trowel or shears.');
}

export function stepGame(game, input, dt) {
  game.elapsed += dt;
  for (const m of game.messages) m.t -= dt;
  game.messages = game.messages.filter((m) => m.t > 0);
  for (const fx of game.waterFx) fx.t -= dt;
  game.waterFx = game.waterFx.filter((fx) => fx.t > 0);
  if (game.screen !== 'play') return;

  // clock + day rollover
  game.clockMin += dt * ((DAY_END_MIN - DAY_START_MIN) / DAY_SECONDS);
  if (game.clockMin >= DAY_END_MIN) nextDay(game);
  if (game.screen !== 'play') return;

  // growth + water decay
  for (const bed of game.beds) {
    for (const plot of bed.plots) {
      if (!plot.crop || plot.weed) continue;
      if (plot.water > 0) {
        plot.growth = Math.min(1, plot.growth + growthRate(game, plot) * dt);
        plot.stage = stageOf(plot);
      }
      plot.water = Math.max(0, plot.water - dt * 0.008);
    }
  }

  // weeds
  game.weedTimer -= dt;
  if (game.weedTimer <= 0) { spawnWeed(game); game.weedTimer = 16 + game.rng() * 14; }

  // bees drift
  for (const bee of game.bees) {
    bee.a += dt * bee.s * 0.6;
    bee.x += Math.cos(bee.a) * 26 * dt;
    bee.y += Math.sin(bee.a * 1.3) * 18 * dt;
    bee.x = Math.max(210, Math.min(1060, bee.x));
    bee.y = Math.max(110, Math.min(580, bee.y));
  }

  // player movement
  const speed = 230;
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    game.player.x = Math.max(215, Math.min(1065, game.player.x + (dx / len) * speed * dt));
    game.player.y = Math.max(105, Math.min(620, game.player.y + (dy / len) * speed * dt));
    game.player.facing = dx < 0 ? -1 : dx > 0 ? 1 : game.player.facing;
    game.player.moving = true;
  } else {
    game.player.moving = false;
  }
  if (game.player.swingT > 0) game.player.swingT -= dt;
}

export function debugState(game) {
  const planted = game.beds.flatMap((b) => b.plots).filter((p) => p.crop).length;
  const ready = game.beds.flatMap((b) => b.plots).filter((p) => p.crop && stageOf(p) === 4).length;
  const stages = [...new Set(game.beds.flatMap((b) => b.plots).filter((p) => p.crop).map((p) => stageOf(p)))].sort();
  return {
    screen: game.screen,
    day: game.day,
    season: seasonOfDay(game.day).name,
    clock: clockText(game.clockMin),
    weather: game.weather,
    coins: game.coins,
    goal: game.goal,
    tool: game.tool,
    selectedSeed: CROPS[game.selectedSeed].name,
    seeds: game.seeds,
    harvest: game.harvest,
    planted, ready, stages,
    stats: game.stats,
  };
}
