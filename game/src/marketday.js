// Village Market Day: every seventh day the village comes to the
// garden gate. Three neighbours set up a striped stall, bunting goes
// up, every sale pays 1.8x, and premium orders appear on the board.
import { cropById, seasonForDay } from './config.js';
import { sellPriceFor } from './crops.js';
import { qualityPrice } from './quality.js';

const INK = '#2b1d12';
export const MARKET_DAYS = [7, 14, 21, 28];
export const MARKET_MULTIPLIER = 1.8;

export function isMarketDay(day) {
  return MARKET_DAYS.includes(day);
}

export function isMarketTomorrow(day) {
  return isMarketDay(day + 1);
}

// The price lift in force today: 1.8 on market days, 1 otherwise.
export function marketPriceMultiplier(state) {
  return isMarketDay(state.day) ? MARKET_MULTIPLIER : 1;
}

// Premium orders the villagers bring with them on market day.
export function marketOrders(state) {
  if (!isMarketDay(state.day)) return [];
  return [
    { cropId: 'tomato', qty: 2, bonus: 60, daysLeft: 1, madeDay: state.day, market: true },
    { cropId: 'pumpkin', qty: 1, bonus: 70, daysLeft: 1, madeDay: state.day, market: true },
  ];
}

// What one item earns at the market stall today, stars included.
export function marketDayPrice(cropId, stars, state) {
  const crop = cropById(cropId);
  const base = sellPriceFor(crop, seasonForDay(state.day).id);
  return Math.round(qualityPrice(base, stars) * marketPriceMultiplier(state));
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

const VILLAGERS = [
  { name: 'Mara', skin: '#ffe0bd', hat: '#e4572e', shirt: '#7b2fbf', wants: '★★★ Tomato!', bubble: '★★★ Tomato · 60c' },
  { name: 'Tomas', skin: '#c98d5e', hat: '#2f9df4', shirt: '#3e9e4f', wants: 'Pumpkin!', bubble: 'Pumpkin · 70c' },
  { name: 'Ivy', skin: '#ffe0bd', hat: '#ffd94d', shirt: '#e62e2e', wants: 'Fresh peas!', bubble: 'Peas · premium' },
];

function drawVillager(ctx, villager, x, y, time, index) {
  const bob = Math.sin(time * 2.4 + index * 1.7) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1.35, 1.35);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 30 - bob, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body and head.
  ctx.fillStyle = villager.shirt;
  roundRect(ctx, -12, -2, 24, 26, 7);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = villager.skin;
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Hat and a smile.
  ctx.fillStyle = villager.hat;
  ctx.beginPath();
  ctx.ellipse(0, -19, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -19, 8, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-3.5, -12, 1.4, 0, Math.PI * 2);
  ctx.arc(3.5, -12, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -9, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  label(ctx, villager.name, 0, 34, 10, '#ffffff');
  ctx.restore();
  // Speech bubble with the order, staggered so neighbours never overlap.
  const bw = 118;
  const bx = x - bw / 2;
  const by = y - (index === 1 ? 92 : 60) + bob;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, bx, by, bw, 24, 8);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 5, by + 24);
  ctx.lineTo(x + 3, by + 24);
  ctx.lineTo(x - 1, by + 31);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  label(ctx, villager.bubble, x, by + 12, 10, INK);
}

// Bunting: two strings of coloured triangles over the market corner.
function drawBunting(ctx, time) {
  const colors = ['#e4572e', '#ffd94d', '#3e9e4f', '#2f9df4', '#ff5d8f'];
  const strings = [
    { x1: 690, y1: 464, x2: 940, y2: 452 },
    { x1: 700, y1: 486, x2: 935, y2: 476 },
  ];
  for (const s of strings) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.quadraticCurveTo((s.x1 + s.x2) / 2, Math.max(s.y1, s.y2) + 18, s.x2, s.y2);
    ctx.stroke();
    for (let i = 0; i < 9; i += 1) {
      const t = (i + 0.5) / 9;
      const x = s.x1 + (s.x2 - s.x1) * t;
      const y = s.y1 + (s.y2 - s.y1) * t + Math.sin(t * Math.PI) * 13;
      const sway = Math.sin(time * 3 + i) * 1.5;
      ctx.fillStyle = colors[i % colors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 8, y);
      ctx.lineTo(x + 8, y);
      ctx.lineTo(x + sway, y + 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}

// The full market-day scene: striped stall, bunting and neighbours.
// On quiet days only a small sign hints at the next market day.
export function drawMarketStall(ctx, state) {
  const x = 882;
  const y = 520;
  if (!isMarketDay(state.day)) {
    const next = MARKET_DAYS.find((d) => d > state.day);
    if (next) label(ctx, '🎪 Market Day: day ' + next, x, y + 52, 11, '#7a4a26');
    return;
  }
  drawBunting(ctx, state.time);
  // Striped canopy over a bigger stall.
  ctx.fillStyle = '#a9713f';
  roundRect(ctx, x - 78, y - 16, 156, 48, 6);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#e4572e' : '#fff7e0';
    ctx.beginPath();
    ctx.moveTo(x - 84 + i * 28, y - 16);
    ctx.lineTo(x - 70 + i * 28, y - 50);
    ctx.lineTo(x - 56 + i * 28, y - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const fruitColors = ['#e62e2e', '#ff8c1a', '#ffb400', '#7ed957', '#7b2fbf'];
  fruitColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x - 48 + i * 24, y + 6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  label(ctx, '×1.8', x + 52, y + 22, 13, '#ffffff');
  // The three neighbours queue along the path with their orders.
  VILLAGERS.forEach((villager, i) => {
    drawVillager(ctx, villager, 688 + i * 84, 512, state.time, i);
  });
}

// The premium price board shown on market days.
export function drawMarketPriceBoard(ctx, state) {
  if (!isMarketDay(state.day)) return;
  const x = 952;
  const y = 470;
  const w = 312;
  const h = 84;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#ffe9a8';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  label(ctx, '🎪 MARKET DAY PRICES ×1.8', x + w / 2, y + 16, 14, INK);
  label(ctx, '★★★ Tomato ' + marketDayPrice('tomato', 3, state) + 'c · ★★★ Pumpkin ' + marketDayPrice('pumpkin', 3, state) + 'c', x + w / 2, y + 38, 13, '#7a4a26');
  label(ctx, 'Premium orders: Tomato +60c · Pumpkin +70c', x + w / 2, y + 58, 12, '#7a4a26');
  label(ctx, 'Sell today — prices fall tomorrow!', x + w / 2, y + 74, 11, '#c40000');
}
