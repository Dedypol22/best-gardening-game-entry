// V2 systems on screen: forecast strip, festival panel, companion
// panel, beehive and bees, ladybug, rain barrel, quality stars and
// harvest items flying to the basket.
import { CROPS, plotRect } from './config.js';
import { isReadyToHarvest } from './crops.js';
import { activeCompanionLabels, drawCompanionLinks } from './companions.js';
import { forecastForDay, forecastAdvice, rainBarrelLevel, RAIN_BARREL_CAPACITY } from './weather.js';
import { beeVisits, ladybugHunts, HIVE_POSITION } from './pollinators.js';
import { previewQuality, starsText, bestStarsInBasket } from './quality.js';
import { festivalScore, festivalTier, festivalDaysLeft, festivalProjectionText } from './festival.js';

const INK = '#2b1d12';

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
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = 'bold ' + size + 'px Verdana, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function drawForecastStrip(ctx, state) {
  const forecast = forecastForDay(state.day, state.weatherByDay);
  const warning = state.tomorrowWeather === 'frost' || state.tomorrowWeather === 'heat';
  panel(ctx, 252, 62, 424, 44, warning ? '#ffd9d9' : '#fff7e0');
  text(ctx, 'FORECAST', 264, 84, 13, INK, 'left');
  forecast.forEach((entry, i) => {
    const x = 352 + i * 108;
    text(ctx, entry.icon, x, 78, 20, INK, 'left');
    text(ctx, entry.label, x + 26, 78, 13, INK, 'left');
    text(ctx, entry.when, x + 26, 94, 9, '#7a4a26', 'left');
  });
  text(ctx, forecastAdvice(state), 252, 118, 12, warning ? '#c40000' : '#2e5b2e', 'left');
}

export function drawFestivalPanel(ctx, state) {
  panel(ctx, 684, 62, 256, 44, '#fff0b3');
  text(ctx, '🏆 FESTIVAL in ' + festivalDaysLeft(state) + ' days', 812, 76, 14, INK, 'center');
  text(ctx, festivalProjectionText(state), 812, 96, 13, '#7a4a26', 'center');
}

export function drawCompanionPanel(ctx, state) {
  const labels = activeCompanionLabels(state.garden.plots);
  panel(ctx, 684, 112, 256, 52, '#eaffea');
  text(ctx, '💚 COMPANIONS', 696, 126, 12, INK, 'left');
  if (labels.length === 0) {
    text(ctx, 'Plant neighbours to pair up!', 696, 146, 11, '#7a4a26', 'left');
  } else {
    labels.slice(0, 2).forEach((label, i) => {
      text(ctx, '• ' + label, 696, 142 + i * 14, 11, '#2e5b2e', 'left');
    });
  }
}

export function drawRainBarrel(ctx, state) {
  const x = 906;
  const y = 172;
  const level = rainBarrelLevel(state);
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, x - 17, y, 34, 42, 5);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const waterH = (level / RAIN_BARREL_CAPACITY) * 34;
  ctx.fillStyle = '#54c8ff';
  ctx.fillRect(x - 13, y + 38 - waterH, 26, waterH);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 12);
  ctx.lineTo(x + 17, y + 12);
  ctx.moveTo(x - 17, y + 30);
  ctx.lineTo(x + 17, y + 30);
  ctx.stroke();
  text(ctx, '🌧 ' + level + '/6', x, y + 56, 11, INK, 'center');
}

