// The Glasshouse: a 120c glass building with two frost-proof beds.
// Six glass plots (2 columns x 3 rows) ignore frost kills and heat
// drying, and everything under glass grows 20% faster. On cold nights
// the lamps inside glow warm so the building reads at a glance.
import {
  GLASSHOUSE_COST,
  GLASS_FIRST_INDEX,
  GLASS_X,
  GLASS_Y,
  GLASS_W,
  GLASS_H,
  plotRect,
} from './config.js';
import { growthStage } from './crops.js';

const INK = '#2b1d12';

export function glasshouseBuilt(state) {
  return Boolean(state.glasshouse?.built);
}

export function isGlassPlot(plot) {
  return plot.index >= GLASS_FIRST_INDEX;
}

// Spend 120 coins to raise the glasshouse. Returns true on success.
export function buildGlasshouse(state) {
  if (glasshouseBuilt(state)) return false;
  if (state.market.coins < GLASSHOUSE_COST) return false;
  state.market.coins -= GLASSHOUSE_COST;
  state.glasshouse.built = true;
  state.glasshouse.builtDay = state.day;
  return true;
}

// Growth multiplier and weather shelter a plot gets from the glass.
export function glasshouseBonus(plot, state) {
  if (!isGlassPlot(plot) || !glasshouseBuilt(state)) {
    return { growthMult: 1, frostProof: false, heatProof: false };
  }
  return { growthMult: 1.2, frostProof: true, heatProof: true };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, value, x, y, size, color, align = 'center') {
  ctx.font = 'bold ' + size + 'px Verdana, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

// The unbuilt plot of land: a dashed outline and a big build button.
function drawGlasshouseSite(ctx, state) {
  ctx.save();
  ctx.setLineDash([10, 7]);
  roundRect(ctx, GLASS_X, GLASS_Y, GLASS_W, GLASS_H, 12);
  ctx.fillStyle = 'rgba(255,247,224,0.35)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7a4a26';
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, '🏠 GLASSHOUSE SITE', GLASS_X + GLASS_W / 2, GLASS_Y + 34, 18, INK);
  label(ctx, '2 frost-proof beds · +20% growth', GLASS_X + GLASS_W / 2, GLASS_Y + 62, 13, '#7a4a26');
  label(ctx, '🌡 frost-proof · heat-proof', GLASS_X + GLASS_W / 2, GLASS_Y + 84, 13, '#7a4a26');
  const bx = GLASS_X + 24;
  const by = GLASS_Y + 118;
  const bw = GLASS_W - 48;
  const bh = 52;
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fillStyle = state.market.coins >= GLASSHOUSE_COST ? '#3e9e4f' : '#b8a888';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  label(ctx, 'BUILD GLASSHOUSE', bx + bw / 2, by + 17, 15, '#ffffff');
  label(ctx, GLASSHOUSE_COST + 'c · press G', bx + bw / 2, by + 37, 13, '#ffffff');
  label(ctx, 'Save up from market sales!', GLASS_X + GLASS_W / 2, GLASS_Y + 200, 12, '#7a4a26');
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

// Glass panes, wooden frame, warm lamps and the thermometer badge.
function drawGlasshouseFrame(ctx, state) {
  const cold = state.weather === 'frost' || state.night;
  // Warm lamplight spills from the panes on cold nights.
  if (cold) {
    const glow = ctx.createRadialGradient(
      GLASS_X + GLASS_W / 2, GLASS_Y + GLASS_H / 2, 20,
      GLASS_X + GLASS_W / 2, GLASS_Y + GLASS_H / 2, 190,
    );
    glow.addColorStop(0, 'rgba(255,196,64,0.5)');
    glow.addColorStop(1, 'rgba(255,196,64,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(GLASS_X - 60, GLASS_Y - 40, GLASS_W + 120, GLASS_H + 90);
  }
  // Roof: a peaked glass ridge.
  ctx.fillStyle = cold ? 'rgba(255,214,120,0.85)' : 'rgba(190,230,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(GLASS_X - 6, GLASS_Y + 26);
  ctx.lineTo(GLASS_X + GLASS_W / 2, GLASS_Y - 16);
  ctx.lineTo(GLASS_X + GLASS_W + 6, GLASS_Y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#6b4a2b';
  ctx.stroke();
  // Body glass.
  roundRect(ctx, GLASS_X, GLASS_Y + 24, GLASS_W, GLASS_H - 24, 10);
  ctx.fillStyle = cold ? 'rgba(255,224,150,0.38)' : 'rgba(200,238,255,0.28)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#6b4a2b';
  ctx.stroke();
  // Frame mullions.
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(GLASS_X + GLASS_W / 2, GLASS_Y + 24);
  ctx.lineTo(GLASS_X + GLASS_W / 2, GLASS_Y + GLASS_H);
  ctx.moveTo(GLASS_X, GLASS_Y + 112);
  ctx.lineTo(GLASS_X + GLASS_W, GLASS_Y + 112);
  ctx.moveTo(GLASS_X, GLASS_Y + 192);
  ctx.lineTo(GLASS_X + GLASS_W, GLASS_Y + 192);
  ctx.stroke();
  // Diagonal shine so the glass reads as glass.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(GLASS_X + 30, GLASS_Y + 96);
  ctx.lineTo(GLASS_X + 66, GLASS_Y + 40);
  ctx.moveTo(GLASS_X + 140, GLASS_Y + 180);
  ctx.lineTo(GLASS_X + 176, GLASS_Y + 124);
  ctx.stroke();
  // Lamps hanging inside.
  for (let i = 0; i < 2; i += 1) {
    const lx = GLASS_X + 58 + i * 112;
    const ly = GLASS_Y + 44;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, GLASS_Y + 24);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.fillStyle = cold ? '#ffd94d' : '#fff3c4';
    ctx.beginPath();
    ctx.arc(lx, ly + 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  label(ctx, '🏠 GLASSHOUSE', GLASS_X + GLASS_W / 2, GLASS_Y + 2, 15, INK);
  // Thermometer badge: frost-proof, heat-proof, faster growth.
  const badgeX = GLASS_X + GLASS_W - 34;
  const badgeY = GLASS_Y + 44;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  label(ctx, '🌡✓', badgeX, badgeY - 4, 15, INK);
  label(ctx, '+20%', badgeX, badgeY + 11, 10, '#2e8b3a');
}

// Draws the building (or its empty site). Glass plots themselves are
// drawn by the bed renderer; this returns the build button rect.
export function drawGlasshouse(ctx, state) {
  if (!glasshouseBuilt(state)) return drawGlasshouseSite(ctx, state);
  drawGlasshouseFrame(ctx, state);
  return null;
}

// Little frost crystals creeping over an outdoor plot on frost nights.
export function drawFrostOnPlot(ctx, plot, state) {
  if (state.weather !== 'frost' || isGlassPlot(plot)) return;
  const rect = plotRect(plot.index);
  ctx.save();
  ctx.fillStyle = 'rgba(220,242,255,0.45)';
  roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  const cx = rect.x + rect.w - 16;
  const cy = rect.y + 14;
  for (let i = 0; i < 3; i += 1) {
    const angle = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(angle) * 7, cy - Math.sin(angle) * 7);
    ctx.lineTo(cx + Math.cos(angle) * 7, cy + Math.sin(angle) * 7);
    ctx.stroke();
  }
  ctx.restore();
}

// How many glass plots are growing something right now.
export function glasshouseCropCount(state) {
  return state.garden.plots.filter(
    (plot) => isGlassPlot(plot) && plot.cropId && !plot.dead && growthStage(plot) >= 0,
  ).length;
}
