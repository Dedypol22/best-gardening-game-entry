// Companion planting: neighbouring crops that help each other grow.
// Pairs sit side by side in the 3x6 beds and the 2x3 glasshouse beds
// (right or below neighbour in each grid).
import { BED_COLS, BED_ROWS, GLASS_COLS, GLASS_FIRST_INDEX, GLASS_ROWS, cropById, plotRect } from './config.js';

export const COMPANION_RULES = [
  { a: 'peas', b: 'carrot', kind: 'growth', label: 'Peas feed Carrots' },
  { a: 'tomato', b: 'aubergine', kind: 'quality', label: 'Tomato + Aubergine fruit' },
  { a: 'pumpkin', b: 'peas', kind: 'shade', label: 'Pumpkin shades Peas' },
  { a: 'radish', b: 'tomato', kind: 'guard', label: 'Radish guards Tomato' },
];

function ruleFor(cropA, cropB) {
  return COMPANION_RULES.find(
    (rule) => (rule.a === cropA && rule.b === cropB) || (rule.a === cropB && rule.b === cropA),
  ) ?? null;
}

function neighbourIndexes(index) {
  const result = [];
  if (index >= GLASS_FIRST_INDEX) {
    const local = index - GLASS_FIRST_INDEX;
    const col = local % GLASS_COLS;
    const row = Math.floor(local / GLASS_COLS);
    if (col < GLASS_COLS - 1) result.push(index + 1);
    if (row < GLASS_ROWS - 1) result.push(index + GLASS_COLS);
    return result;
  }
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  if (col < BED_COLS - 1) result.push(index + 1);
  if (row < BED_ROWS - 1) result.push(index + BED_COLS);
  return result;
}

// Every active companion pair currently planted in the beds.
export function companionPairs(plots) {
  const pairs = [];
  for (const plot of plots) {
    if (!plot.cropId || plot.dead) continue;
    for (const otherIndex of neighbourIndexes(plot.index)) {
      const other = plots[otherIndex];
      if (!other || !other.cropId || other.dead) continue;
      const rule = ruleFor(plot.cropId, other.cropId);
      if (rule) pairs.push({ a: plot.index, b: other.index, kind: rule.kind, label: rule.label });
    }
  }
  return pairs;
}

// The combined help one plot receives from its companions tonight.
export function companionBonusFor(plot, plots) {
  const bonus = { growth: 0, quality: 0, shade: false, guarded: false, labels: [] };
  if (!plot.cropId || plot.dead) return bonus;
  for (const pair of companionPairs(plots)) {
    if (pair.a !== plot.index && pair.b !== plot.index) continue;
    if (pair.kind === 'growth') bonus.growth += 0.5;
    if (pair.kind === 'quality') bonus.quality += 1;
    if (pair.kind === 'shade' && plot.cropId === 'peas') bonus.shade = true;
    if (pair.kind === 'guard' && plot.cropId === 'tomato') bonus.guarded = true;
    if (!bonus.labels.includes(pair.label)) bonus.labels.push(pair.label);
  }
  return bonus;
}

export function activeCompanionLabels(plots) {
  const labels = [];
  for (const pair of companionPairs(plots)) {
    if (!labels.includes(pair.label)) labels.push(pair.label);
  }
  return labels;
}

// Dashed gold-green links with a leaf heart between companion plots.
export function drawCompanionLinks(ctx, plots, time) {
  const pairs = companionPairs(plots);
  for (const pair of pairs) {
    const ra = plotRect(pair.a);
    const rb = plotRect(pair.b);
    const ax = ra.x + ra.w / 2;
    const ay = ra.y + ra.h / 2;
    const bx = rb.x + rb.w / 2;
    const by = rb.y + rb.h / 2;
    ctx.save();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#2e8b3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    ctx.fillStyle = '#ff5d8f';
    ctx.strokeStyle = '#2b1d12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx - 5, my - 3, 6, 0, Math.PI * 2);
    ctx.arc(mx + 5, my - 3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx - 10, my - 1);
    ctx.lineTo(mx, my + 10);
    ctx.lineTo(mx + 10, my - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  return pairs.length;
}

export function companionCropNames(pair) {
  return cropById(pair.a).name + ' + ' + cropById(pair.b).name;
}
