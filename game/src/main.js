// Bootstrap: canvas, requestAnimationFrame loop, shot mode and window.__game test hook.
import { createGameState, updateGame } from './game.js';
import { renderGame } from './render.js';
import { attachInput } from './input.js';
import { applyShotState } from './shots.js';
import { seasonForDay } from './config.js';
import { growthStage } from './crops.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shotName = params.get('shot');

let state = createGameState(seed);
if (shotName) applyShotState(state, shotName);

function restartGame() {
  const fresh = createGameState(seed);
  fresh.mode = 'playing';
  Object.assign(state, fresh);
  exposeTestHook();
}

function exposeTestHook() {
  window.__game = {
    get state() { return state.mode; },
    get day() { return state.day; },
    get season() { return seasonForDay(state.day).id; },
    get coins() { return state.market.coins; },
    get energy() { return state.energy; },
    get canWater() { return state.canWater; },
    get tool() { return state.tool; },
    get plots() {
      return state.garden.plots.map((p) => ({
        cropId: p.cropId,
        growth: p.growth,
        stage: growthStage(p),
        moisture: p.moisture,
        fertility: p.fertility,
        wilted: p.wilted,
        dead: p.dead,
        aphids: p.aphids,
      }));
    },
    get inventory() {
      return { seeds: { ...state.inventory.seeds }, basket: { ...state.inventory.basket } };
    },
    get glasshouseBuilt() { return Boolean(state.glasshouse?.built); },
    get heritageSeeds() { return { ...(state.seeds?.heritage ?? {}) }; },
    get soilHealth() { return (state.soil?.beds ?? []).map((b) => b.health); },
    get pendingSeedSave() { return state.pendingSeedSave; },
    get coinHistory() { return [...(state.coinHistory ?? [])]; },
    raw: state,
  };
}
exposeTestHook();
attachInput(canvas, state, restartGame);

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateGame(state, dt);
  renderGame(ctx, state);
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
