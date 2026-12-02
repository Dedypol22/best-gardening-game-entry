// Pollinators and predators: bees from the hive visit fruit and vine
// flowers, and a ladybug hunts aphids one plot per night.
import { cropById } from './config.js';
import { growthStage } from './crops.js';

// The hive hangs on the west fence, clear of the glasshouse.
export const HIVE_POSITION = { x: 56, y: 320 };

function isFlowering(plot) {
  if (!plot.cropId || plot.dead) return false;
  const crop = cropById(plot.cropId);
  return (crop.family === 'fruit' || crop.family === 'vine') && growthStage(plot) >= 2;
}

// Plots the bees will visit today: flowering fruit and vine crops.
export function beeVisits(state) {
  return state.garden.plots.filter((plot) => isFlowering(plot)).map((plot) => plot.index);
}

export function pollinationBonus(plot) {
  return plot.pollinated ? 1 : 0;
}

// The plot the ladybug is hunting on, or -1 when the beds are clean.
export function ladybugHunts(state) {
  const infested = state.garden.plots.filter((plot) => plot.aphids && !plot.dead);
  if (infested.length === 0) return -1;
  if (state.ladybugPlot >= 0 && infested.some((plot) => plot.index === state.ladybugPlot)) {
    return state.ladybugPlot;
  }
  return infested[0].index;
}

// Overnight: bees mark flowering crops as pollinated, and the ladybug
// clears aphids from the plot it hunted — saving the gardener energy.
export function applyPollinatorsOvernight(state) {
  const visited = [];
  for (const plot of state.garden.plots) {
    if (isFlowering(plot)) {
      plot.pollinated = true;
      visited.push(plot.index);
    }
  }
  let ladybugCleared = -1;
  const huntPlot = ladybugHunts(state);
  if (huntPlot >= 0) {
    state.garden.plots[huntPlot].aphids = false;
    ladybugCleared = huntPlot;
  }
  state.ladybugPlot = ladybugHunts(state);
  return { visited, ladybugCleared };
}

// A pollinated crop sometimes gives a bonus second harvest.
export function pollinationDoubleChance(plot) {
  return plot.pollinated ? 0.3 : 0;
}

export function beeCount(state) {
  return Math.min(6, 2 + beeVisits(state).length);
}
