// Game state machine: day and energy cycle, weather and aphid events, scoring, year end.
import { CAN_CAPACITY, CROPS, ENERGY_COST, ENERGY_PER_DAY, TOOLS, YEAR_DAYS, seasonForDay } from './config.js';
import { createGarden, plantCrop, waterPlot, harvestPlot, clearDeadPlot, applyCompost } from './garden.js';
import { advancePlotOvernight, drySoilOvernight, harvestYield, isReadyToHarvest } from './crops.js';
import { createMarket, ensureOrders, buySeed, sellBasket, ageOrders, basketTotal } from './market.js';
import { createRandom, pickRandom } from './random.js';
import { playSplashSound, playThudSound, playChimeSound, playCoinSound, playBirdsong, playRainSound } from './audio.js';

export function weatherForDay(day, random) {
  const seasonId = seasonForDay(day).id;
  const roll = random();
  if (seasonId === 'summer') return roll < 0.3 ? 'heat' : roll < 0.45 ? 'rain' : 'sunny';
  if (seasonId === 'winter') return roll < 0.4 ? 'frost' : roll < 0.55 ? 'rain' : 'sunny';
  if (seasonId === 'autumn' && day >= 20) return roll < 0.25 ? 'frost' : roll < 0.5 ? 'rain' : 'sunny';
  return roll < 0.3 ? 'rain' : 'sunny';
}

export function createGameState(seed) {
  const random = createRandom(seed);
  const state = {
    mode: 'title',
    time: 0,
    seed,
    random,
    day: 1,
    energy: ENERGY_PER_DAY,
    tool: 'trowel',
    selectedSeed: 'radish',
    selectedPlot: -1,
    hoverPlot: -1,
    canWater: CAN_CAPACITY,
    pouring: false,
    pourTimer: 0,
    garden: createGarden(),
    market: createMarket(),
    inventory: { seeds: {}, basket: {} },
    gardener: { x: 460, y: 360, tx: 460, ty: 360, moving: false, pendingPlot: -1 },
    weather: 'sunny',
    tomorrowWeather: 'sunny',
    weatherByDay: {},
    particles: [],
    popups: [],
    message: '',
    banner: '',
    bannerTimer: 0,
    daySummary: null,
    score: 0,
    keys: {},
  };
  for (const crop of CROPS) {
    state.inventory.seeds[crop.id] = crop.id === 'radish' ? 4 : crop.id === 'carrot' ? 2 : 1;
    state.inventory.basket[crop.id] = 0;
  }
  for (let d = 1; d <= YEAR_DAYS + 1; d += 1) state.weatherByDay[d] = weatherForDay(d, random);
  state.weather = state.weatherByDay[1];
  state.tomorrowWeather = state.weatherByDay[2];
  ensureOrders(state.market, random, 1);
  return state;
}

export function startGame(state) {
  state.mode = 'playing';
  state.message = 'Plant seeds, water them, and end the day to grow!';
  playBirdsong(seasonForDay(state.day).id);
}

export function spendEnergy(state, amount) {
  if (state.energy < amount) {
    state.message = 'Out of energy — end the day (N)!';
    return false;
  }
  state.energy -= amount;
  return true;
}

export function addParticles(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: x + (state.random() - 0.5) * 40,
      y: y + (state.random() - 0.5) * 20,
      vx: (state.random() - 0.5) * 60,
      vy: -30 - state.random() * 50,
      size: 2 + state.random() * 3,
      color,
      age: 0,
      life: 0.6,
    });
  }
}

export function addPopup(state, x, y, label) {
  state.popups.push({ x, y, label, age: 0, life: 1.4 });
}

