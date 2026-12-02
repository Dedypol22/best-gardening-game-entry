// Deterministic screenshot states: ?shot=cover|market|glasshouse|festival&seed=1.
// Each scene shows the v3 systems at work: the glasshouse, village
// market day, heritage seed saving and the soil rotation journal,
// on top of companions, forecast, bees and the festival panel.
import { plantCrop } from './garden.js';
import { addToBasketWithStars } from './quality.js';
import { cropById } from './config.js';
import { ensureMarketOrders } from './market.js';

function setPlot(state, index, cropId, growth, moisture, fertility = 1, extras = {}) {
  const plot = state.garden.plots[index];
  plot.cropId = null;
  plot.lastFamily = null;
  if (cropId) plantCrop(plot, cropId, state.day, Boolean(extras.heritage));
  plot.growth = growth;
  plot.moisture = moisture;
  plot.fertility = fertility;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.dead = false;
  plot.aphids = false;
  plot.pollinated = Boolean(extras.pollinated);
  plot.readySinceDay = extras.readySinceDay ?? 0;
  plot.popTimer = extras.popTimer ?? 0;
  plot.wetTimer = extras.wetTimer ?? 0;
}

// Soil journal state: health plus a family history per bed.
function setSoil(state, beds) {
  beds.forEach((bed, i) => {
    state.soil.beds[i].health = bed.health;
    state.soil.beds[i].history = [...bed.history];
  });
}

// Seed vault contents: heritage seed counts and saved varieties.
function setVault(state, heritage, savedVarieties) {
  for (const id of Object.keys(state.seeds.heritage)) state.seeds.heritage[id] = heritage[id] ?? 0;
  state.seeds.savedVarieties = [...savedVarieties];
}

function setGlasshouse(state, builtDay = 3) {
  state.glasshouse.built = true;
  state.glasshouse.builtDay = builtDay;
}

function familyOf(cropId) {
  return cropById(cropId).family;
}

function fillInventory(state, seeds, basketStars, coins) {
  for (const id of Object.keys(state.inventory.seeds)) state.inventory.seeds[id] = seeds[id] ?? 0;
  for (const id of Object.keys(state.inventory.basket)) {
    state.inventory.basket[id] = 0;
    state.inventory.basketStars[id] = [];
    state.inventory.basketHeritage[id] = [];
  }
  for (const [cropId, starsList] of Object.entries(basketStars)) {
    for (const stars of starsList) addToBasketWithStars(state.inventory, cropId, stars);
  }
  state.market.coins = coins;
}

function setForecast(state, today, tomorrow, dayPlusTwo) {
  state.weatherByDay[state.day] = today;
  state.weatherByDay[state.day + 1] = tomorrow;
  state.weatherByDay[state.day + 2] = dayPlusTwo;
  state.weather = today;
  state.tomorrowWeather = tomorrow;
}

