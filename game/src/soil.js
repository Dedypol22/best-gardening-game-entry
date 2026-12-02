// Soil health and the rotation journal: every bed remembers what
// grew there. Rotating crop families feeds the soil, monoculture
// tires it, and healthy soil (70+) lifts harvest quality.
import { BED_COLS, GLASS_FIRST_INDEX, cropById, plotRect } from './config.js';

const INK = '#2b1d12';
export const SOIL_HEALTHY_AT = 70;

const FAMILY_ICONS = { root: '🥕', legume: '🫛', fruit: '🍅', vine: '🎃' };
const FAMILY_SHORT = { root: 'ROOT', legume: 'LEGUME', fruit: 'FRUIT', vine: 'VINE' };

// Beds: the three outdoor rows, then the two glasshouse columns.
export function bedIdForPlot(plotIndex) {
  if (plotIndex < GLASS_FIRST_INDEX) return Math.floor(plotIndex / BED_COLS);
  return 3 + ((plotIndex - GLASS_FIRST_INDEX) % 2);
}

export function bedLabel(bedId) {
  return bedId < 3 ? 'Bed ' + (bedId + 1) : 'Glass ' + (bedId - 2);
}

export function createSoilState() {
  return {
    beds: [0, 1, 2, 3, 4].map((id) => ({ id, health: 60, history: [] })),
  };
}

export function soilState(state) {
  if (!state.soil) state.soil = createSoilState();
  return state.soil;
}

export function soilHealth(bed, state) {
  const bedId = typeof bed === 'number' ? bed : bedIdForPlot(bed.index ?? bed);
  return soilState(state).beds[bedId]?.health ?? 60;
}

// Record a planting: a new family feeds the soil, a repeat tires it.
export function recordPlanting(bed, family, state) {
  const bedId = typeof bed === 'number' ? bed : bedIdForPlot(bed.index ?? bed);
  const record = soilState(state).beds[bedId];
  if (!record) return 60;
  const last = record.history[record.history.length - 1];
  if (last === family) record.health = Math.max(5, record.health - 12);
  else if (last) record.health = Math.min(100, record.health + 10);
  record.history.push(family);
  if (record.history.length > 6) record.history = record.history.slice(-6);
  return record.health;
}

// Compost is food for the soil as well as the plant.
export function feedSoil(bed, state, amount = 8) {
  const bedId = typeof bed === 'number' ? bed : bedIdForPlot(bed.index ?? bed);
  const record = soilState(state).beds[bedId];
  if (record) record.health = Math.min(100, record.health + amount);
  return record?.health ?? 60;
}

// Healthy soil pays back in stars at harvest time.
export function rotationBonus(bed, state) {
  const health = state ? soilHealth(bed, state) : 60;
  return {
    qualityPoints: health >= SOIL_HEALTHY_AT ? 1 : 0,
    growth: health >= SOIL_HEALTHY_AT ? 0.25 : 0,
    healthy: health >= SOIL_HEALTHY_AT,
  };
}

export function familyIcon(family) {
  return FAMILY_ICONS[family] ?? '🌱';
}

export function familyShort(family) {
  return FAMILY_SHORT[family] ?? family;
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

function healthColor(health) {
  if (health >= SOIL_HEALTHY_AT) return '#3e9e4f';
  if (health >= 40) return '#ffb400';
  return '#e4572e';
}

// One meter: bed name, red-to-green bar, health number, rotation arrow.
function drawSoilMeter(ctx, state, bedId, x, y, w, light = false) {
  const health = soilHealth(bedId, state);
  const record = soilState(state).beds[bedId];
  const last = record.history[record.history.length - 1];
  const prev = record.history[record.history.length - 2];
  const rotated = Boolean(last && prev && last !== prev);
  const labelW = Math.min(62, Math.floor(w * 0.42));
  label(ctx, '🪱 ' + bedLabel(bedId), x, y, 11, light ? '#fff7e0' : INK, 'left');
  const barX = x + labelW;
  const barW = Math.max(18, w - labelW - 46);
  roundRect(ctx, barX, y - 6, barW, 12, 6);
  ctx.fillStyle = '#e8dfc8';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  roundRect(ctx, barX + 1, y - 5, Math.max(4, (barW - 2) * (health / 100)), 10, 5);
  ctx.fillStyle = healthColor(health);
  ctx.fill();
  label(ctx, String(health), barX + barW + 16, y, 12, healthColor(health));
  label(ctx, rotated ? '↻' : '·', barX + barW + 34, y, 14, rotated ? '#2e8b3a' : '#a08c5a');
}

// Meters at the head of every outdoor bed and inside the glasshouse.
export function drawSoilMeters(ctx, state) {
  for (let row = 0; row < 3; row += 1) {
    const first = plotRect(row * BED_COLS);
    // The meter rides the wooden frame band at the head of the bed.
    drawSoilMeter(ctx, state, row, first.x - 6, first.y - 7, 176, true);
  }
  if (state.glasshouse?.built) {
    // Compact meters tucked under the glasshouse header, one per bed.
    [3, 4].forEach((bedId, i) => {
      const health = soilHealth(bedId, state);
      const x = 720 + i * 108;
      const y = 216;
      label(ctx, '🪱 G' + (i + 1), x, y, 10, INK, 'left');
      roundRect(ctx, x + 34, y - 5, 40, 10, 5);
      ctx.fillStyle = '#e8dfc8';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      roundRect(ctx, x + 35, y - 4, Math.max(3, 38 * (health / 100)), 8, 4);
      ctx.fillStyle = healthColor(health);
      ctx.fill();
      label(ctx, String(health), x + 86, y, 10, healthColor(health));
    });
  }
}

// The rotation journal: family history per bed, season by season.
export function drawSoilJournal(ctx, state) {
  const x = 952;
  const y = 470;
  const w = 312;
  const h = 84;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#eaffea';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  label(ctx, '🪱 SOIL JOURNAL · rotate families!', x + w / 2, y + 14, 13, INK);
  soilState(state).beds.forEach((bed, i) => {
    const rowY = y + 30 + i * 11;
    const history = bed.history.slice(-4).map((f) => familyIcon(f)).join(' ');
    label(ctx, bedLabel(bed.id), x + 14, rowY, 10, INK, 'left');
    label(ctx, history || '— fallow —', x + 86, rowY, 10, '#2e5b2e', 'left');
    label(ctx, bed.health >= SOIL_HEALTHY_AT ? '★ soil' : String(bed.health), x + w - 14, rowY, 10, healthColor(bed.health), 'right');
  });
}

export function soilSummaryText(state) {
  const healthy = soilState(state).beds.filter((b) => b.health >= SOIL_HEALTHY_AT).length;
  return healthy + '/5 beds healthy';
}

export function cropFamily(cropId) {
  return cropById(cropId).family;
}
