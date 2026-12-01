// Verdant Rows constants: crops, seasons, energy costs and garden layout.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const YEAR_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const ENERGY_PER_DAY = 10;
export const CAN_CAPACITY = 6;
export const WIN_COINS = 300;
export const START_COINS = 30;

export const SEASONS = [
  { id: 'spring', name: 'SPRING', icon: '🌱', sky: '#aee3a0', ground: '#7cb35a', tint: '#eaffea' },
  { id: 'summer', name: 'SUMMER', icon: '☀', sky: '#ffe9a8', ground: '#8fc25e', tint: '#fff6d8' },
  { id: 'autumn', name: 'AUTUMN', icon: '🍂', sky: '#ffc98a', ground: '#b08a4e', tint: '#ffe9c9' },
  { id: 'winter', name: 'WINTER', icon: '❄', sky: '#d8ecff', ground: '#cfd8c8', tint: '#eef6ff' },
];

// growthDays: watered days to reach ready. price: base sell coins.
// bonusSeason grows faster and sells for bonusMult there. Families drive rotation.
export const CROPS = [
  { id: 'radish', name: 'Radish', family: 'root', growthDays: 2, price: 4, seedCost: 1, bonusSeason: null, bonusMult: 1, thirsty: false, color: '#ff7fa5', leaf: '#3e9e4f' },
  { id: 'peas', name: 'Peas', family: 'legume', growthDays: 3, price: 7, seedCost: 2, bonusSeason: 'spring', bonusMult: 1.5, thirsty: false, color: '#7ed957', leaf: '#2f8f3e' },
  { id: 'carrot', name: 'Carrot', family: 'root', growthDays: 4, price: 10, seedCost: 3, bonusSeason: 'autumn', bonusMult: 1.4, thirsty: false, color: '#ff8c1a', leaf: '#35a852' },
  { id: 'tomato', name: 'Tomato', family: 'fruit', growthDays: 6, price: 18, seedCost: 5, bonusSeason: 'summer', bonusMult: 1.4, thirsty: true, color: '#e62e2e', leaf: '#2e8b3a' },
  { id: 'aubergine', name: 'Aubergine', family: 'fruit', growthDays: 7, price: 24, seedCost: 6, bonusSeason: 'summer', bonusMult: 1.4, thirsty: false, color: '#7b2fbf', leaf: '#3a9e57' },
  { id: 'pumpkin', name: 'Pumpkin', family: 'vine', growthDays: 9, price: 40, seedCost: 9, bonusSeason: 'autumn', bonusMult: 1.6, thirsty: false, color: '#ffb400', leaf: '#4caf50' },
];

export const TOOLS = ['trowel', 'can', 'basket', 'compost'];
export const TOOL_LABELS = { trowel: 'Trowel · Plant', can: 'Watering Can', basket: 'Harvest Basket', compost: 'Compost' };
export const ENERGY_COST = { plant: 1, water: 1, harvest: 1, compost: 1, aphid: 1, refill: 0 };

// Garden layout: three terraced beds of six plots, the hero of the screen.
export const BED_COLS = 6;
export const BED_ROWS = 3;
export const PLOT_W = 104;
export const PLOT_H = 86;
export const PLOT_GAP = 10;
export const BEDS_X = 120;
export const BEDS_Y = 218;

export function seasonIndexForDay(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}
export function seasonForDay(day) {
  return SEASONS[seasonIndexForDay(day)];
}
export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? CROPS[0];
}
export function plotRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: BEDS_X + col * (PLOT_W + PLOT_GAP),
    y: BEDS_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
    col,
    row,
  };
}
