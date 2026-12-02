// Crop growth: stages, end-of-day grow/wilt/die rules, season affinity, yield and price.
import { cropById } from './config.js';

// Stage 0 seed, 1 sprout, 2 leafy plant, 3 ready to harvest.
export function growthStage(plot) {
  if (!plot.cropId) return -1;
  if (plot.dead) return 0;
  const crop = cropById(plot.cropId);
  const ratio = plot.growth / crop.growthDays;
  if (ratio >= 1) return 3;
  if (ratio >= 0.45) return 2;
  if (plot.growth >= 1) return 1;
  return 0;
}

export function isReadyToHarvest(plot) {
  return Boolean(plot.cropId) && !plot.dead && growthStage(plot) === 3;
}

export function seasonGrowthRate(crop, seasonId) {
  if (crop.bonusSeason === seasonId) return 1.5;
  if (seasonId === 'winter' && crop.id !== 'radish' && crop.id !== 'peas') return 0.4;
  if (crop.bonusSeason) return 0.8;
  return 1;
}

// Under glass the cold cannot bite: winter slowness is waived and
// growth runs 20% faster than the outdoor beds.
export function glassGrowthRate(crop, seasonId, plot) {
  const base = seasonGrowthRate(crop, seasonId);
  if (!plot?.glasshouse) return base;
  return Math.max(base, 1) * 1.2;
}

// Advances one plot by one night. Returns 'grew' | 'wilted' | 'died' | 'paused' | 'empty'.
// companionBonus carries the growth help from neighbouring companion crops.
export function advancePlotOvernight(plot, seasonId, weather, companionBonus = null) {
  if (!plot.cropId) return 'empty';
  if (plot.dead) return 'paused';
  const crop = cropById(plot.cropId);
  // Glasshouse crops are frost-proof: the cold never reaches them.
  const frostKills = !plot.glasshouse && weather === 'frost' && plot.moisture === 0 && crop.id !== 'radish' && crop.id !== 'peas';
  if (frostKills) {
    plot.dead = true;
    plot.wilted = true;
    return 'died';
  }
  if (plot.moisture > 0) {
    if (plot.aphids) return 'paused';
    let gain = glassGrowthRate(crop, seasonId, plot);
    if (companionBonus) gain += companionBonus.growth;
    if (plot.fertility >= 2) gain += 0.5;
    if (plot.fertility === 0) gain *= 0.7;
    plot.growth = Math.min(crop.growthDays, plot.growth + gain);
    plot.dryDays = 0;
    plot.wilted = false;
    return 'grew';
  }
  plot.dryDays += 1;
  plot.wilted = true;
  const dryLimit = crop.thirsty ? 1 : 2;
  if (plot.dryDays >= dryLimit + 1) {
    plot.dead = true;
    return 'died';
  }
  return 'wilted';
}

// Pumpkin shade keeps a companion's soil moist one step longer.
// Glasshouse soil is heat-proof: a heat wave dries it no faster.
export function drySoilOvernight(plot, weather, shaded = false) {
  if (weather === 'rain') {
    plot.moisture = 3;
    return;
  }
  let loss = weather === 'heat' && !plot.glasshouse ? 2 : 1;
  if (shaded) loss = Math.max(0, loss - 1);
  plot.moisture = Math.max(0, plot.moisture - loss);
}

export function harvestYield(plot, random) {
  if (plot.fertility >= 2 && random() < 0.35) return 2;
  return 1;
}

export function sellPriceFor(crop, seasonId) {
  const mult = crop.bonusSeason === seasonId ? crop.bonusMult : 1;
  return Math.round(crop.price * mult);
}
