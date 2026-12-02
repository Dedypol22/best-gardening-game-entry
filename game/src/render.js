// Rendering: season palettes, beds and crops at every stage, Wren with tools,
// well/stall/compost/shed, HUD, seed + harvest inventory, season calendar, particles.
// V3 adds a fenced, pond-and-ducks garden environment, bigger readable
// HUD text, the seed vault and soil journal panels, and a coin chart.
import { CANVAS_W, CANVAS_H, CROPS, SEASONS, TOOL_LABELS, TOOLS, cropById, plotRect, seasonForDay } from './config.js';
import { growthStage, isReadyToHarvest, sellPriceFor } from './crops.js';
import { soilKind } from './garden.js';
import { drawV2Systems, drawV3Systems, festivalHudText } from './render-systems.js';
import { festivalScore, festivalTier, seasonRecapText } from './festival.js';

const INK = '#2b1d12';
export const UI = {
  toolButtons: [],
  seedButtons: [],
  endDayButton: null,
  sellButton: null,
  startButton: null,
  restartButton: null,
  glasshouseButton: null,
  seedVaultButton: null,
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = weight + ' ' + size + 'px Verdana, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

const TREE_LEAF = { spring: '#7ed957', summer: '#3e9e4f', autumn: '#e4572e', winter: '#d8ecff' };

function drawTree(ctx, x, y, seasonId, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(4, 34, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(-5, 0, 10, 34);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.strokeRect(-5, 0, 10, 34);
  if (seasonId === 'winter') {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-20, -18);
    ctx.moveTo(0, 0);
    ctx.lineTo(18, -22);
    ctx.moveTo(0, -2);
    ctx.lineTo(2, -30);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-20, -20, 6, 0, Math.PI * 2);
    ctx.arc(18, -24, 6, 0, Math.PI * 2);
    ctx.arc(2, -32, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = TREE_LEAF[seasonId] ?? '#3e9e4f';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    [[-18, -14, 20], [18, -14, 20], [0, -30, 24], [0, -8, 22]].forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    if (seasonId === 'spring') {
      ctx.fillStyle = '#ffb7d5';
      [[-14, -24], [12, -30], [2, -12]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    if (seasonId === 'autumn') {
      ctx.fillStyle = '#ffb400';
      [[-10, -20], [14, -26], [0, -6]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
  ctx.restore();
}

function drawCloud(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(-24, 4, 16, 0, Math.PI * 2);
  ctx.arc(0, -4, 21, 0, Math.PI * 2);
  ctx.arc(26, 4, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPondAndDucks(ctx, state) {
  const x = 104;
  const y = 500;
  ctx.fillStyle = '#54c8ff';
  ctx.beginPath();
  ctx.ellipse(x, y, 76, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x - 30 + i * 30, y + 8, 12 + Math.sin(state.time * 2 + i) * 2, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Two ducks paddle in slow circles.
  [[-26, -4, 0], [24, 6, 2.1]].forEach(([dx, dy, phase]) => {
    const px = x + dx + Math.sin(state.time * 0.7 + phase) * 8;
    const py = y + dy + Math.cos(state.time * 0.9 + phase) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(px, py, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + 11, py - 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffb400';
    ctx.beginPath();
    ctx.moveTo(px + 16, py - 6);
    ctx.lineTo(px + 24, py - 4);
    ctx.lineTo(px + 16, py - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  text(ctx, '🦆 pond', x, y + 40, 11, INK, 'center');
}

function drawFence(ctx) {
  // Wooden fence along the top and sides of the garden plot.
  ctx.fillStyle = '#a9713f';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (let x = 86; x <= 936; x += 42) {
    ctx.fillRect(x, 178, 8, 22);
    ctx.strokeRect(x, 178, 8, 22);
  }
  ctx.fillRect(82, 184, 862, 6);
  ctx.strokeRect(82, 184, 862, 6);
  for (let y = 206; y <= 540; y += 42) {
    ctx.fillRect(82, y, 8, 22);
    ctx.strokeRect(82, y, 8, 22);
  }
}

function drawStonePath(ctx) {
  ctx.fillStyle = '#d9b77c';
  ctx.fillRect(196, 500, 560, 38);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.strokeRect(196, 500, 560, 38);
  ctx.fillStyle = '#c9c2b4';
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.ellipse(226 + i * 62, 519 + (i % 2 === 0 ? -6 : 6), 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

export function drawGardenBackground(ctx, state) {
  const season = seasonForDay(state.day);
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  if (state.night) {
    grad.addColorStop(0, '#22335e');
    grad.addColorStop(0.35, '#35543a');
    grad.addColorStop(1, '#2c4a30');
  } else {
    grad.addColorStop(0, season.sky);
    grad.addColorStop(0.35, season.ground);
    grad.addColorStop(1, season.ground);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Drifting clouds with soft shadows on the grass.
  const cloudXs = [180, 520, 860];
  cloudXs.forEach((baseX, i) => {
    const cx = ((baseX + state.time * (6 + i * 2)) % 1400) - 60;
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.beginPath();
    ctx.ellipse(cx + 24, 150 + i * 8, 44, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCloud(ctx, cx, 84 + i * 12, 0.9 + i * 0.12);
  });
  // Distant hills and sun, moon or snow caps by season.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(150, 150, 130, Math.PI, 0);
  ctx.arc(430, 160, 170, Math.PI, 0);
  ctx.arc(760, 150, 150, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = state.night ? '#f4f0d8' : season.id === 'winter' ? '#ffffff' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(900, 92, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (state.night) {
    ctx.fillStyle = '#22335e';
    ctx.beginPath();
    ctx.arc(912, 84, 24, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '🌙 FROST NIGHT', 640, 66, 15, '#ffffff', 'center');
  }
  drawTree(ctx, 44, 196, season.id, 0.95);
  drawTree(ctx, 928, 176, season.id, 0.8);
  drawFence(ctx);
  drawStonePath(ctx);
  drawPondAndDucks(ctx, state);
  if (state.weather === 'rain') drawRainStreaks(ctx, state.time);
  if (state.weather === 'frost') {
    ctx.fillStyle = 'rgba(220,240,255,0.30)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
}

function drawRainStreaks(ctx, time) {
  ctx.strokeStyle = 'rgba(40,110,220,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 137 + time * 260) % CANVAS_W + CANVAS_W) % CANVAS_W;
    const y = ((i * 89 + time * 520) % 560 + 560) % 560;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 16);
    ctx.stroke();
  }
}

export function drawWell(ctx) {
  const x = 600;
  const y = 140;
  ctx.fillStyle = '#9aa3ad';
  roundRect(ctx, x - 34, y, 68, 44, 8);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#3f8fd2';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.lineTo(x - 30, y - 34);
  ctx.moveTo(x + 30, y);
  ctx.lineTo(x + 30, y - 34);
  ctx.moveTo(x - 38, y - 34);
  ctx.lineTo(x + 38, y - 34);
  ctx.stroke();
  text(ctx, 'WELL · E', x, y + 58, 13, INK, 'center');
}

export function drawCompostHeap(ctx, scraps) {
  const x = 252;
  const y = 494;
  ctx.fillStyle = '#6d4c2f';
  ctx.beginPath();
  ctx.arc(x, y, 34, Math.PI, 0);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#8a6a3f';
  ctx.beginPath();
  ctx.arc(x - 10, y - 12, 12, 0, Math.PI * 2);
  ctx.arc(x + 14, y - 8, 10, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'COMPOST ' + scraps + '/3', x, y + 16, 13, INK, 'center');
}

export function drawMarketStall(ctx) {
  const x = 882;
  const y = 520;
  ctx.fillStyle = '#a9713f';
  roundRect(ctx, x - 62, y - 18, 124, 46, 6);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(x - 72, y - 18);
  ctx.lineTo(x, y - 52);
  ctx.lineTo(x + 72, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const fruitColors = ['#e62e2e', '#ff8c1a', '#ffb400', '#7ed957'];
  fruitColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x - 36 + i * 24, y + 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  text(ctx, 'MARKET STALL', x, y + 38, 13, INK, 'center');
}

export function drawShed(ctx) {
  const x = 150;
  const y = 128;
  ctx.fillStyle = '#b07d4f';
  roundRect(ctx, x - 78, y - 44, 156, 92, 8);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(x - 88, y - 44);
  ctx.lineTo(x, y - 78);
  ctx.lineTo(x + 88, y - 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  text(ctx, 'BRAMBLE HILL', x, y - 24, 15, '#fff7e0', 'center');
  text(ctx, 'tool shed', x, y - 4, 12, '#fff7e0', 'center');
  // Rose fence along the top.
  ctx.fillStyle = '#ff5d8f';
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.arc(300 + i * 56, 120, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#3e7d3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(290, 128);
  ctx.lineTo(770, 128);
  ctx.stroke();
}

function drawSoil(ctx, rect, plot) {
  const kind = soilKind(plot);
  const fill = kind === 'rich' ? '#4a2f1a' : kind === 'moist' ? '#6b4423' : '#c9a86a';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = kind === 'dry' ? '#a8874f' : 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 8, rect.y + i * 20);
    ctx.lineTo(rect.x + rect.w - 8, rect.y + i * 20);
    ctx.stroke();
  }
  if (kind === 'dry') {
    ctx.strokeStyle = '#8f713d';
    ctx.beginPath();
    ctx.moveTo(rect.x + 20, rect.y + 14);
    ctx.lineTo(rect.x + 38, rect.y + 30);
    ctx.lineTo(rect.x + 30, rect.y + 46);
    ctx.stroke();
  }
  if (kind === 'rich') {
    ctx.fillStyle = '#ffe9a8';
    [[24, 18], [70, 30], [48, 58]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(rect.x + dx, rect.y + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // Moisture droplet pips 0-3.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < plot.moisture ? '#2f9df4' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(rect.x + 14 + i * 14, rect.y + rect.h - 11, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  // Fertility pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < plot.fertility ? '#ffb400' : 'rgba(255,255,255,0.3)';
    ctx.fillRect(rect.x + rect.w - 26 + i * 11, rect.y + rect.h - 15, 8, 8);
    ctx.strokeRect(rect.x + rect.w - 26 + i * 11, rect.y + rect.h - 15, 8, 8);
  }
}

function leaf(ctx, x, y, size, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}

function drawCropAtStage(ctx, rect, plot, time) {
  const crop = cropById(plot.cropId);
  const stage = growthStage(plot);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2 - 4;
  if (plot.dead) {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 16);
    ctx.lineTo(cx + 12, cy - 10);
    ctx.moveTo(cx + 12, cy + 16);
    ctx.lineTo(cx - 12, cy - 10);
    ctx.stroke();
    text(ctx, 'dead', cx, cy + 26, 12, '#fff', 'center');
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#fff3c4';
    [[-18, 0], [0, -6], [18, 0]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    });
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14);
    ctx.lineTo(cx, cy - 4);
    ctx.stroke();
    leaf(ctx, cx - 8, cy - 2, 20, crop.leaf, -0.7);
    leaf(ctx, cx + 8, cy - 2, 20, crop.leaf, 0.7);
    return;
  }
  const bounce = stage === 3 ? Math.sin(time * 4 + plot.index) * 2.5 : 0;
  const wiltTilt = plot.wilted ? 0.35 : 0;
  ctx.save();
  ctx.translate(cx, cy + bounce);
  ctx.rotate(wiltTilt);
  // Leafy bush, distinct per crop by leaf color and shape hints.
  const bushColor = plot.wilted ? '#9aa34d' : crop.leaf;
  leaf(ctx, -16, 8, 34, bushColor, -0.8);
  leaf(ctx, 16, 8, 34, bushColor, 0.8);
  leaf(ctx, 0, 4, 40, bushColor, 0);
  leaf(ctx, -8, 12, 26, bushColor, -0.4);
  leaf(ctx, 8, 12, 26, bushColor, 0.4);
  if (stage === 2) {
    // Colored buds make each crop recognisable before it ripens.
    ctx.fillStyle = crop.color;
    [[-12, -2], [10, 2], [0, 12]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    });
  }
  if (stage === 3) {
    drawReadyFruit(ctx, crop, time);
  }
  ctx.restore();
  if (stage === 3) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, 'READY!', cx + 1, rect.y + 13, 13, '#2b1d12', 'center');
    text(ctx, 'READY!', cx, rect.y + 12, 13, '#fff200', 'center');
  }
}

function drawReadyFruit(ctx, crop, time) {
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  if (crop.id === 'carrot') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.lineTo(8, 6);
    ctx.lineTo(0, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (crop.id === 'radish') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(0, 14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 20, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'peas') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(-8, 12, 6, 14, 0.4, 0, Math.PI * 2);
    ctx.ellipse(9, 12, 6, 14, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 20);
    ctx.stroke();
    ctx.fillStyle = crop.color;
    [[-13, 2], [13, 8], [0, 18]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    });
  } else if (crop.id === 'aubergine') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(-9, 14, 9, 15, 0.3, 0, Math.PI * 2);
    ctx.ellipse(11, 14, 9, 15, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(0, 14, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d98200';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-10, 28);
    ctx.moveTo(10, 0);
    ctx.lineTo(10, 28);
    ctx.stroke();
  }
}

export function drawBeds(ctx, state) {
  // Bed frames with a flower border along the front edge.
  for (let row = 0; row < 3; row += 1) {
    const first = plotRect(row * 6);
    const last = plotRect(row * 6 + 5);
    roundRect(ctx, first.x - 14, first.y - 14, last.x + last.w - first.x + 28, first.h + 28, 14);
    ctx.fillStyle = '#8a5a33';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    const flowerColors = ['#ff5d8f', '#ffd94d', '#ffffff', '#ff8c1a'];
    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = flowerColors[i % flowerColors.length];
      ctx.beginPath();
      ctx.arc(first.x + 14 + i * 50, first.y + first.h + 8, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  for (const plot of state.garden.plots) {
    const rect = plotRect(plot.index);
    drawSoil(ctx, rect, plot);
    if (plot.cropId) drawCropAtStage(ctx, rect, plot, state.time);
    else text(ctx, 'empty', rect.x + rect.w / 2, rect.y + rect.h / 2, 13, 'rgba(255,255,255,0.75)', 'center');
    if (plot.aphids) {
      ctx.fillStyle = '#7ed957';
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 16, rect.y + 16, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      text(ctx, '!', rect.x + rect.w - 16, rect.y + 17, 16, '#c40000', 'center');
    }
    if (plot.wilted && !plot.dead && plot.cropId) text(ctx, 'wilted', rect.x + rect.w / 2, rect.y + rect.h - 26, 12, '#ffe08a', 'center');
    if (state.hoverPlot === plot.index || state.selectedPlot === plot.index) {
      roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 12);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
  }
}

export function drawWateringCan(ctx, x, y, pouring, time) {
  // Big blue watering can with spout — unmistakable in screenshots.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.5 : 0);
  ctx.fillStyle = '#2f9df4';
  roundRect(ctx, -16, -14, 34, 28, 6);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#1b6fc4';
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.lineTo(38, 4);
  ctx.lineTo(42, 12);
  ctx.lineTo(18, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(42, 12, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-2, -14, 12, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = '#54c8ff';
    for (let i = 0; i < 14; i += 1) {
      const dx = 34 + ((i * 7 + Math.floor(time * 30)) % 18);
      const dy = 16 + ((i * 11 + Math.floor(time * 40)) % 30);
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#54c8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 12);
    ctx.quadraticCurveTo(x + 56, y + 26, x + 58, y + 46);
    ctx.stroke();
  }
}

export function drawGardener(ctx, state) {
  const g = state.gardener;
  const bob = g.moving ? Math.abs(Math.sin(state.time * 10)) * 3 : Math.sin(state.time * 2) * 1;
  const x = g.x;
  const y = g.y - bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.6, 1.6);
  ctx.translate(-x, -y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, g.y + 26, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and body (green apron).
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(x - 13, y + 16, 10, 12);
  ctx.fillRect(x + 3, y + 16, 10, 12);
  ctx.fillStyle = '#3e9e4f';
  roundRect(ctx, x - 17, y - 6, 34, 26, 8);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#ffe0bd';
  ctx.beginPath();
  ctx.arc(x, y - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.ellipse(x, y - 24, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - 24, 11, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'WREN', x, y + 38, 11, '#ffffff', 'center');
  // Tool in hand, always visible.
  const toolX = x + 24;
  const toolY = y + 2;
  if (state.tool === 'can') {
    drawWateringCan(ctx, toolX, toolY, state.pouring, state.time);
  } else if (state.tool === 'trowel') {
    ctx.fillStyle = '#c9a86a';
    roundRect(ctx, toolX - 10, toolY - 8, 20, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2f9df4';
    ctx.beginPath();
    ctx.arc(toolX, toolY + 2, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'SEED', toolX, toolY + 22, 10, '#fff', 'center');
  } else if (state.tool === 'basket') {
    ctx.fillStyle = '#a9713f';
    ctx.beginPath();
    ctx.moveTo(toolX - 16, toolY - 6);
    ctx.lineTo(toolX + 16, toolY - 6);
    ctx.lineTo(toolX + 11, toolY + 14);
    ctx.lineTo(toolX - 11, toolY + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e62e2e';
    ctx.beginPath();
    ctx.arc(toolX - 6, toolY - 8, 7, 0, Math.PI * 2);
    ctx.arc(toolX + 7, toolY - 8, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath();
    ctx.arc(toolX, toolY + 4, 13, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    text(ctx, 'COMPOST', toolX, toolY + 22, 9, '#fff', 'center');
  }
  ctx.restore();
}

export function drawSeasonCalendar(ctx, state) {
  const x = 952;
  const y = 60;
  const w = 312;
  const h = 188;
  panel(ctx, x, y, w, h, '#fff7e0');
  const season = seasonForDay(state.day);
  text(ctx, 'SEASON CALENDAR', x + w / 2, y + 20, 19, INK, 'center');
  text(ctx, season.icon + ' ' + season.name + ' · DAY ' + state.day + '/28', x + w / 2, y + 44, 17, '#7a4a26', 'center');
  const cellW = 38;
  const cellH = 22;
  for (let s = 0; s < 4; s += 1) {
    const sy = y + 50 + s * 26;
    const seasonDef = SEASONS[s];
    text(ctx, seasonDef.icon, x + 22, sy + cellH / 2, 15, INK, 'center');
    for (let d = 0; d < 7; d += 1) {
      const dayNum = s * 7 + d + 1;
      const cx = x + 44 + d * cellW;
      const isToday = dayNum === state.day;
      const isPast = dayNum < state.day;
      const isMarket = dayNum % 7 === 0;
      roundRect(ctx, cx, sy, cellW - 4, cellH, 6);
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#d9d2c0' : isMarket ? '#ffe9a8' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = isToday ? 4 : 2;
      ctx.strokeStyle = isToday ? '#e4572e' : isMarket ? '#ffb400' : INK;
      ctx.stroke();
      text(ctx, String(dayNum), cx + (cellW - 4) / 2, sy + cellH / 2, 13, INK, 'center');
      if (isMarket) text(ctx, '🎪', cx + (cellW - 4) / 2, sy + 5, 8, INK, 'center');
    }
  }
  const left = 7 - ((state.day - 1) % 7) - 1;
  text(ctx, left + ' days left this season · 🎪 = Market Day', x + w / 2, y + h - 26, 12, '#7a4a26', 'center');
  text(ctx, 'Today: ' + weatherLabel(state.weather) + ' · Tomorrow: ' + weatherLabel(state.tomorrowWeather), x + w / 2, y + h - 10, 13, INK, 'center');
}

export function weatherLabel(weather) {
  if (weather === 'rain') return '☔ Rain';
  if (weather === 'heat') return '🔥 Heat';
  if (weather === 'frost') return '❄ Frost';
  return '☀ Sunny';
}

export function drawOrderBoard(ctx, state) {
  const x = 952;
  const y = 256;
  const w = 312;
  const h = 106;
  panel(ctx, x, y, w, h, '#fff7e0');
  text(ctx, 'ORDER BOARD · PRICES', x + w / 2, y + 18, 16, INK, 'center');
  const sortedOrders = [...state.market.orders].sort((a, b) => (b.market ? 1 : 0) - (a.market ? 1 : 0));
  sortedOrders.slice(0, 3).forEach((order, i) => {
    const crop = cropById(order.cropId);
    const tag = order.market ? '🎪 ' : '• ';
    text(ctx, tag + order.qty + '× ' + crop.name + '  +' + order.bonus + 'c  (' + order.daysLeft + 'd)', x + 14, y + 38 + i * 17, 13, order.market ? '#c40000' : INK, 'left');
  });
  const seasonId = seasonForDay(state.day).id;
  const priceOf = (crop) => crop.name.slice(0, 4) + ' ' + sellPriceFor(crop, seasonId) + 'c';
  text(ctx, CROPS.slice(0, 3).map(priceOf).join(' · '), x + w / 2, y + h - 24, 11, '#7a4a26', 'center');
  text(ctx, CROPS.slice(3).map(priceOf).join(' · '), x + w / 2, y + h - 10, 11, '#7a4a26', 'center');
}

export function drawMarketPrices(ctx, state) {
  // Prices now live on the order board; the space below belongs to
  // the seed vault and soil journal, and market days get their own
  // premium price board from the market-day system.
}

export function drawTopHud(ctx, state) {
  panel(ctx, 12, 10, 928, 48, '#fff7e0');
  const season = seasonForDay(state.day);
  text(ctx, '🌿 VERDANT ROWS', 26, 34, 22, INK, 'left');
  text(ctx, season.name + ' · DAY ' + state.day + '/28 · ' + weatherLabel(state.weather), 320, 34, 18, '#7a4a26', 'left');
  text(ctx, '🪙 ' + state.market.coins + 'c · 🏆 ' + festivalScore(state), 628, 34, 18, INK, 'left');
  // Energy pips.
  text(ctx, '⚡', 790, 34, 16, INK, 'left');
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i < state.energy ? '#ffd94d' : '#d9d2c0';
    ctx.beginPath();
    ctx.arc(818 + i * 11, 34, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

export function drawInventoryBar(ctx, state) {
  const y = 566;
  panel(ctx, 12, y, 1256, 142, '#fff7e0');
  text(ctx, 'SEED INVENTORY', 26, y + 20, 14, INK, 'left');
  text(ctx, 'HARVEST BASKET', 560, y + 20, 14, INK, 'left');
  UI.seedButtons = [];
  CROPS.forEach((crop, i) => {
    const bx = 24 + i * 86;
    const by = y + 36;
    const selected = state.selectedSeed === crop.id;
    roundRect(ctx, bx, by, 78, 62, 8);
    ctx.fillStyle = selected ? '#ffd94d' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeStyle = selected ? '#e4572e' : INK;
    ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(bx + 39, by + 20, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    text(ctx, crop.name, bx + 39, by + 40, 11, INK, 'center');
    const heritageCount = state.seeds?.heritage?.[crop.id] ?? 0;
    text(ctx, '×' + (state.inventory.seeds[crop.id] ?? 0) + ' · ' + crop.seedCost + 'c' + (heritageCount > 0 ? ' ✦' + heritageCount : ''), bx + 39, by + 54, 11, heritageCount > 0 ? '#b8860b' : '#7a4a26', 'center');
    UI.seedButtons.push({ cropId: crop.id, x: bx, y: by, w: 78, h: 62 });
  });
  CROPS.forEach((crop, i) => {
    const bx = 556 + i * 62;
    const by = y + 36;
    roundRect(ctx, bx, by, 54, 62, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(bx + 27, by + 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, '×' + (state.inventory.basket[crop.id] ?? 0), bx + 27, by + 44, 14, INK, 'center');
    text(ctx, crop.name.slice(0, 4), bx + 27, by + 56, 9, '#7a4a26', 'center');
  });
  // Tool buttons + can + end day + sell.
  UI.toolButtons = [];
  TOOLS.forEach((tool, i) => {
    const bx = 24 + i * 140;
    const by = y + 104;
    const selected = state.tool === tool;
    roundRect(ctx, bx, by, 132, 30, 8);
    ctx.fillStyle = selected ? '#3e9e4f' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    text(ctx, TOOL_LABELS[tool], bx + 66, by + 15, 12, selected ? '#ffffff' : INK, 'center');
    UI.toolButtons.push({ tool, x: bx, y: by, w: 132, h: 30 });
  });
  text(ctx, '💧 Can: ' + state.canWater + '/6', 640, y + 119, 15, INK, 'left');
  text(ctx, '🪙 ' + state.market.coins + 'c', 770, y + 119, 15, INK, 'left');
  const endX = 880;
  roundRect(ctx, endX, y + 104, 170, 30, 8);
  ctx.fillStyle = '#e4572e';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text(ctx, 'END DAY (N) ▶', endX + 85, y + 119, 14, '#ffffff', 'center');
  UI.endDayButton = { x: endX, y: y + 104, w: 170, h: 30 };
  const sellX = 1062;
  roundRect(ctx, sellX, y + 104, 170, 30, 8);
  ctx.fillStyle = '#ffd94d';
  ctx.fill();
  ctx.stroke();
  text(ctx, 'SELL BASKET (S)', sellX + 85, y + 119, 13, INK, 'center');
  UI.sellButton = { x: sellX, y: y + 104, w: 170, h: 30 };
  text(ctx, state.message || 'Plant · Water · Harvest — watered crops grow overnight!', 1252, y + 20, 12, '#7a4a26', 'right');
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.max(0, 1 - pop.age / pop.life);
    text(ctx, pop.label, pop.x, pop.y - pop.age * 30, 20, '#ffffff', 'center');
    text(ctx, pop.label, pop.x, pop.y - pop.age * 30 - 1, 20, '#2b1d12', 'center');
  }
  ctx.globalAlpha = 1;
}

// Mini coin chart: one bar per finished day, market days in gold.
function drawCoinChart(ctx, history, x, y, w, h) {
  text(ctx, '🪙 COINS BY DAY', x + w / 2, y - 12, 12, INK, 'center');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  if (!history || history.length === 0) {
    text(ctx, 'no sales yet', x + w / 2, y + h / 2, 12, '#7a4a26', 'center');
    return;
  }
  const max = Math.max(60, ...history);
  const barW = Math.min(18, (w - 8) / history.length - 3);
  history.forEach((coins, i) => {
    const barH = Math.max(3, (coins / max) * h);
    const bx = x + 4 + i * (barW + 3);
    ctx.fillStyle = (i + 1) % 7 === 0 ? '#ffb400' : '#3e9e4f';
    ctx.fillRect(bx, y + h - barH, barW, barH);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx, y + h - barH, barW, barH);
  });
  text(ctx, String(history[history.length - 1]) + 'c', x + w, y - 12, 12, INK, 'right');
}

export function drawDaySummaryCard(ctx, state) {
  if (!state.daySummary) return;
  const s = state.daySummary;
  ctx.fillStyle = 'rgba(43,29,18,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 350, 150, 500, 380, '#fff7e0');
  text(ctx, '🌙 DAY ' + s.day + ' COMPLETE', 600, 188, 25, INK, 'center');
  text(ctx, 'Grew: ' + s.grew + ' crops', 600, 226, 19, '#2e8b3a', 'center');
  text(ctx, 'Wilted: ' + s.wilted + ' · Died: ' + s.died, 600, 256, 19, '#b3541e', 'center');
  text(ctx, 'Earned: ' + s.earned + 'c · Coins: ' + s.coins + 'c', 600, 286, 19, INK, 'center');
  text(ctx, '🏆 Festival score so far: ' + (s.festival ?? 0), 600, 316, 19, '#7a4a26', 'center');
  text(ctx, 'Tomorrow: ' + weatherLabel(s.tomorrow) + (s.marketTomorrow ? ' · 🎪 MARKET DAY!' : ''), 600, 346, 19, s.marketTomorrow ? '#c40000' : '#7a4a26', 'center');
  drawCoinChart(ctx, s.coinHistory ?? state.coinHistory, 430, 386, 340, 52);
  if (s.note) text(ctx, s.note, 600, 462, 14, '#2e5b2e', 'center');
  text(ctx, 'Click or press Enter for the new day', 600, 494, 15, INK, 'center');
}

export function drawTitleScreen(ctx, state) {
  drawGardenBackground(ctx, state);
  drawShed(ctx);
  drawBeds(ctx, state);
  drawGardener(ctx, state);
  ctx.fillStyle = 'rgba(43,29,18,0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 290, 110, 700, 470, '#fff7e0');
  text(ctx, '🌿 VERDANT ROWS 🌿', 640, 160, 36, INK, 'center');
  text(ctx, 'The Glasshouse & the Village Market', 640, 196, 20, '#7a4a26', 'center');
  text(ctx, 'Score 700 at the day-28 Harvest Festival to become Master Gardener!', 640, 232, 16, INK, 'center');
  const lines = [
    'WASD / arrows — move Wren · Click plot — use tool',
    'Q/Tab — tool · 1–6 — seed · Space — use tool ahead',
    'E — well / rain barrel / aphids / stall · S — sell · B — buy',
    'G — build glasshouse (120c) · V — save ★★★ heritage seed',
    'N/Enter — end day · P — pause · M — mute · R — restart',
    'Market Day every 7th day pays ×1.8 — rotate crops, feed the soil!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 276 + i * 28, 15, INK, 'center'));
  roundRect(ctx, 520, 446, 240, 56, 12);
  ctx.fillStyle = '#3e9e4f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text(ctx, '▶ START GARDENING', 640, 474, 20, '#ffffff', 'center');
  UI.startButton = { x: 520, y: 446, w: 240, h: 56 };
}

export function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(43,29,18,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 340, 150, 600, 400, '#fff7e0');
  const score = festivalScore(state);
  const tier = festivalTier(score);
  text(ctx, '🎪 HARVEST FESTIVAL', 640, 200, 30, INK, 'center');
  text(ctx, tier.trophy + ' ' + tier.name + '!', 640, 242, 28, '#7a4a26', 'center');
  text(ctx, 'Festival score: ' + score, 640, 282, 22, INK, 'center');
  text(ctx, 'Coins: ' + state.market.coins + 'c · Orders: ' + state.market.ordersDone + ' · ★★★ crops: ' + state.festival.tripleStarCrops.length, 640, 318, 16, INK, 'center');
  text(ctx, 'Season harvests: ' + seasonRecapText(state), 640, 346, 15, '#7a4a26', 'center');
  text(ctx, 'Bronze 250 · Silver 400 · Gold 550 · Master 700', 640, 376, 14, INK, 'center');
  roundRect(ctx, 520, 410, 240, 54, 12);
  ctx.fillStyle = '#3e9e4f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text(ctx, '↻ PLAY AGAIN (R)', 640, 437, 19, '#ffffff', 'center');
  UI.restartButton = { x: 520, y: 410, w: 240, h: 54 };
}

export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(43,29,18,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 440, 260, 400, 180, '#fff7e0');
  text(ctx, '⏸ PAUSED', 640, 320, 28, INK, 'center');
  text(ctx, 'Press P to keep gardening', 640, 364, 16, '#7a4a26', 'center');
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  // The banner rides the stone path, clear of the market corner.
  panel(ctx, 302, 502, 418, 36, '#ffd94d');
  text(ctx, state.banner, 511, 520, 14, INK, 'center');
}

export function renderGame(ctx, state) {
  if (state.mode === 'title') {
    drawTitleScreen(ctx, state);
    return;
  }
  drawGardenBackground(ctx, state);
  drawShed(ctx);
  drawWell(ctx);
  drawBeds(ctx, state);
  drawCompostHeap(ctx, state.garden.compostScraps);
  drawMarketStall(ctx);
  drawGardener(ctx, state);
  drawV2Systems(ctx, state);
  const v3Buttons = drawV3Systems(ctx, state);
  UI.glasshouseButton = v3Buttons.glasshouseButton;
  UI.seedVaultButton = v3Buttons.seedVaultButton;
  if (state.night) {
    // A cool night veil; the glasshouse glow was drawn beneath it
    // in warm tones, so redraw its light above the veil.
    ctx.fillStyle = 'rgba(24,36,84,0.20)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = 'rgba(255,196,64,0.16)';
    ctx.beginPath();
    ctx.ellipse(826, 327, 150, 140, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawParticles(ctx, state);
  drawTopHud(ctx, state);
  drawSeasonCalendar(ctx, state);
  drawOrderBoard(ctx, state);
  drawMarketPrices(ctx, state);
  drawInventoryBar(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === 'summary') drawDaySummaryCard(ctx, state);
  if (state.mode === 'paused') drawPauseOverlay(ctx);
  if (state.mode === 'ended') drawEndScreen(ctx, state);
}
