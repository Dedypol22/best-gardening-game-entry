// Harvest quality: every crop earns one to three stars from how well
// it was tended, and star quality multiplies its market price.
// Heritage seed starts a star richer; healthy rotated soil adds shine.
import { companionBonusFor } from './companions.js';
import { pollinationBonus } from './pollinators.js';
import { heritageBonus } from './seeds.js';
import { rotationBonus } from './soil.js';

export function qualityPriceMultiplier(stars) {
  if (stars >= 3) return 2.2;
  if (stars === 2) return 1.5;
  return 1;
}

export function starsText(stars) {
  return '★'.repeat(Math.max(1, Math.min(3, stars)));
}

// Points for moist soil, rich fertility, companions, bees and timing.
// Harvesting on the day a crop ripens keeps its shine; waiting dulls it.
export function harvestQuality(plot, state) {
  if (!plot.cropId) return 1;
  let points = 0;
  if (plot.moisture >= 2) points += 1;
  if (plot.fertility >= 2) points += 1;
  const bonus = companionBonusFor(plot, state.garden.plots);
  if (bonus.quality > 0 || bonus.growth > 0) points += 1;
  if (pollinationBonus(plot) > 0) points += 1;
  if (plot.readySinceDay > 0 && state.day <= plot.readySinceDay) points += 1;
  points += heritageBonus(plot).qualityPoints;
  points += rotationBonus(plot, state).qualityPoints;
  if (points >= 4) return 3;
  if (points >= 2) return 2;
  return 1;
}

// The stars a ready crop would earn if harvested right now.
export function previewQuality(plot, state) {
  return harvestQuality(plot, state);
}

export function qualityPrice(basePrice, stars) {
  return Math.round(basePrice * qualityPriceMultiplier(stars));
}

// Basket bookkeeping: stars and heritage blood travel with each item.
export function addToBasketWithStars(inventory, cropId, stars, heritage = false) {
  inventory.basket[cropId] = (inventory.basket[cropId] ?? 0) + 1;
  if (!inventory.basketStars) inventory.basketStars = {};
  if (!inventory.basketStars[cropId]) inventory.basketStars[cropId] = [];
  inventory.basketStars[cropId].push(stars);
  if (!inventory.basketHeritage) inventory.basketHeritage = {};
  if (!inventory.basketHeritage[cropId]) inventory.basketHeritage[cropId] = [];
  inventory.basketHeritage[cropId].push(Boolean(heritage));
}

export function basketHeritageFor(inventory, cropId) {
  return inventory.basketHeritage?.[cropId] ?? [];
}

export function basketStarsFor(inventory, cropId) {
  return inventory.basketStars?.[cropId] ?? [];
}

export function bestStarsInBasket(inventory, cropId) {
  const stars = basketStarsFor(inventory, cropId);
  return stars.length > 0 ? Math.max(...stars) : 0;
}
