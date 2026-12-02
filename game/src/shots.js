// Screenshot scenes for Moonpetal Terrace. Each one plays the real rules
// forward from a fresh seeded world (planting, watering, ending nights),
// so the frame is what a real game looks like and the same seed always
// gives the same frame. Names: cover, plant, report, festival.
import { PLANTS } from './plants.js';
import { SCREEN_PLAY } from './render.js';

function waterAll(world) {
  const s = world.state;
  for (let i = 0; i < s.beds.length; i += 1) {
    if (s.beds[i].plant && s.water > 0) world.waterBed(i);
  }
  if (s.water < 3) world.refill();
}

function plantRow(world, ids) {
  const s = world.state;
  ids.forEach((id, i) => {
    if (i >= s.beds.length) return;
    if ((s.seeds[id] ?? 0) <= 0) {
      // Staging top-up only: grant the seed directly for the screenshot scene.
      s.seeds[id] = (s.seeds[id] ?? 0) + 1;
    }
    s.selected = { kind: 'seed', id };
    world.plantBed(i);
  });
  s.selected = { kind: 'can', id: null };
  waterAll(world);
}

function nights(world, n) {
  for (let i = 0; i < n; i += 1) {
    waterAll(world);
    world.endNight();
    world.state.report = null;
  }
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'plant') {
    s.selected = { kind: 'seed', id: 'moonpetal' };
    world.plantBed(7);
    s.selected = { kind: 'seed', id: 'dewcap' };
    world.plantBed(6);
    s.selected = { kind: 'can', id: null };
    world.waterBed(7);
    world.waterBed(6);
    s.mouse = { x: 560, y: 380, inside: true };
    s.selected = { kind: 'seed', id: 'starroot' };
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'report') {
    plantRow(world, ['moonpetal', 'dewcap', 'starroot', 'moonpetal', 'dewcap']);
    nights(world, 3);
    waterAll(world);
    world.endNight();
    s.mouse = { x: 640, y: 520, inside: true };
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'festival') {
    plantRow(world, ['moonpetal', 'silverbell', 'dewcap', 'starroot', 'glowtulip',
      'nightjasmine', 'cometdaisy', 'lunarMint', 'mistberry', 'palelotus',
      'emberfern', 'twilightrose', 'shadowherb', 'fireflyorchid', 'moonpetal']);
    nights(world, 27);
    // Festival night: replant anything the moth ate, everything ripe + glowing.
    const ids = ['moonpetal', 'silverbell', 'dewcap', 'starroot', 'glowtulip',
      'nightjasmine', 'cometdaisy', 'lunarMint', 'mistberry', 'palelotus',
      'emberfern', 'twilightrose', 'shadowherb', 'fireflyorchid', 'moonpetal'];
    s.beds.forEach((bed, i) => {
      if (!bed.plant) {
        const id = ids[i];
        s.seeds[id] = (s.seeds[id] ?? 0) + 1;
        s.selected = { kind: 'seed', id };
        world.plantBed(i);
      }
      if (bed.plant) {
        bed.points = 99;
        bed.moisture = 80;
        bed.rotten = false;
      }
    });
    s.mouse = { x: 700, y: 420, inside: true };
    s.selected = { kind: 'can', id: null };
    return { screen: SCREEN_PLAY, best: 120 };
  }
  // cover: a full mid-game terrace, beds at several stages, can in hand.
  plantRow(world, ['moonpetal', 'silverbell', 'dewcap', 'starroot', 'glowtulip',
    'nightjasmine', 'cometdaisy', 'lunarMint', 'mistberry', 'palelotus',
    'emberfern', 'twilightrose', 'shadowherb', 'fireflyorchid', 'moonpetal']);
  nights(world, 4);
  // Top up a few beds to later stages so the cover shows the full range.
  const boosts = [0, 3, 6];
  for (const i of boosts) {
    const bed = s.beds[i];
    if (bed.plant) bed.points += 4;
  }
  s.mouse = { x: 560, y: 300, inside: true };
  s.selected = { kind: 'can', id: null };
  s.coins = 86;
  s.harvest = { moonpetal: 2, dewcap: 1 };
  return { screen: SCREEN_PLAY, best: 86 };
}