export function drawBeehive(ctx, state) {
  const { x, y } = HIVE_POSITION;
  ctx.fillStyle = '#ffb400';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    roundRect(ctx, x - 24 + i * 3, y - 26 + i * 15, 48 - i * 6, 16, 7);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y + 8, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '🐝 HIVE', x, y + 34, 11, INK, 'center');
  // Bees loop from the hive to each flowering crop.
  const visits = beeVisits(state);
  visits.slice(0, 5).forEach((plotIndex, i) => {
    const rect = plotRect(plotIndex);
    const tx = rect.x + rect.w / 2;
    const ty = rect.y + 24;
    const phase = (state.time * 0.35 + i * 0.23) % 1;
    const go = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    const bx = x + (tx - x) * go + Math.sin(state.time * 9 + i * 2) * 7;
    const by = y + (ty - y) * go - Math.sin(go * Math.PI) * 26 + Math.cos(state.time * 11 + i) * 4;
    ctx.fillStyle = '#ffd94d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bx, by, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(bx - 2, by - 6, 5, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function drawLadybug(ctx, state) {
  const huntPlot = ladybugHunts(state);
  if (huntPlot < 0) return;
  const rect = plotRect(huntPlot);
  const x = rect.x + rect.w - 22 + Math.sin(state.time * 2.2) * 6;
  const y = rect.y + 22 + Math.cos(state.time * 1.7) * 4;
  ctx.fillStyle = '#e62e2e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - 3, y - 2, 2, 0, Math.PI * 2);
  ctx.arc(x + 3, y + 2, 2, 0, Math.PI * 2);
  ctx.arc(x + 1, y - 4, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x, y + 9);
  ctx.stroke();
  text(ctx, '🐞', x, y - 18, 13, INK, 'center');
}

export function drawQualityStars(ctx, state) {
  for (const plot of state.garden.plots) {
    if (!isReadyToHarvest(plot)) continue;
    const rect = plotRect(plot.index);
    const stars = previewQuality(plot, state);
    const label = starsText(stars);
    const bob = Math.sin(state.time * 3 + plot.index) * 2;
    text(ctx, label, rect.x + rect.w / 2 + 1, rect.y + 10 + bob, 18, INK, 'center');
    text(ctx, label, rect.x + rect.w / 2, rect.y + 9 + bob, 18, '#ffb400', 'center');
  }
  // Best stars sitting in each basket slot, top-right of the slot.
  CROPS.forEach((crop, i) => {
    const stars = bestStarsInBasket(state.inventory, crop.id);
    if (stars <= 0) return;
    const bx = 556 + i * 62;
    text(ctx, starsText(stars), bx + 51, 566 + 36 + 9, 12, INK, 'right');
    text(ctx, starsText(stars), bx + 50, 566 + 36 + 8, 12, '#ffb400', 'right');
  });
}

export function drawWetAndPopEffects(ctx, state) {
  for (const plot of state.garden.plots) {
    const rect = plotRect(plot.index);
    if (plot.wetTimer > 0) {
      ctx.fillStyle = 'rgba(40,70,120,' + Math.min(0.35, plot.wetTimer * 0.3) + ')';
      roundRect(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 8);
      ctx.fill();
    }
    if (plot.popTimer > 0) {
      const progress = 1 - plot.popTimer / 0.6;
      ctx.strokeStyle = 'rgba(126,217,87,' + (1 - progress) + ')';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2, 12 + progress * 34, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawFlyingHarvests(ctx, state) {
  for (const item of state.flyingItems ?? []) {
    const t = Math.min(1, item.age / 0.7);
    const x = item.x + (item.tx - item.x) * t;
    const y = item.y + (item.ty - item.y) * t - Math.sin(t * Math.PI) * 60;
    ctx.fillStyle = item.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, starsText(item.stars), x, y - 18, 12, '#ffb400', 'center');
  }
}

export function drawV2Systems(ctx, state) {
  drawCompanionLinks(ctx, state.garden.plots, state.time);
  drawWetAndPopEffects(ctx, state);
  drawRainBarrel(ctx, state);
  drawBeehive(ctx, state);
  drawLadybug(ctx, state);
  drawQualityStars(ctx, state);
  drawFlyingHarvests(ctx, state);
  drawForecastStrip(ctx, state);
  drawFestivalPanel(ctx, state);
  drawCompanionPanel(ctx, state);
}

export function festivalHudText(state) {
  const score = festivalScore(state);
  const tier = festivalTier(score);
  return tier.trophy + ' ' + score + ' · ' + tier.name;
}
