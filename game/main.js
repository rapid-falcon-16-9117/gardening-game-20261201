// main.js — Sunnybrook Garden bootstrap: loop, input wiring, shot scenes.
import { createGame, stepGame, applyTool, buySeeds, sellHarvest, debugState, plotRect, bedRect, toolButtonRect, sellButtonRect, seedRowRect, pointInRect, CROPS, TOOLS } from './world.js';
import { render } from './render.js';
import { createInput, emptyInput } from './input.js';
import { sfx } from './audio.js';
import { stageScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1');
const shot = params.get('shot');
const game = createGame(seed);
const ctl = createInput();

window.__GAME_DEBUG__ = () => debugState(game);
window.__SHOT_READY__ = false;

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
}

function useToolAt(x, y) {
  // seed rows
  for (let i = 0; i < CROPS.length; i += 1) {
    if (pointInRect(x, y, seedRowRect(i))) {
      game.selectedSeed = i;
      return;
    }
  }
  // tool buttons
  for (let i = 0; i < TOOLS.length; i += 1) {
    if (pointInRect(x, y, toolButtonRect(i))) {
      game.tool = TOOLS[i].id;
      return;
    }
  }
  // sell button
  if (pointInRect(x, y, sellButtonRect())) {
    const ev = sellHarvest(game);
    if (ev === 'sell') sfx.sell();
    else sfx.error();
    if (game.screen === 'win') sfx.win();
    return;
  }
  // plots
  for (let b = 0; b < 6; b += 1) {
    for (let p = 0; p < 4; p += 1) {
      if (pointInRect(x, y, plotRect(b, p))) {
        game.player.swingT = 0.35;
        const ev = applyTool(game, b, p);
        if (ev === 'plant') sfx.plant();
        else if (ev === 'water') sfx.water();
        else if (ev === 'harvest') sfx.harvest();
        else if (ev === 'weed') sfx.weed();
        else if (ev === 'error') sfx.error();
        // walk the gardener next to the plot they just worked
        const r = plotRect(b, p);
        game.player.x = Math.max(215, Math.min(1065, r.x + r.w / 2));
        game.player.y = Math.max(105, Math.min(620, r.y + r.h + 42));
        return;
      }
    }
  }
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  ctl.mouseMove(p.x, p.y);
});
canvas.addEventListener('click', (e) => {
  const p = canvasPos(e);
  if (game.screen !== 'play') return;
  useToolAt(p.x, p.y);
});

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  ctl.keyDown(e.code);
  if (e.code === 'Enter' && game.screen === 'title') {
    game.screen = 'play';
    game.messages = [];
  }
  if ((e.code === 'KeyR') && (game.screen === 'win' || game.screen === 'lose')) {
    const fresh = createGame(seed);
    Object.assign(game, fresh);
    game.screen = 'play';
  }
  if (game.screen !== 'play') return;
  if (e.code === 'Digit1') game.tool = 'trowel';
  if (e.code === 'Digit2') game.tool = 'can';
  if (e.code === 'Digit3') game.tool = 'shears';
  if (e.code === 'KeyQ') game.selectedSeed = (game.selectedSeed + CROPS.length - 1) % CROPS.length;
  if (e.code === 'KeyE') game.selectedSeed = (game.selectedSeed + 1) % CROPS.length;
  if (e.code === 'KeyB') {
    const ev = buySeeds(game);
    if (ev === 'buy') sfx.buy(); else sfx.error();
  }
  if (e.code === 'KeyS') {
    const ev = sellHarvest(game);
    if (ev === 'sell') sfx.sell(); else sfx.error();
    if (game.screen === 'win') sfx.win();
  }
});
window.addEventListener('keyup', (e) => ctl.keyUp(e.code));

// Deterministic screenshot scenes: stage the real game, then signal ready.
if (shot) {
  stageScene(game, shot);
  // render a few frames so water droplets / sparkles settle, then signal
  let frames = 0;
  const warm = () => {
    stepGame(game, emptyInput(), 1 / 60);
    render(ctx, game);
    frames += 1;
    if (frames < 3) requestAnimationFrame(warm);
    else window.__SHOT_READY__ = true;
  };
  requestAnimationFrame(warm);
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepGame(game, ctl.input, dt);
    render(ctx, game);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