export function applyShotState(state, shotName) {
  state.mode = 'playing';
  state.energy = 8;
  state.canWater = 5;
  if (shotName === 'cover') {
    // Spring day 6: glasshouse built, market day tomorrow, every
    // growth stage on show, heritage gold under glass, bees trailing.
    state.day = 6;
    setForecast(state, 'sunny', 'rain', 'sunny');
    setGlasshouse(state, 3);
    state.tool = 'can';
    state.selectedSeed = 'carrot';
    state.pouring = true;
    state.pourTimer = 999;
    state.rainBarrel = 4;
    state.gardener.x = 470;
    state.gardener.y = 330;
    state.gardener.tx = 470;
    state.gardener.ty = 330;
    setPlot(state, 0, 'peas', 2, 3, 2, { popTimer: 0.4 });
    setPlot(state, 1, 'carrot', 2, 2, 1);
    setPlot(state, 2, 'radish', 2, 3, 1);
    setPlot(state, 3, 'tomato', 3, 2, 1);
    setPlot(state, 4, 'aubergine', 2, 2, 1);
    setPlot(state, 5, 'pumpkin', 1, 2, 1);
    setPlot(state, 6, 'peas', 3, 3, 2, { readySinceDay: 6 });
    setPlot(state, 7, 'carrot', 3, 2, 2);
    setPlot(state, 8, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 6 });
    setPlot(state, 9, 'aubergine', 4, 2, 1, { pollinated: true });
    setPlot(state, 10, 'radish', 1, 2, 1);
    setPlot(state, 11, 'peas', 2, 2, 1);
    setPlot(state, 12, 'carrot', 1, 1, 1);
    setPlot(state, 13, 'peas', 0, 2, 1);
    setPlot(state, 14, 'tomato', 2, 2, 1);
    setPlot(state, 15, 'radish', 2, 3, 1);
    setPlot(state, 16, null, 0, 1, 1);
    setPlot(state, 17, 'carrot', 0, 2, 1);
    // Under glass: a heritage tomato glowing gold, peas and carrot.
    setPlot(state, 18, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 6, heritage: true });
    setPlot(state, 19, 'peas', 2, 3, 2);
    setPlot(state, 20, 'carrot', 3, 2, 1);
    setPlot(state, 21, 'aubergine', 4, 2, 1, { pollinated: true });
    setPlot(state, 22, 'radish', 1, 3, 1);
    setPlot(state, 23, 'pumpkin', 2, 2, 1);
    state.garden.plots[0].wetTimer = 1;
    fillInventory(state, { radish: 3, peas: 2, carrot: 2, tomato: 1, aubergine: 1, pumpkin: 1 }, { radish: [2, 3], peas: [3] }, 132);
    setVault(state, { peas: 2, tomato: 1 }, ['peas', 'tomato']);
    state.pendingSeedSave = 'peas';
    setSoil(state, [
      { health: 78, history: ['root', 'legume', 'fruit'] },
      { health: 72, history: ['fruit', 'root', 'legume'] },
      { health: 64, history: ['legume', 'root'] },
      { health: 82, history: ['fruit', 'legume', 'root'] },
      { health: 58, history: ['vine', 'fruit'] },
    ]);
    state.festival.seasonHarvests.spring = 3;
    state.festival.tripleStarCrops = ['peas'];
    state.coinHistory = [30, 44, 58, 86, 132];
    state.banner = '🎪 Market Day tomorrow — harvest ★★★ tonight!';
    state.bannerTimer = 999;
    state.message = 'Spring Day 6 — glasshouse glowing, Market Day tomorrow!';
    state.selectedPlot = 18;
    state.hoverPlot = 18;
  } else if (shotName === 'market' || shotName === 'weather') {
    // Day 7: Village Market Day — neighbours, bunting, premium prices.
    state.day = 7;
    setForecast(state, 'sunny', 'rain', 'sunny');
    setGlasshouse(state, 3);
    state.tool = 'basket';
    state.selectedSeed = 'tomato';
    state.pouring = false;
    state.rainBarrel = 5;
    state.gardener.x = 596;
    state.gardener.y = 478;
    state.gardener.tx = 596;
    state.gardener.ty = 478;
    setPlot(state, 0, 'peas', 3, 3, 2, { readySinceDay: 7 });
    setPlot(state, 1, 'carrot', 4, 2, 2, { readySinceDay: 7 });
    setPlot(state, 2, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 7 });
    setPlot(state, 3, 'aubergine', 5, 2, 1, { pollinated: true });
    setPlot(state, 4, 'radish', 2, 2, 1, { readySinceDay: 7 });
    setPlot(state, 5, 'pumpkin', 4, 2, 1);
    setPlot(state, 6, 'tomato', 5, 2, 1, { pollinated: true });
    setPlot(state, 7, 'carrot', 3, 2, 1);
    setPlot(state, 8, 'peas', 2, 3, 1);
    setPlot(state, 9, 'aubergine', 7, 2, 2, { pollinated: true, readySinceDay: 7 });
    setPlot(state, 10, 'radish', 1, 2, 1);
    setPlot(state, 11, 'tomato', 3, 2, 1);
    setPlot(state, 12, 'carrot', 2, 2, 1);
    setPlot(state, 13, 'peas', 1, 2, 1);
    setPlot(state, 14, 'pumpkin', 6, 2, 1);
    setPlot(state, 15, 'radish', 2, 3, 1);
    setPlot(state, 16, 'tomato', 4, 2, 2, { pollinated: true });
    setPlot(state, 17, 'carrot', 1, 1, 1);
    setPlot(state, 18, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 7, heritage: true });
    setPlot(state, 19, 'peas', 3, 3, 2, { readySinceDay: 7 });
    setPlot(state, 20, 'aubergine', 5, 2, 1, { pollinated: true });
    setPlot(state, 21, 'carrot', 4, 2, 2, { readySinceDay: 7 });
    setPlot(state, 22, 'radish', 2, 3, 1);
    setPlot(state, 23, 'pumpkin', 3, 2, 1);
    fillInventory(state, { radish: 2, peas: 1, carrot: 2, tomato: 2, aubergine: 1, pumpkin: 1 }, { tomato: [3, 3], pumpkin: [3], carrot: [3, 2], peas: [3] }, 186);
    // One basket tomato is heritage fruit, worth 1.3x at the stall.
    state.inventory.basketHeritage.tomato[0] = true;
    setVault(state, { peas: 2, tomato: 2, carrot: 1 }, ['peas', 'tomato', 'carrot']);
    setSoil(state, [
      { health: 80, history: ['root', 'legume', 'fruit', 'root'] },
      { health: 74, history: ['fruit', 'root', 'legume'] },
      { health: 68, history: ['legume', 'root', 'vine'] },
      { health: 84, history: ['fruit', 'legume', 'root'] },
      { health: 62, history: ['vine', 'fruit'] },
    ]);
    ensureMarketOrders(state.market, state);
    state.festival.seasonHarvests.spring = 6;
    state.festival.tripleStarCrops = ['peas', 'tomato'];
    state.market.ordersDone = 2;
    state.coinHistory = [30, 44, 58, 86, 132, 154];
    state.flyingItems.push({ x: 770, y: 470, tx: 882, ty: 520, color: '#e62e2e', stars: 3, age: 0.3 });
    state.popups.push({ x: 820, y: 430, label: '+97c MARKET ×1.8', age: 0.1, life: 1.4 });
    state.message = '🎪 MARKET DAY — sell ★★★ harvests at ×1.8!';
    state.selectedPlot = 18;
    state.hoverPlot = 18;
  } else if (shotName === 'glasshouse' || shotName === 'harvest') {
    // Winter day 24, frost tonight: outdoor beds rimed white while
    // the glasshouse glows warm with healthy, heritage crops.
    state.day = 24;
    setForecast(state, 'frost', 'sunny', 'rain');
    setGlasshouse(state, 3);
    state.night = true;
    state.tool = 'can';
    state.selectedSeed = 'pumpkin';
    state.pouring = false;
    state.rainBarrel = 3;
    state.gardener.x = 640;
    state.gardener.y = 360;
    state.gardener.tx = 640;
    state.gardener.ty = 360;
    setPlot(state, 0, 'pumpkin', 8, 2, 2, { pollinated: true });
    setPlot(state, 1, 'carrot', 4, 2, 2, { readySinceDay: 24 });
    setPlot(state, 2, 'peas', 3, 1, 1, { readySinceDay: 24 });
    setPlot(state, 3, 'tomato', 4, 1, 1);
    setPlot(state, 4, 'carrot', 3, 2, 1);
    setPlot(state, 5, 'radish', 2, 2, 1, { readySinceDay: 24 });
    setPlot(state, 6, 'carrot', 4, 2, 1, { readySinceDay: 24 });
    setPlot(state, 7, 'pumpkin', 9, 2, 2, { pollinated: true, readySinceDay: 24 });
    setPlot(state, 8, 'peas', 2, 1, 1);
    setPlot(state, 9, 'tomato', 3, 0, 1);
    setPlot(state, 10, 'carrot', 2, 2, 1);
    setPlot(state, 11, 'pumpkin', 5, 1, 1);
    setPlot(state, 12, 'radish', 1, 2, 1);
    setPlot(state, 13, 'peas', 3, 2, 1, { readySinceDay: 24 });
    setPlot(state, 14, 'carrot', 4, 2, 2, { readySinceDay: 24 });
    setPlot(state, 15, 'pumpkin', 7, 2, 1);
    setPlot(state, 16, 'tomato', 2, 1, 1);
    setPlot(state, 17, 'aubergine', 4, 1, 1);
    // Under glass: warm, wet and thriving despite the frost.
    setPlot(state, 18, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 24, heritage: true });
    setPlot(state, 19, 'pumpkin', 9, 3, 2, { pollinated: true, readySinceDay: 24, heritage: true });
    setPlot(state, 20, 'aubergine', 6, 3, 2, { pollinated: true });
    setPlot(state, 21, 'peas', 3, 3, 2, { readySinceDay: 24 });
    setPlot(state, 22, 'carrot', 4, 3, 2, { readySinceDay: 24 });
    setPlot(state, 23, 'tomato', 4, 3, 1, { pollinated: true });
    state.garden.plots[9].wilted = true;
    state.garden.plots[9].dryDays = 1;
    fillInventory(state, { radish: 2, peas: 1, carrot: 2, tomato: 1, aubergine: 1, pumpkin: 2 }, { carrot: [3, 3], pumpkin: [3], tomato: [2] }, 298);
    setVault(state, { peas: 1, tomato: 2, pumpkin: 2, carrot: 1 }, ['peas', 'tomato', 'carrot', 'pumpkin']);
    setSoil(state, [
      { health: 84, history: ['root', 'legume', 'fruit', 'vine'] },
      { health: 76, history: ['fruit', 'root', 'legume', 'vine'] },
      { health: 71, history: ['legume', 'root', 'fruit'] },
      { health: 88, history: ['fruit', 'legume', 'vine', 'root'] },
      { health: 79, history: ['vine', 'fruit', 'legume'] },
    ]);
    state.market.orders = [
      { cropId: 'pumpkin', qty: 2, bonus: 58, daysLeft: 3, madeDay: 23 },
      { cropId: 'carrot', qty: 3, bonus: 28, daysLeft: 4, madeDay: 23 },
    ];
    state.market.ordersDone = 6;
    state.festival.seasonHarvests.spring = 6;
    state.festival.seasonHarvests.summer = 9;
    state.festival.seasonHarvests.autumn = 6;
    state.festival.tripleStarCrops = ['peas', 'carrot', 'tomato', 'pumpkin'];
    state.coinHistory = [30, 44, 58, 86, 132, 186, 172, 210, 240, 298];
    state.banner = '❄ FROST TONIGHT — glasshouse crops are safe!';
    state.bannerTimer = 999;
    state.message = 'Winter Day 24 — frost outside, summer under glass!';
    state.selectedPlot = 19;
    state.hoverPlot = 19;
  } else if (shotName === 'festival' || shotName === 'autumn') {
    // Winter day 27: heritage pumpkins ready, Master Gardener in
    // reach, day summary card with the coin chart, market tomorrow.
    state.day = 27;
    setForecast(state, 'sunny', 'rain', 'sunny');
    setGlasshouse(state, 3);
    state.tool = 'basket';
    state.selectedSeed = 'pumpkin';
    state.pouring = false;
    state.rainBarrel = 5;
    state.gardener.x = 500;
    state.gardener.y = 340;
    state.gardener.tx = 500;
    state.gardener.ty = 340;
    setPlot(state, 0, 'pumpkin', 9, 3, 2, { pollinated: true, readySinceDay: 27, heritage: true });
    setPlot(state, 1, 'peas', 3, 2, 1, { readySinceDay: 27 });
    setPlot(state, 2, 'carrot', 4, 3, 2, { readySinceDay: 27 });
    setPlot(state, 3, 'carrot', 4, 2, 1, { readySinceDay: 27 });
    setPlot(state, 4, 'pumpkin', 7, 2, 1);
    setPlot(state, 5, 'peas', 2, 1, 1);
    setPlot(state, 6, 'carrot', 4, 3, 1, { readySinceDay: 27 });
    setPlot(state, 7, 'pumpkin', 9, 3, 2, { pollinated: true, readySinceDay: 27, heritage: true });
    setPlot(state, 8, 'radish', 2, 2, 1, { readySinceDay: 27 });
    setPlot(state, 9, 'tomato', 3, 1, 1);
    setPlot(state, 10, 'carrot', 2, 2, 1);
    setPlot(state, 11, 'pumpkin', 5, 1, 1);
    setPlot(state, 12, 'carrot', 4, 2, 1, { readySinceDay: 27 });
    setPlot(state, 13, 'peas', 3, 2, 1, { readySinceDay: 27 });
    setPlot(state, 14, 'radish', 1, 2, 1);
    setPlot(state, 15, 'pumpkin', 9, 3, 1, { pollinated: true, readySinceDay: 27 });
    setPlot(state, 16, 'carrot', 4, 3, 2, { readySinceDay: 27 });
    setPlot(state, 17, 'aubergine', 4, 2, 1);
    setPlot(state, 18, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 27, heritage: true });
    setPlot(state, 19, 'pumpkin', 9, 3, 2, { pollinated: true, readySinceDay: 27, heritage: true });
    setPlot(state, 20, 'aubergine', 7, 3, 2, { pollinated: true, readySinceDay: 27 });
    setPlot(state, 21, 'peas', 3, 3, 2, { readySinceDay: 27 });
    setPlot(state, 22, 'carrot', 4, 3, 2, { readySinceDay: 27 });
    setPlot(state, 23, 'tomato', 5, 3, 1, { pollinated: true });
    fillInventory(state, { radish: 3, peas: 2, carrot: 1, tomato: 0, aubergine: 0, pumpkin: 2 }, { radish: [2, 3], peas: [3], carrot: [3, 3, 3, 2, 3], tomato: [2], pumpkin: [3, 3] }, 402);
    state.inventory.basketHeritage.pumpkin[0] = true;
    setVault(state, { peas: 2, tomato: 2, pumpkin: 3, carrot: 2, aubergine: 1 }, ['peas', 'tomato', 'carrot', 'pumpkin', 'aubergine']);
    setSoil(state, [
      { health: 88, history: ['root', 'legume', 'fruit', 'vine'] },
      { health: 82, history: ['fruit', 'root', 'legume', 'vine'] },
      { health: 78, history: ['legume', 'root', 'fruit', 'vine'] },
      { health: 91, history: ['fruit', 'legume', 'vine', 'root'] },
      { health: 85, history: ['vine', 'fruit', 'legume', 'root'] },
    ]);
    state.market.orders = [
      { cropId: 'pumpkin', qty: 2, bonus: 58, daysLeft: 2, madeDay: 26 },
      { cropId: 'carrot', qty: 3, bonus: 28, daysLeft: 3, madeDay: 26 },
    ];
    state.market.ordersDone = 8;
    state.festival.seasonHarvests.spring = 6;
    state.festival.seasonHarvests.summer = 9;
    state.festival.seasonHarvests.autumn = 8;
    state.festival.tripleStarCrops = ['peas', 'carrot', 'tomato', 'pumpkin', 'aubergine'];
    state.coinHistory = [30, 52, 71, 96, 132, 154, 186, 172, 205, 240, 262, 298, 276, 318, 402];
    state.mode = 'summary';
    state.daySummary = {
      day: 27, grew: 11, wilted: 0, died: 0, earned: 118, coins: 402,
      tomorrow: 'rain', festival: 402 + 200 + 150 + 45 + 75 + 20,
      marketTomorrow: true,
      coinHistory: [...state.coinHistory],
      note: '🎪 Tomorrow is Market Day — sell the heritage pumpkins!',
    };
    state.message = 'Winter Day 27 — Master Gardener within reach!';
    state.selectedPlot = 19;
    state.hoverPlot = 19;
  }
  return state;
}
