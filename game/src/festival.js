// The Harvest Festival on day 28: the year's real goal. Coins count,
// but so do finished orders, three-star variety and seasonal harvests.
// A built glasshouse and saved heritage varieties earn festival points.
import { YEAR_DAYS, seasonForDay } from './config.js';
import { heritageVarietyCount } from './seeds.js';

export const FESTIVAL_TIERS = [
  { name: 'MASTER GARDENER', min: 700, trophy: '🏆' },
  { name: 'GOLD', min: 550, trophy: '🥇' },
  { name: 'SILVER', min: 400, trophy: '🥈' },
  { name: 'BRONZE', min: 250, trophy: '🥉' },
  { name: 'SEEDLING', min: 0, trophy: '🌱' },
];

export function createFestivalRecord() {
  return {
    tripleStarCrops: [],
    seasonHarvests: { spring: 0, summer: 0, autumn: 0, winter: 0 },
    totalHarvests: 0,
    tripleStarCount: 0,
  };
}

export function recordHarvestForFestival(state, cropId, stars, amount) {
  const record = state.festival;
  record.totalHarvests += amount;
  const seasonId = seasonForDay(state.day).id;
  record.seasonHarvests[seasonId] = (record.seasonHarvests[seasonId] ?? 0) + amount;
  if (stars >= 3) {
    record.tripleStarCount += amount;
    if (!record.tripleStarCrops.includes(cropId)) record.tripleStarCrops.push(cropId);
  }
}

// Fifteen points for every season with at least three harvests.
export function seasonBonuses(state) {
  let bonus = 0;
  for (const seasonId of Object.keys(state.festival.seasonHarvests)) {
    if (state.festival.seasonHarvests[seasonId] >= 3) bonus += 15;
  }
  return bonus;
}

export function festivalScore(state) {
  const varietyBonus = state.festival.tripleStarCrops.length * 30;
  const heritageBonus = heritageVarietyCount(state) * 15;
  const glasshouseBonus = state.glasshouse?.built ? 20 : 0;
  return state.market.coins + state.market.ordersDone * 25 + varietyBonus + seasonBonuses(state) + heritageBonus + glasshouseBonus;
}

export function festivalTier(score) {
  return FESTIVAL_TIERS.find((tier) => score >= tier.min) ?? FESTIVAL_TIERS[FESTIVAL_TIERS.length - 1];
}

export function nextTier(score) {
  const higher = [...FESTIVAL_TIERS].reverse().find((tier) => tier.min > score);
  return higher ?? null;
}

export function festivalDaysLeft(state) {
  return Math.max(0, YEAR_DAYS - state.day + 1);
}

export function festivalProjectionText(state) {
  const score = festivalScore(state);
  const tier = festivalTier(score);
  const next = nextTier(score);
  if (!next) return tier.trophy + ' MASTER · ' + score;
  return tier.trophy + ' ' + score + ' → ' + next.name + ' ' + next.min;
}

export function seasonRecapText(state) {
  const parts = [];
  for (const seasonId of ['spring', 'summer', 'autumn', 'winter']) {
    parts.push(seasonId.slice(0, 3).toUpperCase() + ' ' + (state.festival.seasonHarvests[seasonId] ?? 0));
  }
  return parts.join(' · ');
}
