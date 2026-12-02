// Keyboard and mouse input: movement keys, plot picking and on-screen buttons.
// G builds the glasshouse, V saves three-star harvests as heritage seed.
import { CROPS, TOTAL_PLOTS, plotRect } from './config.js';
import { UI } from './render.js';
import {
  startGame,
  useToolOnPlot,
  walkToPlotAndUseTool,
  plotAheadOfGardener,
  interactWithWorld,
  sellAtStall,
  buySelectedSeed,
  buildGlasshouseAction,
  saveSeedsAction,
  cycleTool,
  endDay,
  beginNextDay,
} from './game.js';
import { setMuted, isMuted } from './audio.js';

function pointInRect(x, y, rect) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function plotIndexAtPoint(x, y) {
  for (let i = 0; i < TOTAL_PLOTS; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function attachInput(canvas, state, restartGame) {
  function canvasPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    state.hoverPlot = plotIndexAtPoint(p.x, p.y);
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    if (state.mode === 'title') {
      if (pointInRect(p.x, p.y, UI.startButton)) startGame(state);
      return;
    }
    if (state.mode === 'summary') {
      beginNextDay(state);
      return;
    }
    if (state.mode === 'ended') {
      if (pointInRect(p.x, p.y, UI.restartButton)) restartGame();
      return;
    }
    if (state.mode !== 'playing') return;
    for (const btn of UI.seedButtons) {
      if (pointInRect(p.x, p.y, btn)) {
        state.selectedSeed = btn.cropId;
        state.tool = 'trowel';
        return;
      }
    }
    for (const btn of UI.toolButtons) {
      if (pointInRect(p.x, p.y, btn)) {
        state.tool = btn.tool;
        return;
      }
    }
    if (pointInRect(p.x, p.y, UI.endDayButton)) {
      endDay(state);
      return;
    }
    if (pointInRect(p.x, p.y, UI.sellButton)) {
      sellAtStall(state);
      return;
    }
    if (pointInRect(p.x, p.y, UI.glasshouseButton)) {
      buildGlasshouseAction(state);
      return;
    }
    if (pointInRect(p.x, p.y, UI.seedVaultButton)) {
      saveSeedsAction(state);
      return;
    }
    const plotIndex = plotIndexAtPoint(p.x, p.y);
    if (plotIndex >= 0) walkToPlotAndUseTool(state, plotIndex);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    state.keys[key] = true;
    if (key === 'tab') event.preventDefault();
    if (state.mode === 'title') {
      if (key === 'enter' || key === ' ') startGame(state);
      return;
    }
    if (state.mode === 'summary') {
      if (key === 'enter' || key === 'n' || key === ' ') beginNextDay(state);
      return;
    }
    if (state.mode === 'ended') {
      if (key === 'r' || key === 'enter') restartGame();
      return;
    }
    if (key === 'p') {
      state.mode = state.mode === 'paused' ? 'playing' : 'paused';
      return;
    }
    if (state.mode !== 'playing') return;
    if (key === 'q' || key === 'tab') cycleTool(state);
    else if (key >= '1' && key <= '6') {
      state.selectedSeed = CROPS[Number(key) - 1].id;
      state.tool = 'trowel';
    } else if (key === ' ') {
      event.preventDefault();
      const ahead = plotAheadOfGardener(state);
      if (ahead >= 0) useToolOnPlot(state, ahead);
    } else if (key === 'e') interactWithWorld(state);
    else if (key === 'n' || key === 'enter') endDay(state);
    else if (key === 'b') buySelectedSeed(state);
    else if (key === 'g') buildGlasshouseAction(state);
    else if (key === 'v') saveSeedsAction(state);
    else if (key === 'r') restartGame();
    else if (key === 'm') setMuted(!isMuted());
    // S sells only near the stall or with the basket tool, so WASD movement still works:
    // a quick tap of S while standing still sells; holding S walks down.
    else if (key === 's' && !event.repeat) {
      const nearStall = Math.hypot(state.gardener.x - 882, state.gardener.y - 528) < 170;
      if (nearStall) sellAtStall(state);
    }
  });

  window.addEventListener('keyup', (event) => {
    state.keys[event.key.toLowerCase()] = false;
  });
}
