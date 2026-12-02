// Game state machine: day and energy cycle, weather and aphid events, scoring, year end.
// V3 adds the glasshouse, village market days, heritage seed saving
// and the soil rotation journal on top of every v2 system.
import { CAN_CAPACITY, CROPS, ENERGY_COST, ENERGY_PER_DAY, GLASSHOUSE_COST, TOOLS, YEAR_DAYS, cropById, plotCenter, seasonForDay } from './config.js';
import { createGarden, plantCrop, waterPlot, harvestPlot, clearDeadPlot, applyCompost } from './garden.js';
import { advancePlotOvernight, drySoilOvernight, growthStage, harvestYield, isReadyToHarvest } from './crops.js';
import { createMarket, ensureOrders, ensureMarketOrders, buySeed, sellBasket, ageOrders, basketTotal } from './market.js';
import { companionBonusFor } from './companions.js';
import { advanceWeather, collectRainOvernight, forecastForDay, refillCan } from './weather.js';
import { applyPollinatorsOvernight, pollinationDoubleChance } from './pollinators.js';
import { addToBasketWithStars, harvestQuality, starsText } from './quality.js';
import { createFestivalRecord, festivalScore, recordHarvestForFestival } from './festival.js';
import { buildGlasshouse, glasshouseBuilt, isGlassPlot } from './glasshouse.js';
import { isMarketDay, isMarketTomorrow } from './marketday.js';
import { createSeedVault, saveSeeds, spendHeritageSeed, heritageSeedCount } from './seeds.js';
import { createSoilState, recordPlanting, feedSoil, rotationBonus } from './soil.js';
import { createRandom, pickRandom } from './random.js';
import { playSplashSound, playThudSound, playChimeSound, playCoinSound, playBirdsong, playRainSound, playBeeSound, playStarHarvestSound, playFestivalSound, playMarketBellSound, playGlassChimeSound } from './audio.js';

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
    inventory: { seeds: {}, basket: {}, basketStars: {}, basketHeritage: {} },
    glasshouse: { built: false, builtDay: 0 },
    seeds: createSeedVault(),
    soil: createSoilState(),
    pendingSeedSave: null,
    coinHistory: [],
    night: false,
    rainBarrel: 0,
    forecast: [],
    festival: createFestivalRecord(),
    flyingItems: [],
    ladybugPlot: -1,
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
    state.inventory.basketStars[crop.id] = [];
    state.inventory.basketHeritage[crop.id] = [];
  }
  for (let d = 1; d <= YEAR_DAYS + 1; d += 1) state.weatherByDay[d] = weatherForDay(d, random);
  state.weather = state.weatherByDay[1];
  state.tomorrowWeather = state.weatherByDay[2];
  state.forecast = forecastForDay(1, state.weatherByDay);
  ensureOrders(state.market, random, 1);
  return state;
}

