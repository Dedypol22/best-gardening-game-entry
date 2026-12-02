// Seed saving and heritage varieties: a three-star harvest can be
// saved as seed instead of sold. Heritage plants grow with a golden
// shimmer, start one star richer and sell for 1.3x the usual price.
import { CROPS, cropById, plotRect } from './config.js';

const INK = '#2b1d12';
export const HERITAGE_PRICE_MULT = 1.3;
export const SEEDS_PER_SAVE = 2;

export function createSeedVault() {
  const heritage = {};
  for (const crop of CROPS) heritage[crop.id] = 0;
  return { heritage, savedVarieties: [] };
}

export function seedVault(state) {
  if (!state.seeds) state.seeds = createSeedVault();
  return state.seeds;
}

// Turn one three-star basket item into heritage seeds for its crop.
// Returns true when a save happened.
export function saveSeeds(state, cropId) {
  const vault = seedVault(state);
  const stars = state.inventory.basketStars?.[cropId] ?? [];
  const index = stars.findIndex((s) => s >= 3);
  if (index < 0) return false;
  stars.splice(index, 1);
  if (state.inventory.basketHeritage?.[cropId]) state.inventory.basketHeritage[cropId].splice(index, 1);
  state.inventory.basket[cropId] = Math.max(0, (state.inventory.basket[cropId] ?? 0) - 1);
  vault.heritage[cropId] = (vault.heritage[cropId] ?? 0) + SEEDS_PER_SAVE;
  if (!vault.savedVarieties.includes(cropId)) vault.savedVarieties.push(cropId);
  return true;
}

export function heritageSeedCount(state, cropId) {
  return seedVault(state).heritage[cropId] ?? 0;
}

// Planting spends a heritage seed first when one is in the vault.
export function spendHeritageSeed(state, cropId) {
  const vault = seedVault(state);
  if ((vault.heritage[cropId] ?? 0) <= 0) return false;
  vault.heritage[cropId] -= 1;
  return true;
}

// What heritage blood gives a growing plant: richer stars, dearer fruit.
export function heritageBonus(plot) {
  if (!plot?.heritage) return { qualityPoints: 0, priceMult: 1 };
  return { qualityPoints: 2, priceMult: HERITAGE_PRICE_MULT };
}

export function heritageVarietyCount(state) {
  return seedVault(state).savedVarieties.length;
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

// Golden frame and sparkles around a heritage plant.
export function drawHeritageShimmer(ctx, plot, time) {
  if (!plot.heritage || !plot.cropId || plot.dead) return;
  const rect = plotRect(plot.index);
  ctx.save();
  ctx.strokeStyle = '#ffb400';
  ctx.lineWidth = 4;
  roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 9);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  for (let i = 0; i < 4; i += 1) {
    const phase = time * 2.2 + plot.index * 1.3 + i * 1.6;
    const sx = rect.x + 16 + ((i * 23 + Math.floor(phase * 4)) % Math.max(20, rect.w - 32));
    const sy = rect.y + 12 + ((i * 17 + Math.floor(phase * 3)) % Math.max(16, rect.h - 30));
    const r = 3 + Math.sin(phase * 3) * 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 2);
    ctx.lineTo(sx + r, sy);
    ctx.lineTo(sx, sy + r * 2);
    ctx.lineTo(sx - r, sy);
    ctx.closePath();
    ctx.fill();
  }
  label(ctx, '✦ HERITAGE', rect.x + rect.w / 2, rect.y + rect.h - 8, 9, '#ffd94d');
  ctx.restore();
}

// The Seed Vault panel: golden seeds per variety and the save button.
export function drawSeedVault(ctx, state) {
  const x = 952;
  const y = 370;
  const w = 312;
  const h = 92;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#fff3c4';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  label(ctx, '✦ SEED VAULT ×1.3', x + 14, y + 16, 14, INK, 'left');
  const vault = seedVault(state);
  CROPS.forEach((crop, i) => {
    const cx = x + 30 + i * 50;
    const count = vault.heritage[crop.id] ?? 0;
    ctx.fillStyle = count > 0 ? '#ffb400' : '#e8dfc8';
    ctx.beginPath();
    ctx.ellipse(cx, y + 42, 9, 12, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx, y + 42, 4, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, '×' + count, cx, y + 62, 12, count > 0 ? '#7a4a26' : '#a08c5a');
    label(ctx, crop.name.slice(0, 4), cx, y + 76, 9, '#7a4a26');
  });
  // Save button lights up while a three-star harvest waits.
  const pending = state.pendingSeedSave;
  const bx = x + w - 118;
  const by = y + 6;
  roundRect(ctx, bx, by, 110, 20, 7);
  ctx.fillStyle = pending ? '#ffb400' : '#e8dfc8';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  label(ctx, pending ? 'SAVE SEEDS (V)' : '★★★ → seeds', bx + 55, by + 10, 10, INK);
  return { x: bx, y: by, w: 110, h: 20 };
}

export function heritageCropName(cropId) {
  return cropById(cropId).name;
}
