// Deterministic screenshot states via ?shot=cover|water|harvest|autumn&seed=1.
import { plantCrop, waterPlot } from './garden.js';

function setPlot(state, index, cropId, growth, moisture, fertility = 1) {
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
}

function fillInventory(state, seeds, basket, coins) {
  for (const id of Object.keys(state.inventory.seeds)) state.inventory.seeds[id] = seeds[id] ?? 0;
  for (const id of Object.keys(state.inventory.basket)) state.inventory.basket[id] = basket[id] ?? 0;
  state.market.coins = coins;
}

export function applyShotState(state, shotName) {
  state.mode = 'playing';
  state.energy = 8;
  state.canWater = 5;
  if (shotName === 'cover') {
    state.day = 4;
    state.weather = 'sunny';
    state.tomorrowWeather = 'rain';
    state.tool = 'can';
    state.selectedSeed = 'carrot';
    state.pouring = true;
    state.pourTimer = 999;
    state.gardener.x = 470;
    state.gardener.y = 330;
    state.gardener.tx = 470;
    state.gardener.ty = 330;
    setPlot(state, 0, 'peas', 1, 3, 2);
    setPlot(state, 1, 'radish', 2, 2, 1);
    setPlot(state, 2, 'carrot', 2, 2, 1);
    setPlot(state, 3, 'tomato', 2, 1, 1);
    setPlot(state, 4, 'radish', 0, 2, 1);
    setPlot(state, 5, null, 0, 1, 1);
    setPlot(state, 6, 'peas', 3, 3, 2);
    setPlot(state, 7, 'carrot', 1, 2, 1);
    setPlot(state, 8, 'radish', 2, 3, 1);
    setPlot(state, 9, 'tomato', 1, 2, 1);
    setPlot(state, 10, 'aubergine', 2, 1, 1);
    setPlot(state, 11, 'peas', 0, 2, 1);
    setPlot(state, 12, 'carrot', 3, 2, 2);
    setPlot(state, 13, 'radish', 1, 2, 1);
    setPlot(state, 14, null, 0, 0, 1);
    setPlot(state, 15, 'tomato', 3, 2, 1);
    setPlot(state, 16, 'peas', 2, 3, 1);
    setPlot(state, 17, 'carrot', 0, 1, 1);
    fillInventory(state, { radish: 3, peas: 2, carrot: 2, tomato: 1, aubergine: 1, pumpkin: 1 }, { radish: 2, peas: 0, carrot: 0, tomato: 0, aubergine: 0, pumpkin: 0 }, 47);
    state.message = 'Spring Day 4 — every growth stage in the beds!';
    state.selectedPlot = 8;
    state.hoverPlot = 8;
  } else if (shotName === 'water') {
    state.day = 11;
    state.weather = 'heat';
    state.tomorrowWeather = 'sunny';
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    state.pouring = true;
    state.pourTimer = 999;
    state.gardener.x = 520;
    state.gardener.y = 350;
    state.gardener.tx = 520;
    state.gardener.ty = 350;
    setPlot(state, 0, 'tomato', 4, 1, 1);
    setPlot(state, 1, 'tomato', 6, 2, 2);
    setPlot(state, 2, 'aubergine', 3, 1, 1);
    setPlot(state, 3, 'carrot', 2, 0, 1);
    setPlot(state, 4, 'tomato', 2, 2, 1);
    setPlot(state, 5, 'peas', 2, 1, 1);
    setPlot(state, 6, 'aubergine', 5, 2, 1);
    setPlot(state, 7, 'tomato', 3, 1, 1);
    setPlot(state, 8, 'carrot', 4, 2, 2);
    setPlot(state, 9, 'radish', 1, 1, 1);
    setPlot(state, 10, 'tomato', 5, 3, 1);
    setPlot(state, 11, 'aubergine', 2, 0, 1);
    setPlot(state, 12, 'peas', 3, 2, 1);
    setPlot(state, 13, 'tomato', 1, 2, 1);
    setPlot(state, 14, 'carrot', 3, 1, 1);
    setPlot(state, 15, 'radish', 2, 2, 1);
    setPlot(state, 16, 'tomato', 4, 1, 2);
    setPlot(state, 17, null, 0, 0, 1);
    state.garden.plots[7].aphids = true;
    state.garden.plots[3].wilted = true;
    state.garden.plots[3].dryDays = 1;
    fillInventory(state, { radish: 2, peas: 1, carrot: 1, tomato: 3, aubergine: 2, pumpkin: 0 }, { radish: 1, peas: 0, carrot: 2, tomato: 1, aubergine: 0, pumpkin: 0 }, 96);
    state.banner = '🔥 Heat wave — soil dries twice as fast today!';
    state.message = 'Summer Day 11 — water the thirsty tomatoes!';
    state.selectedPlot = 10;
    state.hoverPlot = 10;
  } else if (shotName === 'harvest') {
    state.day = 14;
    state.weather = 'sunny';
    state.tomorrowWeather = 'rain';
    state.tool = 'basket';
    state.selectedSeed = 'tomato';
    state.pouring = false;
    state.gardener.x = 470;
    state.gardener.y = 330;
    state.gardener.tx = 470;
    state.gardener.ty = 330;
    setPlot(state, 0, 'tomato', 6, 2, 2);
    setPlot(state, 1, 'aubergine', 7, 2, 1);
    setPlot(state, 2, 'carrot', 4, 2, 1);
    setPlot(state, 3, 'tomato', 4, 1, 1);
    setPlot(state, 4, 'peas', 3, 2, 1);
    setPlot(state, 5, 'radish', 2, 2, 1);
    setPlot(state, 6, 'carrot', 3, 2, 2);
    setPlot(state, 7, 'tomato', 6, 3, 1);
    setPlot(state, 8, 'tomato', 6, 2, 1);
    setPlot(state, 9, 'aubergine', 4, 1, 1);
    setPlot(state, 10, 'carrot', 2, 2, 1);
    setPlot(state, 11, 'peas', 1, 2, 1);
    setPlot(state, 12, 'radish', 1, 2, 1);
    setPlot(state, 13, 'tomato', 2, 1, 1);
    setPlot(state, 14, 'carrot', 4, 2, 2);
    setPlot(state, 15, 'aubergine', 6, 2, 1);
    setPlot(state, 16, 'tomato', 5, 2, 1);
    setPlot(state, 17, 'pumpkin', 4, 2, 1);
    fillInventory(state, { radish: 2, peas: 1, carrot: 2, tomato: 2, aubergine: 1, pumpkin: 1 }, { radish: 1, peas: 2, carrot: 3, tomato: 4, aubergine: 1, pumpkin: 0 }, 148);
    state.market.orders = [
      { cropId: 'carrot', qty: 3, bonus: 28, daysLeft: 4, madeDay: 12 },
      { cropId: 'tomato', qty: 3, bonus: 42, daysLeft: 3, madeDay: 13 },
    ];
    state.popups.push({ x: 470, y: 280, label: '+1 Tomato', age: 0.2, life: 1.4 });
    state.message = 'Summer Day 14 — basket full! Sell at the stall (S).';
    state.selectedPlot = 8;
    state.hoverPlot = 8;
  } else if (shotName === 'autumn') {
    state.day = 21;
    state.weather = 'sunny';
    state.tomorrowWeather = 'frost';
    state.tool = 'basket';
    state.selectedSeed = 'pumpkin';
    state.pouring = false;
    state.gardener.x = 500;
    state.gardener.y = 340;
    state.gardener.tx = 500;
    state.gardener.ty = 340;
    setPlot(state, 0, 'pumpkin', 9, 2, 2);
    setPlot(state, 1, 'pumpkin', 9, 2, 1);
    setPlot(state, 2, 'carrot', 4, 2, 2);
    setPlot(state, 3, 'carrot', 4, 2, 1);
    setPlot(state, 4, 'carrot', 3, 1, 1);
    setPlot(state, 5, 'pumpkin', 7, 2, 1);
    setPlot(state, 6, 'carrot', 4, 3, 1);
    setPlot(state, 7, 'pumpkin', 9, 2, 2);
    setPlot(state, 8, 'radish', 2, 2, 1);
    setPlot(state, 9, 'peas', 2, 1, 1);
    setPlot(state, 10, 'carrot', 2, 2, 1);
    setPlot(state, 11, 'pumpkin', 5, 1, 1);
    setPlot(state, 12, 'carrot', 4, 2, 1);
    setPlot(state, 13, 'tomato', 3, 1, 1);
    setPlot(state, 14, 'radish', 1, 2, 1);
    setPlot(state, 15, 'pumpkin', 9, 3, 1);
    setPlot(state, 16, 'carrot', 4, 2, 2);
    setPlot(state, 17, 'peas', 3, 2, 1);
    fillInventory(state, { radish: 3, peas: 2, carrot: 1, tomato: 0, aubergine: 0, pumpkin: 2 }, { radish: 2, peas: 1, carrot: 5, tomato: 1, aubergine: 0, pumpkin: 2 }, 224);
    state.market.orders = [
      { cropId: 'pumpkin', qty: 2, bonus: 58, daysLeft: 2, madeDay: 20 },
      { cropId: 'carrot', qty: 3, bonus: 28, daysLeft: 3, madeDay: 20 },
    ];
    state.banner = '❄ Frost tomorrow — harvest the pumpkins today!';
    state.message = 'Autumn Day 21 — golden pumpkins ready!';
    state.selectedPlot = 7;
    state.hoverPlot = 7;
  }
  return state;
}
