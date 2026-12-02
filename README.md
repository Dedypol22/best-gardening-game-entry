[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Dedypol22/best-gardening-game-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Dedypol22/best-gardening-game-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Verdant Rows: The Glasshouse & the Village Market

A cozy top-down gardening game for desktop Chrome, drawn entirely in code. Tend three terraced beds
across a 28-day year: plant companion pairs that help each other grow, read the 3-day weather
forecast and save rain in the barrel, welcome bees that lift harvest quality to ★★★, and let the
ladybug hunt aphids. Build the glasshouse for two frost-proof beds that grow 20% faster, save
★★★ harvests as golden heritage seed that sells for ×1.3, rotate crop families to keep the soil
healthy, and catch Village Market Day every seventh day, when the neighbours arrive and every
sale pays ×1.8. Everything feeds one goal — your score at the day-28 Harvest Festival
(Bronze 250 · Silver 400 · Gold 550 · Master Gardener 700).

## How to run

```bash
node serve.ts
# open http://localhost:8097/
```

Or serve `game/` with any static HTTP server and open `game/index.html`.
No build step, no network requests, keyboard + mouse.

## Controls

- WASD / arrows: move Wren the gardener
- Click a plot: use the selected tool (Wren walks over if far)
- Q / Tab: switch tool (Trowel, Watering Can, Harvest Basket, Compost)
- 1–6: choose seed · Space: use tool on the plot ahead
- E: interact (refill at the well, clear aphids, compost, market stall)
- S: sell basket at the stall · B: buy selected seed
- G: build the glasshouse (120c) · V: save a ★★★ harvest as heritage seed
- N / Enter: end the day · P: pause · M: mute · R: restart

## Hand-in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json`. MIT licensed (see LICENSE).
