// Three-day forecast and the rain barrel beside the well.
// The forecast turns weather into a decision: water now, or trust
// tomorrow's rain? Harvest before the frost, or risk one more day?
import { CAN_CAPACITY, YEAR_DAYS } from './config.js';

export const RAIN_BARREL_CAPACITY = 6;

export function weatherIcon(weather) {
  if (weather === 'rain') return '☔';
  if (weather === 'heat') return '🔥';
  if (weather === 'frost') return '❄';
  return '☀';
}

export function weatherName(weather) {
  if (weather === 'rain') return 'RAIN';
  if (weather === 'heat') return 'HEAT';
  if (weather === 'frost') return 'FROST';
  return 'SUNNY';
}

// Today plus the next two days, read from the pre-rolled year table.
export function forecastForDay(day, weatherByDay) {
  const entries = [];
  const names = ['TODAY', 'TOMORROW', 'DAY +2'];
  for (let offset = 0; offset < 3; offset += 1) {
    const forecastDay = day + offset;
    if (forecastDay > YEAR_DAYS) {
      entries.push({ day: forecastDay, weather: 'festival', icon: '🏆', label: 'FESTIVAL' });
    } else {
      const weather = weatherByDay[forecastDay] ?? 'sunny';
      entries.push({ day: forecastDay, weather, icon: weatherIcon(weather), label: weatherName(weather) });
    }
    entries[offset].when = names[offset];
  }
  return entries;
}

export function frostWarning(state) {
  return state.tomorrowWeather === 'frost';
}

export function heatWarning(state) {
  return state.tomorrowWeather === 'heat';
}

export function rainTomorrow(state) {
  return state.tomorrowWeather === 'rain';
}

export function rainBarrelLevel(state) {
  return state.rainBarrel ?? 0;
}

// Rainy nights fill the barrel; the gardener spends it on free refills.
export function collectRainOvernight(state) {
  if (state.weather === 'rain') {
    state.rainBarrel = Math.min(RAIN_BARREL_CAPACITY, rainBarrelLevel(state) + 3);
  }
}

// Refill the watering can from the barrel first, then the well.
export function refillCan(state) {
  const missing = CAN_CAPACITY - state.canWater;
  if (missing <= 0) return 'full';
  const fromBarrel = Math.min(missing, rainBarrelLevel(state));
  if (fromBarrel > 0) {
    state.rainBarrel -= fromBarrel;
    state.canWater += fromBarrel;
    if (state.canWater >= CAN_CAPACITY) return 'barrel';
  }
  state.canWater = CAN_CAPACITY;
  return fromBarrel > 0 ? 'barrel+well' : 'well';
}

// Roll the calendar forward: weather, forecast and warnings for the new day.
export function advanceWeather(state) {
  state.weather = state.weatherByDay[state.day] ?? 'sunny';
  state.tomorrowWeather = state.weatherByDay[state.day + 1] ?? 'sunny';
  state.forecast = forecastForDay(state.day, state.weatherByDay);
  if (frostWarning(state)) {
    state.banner = '❄ FROST TOMORROW — harvest ripe crops or keep them watered!';
    state.bannerTimer = 6;
  } else if (heatWarning(state)) {
    state.banner = '🔥 HEAT TOMORROW — fill the can, the soil will dry fast!';
    state.bannerTimer = 6;
  } else if (rainTomorrow(state)) {
    state.banner = '☔ Rain tomorrow — you can save today\'s water!';
    state.bannerTimer = 6;
  }
  return state.forecast;
}

export function forecastAdvice(state) {
  if (state.weather === 'frost') return 'Frost today — glasshouse crops are safe!';
  if (frostWarning(state)) return 'Harvest or water before frost!';
  if (heatWarning(state)) return 'Water deeply before the heat!';
  if (rainTomorrow(state)) return 'Rain coming — save your water.';
  if (state.weather === 'rain') return 'Rain waters every plot today.';
  return 'A calm day to tend the rows.';
}
