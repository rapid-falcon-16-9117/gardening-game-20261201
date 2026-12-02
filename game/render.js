// render.js — all canvas drawing for Sunnybrook Garden (1280x720).
import {
  CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, VIEW,
  BED, PANEL, TOPBAR, BOTTOMBAR,
  bedRect, plotRect, toolButtonRect, sellButtonRect, seedRowRect,
  cropById, seasonOfDay, dayInSeason, clockText, stageOf, pointInRect,
} from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawCrop(ctx, plot, r) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const crop = cropById(plot.crop);
  const stage = stageOf(plot);
  // soil
  ctx.fillStyle = plot.water > 0.5 ? '#5d3a1e' : plot.water > 0.15 ? '#6e4525' : '#8a5a30';
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // dry cracks (planted plots only)
  if (plot.crop && plot.water <= 0.15 && stage < 4) {
    ctx.strokeStyle = 'rgba(60,30,10,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r.x + 18, r.y + 14); ctx.lineTo(r.x + 34, r.y + 30); ctx.lineTo(r.x + 26, r.y + 44);
    ctx.moveTo(r.x + r.w - 22, r.y + 18); ctx.lineTo(r.x + r.w - 40, r.y + 36);
    ctx.stroke();
  }
  if (!crop) {
    // empty plot: faint seed dots
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (const [dx, dy] of [[-14, -8], [0, 6], [14, -6]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const leaf = crop.leaf;
  const col = crop.color;
  if (stage === 0) {
    ctx.fillStyle = '#d9c08a';
    for (const [dx, dy] of [[-12, -6], [2, 8], [14, -8]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy - 6); ctx.stroke();
    ctx.fillStyle = '#7cc46a';
    ctx.beginPath(); ctx.ellipse(cx - 7, cy - 6, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 7, cy - 6, 8, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy + 12); ctx.lineTo(cx, cy - 10); ctx.stroke();
    ctx.fillStyle = '#66bb5e';
    for (const [dx, dy, rot] of [[-11, -8, -0.6], [11, -8, 0.6], [0, -16, 0]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 10, 5, rot, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 3) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy + 16); ctx.lineTo(cx, cy - 14); ctx.stroke();
    ctx.fillStyle = '#57ab4e';
    for (const [dx, dy, rot] of [[-15, -10, -0.7], [15, -10, 0.7], [-7, -20, -0.3], [8, -20, 0.3]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 12, 6, rot, 0, Math.PI * 2); ctx.fill();
    }
    // buds
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(cx - 6, cy - 22, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 8, cy - 18, 3.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // ready: full plant + fruit + sparkle
    ctx.strokeStyle = leaf; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx, cy + 18); ctx.lineTo(cx, cy - 12); ctx.stroke();
    ctx.fillStyle = '#4e9c46';
    for (const [dx, dy, rot] of [[-17, -8, -0.7], [17, -8, 0.7], [-8, -22, -0.3], [9, -22, 0.3]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 13, 7, rot, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = col;
    if (crop.fruit === 'cone') {
      ctx.beginPath(); ctx.moveTo(cx - 8, cy - 26); ctx.lineTo(cx + 8, cy - 26); ctx.lineTo(cx, cy - 6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 16, cy - 14); ctx.lineTo(cx + 16, cy - 14); ctx.lineTo(cx, cy + 6); ctx.closePath(); ctx.fill();
    } else if (crop.fruit === 'tall') {
      ctx.fillStyle = '#c9a227';
      rr(ctx, cx - 7, cy - 34, 14, 26, 5); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(cx, cy - 38, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8d6e00';
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 8, cy - 38 + Math.sin(a) * 8, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (crop.fruit === 'leaf') {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(cx, cy - 18, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy - 26, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      for (const [dx, dy, rad] of [[-11, -20, 7], [10, -24, 7], [0, -12, 8]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(cx + dx - 2.5, cy + dy - 2.5, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col;
      }
    }
    // ripe sparkle
    ctx.strokeStyle = '#fff8c9';
    ctx.lineWidth = 2;
    const sx = cx + 24;
    const sy = cy - 30;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 6); ctx.lineTo(sx, sy + 6);
    ctx.moveTo(sx - 6, sy); ctx.lineTo(sx + 6, sy);
    ctx.stroke();
  }
  // water droplet marker on freshly watered plots
  if (plot.water > 0.5 && stage < 4) {
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath(); ctx.arc(r.x + r.w - 12, r.y + 12, 5, 0, Math.PI * 2); ctx.fill();
  }
  // weed
  if (plot.weed) {
    ctx.strokeStyle = '#9e9d24'; ctx.lineWidth = 3;
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10);
      ctx.quadraticCurveTo(cx + Math.sin(a) * 14, cy - 6, cx + Math.sin(a) * 20, cy - 20);
      ctx.stroke();
    }
    ctx.fillStyle = '#c62828';
    ctx.beginPath(); ctx.arc(r.x + r.w - 12, r.y + r.h - 12, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, '!', r.x + r.w - 12, r.y + r.h - 11, 13, '#fff', 'center', true);
  }
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const bob = p.moving ? Math.sin(game.elapsed * 14) * 2 : 0;
  const x = p.x;
  const y = p.y + bob;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, p.y + 26, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  // body (overalls)
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, x - 13, y - 6, 26, 30, 9); ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(x - 13, y + 8, 26, 5); // belt
  // head + straw hat
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(x, y - 16, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.ellipse(x, y - 23, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d4a017';
  ctx.beginPath(); ctx.arc(x, y - 24, 10, Math.PI, 0); ctx.fill();
  // arm + tool in hand
  const handX = x + 16 * p.facing;
  const handY = y + 2;
  ctx.strokeStyle = '#f2c89b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 8 * p.facing, y + 2); ctx.lineTo(handX, handY); ctx.stroke();
  if (game.tool === 'can') {
    // watering can: blue body, spout, handle
    ctx.fillStyle = '#2f7fc2';
    rr(ctx, handX - 2, handY - 8, 20, 16, 4); ctx.fill();
    ctx.fillStyle = '#2568a0';
    ctx.beginPath(); ctx.moveTo(handX + 16, handY - 2); ctx.lineTo(handX + 30, handY + 6); ctx.lineTo(handX + 30, handY + 10); ctx.lineTo(handX + 16, handY + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1d4e79'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(handX - 2, handY, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    // spout tip
    ctx.fillStyle = '#9fd8f5';
    ctx.beginPath(); ctx.arc(handX + 31, handY + 8, 3, 0, Math.PI * 2); ctx.fill();
  } else if (game.tool === 'trowel') {
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 14 * p.facing, handY + 10); ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath(); ctx.moveTo(handX + 14 * p.facing, handY + 10); ctx.lineTo(handX + 26 * p.facing, handY + 4); ctx.lineTo(handX + 24 * p.facing, handY + 16); ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#78909c'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 14 * p.facing, handY - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 14 * p.facing, handY + 8); ctx.stroke();
    ctx.fillStyle = '#546e7a';
    ctx.beginPath(); ctx.arc(handX + 15 * p.facing, handY, 3, 0, Math.PI * 2); ctx.fill();
  }
  // water droplets while watering
  for (const fx of game.waterFx) {
    const a = fx.t / 0.9;
    ctx.fillStyle = `rgba(79,195,247,${0.4 + 0.6 * a})`;
    for (let i = 0; i < 7; i += 1) {
      const dx = (i - 3) * 7;
      const dy = (1 - a) * 34 + ((i * 13) % 10);
      ctx.beginPath(); ctx.arc(fx.x + dx, fx.y - dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawTopBar(ctx, game) {
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, 0, VIEW.w, TOPBAR.h);
  text(ctx, '🌻 Sunnybrook Garden', 16, 20, 22, '#fff8e1', 'left', true);
  text(ctx, `Day ${game.day} / ${TOTAL_DAYS} · ${clockText(game.clockMin)} · ${game.weather === 'rain' ? '🌧 Rain' : game.weather === 'snow' ? '❄ Snow' : '☀ Sunny'}`, 16, 42, 14, '#c8e6c9');
  // coins + goal
  const coins = `🪙 ${game.coins} coins`;
  const goal = `Goal: ${game.goal} coins ${game.coins >= game.goal ? '✓' : ''}`;
  text(ctx, coins, 330, 20, 18, '#ffe082', 'left', true);
  text(ctx, goal, 330, 42, 14, '#fff8e1');
  // goal progress bar
  const bw = 180;
  const bx = 520;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, bx, 32, bw, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffd54f';
  rr(ctx, bx, 32, Math.max(4, (bw * Math.min(1, game.coins / game.goal))), 12, 6); ctx.fill();
  // season calendar: 4 seasons x 3 days
  const cx0 = 740;
  text(ctx, 'SEASON CALENDAR', cx0, 12, 11, '#a5d6a7', 'left', true);
  SEASONS.forEach((s, si) => {
    const x = cx0 + si * 132;
    const current = s.name === seasonOfDay(game.day).name;
    ctx.fillStyle = current ? s.color : 'rgba(255,255,255,0.14)';
    rr(ctx, x, 20, 124, 28, 6); ctx.fill();
    if (current) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, s.name, x + 8, 34, 13, current ? '#1b2a1b' : '#e8f5e9', 'left', true);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNum = si * DAYS_PER_SEASON + d + 1;
      const done = dayNum < game.day;
      const today = dayNum === game.day;
      ctx.fillStyle = today ? '#fff' : done ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.arc(x + 92 + d * 12, 34, today ? 5 : 4, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function drawSeedPanel(ctx, game) {
  const p = PANEL.left;
  ctx.fillStyle = 'rgba(20,50,28,0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
  text(ctx, '🌱 SEED INVENTORY', p.x + 10, p.y + 16, 13, '#a5d6a7', 'left', true);
  CROPS.forEach((c, i) => {
    const r = seedRowRect(i);
    const selected = i === game.selectedSeed;
    if (selected) {
      ctx.fillStyle = 'rgba(255,213,79,0.28)';
      rr(ctx, r.x, r.y, r.w, r.h, 5); ctx.fill();
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(r.x + 12, r.y + r.h / 2, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.name, r.x + 24, r.y + r.h / 2, 13, '#fff');
    text(ctx, `×${game.seeds[c.id]}`, r.x + r.w - 8, r.y + r.h / 2, 13, selected ? '#ffe082' : '#c8e6c9', 'right', true);
    text(ctx, `${c.seed}c`, r.x + r.w - 42, r.y + r.h / 2, 11, '#90a4ae', 'right');
  });
  const y = p.y + 34 + CROPS.length * 30 + 12;
  text(ctx, 'Seasons matter:', p.x + 10, y, 12, '#a5d6a7', 'left', true);
  text(ctx, 'crops grow 1.5× in', p.x + 10, y + 18, 12, '#e8f5e9');
  text(ctx, 'their own season.', p.x + 10, y + 36, 12, '#e8f5e9');
  text(ctx, 'Winter growth is slow.', p.x + 10, y + 54, 12, '#e8f5e9');
  text(ctx, 'Rain waters for free!', p.x + 10, y + 72, 12, '#e8f5e9');
  text(ctx, 'Weeds stop growth —', p.x + 10, y + 96, 12, '#e8f5e9');
  text(ctx, 'pull them fast.', p.x + 10, y + 114, 12, '#e8f5e9');
}

function drawHarvestPanel(ctx, game) {
  const p = PANEL.right;
  ctx.fillStyle = 'rgba(20,50,28,0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
  text(ctx, '🧺 HARVEST BASKET', p.x + 10, p.y + 16, 13, '#a5d6a7', 'left', true);
  CROPS.forEach((c, i) => {
    const y = p.y + 40 + i * 30;
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(p.x + 20, y, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.name, p.x + 32, y, 13, '#fff');
    text(ctx, `×${game.harvest[c.id]}`, p.x + p.w - 12, y, 13, game.harvest[c.id] > 0 ? '#ffe082' : '#78909c', 'right', true);
  });
  const y = p.y + 40 + CROPS.length * 30 + 10;
  const earned = Object.entries(game.harvest).reduce((sum, [id, n]) => sum + n * cropById(id).price, 0);
  text(ctx, `Basket value: ${earned}c`, p.x + 10, y, 13, '#ffe082', 'left', true);
  text(ctx, `Harvested: ${game.stats.harvested}`, p.x + 10, y + 22, 12, '#e8f5e9');
  text(ctx, `Planted: ${game.stats.planted}`, p.x + 10, y + 40, 12, '#e8f5e9');
  text(ctx, `Watered: ${game.stats.watered}`, p.x + 10, y + 58, 12, '#e8f5e9');
  text(ctx, `Weeds pulled: ${game.stats.weedsRemoved}`, p.x + 10, y + 76, 12, '#e8f5e9');
  const sell = sellButtonRect();
  ctx.fillStyle = '#ffb300';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8); ctx.fill();
  text(ctx, 'SELL ALL  (S)', sell.x + sell.w / 2, sell.y + sell.h / 2, 14, '#3e2723', 'center', true);
}

function drawBottomBar(ctx, game) {
  const y = BOTTOMBAR.y;
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, y, VIEW.w, BOTTOMBAR.h);
  text(ctx, 'TOOLS', 16, y + 18, 12, '#a5d6a7', 'left', true);
  const toolNames = { trowel: 'Trowel', can: 'Watering Can', shears: 'Shears' };
  const toolHints = { trowel: 'plant · weed', can: 'water', shears: 'harvest · weed' };
  const order = ['trowel', 'can', 'shears'];
  order.forEach((id, i) => {
    const r = toolButtonRect(i);
    const selected = game.tool === id;
    ctx.fillStyle = selected ? '#ffd54f' : 'rgba(255,255,255,0.14)';
    rr(ctx, r.x, r.y, r.w, 50, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, `${i + 1} · ${toolNames[id]}`, r.x + 10, r.y + 18, 14, selected ? '#3e2723' : '#fff', 'left', true);
    text(ctx, toolHints[id], r.x + 10, r.y + 38, 12, selected ? '#5d4037' : '#c8e6c9');
  });
  text(ctx, `Seed: ${CROPS[game.selectedSeed].name}  ·  Click a plot to use the tool  ·  WASD / arrows to walk`, 210, y + 70, 13, '#e8f5e9');
  // messages (stacked just above the bottom bar, newest at the bottom)
  game.messages.forEach((m, i) => {
    const fromBottom = game.messages.length - 1 - i;
    const my = BOTTOMBAR.y - 16 - fromBottom * 30;
    ctx.fillStyle = `rgba(0,0,0,${0.6 * Math.min(1, m.t)})`;
    const w = ctx.measureText(m.text).width + 24;
    rr(ctx, 660, my - 13, w, 26, 6); ctx.fill();
    text(ctx, m.text, 672, my, 13, '#fff');
  });
}

function drawGarden(ctx, game) {
  const season = seasonOfDay(game.day);
  // grass
  const grad = ctx.createLinearGradient(0, TOPBAR.h, 0, BOTTOMBAR.y);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, season.name === 'Winter' ? '#cfe0d8' : '#8fce7d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, TOPBAR.h, VIEW.w, BOTTOMBAR.y - TOPBAR.h);
  // fence
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(196, 66, 880, 6);
  ctx.fillRect(196, 66, 6, 560);
  ctx.fillRect(1070, 66, 6, 560);
  // beds
  for (let b = 0; b < 6; b += 1) {
    const br = bedRect(b);
    ctx.fillStyle = '#6d4c2f';
    rr(ctx, br.x - 4, br.y - 4, br.w + 8, br.h + 8, 12); ctx.fill();
    ctx.fillStyle = '#7b5636';
    rr(ctx, br.x, br.y, br.w, br.h, 10); ctx.fill();
    text(ctx, `BED ${b + 1}`, br.x + 10, br.y + 10, 10, 'rgba(255,255,255,0.45)', 'left', true);
    for (let p = 0; p < 4; p += 1) {
      drawCrop(ctx, game.beds[b].plots[p], plotRect(b, p));
    }
  }
  // bees
  for (const bee of game.bees) {
    ctx.fillStyle = '#ffca28';
    ctx.beginPath(); ctx.arc(bee.x, bee.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(bee.x - 3, bee.y - 5, 4, 2.5, -0.6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bee.x + 3, bee.y - 5, 4, 2.5, 0.6, 0, Math.PI * 2); ctx.stroke();
  }
  // rain / snow
  if (game.weather === 'rain') {
    ctx.strokeStyle = 'rgba(100,181,246,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const x = ((i * 173 + game.elapsed * 300) % 1280);
      const y = ((i * 97 + game.elapsed * 500) % 560) + 60;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke();
    }
  } else if (game.weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 50; i += 1) {
      const x = ((i * 211 + game.elapsed * 40) % 1280);
      const y = ((i * 131 + game.elapsed * 90) % 560) + 60;
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawPlayer(ctx, game);
}

function drawTitle(ctx, game) {
  drawGarden(ctx, game);
  ctx.fillStyle = 'rgba(10,30,14,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 290, 110, 700, 500, 16); ctx.fill();
  ctx.fillStyle = '#1e4d2b';
  text(ctx, '🌻 Sunnybrook Garden', 640, 165, 40, '#1e4d2b', 'center', true);
  text(ctx, 'Grow 8 crops through 4 seasons — earn 150 coins in 12 days!', 640, 210, 18, '#33691e', 'center');
  const lines = [
    '🪏  1 Trowel — click an empty plot to plant the selected seed',
    '🚿  2 Watering Can — click a planted plot to water it (crops only grow when wet)',
    '✂️  3 Shears — click a ripe crop (stage 4, sparkling) to harvest it',
    '🌱  Q / E pick a seed · B buy 3 seeds · S sell your whole harvest',
    '🗓  Each season lasts 3 days — crops grow 1.5× in their own season',
    '🌧  Rain waters for free · Winter is slow · Weeds stop growth, pull them!',
    '🚶  Move with WASD or arrow keys, or click anywhere to use your tool',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 260 + i * 34, 16, '#37474f', 'center'));
  const pulse = 0.65 + 0.35 * Math.sin(game.elapsed * 4);
  ctx.fillStyle = `rgba(30,77,43,${pulse})`;
  text(ctx, 'Press ENTER to start gardening', 640, 545, 22, '#1e4d2b', 'center', true);
  text(ctx, '8 crops · 5 growth stages · 3 tools · 4 seasons · 24 plots', 640, 580, 14, '#78909c', 'center');
}

function drawEnd(ctx, game) {
  drawGarden(ctx, game);
  ctx.fillStyle = 'rgba(10,30,14,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 340, 150, 600, 420, 16); ctx.fill();
  const won = game.screen === 'win';
  text(ctx, won ? '🎉 Harvest Festival!' : '🥀 Season Over', 640, 205, 36, won ? '#2e7d32' : '#795548', 'center', true);
  text(ctx, won
    ? `You earned ${game.coins} coins — the ${game.goal}-coin goal is beaten!`
    : `You earned ${game.coins} of ${game.goal} coins in 12 days.`, 640, 250, 17, '#37474f', 'center');
  const rows = [
    `Crops planted: ${game.stats.planted}`,
    `Crops watered: ${game.stats.watered}`,
    `Crops harvested: ${game.stats.harvested}`,
    `Weeds pulled: ${game.stats.weedsRemoved}`,
    `Coins earned selling: ${game.stats.earned}`,
    `Days survived: ${Math.min(game.day, TOTAL_DAYS)} / ${TOTAL_DAYS} · Seasons seen: ${Math.min(4, Math.floor((game.day - 1) / DAYS_PER_SEASON) + 1)}`,
  ];
  rows.forEach((r, i) => text(ctx, r, 640, 300 + i * 32, 16, '#37474f', 'center'));
  text(ctx, 'Press R to play again', 640, 520, 20, '#1e4d2b', 'center', true);
}

export function render(ctx, game) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (game.screen === 'title') { drawTitle(ctx, game); return; }
  if (game.screen === 'win' || game.screen === 'lose') { drawEnd(ctx, game); return; }
  drawGarden(ctx, game);
  drawSeedPanel(ctx, game);
  drawHarvestPanel(ctx, game);
  drawTopBar(ctx, game);
  drawBottomBar(ctx, game);
}