export function startGame(state) {
  state.mode = 'playing';
  state.message = 'Plant companions, save ★★★ seed, build the glasshouse, and catch Market Day!';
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
  const rectCenter = plotCenter(plotIndex);
  if (isGlassPlot(plot) && !glasshouseBuilt(state)) {
    state.message = 'That bed is under the glasshouse site — build it first (' + GLASSHOUSE_COST + 'c, press G)!';
    return;
  }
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
    const heritageAvailable = heritageSeedCount(state, state.selectedSeed) > 0;
    if (!heritageAvailable && (state.inventory.seeds[state.selectedSeed] ?? 0) <= 0) {
      state.message = 'No ' + state.selectedSeed + ' seeds — buy at the stall (B).';
      return;
    }
    if (!spendEnergy(state, ENERGY_COST.plant)) return;
    const heritage = spendHeritageSeed(state, state.selectedSeed);
    if (!heritage) state.inventory.seeds[state.selectedSeed] -= 1;
    plantCrop(plot, state.selectedSeed, state.day, heritage);
    const health = recordPlanting(plot, cropById(state.selectedSeed).family, state);
    state.message = heritage
      ? '✦ Heritage ' + state.selectedSeed + ' planted! Golden seed, richer stars. Soil ' + health + '.'
      : 'Planted ' + state.selectedSeed + '! Water it so it grows tonight. Soil ' + health + '.';
    addParticles(state, rectCenter.x, rectCenter.y, heritage ? '#ffb400' : '#8a5a33', 10);
    playThudSound();
  } else if (state.tool === 'can') {
    if (state.canWater <= 0) {
      state.message = state.rainBarrel > 0
        ? 'Can is empty — press E to refill from the rain barrel!'
        : 'Can is empty — refill at the well (E).';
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
    const stars = harvestQuality(plot, state);
    const heritage = Boolean(plot.heritage);
    let amount = harvestYield(plot, state.random);
    if (state.random() < pollinationDoubleChance(plot)) amount += 1;
    const cropId = harvestPlot(plot);
    for (let i = 0; i < amount; i += 1) addToBasketWithStars(state.inventory, cropId, stars, heritage);
    recordHarvestForFestival(state, cropId, stars, amount);
    state.garden.compostScraps += 1;
    const crop = CROPS.find((c) => c.id === cropId);
    const cropName = crop?.name ?? cropId;
    state.flyingItems.push({
      x: rectCenter.x, y: rectCenter.y, tx: 583 + CROPS.indexOf(crop) * 62, ty: 625,
      color: crop?.color ?? '#ffd94d', stars, age: 0,
    });
    addPopup(state, rectCenter.x, rectCenter.y - 20, '+' + amount + ' ' + cropName + ' ' + starsText(stars));
    addParticles(state, rectCenter.x, rectCenter.y, '#ffd94d', 10);
    if (stars >= 3) {
      state.pendingSeedSave = cropId;
      state.message = '★★★ ' + cropName + '! Press V to save heritage seeds, or sell it (S).';
      playStarHarvestSound();
    } else {
      state.message = 'Harvested ' + cropName + ' ' + starsText(stars) + '! Star quality pays more at the stall (S).';
      playChimeSound();
    }
  } else if (state.tool === 'compost') {
    if (state.garden.compostScraps < 3) {
      state.message = 'Compost needs 3 harvest scraps (have ' + state.garden.compostScraps + ').';
      return;
    }
    if (!spendEnergy(state, ENERGY_COST.compost)) return;
    state.garden.compostScraps -= 3;
    applyCompost(plot);
    const health = feedSoil(plot, state);
    state.message = 'Compost spread! Fertility ' + plot.fertility + '/2 · soil health ' + health + '.';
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
  const nearWell = Math.hypot(g.x - 600, g.y - 150) < 110;
  const nearStall = Math.hypot(g.x - 882, g.y - 528) < 130;
  const nearCompost = Math.hypot(g.x - 252, g.y - 494) < 110;
  const aphidPlot = state.garden.plots.find((p) => p.aphids);
  if (aphidPlot && state.selectedPlot === aphidPlot.index) {
    useToolOnPlot(state, aphidPlot.index);
    return;
  }
  if (nearWell || state.canWater < CAN_CAPACITY) {
    const source = refillCan(state);
    state.message = source === 'barrel' || source === 'barrel+well'
      ? 'Refilled from the rain barrel — free water! Barrel: ' + state.rainBarrel + '/6'
      : 'Watering can refilled at the well! (6 pours)';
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
  ensureMarketOrders(state.market, state);
  const result = sellBasket(state.market, state.inventory, seasonId, state.random, state.day);
  state.pendingSeedSave = null;
  state.message = 'Sold for ' + result.earned + 'c' + (result.marketDay ? ' · MARKET DAY ×1.8!' : '') + (result.completed ? ' · ' + result.completed + ' order(s) done!' : '') + ' Coins: ' + state.market.coins + 'c';
  addPopup(state, 882, 470, '+' + result.earned + 'c' + (result.marketDay ? ' ×1.8' : ''));
  playCoinSound();
  if (result.marketDay) playMarketBellSound();
}

export function buySelectedSeed(state) {
  if (state.mode !== 'playing') return;
  const ok = buySeed(state.market, state.inventory, state.selectedSeed);
  state.message = ok ? 'Bought a ' + state.selectedSeed + ' seed.' : 'Not enough coins for that seed.';
  if (ok) playCoinSound();
}

// Raise the glasshouse for 120 coins (G key or its build button).
export function buildGlasshouseAction(state) {
  if (state.mode !== 'playing') return;
  if (glasshouseBuilt(state)) {
    state.message = 'The glasshouse already stands — frost-proof and glowing!';
    return;
  }
  if (!buildGlasshouse(state)) {
    state.message = 'The glasshouse costs ' + GLASSHOUSE_COST + 'c — sell harvests and catch Market Day ×1.8!';
    return;
  }
  state.banner = '🏠 GLASSHOUSE BUILT — 2 frost-proof beds, +20% growth!';
  state.bannerTimer = 6;
  state.message = 'Glasshouse built! Plant under glass for frost-proof, faster crops.';
  addParticles(state, 826, 320, '#ffd94d', 22);
  playGlassChimeSound();
}

// Save a waiting three-star harvest as heritage seed (V key).
export function saveSeedsAction(state) {
  if (state.mode !== 'playing') return;
  const cropId = state.pendingSeedSave ?? CROPS.find(
    (crop) => (state.inventory.basketStars[crop.id] ?? []).some((s) => s >= 3),
  )?.id;
  if (!cropId || !saveSeeds(state, cropId)) {
    state.message = 'No ★★★ harvest waiting — grow a three-star crop first!';
    return;
  }
  state.pendingSeedSave = null;
  const cropName = cropById(cropId).name;
  state.message = '✦ Saved heritage ' + cropName + ' seeds! Plant them for golden, richer crops.';
  addPopup(state, 1108, 430, '✦ ' + cropName + ' seeds');
  playChimeSound();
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
    const stageBefore = growthStage(plot);
    const bonus = companionBonusFor(plot, state.garden.plots);
    bonus.growth += rotationBonus(plot, state).growth;
    const result = advancePlotOvernight(plot, seasonId, state.weather, bonus);
    if (result === 'grew') grew += 1;
    if (result === 'wilted') wilted += 1;
    if (result === 'died') died += 1;
    drySoilOvernight(plot, state.weather, bonus.shade);
    if (growthStage(plot) > stageBefore) {
      plot.popTimer = 0.6;
      const center = plotCenter(plot.index);
      addParticles(state, center.x, center.y, '#7ed957', 8);
    }
    if (isReadyToHarvest(plot) && plot.readySinceDay === 0) plot.readySinceDay = state.day + 1;
  }
  const pollinatorResult = applyPollinatorsOvernight(state);
  collectRainOvernight(state);
  ageOrders(state.market, state.random, state.day);
  let note = state.weather === 'frost' ? 'Frost night! Dry tender crops died.' : state.weather === 'heat' ? 'Heat wave dried the soil twice as fast.' : '';
  if (pollinatorResult.ladybugCleared >= 0) note = '🐞 The ladybug ate the aphids overnight — free pest control!';
  else if (pollinatorResult.visited.length > 0) note = '🐝 Bees pollinated ' + pollinatorResult.visited.length + ' flowering crop(s) — star quality up!';
  if (pollinatorResult.visited.length > 0) playBeeSound();
  state.coinHistory.push(state.market.coins);
  state.daySummary = {
    day: state.day,
    grew,
    wilted,
    died,
    earned: state.market.earnedToday,
    coins: state.market.coins,
    tomorrow: state.tomorrowWeather,
    festival: festivalScore(state),
    marketTomorrow: isMarketTomorrow(state.day),
    coinHistory: [...state.coinHistory],
    note,
  };
  state.mode = 'summary';
}

export function beginNextDay(state) {
  if (state.day >= YEAR_DAYS) {
    finishYear(state);
    return;
  }
  const seasonBefore = seasonForDay(state.day).id;
  state.day += 1;
  state.energy = ENERGY_PER_DAY;
  state.market.earnedToday = 0;
  state.night = false;
  advanceWeather(state);
  ensureMarketOrders(state.market, state);
  state.daySummary = null;
  state.mode = 'playing';
  const seasonNow = seasonForDay(state.day);
  if (seasonNow.id !== seasonBefore) {
    state.banner = seasonNow.icon + ' ' + seasonNow.name + ' BEGINS — new season, new bonus crops!';
    state.bannerTimer = 6;
  } else if (isMarketDay(state.day)) {
    state.banner = '🎪 MARKET DAY — the village is here! All sales ×1.8 today!';
    state.bannerTimer = 7;
    playMarketBellSound();
  } else if (isMarketTomorrow(state.day)) {
    state.banner = '🎪 Market Day tomorrow — harvest ★★★ crops tonight!';
    state.bannerTimer = 6;
  }
  // Random aphid event; radish companions guard their tomato neighbours.
  const planted = state.garden.plots.filter(
    (p) => p.cropId && !p.dead && !companionBonusFor(p, state.garden.plots).guarded,
  );
  if (planted.length > 0 && state.random() < 0.35) {
    const target = pickRandom(state.random, planted);
    target.aphids = true;
    state.ladybugPlot = target.index;
    if (state.bannerTimer <= 0) {
      state.banner = '🐛 Aphids! Clear them yourself, or let the 🐞 ladybug hunt tonight.';
      state.bannerTimer = 6;
    }
  } else if (state.bannerTimer > 0) {
    // Season and market banners keep the stage today.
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
  // The Harvest Festival scores the whole year, not just the coin purse.
  state.score = festivalScore(state);
  state.mode = 'ended';
  state.daySummary = null;
  playFestivalSound();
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
  for (const item of state.flyingItems) item.age += dt;
  state.flyingItems = state.flyingItems.filter((item) => item.age < 0.75);
  for (const plot of state.garden.plots) {
    if (plot.wetTimer > 0) plot.wetTimer -= dt;
    if (plot.popTimer > 0) plot.popTimer -= dt;
  }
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
  const center = plotCenter(plotIndex);
  const dist = Math.hypot(state.gardener.x - center.x, state.gardener.y - center.y);
  state.selectedPlot = plotIndex;
  if (dist < 90) {
    useToolOnPlot(state, plotIndex);
  } else {
    state.gardener.tx = center.x;
    state.gardener.ty = center.y + 40;
    state.gardener.pendingPlot = plotIndex;
  }
}

export function plotAheadOfGardener(state) {
  let best = -1;
  let bestDist = Infinity;
  state.garden.plots.forEach((plot, i) => {
    const center = plotCenter(i);
    const dist = Math.hypot(state.gardener.x - center.x, state.gardener.y - center.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  });
  return best;
}
