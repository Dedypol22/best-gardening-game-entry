// Market stall: seed prices, selling the basket, the two-order board and coins.
// Star quality multiplies the open-market price of each harvested item;
// heritage fruit earns 1.3x and Village Market Day lifts all sales 1.8x.
import { CROPS, cropById } from './config.js';
import { sellPriceFor } from './crops.js';
import { qualityPrice } from './quality.js';
import { HERITAGE_PRICE_MULT } from './seeds.js';
import { MARKET_MULTIPLIER, isMarketDay, marketOrders } from './marketday.js';
import { randomInt, pickRandom } from './random.js';

export function createMarket() {
  return { coins: 30, orders: [], ordersDone: 0, earnedToday: 0 };
}

export function createOrder(random, day) {
  const crop = pickRandom(random, CROPS.slice(1));
  const qty = randomInt(random, 2, 4);
  const bonus = Math.round(crop.price * qty * 0.6) + 10;
  return { cropId: crop.id, qty, bonus, daysLeft: randomInt(random, 3, 5), madeDay: day };
}

export function ensureOrders(market, random, day) {
  while (market.orders.length < 2) market.orders.push(createOrder(random, day));
}

export function orderText(order) {
  const crop = cropById(order.cropId);
  return order.qty + ' ' + crop.name + ' — +' + order.bonus + 'c bonus · ' + order.daysLeft + 'd left';
}

export function buySeed(market, inventory, cropId) {
  const crop = cropById(cropId);
  if (market.coins < crop.seedCost) return false;
  market.coins -= crop.seedCost;
  inventory.seeds[cropId] = (inventory.seeds[cropId] ?? 0) + 1;
  return true;
}

// On market days the villagers' premium orders join the board.
export function ensureMarketOrders(market, state) {
  if (!isMarketDay(state.day)) return;
  for (const order of marketOrders(state)) {
    if (!market.orders.some((o) => o.market && o.cropId === order.cropId)) {
      market.orders.push(order);
    }
  }
}

// Sells every harvested crop; completes orders first for their bonus.
// Open-market items earn their star-quality price, heritage fruit
// earns 1.3x, and market day multiplies the whole day's takings.
export function sellBasket(market, inventory, seasonId, random, day) {
  let earned = 0;
  let completed = 0;
  if (!inventory.basketStars) inventory.basketStars = {};
  if (!inventory.basketHeritage) inventory.basketHeritage = {};
  for (const order of [...market.orders]) {
    const have = inventory.basket[order.cropId] ?? 0;
    if (have >= order.qty) {
      inventory.basket[order.cropId] -= order.qty;
      const stars = inventory.basketStars[order.cropId] ?? [];
      inventory.basketStars[order.cropId] = stars.slice(order.qty);
      const heritage = inventory.basketHeritage[order.cropId] ?? [];
      inventory.basketHeritage[order.cropId] = heritage.slice(order.qty);
      const crop = cropById(order.cropId);
      earned += sellPriceFor(crop, seasonId) * order.qty + order.bonus;
      market.orders = market.orders.filter((o) => o !== order);
      market.ordersDone += 1;
      completed += 1;
    }
  }
  for (const crop of CROPS) {
    const count = inventory.basket[crop.id] ?? 0;
    if (count > 0) {
      const base = sellPriceFor(crop, seasonId);
      const stars = inventory.basketStars[crop.id] ?? [];
      const heritage = inventory.basketHeritage[crop.id] ?? [];
      for (let i = 0; i < count; i += 1) {
        const price = qualityPrice(base, stars[i] ?? 1);
        earned += heritage[i] ? Math.round(price * HERITAGE_PRICE_MULT) : price;
      }
      inventory.basket[crop.id] = 0;
      inventory.basketStars[crop.id] = [];
      inventory.basketHeritage[crop.id] = [];
    }
  }
  const marketDay = isMarketDay(day);
  if (marketDay) earned = Math.round(earned * MARKET_MULTIPLIER);
  market.coins += earned;
  market.earnedToday += earned;
  ensureOrders(market, random, day);
  return { earned, completed, marketDay };
}

export function ageOrders(market, random, day) {
  for (const order of market.orders) order.daysLeft -= 1;
  market.orders = market.orders.filter((o) => o.daysLeft > 0);
  ensureOrders(market, random, day);
}

export function basketTotal(inventory) {
  return Object.values(inventory.basket).reduce((sum, n) => sum + n, 0);
}

export function seedTotal(inventory) {
  return Object.values(inventory.seeds).reduce((sum, n) => sum + n, 0);
}
