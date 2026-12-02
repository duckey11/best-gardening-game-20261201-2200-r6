# MOONPETAL TERRACE

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/duckey11/best-gardening-game-20261201-2200-r6/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/duckey11/best-gardening-game-20261201-2200-r6/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

14 night blooms, 15 terrace beds, the moon waters while you sleep

A night garden on a stone hillside terrace. You are the gardener under a
big silver moon: plant night blooms, water them from the old well, end each
night and watch the garden grow, then sell the harvest at the night market
before the Moon Festival on Night 28.

## How to play

- Click a seed in the left panel (or press 1-9), then click a bed to plant.
- Press C (or click the can) and click a bed to water it. The can holds 10
  pours; press R at the well to refill.
- Click a full bloom (READY) to harvest it. H harvests everything ripe.
- Click a harvest row to sell one bloom, or SELL ALL. Visitors pay +50% for
  the bloom they want today; Moonpetal blooms pay x1.5 under a Full Moon.
- Space ends the night: dew falls on clear nights, fireflies hurry a bed
  along, the moon moth hunts one ripe bloom (a lit lantern, a net, or Old
  Hoot the owl can stop it), and meteor showers feed every bed.
- B opens the shop: a big can, brass lanterns, moon compost, a firefly jar,
  terrace nets, and seed bags for all 14 blooms.
- 7 medals: first harvest, 100 coins, 5 Full Moon harvests, all 14 blooms
  planted, 500 coins, the Moon Festival, and a season with no rot.

## The garden

- 15 beds on three stone terraces; soil moisture and fertility carry over
  between nights. Dry beds stop growing; soaking a full bed rots the plant.
- 14 original night blooms in four families: Moonpetal (fast under a Full
  Moon), Dewcap (fast in damp soil), Starroot (fast on clear nights),
  Shadowherb (fast under a New Moon).
- A 28-night moon calendar (New, Crescent, Full, Waning) with a 3-night
  weather forecast: clear, cloudy, or meteor shower.

## Tech

Static files under `game/`, no build step, no network requests, no external
libraries. Open `game/index.html` in a browser, or run `node serve.ts` and
visit http://localhost:8080. `?seed=N` fixes the market, weather and
visitors; `?shot=cover|plant|report|festival&seed=N` stages a screenshot
scene from the real rules.

## Files

- `game/src/config.js` - numbers, palette, terrace geometry
- `game/src/plants.js` - the 14 blooms and their 5 growth stages
- `game/src/random.js` - the fixed-seed PRNG
- `game/src/world.js` - beds, moisture, calendar, weather, market, medals
- `game/src/render.js` - canvas drawing and click routing
- `game/src/input.js` - mouse + keyboard
- `game/src/main.js` - boot, loop, screens
- `game/src/shots.js` - screenshot scenes played from the real rules
