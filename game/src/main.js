// Boot and the one loop for Moonpetal Terrace: input is read every frame, the
// world advances on night boundaries (a turn-based garden, not a twitch game),
// and the renderer paints what is there. Screens: title, play, over.
// ?seed=N fixes the market, weather and visitors. ?shot=cover|plant|report|
// festival (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, SEED } from './config.js';
import { PLANTS, PLANT_BY_ID } from './plants.js';
import { createWorld } from './world.js';
import {
  ACTION_CAN, ACTION_CLOSE, ACTION_END_NIGHT, ACTION_HARVEST_ALL,
  ACTION_REFILL, ACTION_SHOP, createInput,
} from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, clickTarget, createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(seed);
const renderer = createRenderer(canvas);
// Test hook: the play-test reads live state through this (no game logic here).
window.__moonpetal = {
  get state() { return world.state; },
  get world() { return world; },
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let time = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
    world.log(message);
  }

  function startGame() {
    screen = SCREEN_PLAY;
    announce('Night 1. Plant a seed, water it, press Space to end the night.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (world.state.stats.earned > best) {
      best = world.state.stats.earned;
      saveBest(best);
    }
    announce(`Season over. Earned ${world.state.stats.earned} coins.`);
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    const s = world.state;
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen === SCREEN_OVER) {
      // Fresh season: rebuild the world with the same seed.
      world = createWorld(seed);
      screen = SCREEN_PLAY;
      announce('A new season begins. Night 1.');
      return;
    }
    const target = clickTarget(click.x, click.y, s);
    if (!target) return;
    if (s.report && target.type !== 'report') {
      // A report is showing: any click first dismisses it.
      s.report = null;
      return;
    }
    switch (target.type) {
      case 'report':
        s.report = null;
        break;
      case 'seed':
        s.selected = { kind: 'seed', id: target.id };
        break;
      case 'harvest':
        announce(world.sellOne(target.id));
        break;
      case 'shopItem':
        announce(world.buyShop(target.id));
        break;
      case 'shopSeed':
        announce(world.buySeed(target.id));
        break;
      case 'shopBg':
        break;
      case 'closeShop':
        s.shopOpen = false;
        break;
      case 'bed': {
        const message = world.clickBed(target.index);
        if (message) announce(message);
        break;
      }
      case 'button':
        if (target.id === 'end') doEndNight();
        else if (target.id === 'harvest') announce(world.harvestAll());
        else if (target.id === 'refill') announce(world.refill());
        else if (target.id === 'shop') s.shopOpen = !s.shopOpen;
        else if (target.id === 'sell') announce(world.sellAll());
        break;
      default:
        break;
    }
  }

  function doEndNight() {
    if (world.state.report) {
      world.state.report = null;
      return;
    }
    world.endNight();
    if (world.state.over) endSeason();
  }

  function handleActions() {
    const actions = input.takeActions();
    const seeds = input.takeSeeds();
    const s = world.state;
    if (seeds.length > 0 && screen === SCREEN_PLAY && !s.report && !s.shopOpen) {
      const idx = seeds[seeds.length - 1];
      if (idx >= 0 && idx < PLANTS.length) {
        s.selected = { kind: 'seed', id: PLANTS[idx].id };
      }
    }
    if (actions & ACTION_CAN) s.selected = { kind: 'can', id: null };
    if (actions & ACTION_CLOSE) {
      if (s.shopOpen) s.shopOpen = false;
      else if (s.report) s.report = null;
    }
    if (actions & ACTION_SHOP && screen === SCREEN_PLAY) s.shopOpen = !s.shopOpen;
    if (screen === SCREEN_TITLE && (actions & ACTION_END_NIGHT)) startGame();
    else if (screen === SCREEN_OVER && (actions & ACTION_END_NIGHT)) {
      world = createWorld(seed);
      screen = SCREEN_PLAY;
      announce('A new season begins. Night 1.');
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_REFILL) announce(world.refill());
      if (actions & ACTION_HARVEST_ALL) announce(world.harvestAll());
      if (actions & ACTION_END_NIGHT) doEndNight();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    time += dt;
    world.state.mouse.x = input.mouse.x;
    world.state.mouse.y = input.mouse.y;
    world.state.mouse.inside = input.mouse.inside;
    handleActions();
    handleClick();
    renderer.draw(world.state, screen, best, time);
  }

  document.addEventListener('visibilitychange', () => {
    last = performance.now();
  });

  announce('Moonpetal Terrace. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