export function useToolOnPlot(state, plotIndex) {
  if (state.mode !== 'playing') return;
  const plot = state.garden.plots[plotIndex];
  if (!plot) return;
  state.selectedPlot = plotIndex;
  const rectCenter = { x: 120 + (plotIndex % 6) * 114 + 52, y: 218 + Math.floor(plotIndex / 6) * 96 + 43 };
  if (plot.aphids && state.tool !== 'can') {
    if (!spendEnergy(state, ENERGY_COST.aphid)) return;
    plot.aphids = false;
    state.message = 'Aphids cleared! The crop can grow again.';
    addParticles(state, rectCenter.x, rectCenter.y, '#7ed957', 8);
    playThudSound();
    return;
  }
  if (state.tool === 'trowel') {
    if (plot.dead) {
      clearDeadPlot(plot);
      state.message = 'Cleared the dead crop. Ready to replant.';
      playThudSound();
      return;
    }
    if (plot.cropId) {
      state.message = 'That plot is already planted.';
      return;
    }
    if ((state.inventory.seeds[state.selectedSeed] ?? 0) <= 0) {
      state.message = 'No ' + state.selectedSeed + ' seeds — buy at the stall (B).';
      return;
    }
    if (!spendEnergy(state, ENERGY_COST.plant)) return;
    state.inventory.seeds[state.selectedSeed] -= 1;
    plantCrop(plot, state.selectedSeed, state.day);
    state.message = 'Planted ' + state.selectedSeed + '! Water it so it grows tonight.';
    addParticles(state, rectCenter.x, rectCenter.y, '#8a5a33', 10);
    playThudSound();
  } else if (state.tool === 'can') {
    if (state.canWater <= 0) {
      state.message = 'Can is empty — refill at the well (E).';
      return;
    }
    if (!spendEnergy(state, ENERGY_COST.water)) return;
    state.canWater -= 1;
    waterPlot(plot);
    state.pouring = true;
    state.pourTimer = 0.7;
    state.message = 'Watered! Moisture ' + plot.moisture + '/3.';
    addParticles(state, rectCenter.x, rectCenter.y, '#54c8ff', 12);
    playSplashSound();
  } else if (state.tool === 'basket') {
    if (!isReadyToHarvest(plot)) {
      state.message = plot.cropId ? 'Not ready yet — keep it watered.' : 'Nothing to harvest there.';
      return;
    }
    if (!spendEnergy(state, ENERGY_COST.harvest)) return;
    const cropId = harvestPlot(plot);
    const amount = harvestYield(plot, state.random);
    state.inventory.basket[cropId] = (state.inventory.basket[cropId] ?? 0) + amount;
    state.garden.compostScraps += 1;
    const cropName = CROPS.find((c) => c.id === cropId)?.name ?? cropId;
    addPopup(state, rectCenter.x, rectCenter.y - 20, '+' + amount + ' ' + cropName);
    addParticles(state, rectCenter.x, rectCenter.y, '#ffd94d', 10);
    state.message = 'Harvested ' + cropName + '! Sell at the stall (S).';
    playChimeSound();
  } else if (state.tool === 'compost') {
    if (state.garden.compostScraps < 3) {
      state.message = 'Compost needs 3 harvest scraps (have ' + state.garden.compostScraps + ').';
      return;
    }
    if (!spendEnergy(state, ENERGY_COST.compost)) return;
    state.garden.compostScraps -= 3;
    applyCompost(plot);
    state.message = 'Compost spread! Fertility ' + plot.fertility + '/2.';
    addParticles(state, rectCenter.x, rectCenter.y, '#ffb400', 8);
    playThudSound();
  }
  if (state.energy <= 0 && state.mode === 'playing') {
    state.message = 'Energy spent — the day ends cleanly.';
  }
}

export function interactWithWorld(state) {
  if (state.mode !== 'playing') return;
  const g = state.gardener;
  const nearWell = Math.hypot(g.x - 848, g.y - 150) < 110;
  const nearStall = Math.hypot(g.x - 882, g.y - 528) < 130;
  const nearCompost = Math.hypot(g.x - 58, g.y - 528) < 110;
  const aphidPlot = state.garden.plots.find((p) => p.aphids);
  if (aphidPlot && state.selectedPlot === aphidPlot.index) {
    useToolOnPlot(state, aphidPlot.index);
    return;
  }
  if (nearWell || state.canWater < CAN_CAPACITY) {
    state.canWater = CAN_CAPACITY;
    state.message = 'Watering can refilled at the well! (6 pours)';
    playSplashSound();
    return;
  }
  if (nearStall) {
    sellAtStall(state);
    return;
  }
  if (nearCompost) {
    state.tool = 'compost';
    state.message = 'Compost tool ready — click a plot to enrich it.';
    return;
  }
  state.message = 'Walk to the well, stall or compost heap, then press E.';
}

export function sellAtStall(state) {
  if (state.mode !== 'playing') return;
  if (basketTotal(state.inventory) === 0) {
    state.message = 'Basket is empty — harvest a glowing crop first!';
    return;
  }
  const seasonId = seasonForDay(state.day).id;
  const result = sellBasket(state.market, state.inventory, seasonId, state.random, state.day);
  state.message = 'Sold for ' + result.earned + 'c' + (result.completed ? ' · ' + result.completed + ' order(s) done!' : '') + ' Coins: ' + state.market.coins + 'c';
  addPopup(state, 882, 470, '+' + result.earned + 'c');
  playCoinSound();
}

export function buySelectedSeed(state) {
  if (state.mode !== 'playing') return;
  const ok = buySeed(state.market, state.inventory, state.selectedSeed);
  state.message = ok ? 'Bought a ' + state.selectedSeed + ' seed.' : 'Not enough coins for that seed.';
  if (ok) playCoinSound();
}

export function cycleTool(state) {
  const idx = TOOLS.indexOf(state.tool);
  state.tool = TOOLS[(idx + 1) % TOOLS.length];
}

