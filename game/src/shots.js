// Deterministic screenshot states: ?shot=cover|weather|harvest|festival&seed=1.
// Each scene shows the v2 systems at work: companion links, the forecast
// strip, bees and the ladybug, star quality and the festival panel.
import { plantCrop } from './garden.js';
import { addToBasketWithStars } from './quality.js';

function setPlot(state, index, cropId, growth, moisture, fertility = 1, extras = {}) {
  const plot = state.garden.plots[index];
  plot.cropId = null;
  plot.lastFamily = null;
  if (cropId) plantCrop(plot, cropId, state.day);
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

function fillInventory(state, seeds, basketStars, coins) {
  for (const id of Object.keys(state.inventory.seeds)) state.inventory.seeds[id] = seeds[id] ?? 0;
  for (const id of Object.keys(state.inventory.basket)) {
    state.inventory.basket[id] = 0;
    state.inventory.basketStars[id] = [];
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
    // Spring day 5: companion pairs linked, bees out, a ★★★ tomato ready.
    state.day = 5;
    setForecast(state, 'sunny', 'rain', 'sunny');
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
    setPlot(state, 6, 'peas', 3, 3, 2, { readySinceDay: 5 });
    setPlot(state, 7, 'carrot', 3, 2, 2);
    setPlot(state, 8, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 5 });
    setPlot(state, 9, 'aubergine', 4, 2, 1, { pollinated: true });
    setPlot(state, 10, 'radish', 1, 2, 1);
    setPlot(state, 11, 'peas', 2, 2, 1);
    setPlot(state, 12, 'carrot', 1, 1, 1);
    setPlot(state, 13, 'peas', 0, 2, 1);
    setPlot(state, 14, 'tomato', 2, 2, 1);
    setPlot(state, 15, 'radish', 2, 3, 1);
    setPlot(state, 16, null, 0, 1, 1);
    setPlot(state, 17, 'carrot', 0, 2, 1);
    state.garden.plots[0].wetTimer = 1;
    fillInventory(state, { radish: 3, peas: 2, carrot: 2, tomato: 1, aubergine: 1, pumpkin: 1 }, { radish: [2, 3], peas: [3] }, 47);
    state.festival.seasonHarvests.spring = 3;
    state.festival.tripleStarCrops = ['peas'];
    state.message = 'Spring Day 5 — companions linked, bees at work!';
    state.selectedPlot = 8;
    state.hoverPlot = 8;
  } else if (shotName === 'weather' || shotName === 'water') {
    // Summer: heat tomorrow, full rain barrel, ladybug hunting aphids.
    state.day = 11;
    setForecast(state, 'sunny', 'heat', 'frost');
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    state.pouring = true;
    state.pourTimer = 999;
    state.rainBarrel = 6;
    state.gardener.x = 520;
    state.gardener.y = 350;
    state.gardener.tx = 520;
    state.gardener.ty = 350;
    setPlot(state, 0, 'tomato', 4, 2, 1, { pollinated: true });
    setPlot(state, 1, 'aubergine', 5, 2, 2, { pollinated: true });
    setPlot(state, 2, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 11 });
    setPlot(state, 3, 'carrot', 2, 0, 1);
    setPlot(state, 4, 'peas', 2, 1, 1);
    setPlot(state, 5, 'pumpkin', 3, 2, 1);
    setPlot(state, 6, 'aubergine', 5, 2, 1, { pollinated: true });
    setPlot(state, 7, 'tomato', 3, 1, 1);
    setPlot(state, 8, 'carrot', 4, 2, 2, { readySinceDay: 11 });
    setPlot(state, 9, 'radish', 1, 1, 1);
    setPlot(state, 10, 'tomato', 5, 3, 1, { pollinated: true });
    setPlot(state, 11, 'aubergine', 2, 0, 1);
    setPlot(state, 12, 'peas', 3, 2, 1, { readySinceDay: 11 });
    setPlot(state, 13, 'tomato', 1, 2, 1);
    setPlot(state, 14, 'carrot', 3, 1, 1);
    setPlot(state, 15, 'radish', 2, 2, 1);
    setPlot(state, 16, 'tomato', 4, 1, 2);
    setPlot(state, 17, null, 0, 0, 1);
    state.garden.plots[7].aphids = true;
    state.ladybugPlot = 7;
    state.garden.plots[3].wilted = true;
    state.garden.plots[3].dryDays = 1;
    fillInventory(state, { radish: 2, peas: 1, carrot: 1, tomato: 3, aubergine: 2, pumpkin: 0 }, { radish: [2], carrot: [2, 3], tomato: [3] }, 96);
    state.festival.seasonHarvests.spring = 5;
    state.festival.seasonHarvests.summer = 3;
    state.festival.tripleStarCrops = ['peas', 'tomato'];
    state.market.ordersDone = 2;
    state.banner = '🔥 HEAT TOMORROW — fill the can, the soil will dry fast!';
    state.bannerTimer = 999;
    state.message = 'Summer Day 11 — the ladybug hunts while you water!';
    state.selectedPlot = 10;
    state.hoverPlot = 10;
  } else if (shotName === 'harvest') {
    // A ★★★ tomato flies to the basket; festival projection on show.
    state.day = 14;
    setForecast(state, 'sunny', 'rain', 'sunny');
    state.tool = 'basket';
    state.selectedSeed = 'tomato';
    state.pouring = false;
    state.rainBarrel = 3;
    state.gardener.x = 470;
    state.gardener.y = 330;
    state.gardener.tx = 470;
    state.gardener.ty = 330;
    setPlot(state, 0, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 14 });
    setPlot(state, 1, 'aubergine', 7, 2, 1, { pollinated: true, readySinceDay: 14 });
    setPlot(state, 2, 'carrot', 4, 2, 1, { readySinceDay: 14 });
    setPlot(state, 3, 'peas', 3, 2, 1, { readySinceDay: 14 });
    setPlot(state, 4, 'carrot', 3, 2, 2);
    setPlot(state, 5, 'radish', 2, 2, 1, { readySinceDay: 14 });
    setPlot(state, 6, 'tomato', 5, 2, 1, { pollinated: true });
    setPlot(state, 7, 'aubergine', 4, 1, 1);
    setPlot(state, 8, null, 0, 2, 1);
    setPlot(state, 9, 'carrot', 2, 2, 1);
    setPlot(state, 10, 'peas', 1, 2, 1);
    setPlot(state, 11, 'tomato', 2, 1, 1);
    setPlot(state, 12, 'radish', 1, 2, 1);
    setPlot(state, 13, 'aubergine', 6, 2, 1, { pollinated: true });
    setPlot(state, 14, 'carrot', 4, 2, 2, { readySinceDay: 14 });
    setPlot(state, 15, 'pumpkin', 4, 2, 1);
    setPlot(state, 16, 'tomato', 6, 3, 2, { pollinated: true, readySinceDay: 14 });
    setPlot(state, 17, 'peas', 2, 3, 1);
    fillInventory(state, { radish: 2, peas: 1, carrot: 2, tomato: 2, aubergine: 1, pumpkin: 1 }, { radish: [2], peas: [3, 2], carrot: [3, 3, 2], tomato: [3, 3, 2, 3], aubergine: [2] }, 148);
    state.market.orders = [
      { cropId: 'carrot', qty: 3, bonus: 28, daysLeft: 4, madeDay: 12 },
      { cropId: 'tomato', qty: 3, bonus: 42, daysLeft: 3, madeDay: 13 },
    ];
    state.market.ordersDone = 3;
    state.festival.seasonHarvests.spring = 6;
    state.festival.seasonHarvests.summer = 8;
    state.festival.tripleStarCrops = ['peas', 'carrot', 'tomato'];
    state.flyingItems.push({ x: 464, y: 329, tx: 769, ty: 625, color: '#e62e2e', stars: 3, age: 0.2 });
    state.popups.push({ x: 464, y: 252, label: '+1 Tomato ★★★', age: 0.1, life: 1.4 });
    state.message = 'Summer Day 14 — ★★★ tomato into the basket!';
    state.selectedPlot = 0;
    state.hoverPlot = 0;
  } else if (shotName === 'festival' || shotName === 'autumn') {
    // Autumn day 20: day summary card, frost forecast, Gold projection.
    state.day = 20;
    setForecast(state, 'sunny', 'frost', 'rain');
    state.tool = 'basket';
    state.selectedSeed = 'pumpkin';
    state.pouring = false;
    state.rainBarrel = 5;
    state.gardener.x = 500;
    state.gardener.y = 340;
    state.gardener.tx = 500;
    state.gardener.ty = 340;
    setPlot(state, 0, 'pumpkin', 9, 3, 2, { pollinated: true, readySinceDay: 24 });
    setPlot(state, 1, 'peas', 3, 2, 1, { readySinceDay: 24 });
    setPlot(state, 2, 'carrot', 4, 3, 2, { readySinceDay: 24 });
    setPlot(state, 3, 'carrot', 4, 2, 1, { readySinceDay: 24 });
    setPlot(state, 4, 'pumpkin', 7, 2, 1);
    setPlot(state, 5, 'peas', 2, 1, 1);
    setPlot(state, 6, 'carrot', 4, 3, 1, { readySinceDay: 24 });
    setPlot(state, 7, 'pumpkin', 9, 3, 2, { pollinated: true, readySinceDay: 24 });
    setPlot(state, 8, 'radish', 2, 2, 1, { readySinceDay: 24 });
    setPlot(state, 9, 'tomato', 3, 1, 1);
    setPlot(state, 10, 'carrot', 2, 2, 1);
    setPlot(state, 11, 'pumpkin', 5, 1, 1);
    setPlot(state, 12, 'carrot', 4, 2, 1, { readySinceDay: 24 });
    setPlot(state, 13, 'peas', 3, 2, 1, { readySinceDay: 24 });
    setPlot(state, 14, 'radish', 1, 2, 1);
    setPlot(state, 15, 'pumpkin', 9, 3, 1, { pollinated: true, readySinceDay: 24 });
    setPlot(state, 16, 'carrot', 4, 3, 2, { readySinceDay: 24 });
    setPlot(state, 17, 'aubergine', 4, 2, 1);
    fillInventory(state, { radish: 3, peas: 2, carrot: 1, tomato: 0, aubergine: 0, pumpkin: 2 }, { radish: [2, 3], peas: [3], carrot: [3, 3, 3, 2, 3], tomato: [2], pumpkin: [3, 3] }, 342);
    state.market.orders = [
      { cropId: 'pumpkin', qty: 2, bonus: 58, daysLeft: 2, madeDay: 22 },
      { cropId: 'carrot', qty: 3, bonus: 28, daysLeft: 3, madeDay: 22 },
    ];
    state.market.ordersDone = 6;
    state.festival.seasonHarvests.spring = 6;
    state.festival.seasonHarvests.summer = 9;
    state.festival.seasonHarvests.autumn = 7;
    state.festival.tripleStarCrops = ['peas', 'carrot', 'tomato', 'pumpkin'];
    state.mode = 'summary';
    state.daySummary = {
      day: 20, grew: 9, wilted: 0, died: 0, earned: 86, coins: 342,
      tomorrow: 'frost', festival: 342 + 150 + 120 + 45,
      note: '🐝 Bees pollinated 3 flowering crop(s) — star quality up!',
    };
    state.message = 'Autumn Day 20 — Gold within reach!';
    state.selectedPlot = 7;
    state.hoverPlot = 7;
  }
  return state;
}
