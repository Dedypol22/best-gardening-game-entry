// Garden beds and plots: moisture, fertility, family rotation, plant/water/harvest.
// Plots 18-23 live under glass in the glasshouse; heritage plots grow
// from saved three-star seed and carry a golden shimmer.
import { GLASS_FIRST_INDEX, TOTAL_PLOTS, cropById } from './config.js';

export function createEmptyPlot(index) {
  return {
    index,
    glasshouse: index >= GLASS_FIRST_INDEX,
    heritage: false,
    cropId: null,
    growth: 0, // watered growth points; stage derives from this
    moisture: 1, // 0 dry .. 3 soaked; carries between days
    fertility: 1, // 0 tired .. 2 rich
    lastFamily: null,
    dryDays: 0,
    wilted: false,
    dead: false,
    aphids: false,
    plantedDay: 0,
    pollinated: false, // visited by bees while flowering
    readySinceDay: 0, // first day this crop could be harvested
    wetTimer: 0, // freshly watered sheen
    popTimer: 0, // growth-stage pop tween
  };
}

export function createGarden() {
  const plots = [];
  for (let i = 0; i < TOTAL_PLOTS; i += 1) plots.push(createEmptyPlot(i));
  return { plots, compostScraps: 0 };
}

export function plantCrop(plot, cropId, day, heritage = false) {
  const crop = cropById(cropId);
  if (plot.lastFamily === crop.family) plot.fertility = Math.max(0, plot.fertility - 1);
  else if (plot.lastFamily) plot.fertility = Math.min(2, plot.fertility + 1);
  plot.heritage = Boolean(heritage);
  plot.cropId = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.dead = false;
  plot.aphids = false;
  plot.plantedDay = day;
  plot.lastFamily = crop.family;
  plot.pollinated = false;
  plot.readySinceDay = 0;
  plot.popTimer = 0.6;
}

export function waterPlot(plot) {
  plot.moisture = Math.min(3, plot.moisture + 2);
  plot.wilted = false;
  plot.wetTimer = 1.2;
}

export function harvestPlot(plot) {
  const cropId = plot.cropId;
  plot.heritage = false;
  plot.cropId = null;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.dead = false;
  plot.aphids = false;
  plot.pollinated = false;
  plot.readySinceDay = 0;
  return cropId;
}

export function clearDeadPlot(plot) {
  plot.cropId = null;
  plot.growth = 0;
  plot.dead = false;
  plot.wilted = false;
  plot.dryDays = 0;
  plot.aphids = false;
}

export function applyCompost(plot) {
  plot.fertility = Math.min(2, plot.fertility + 1);
}

export function soilKind(plot) {
  if (plot.fertility >= 2 && plot.moisture > 0) return 'rich';
  if (plot.moisture > 0) return 'moist';
  return 'dry';
}