export function endDay(state) {
  if (state.mode !== 'playing') return;
  const seasonId = seasonForDay(state.day).id;
  let grew = 0;
  let wilted = 0;
  let died = 0;
  for (const plot of state.garden.plots) {
    const result = advancePlotOvernight(plot, seasonId, state.weather);
    if (result === 'grew') grew += 1;
    if (result === 'wilted') wilted += 1;
    if (result === 'died') died += 1;
    drySoilOvernight(plot, state.weather);
  }
  ageOrders(state.market, state.random, state.day);
  const note = state.weather === 'frost' ? 'Frost night! Dry tender crops died.' : state.weather === 'heat' ? 'Heat wave dried the soil twice as fast.' : '';
  state.daySummary = {
    day: state.day,
    grew,
    wilted,
    died,
    earned: state.market.earnedToday,
    coins: state.market.coins,
    tomorrow: state.tomorrowWeather,
    note,
  };
  state.mode = 'summary';
}

export function beginNextDay(state) {
  if (state.day >= YEAR_DAYS) {
    finishYear(state);
    return;
  }
  state.day += 1;
  state.energy = ENERGY_PER_DAY;
  state.market.earnedToday = 0;
  state.weather = state.weatherByDay[state.day];
  state.tomorrowWeather = state.weatherByDay[state.day + 1] ?? 'sunny';
  state.daySummary = null;
  state.mode = 'playing';
  // Random aphid event on a planted plot.
  const planted = state.garden.plots.filter((p) => p.cropId && !p.dead);
  if (planted.length > 0 && state.random() < 0.35) {
    const target = pickRandom(state.random, planted);
    target.aphids = true;
    state.banner = '🐛 Aphids on a plot! Select it and press E (or click) to clear.';
    state.bannerTimer = 5;
  } else if (state.weather === 'rain') {
    state.banner = '☔ Rain today — every plot is watered!';
    state.bannerTimer = 5;
    playRainSound();
  } else if (state.weather === 'heat') {
    state.banner = '🔥 Heat wave — soil dries twice as fast today!';
    state.bannerTimer = 5;
  } else if (state.day === 20) {
    state.banner = '❄ First frost warning — keep tender crops watered!';
    state.bannerTimer = 5;
  }
  playBirdsong(seasonForDay(state.day).id);
  state.message = 'Day ' + state.day + ' — ' + seasonForDay(state.day).name + '. Tend your rows!';
}

export function finishYear(state) {
  state.score = state.market.coins + state.market.ordersDone * 25;
  state.mode = 'ended';
  state.daySummary = null;
}

export function updateGame(state, dt) {
  state.time += dt;
  if (state.pourTimer > 0) {
    state.pourTimer -= dt;
    if (state.pourTimer <= 0) state.pouring = false;
  }
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) state.banner = '';
  }
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const pop of state.popups) pop.age += dt;
  state.popups = state.popups.filter((p) => p.age < p.life);
  if (state.mode !== 'playing') return;
  // Gardener movement toward target.
  const g = state.gardener;
  const speed = 260;
  let vx = 0;
  let vy = 0;
  if (state.keys['a'] || state.keys['arrowleft']) vx -= 1;
  if (state.keys['d'] || state.keys['arrowright']) vx += 1;
  if (state.keys['w'] || state.keys['arrowup']) vy -= 1;
  if (state.keys['s'] || state.keys['arrowdown']) vy += 1;
  if (vx !== 0 || vy !== 0) {
    const len = Math.hypot(vx, vy);
    g.x += (vx / len) * speed * dt;
    g.y += (vy / len) * speed * dt;
    g.tx = g.x;
    g.ty = g.y;
    g.moving = true;
    g.pendingPlot = -1;
  } else {
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      g.x += (dx / dist) * speed * dt;
      g.y += (dy / dist) * speed * dt;
      g.moving = true;
    } else {
      g.moving = false;
      if (g.pendingPlot >= 0) {
        const plot = g.pendingPlot;
        g.pendingPlot = -1;
        useToolOnPlot(state, plot);
      }
    }
  }
  g.x = Math.max(30, Math.min(930, g.x));
  g.y = Math.max(90, Math.min(550, g.y));
}

export function walkToPlotAndUseTool(state, plotIndex) {
  const col = plotIndex % 6;
  const row = Math.floor(plotIndex / 6);
  const cx = 120 + col * 114 + 52;
  const cy = 218 + row * 96 + 43;
  const dist = Math.hypot(state.gardener.x - cx, state.gardener.y - cy);
  state.selectedPlot = plotIndex;
  if (dist < 90) {
    useToolOnPlot(state, plotIndex);
  } else {
    state.gardener.tx = cx;
    state.gardener.ty = cy + 40;
    state.gardener.pendingPlot = plotIndex;
  }
}

export function plotAheadOfGardener(state) {
  let best = -1;
  let bestDist = Infinity;
  state.garden.plots.forEach((plot, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const cx = 120 + col * 114 + 52;
    const cy = 218 + row * 96 + 43;
    const dist = Math.hypot(state.gardener.x - cx, state.gardener.y - cy);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  });
  return best;
}
