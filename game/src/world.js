// Moonpetal Terrace state and rules: beds, moisture and fertility that carry
// between nights, the 28-night moon calendar, seeded weather, fireflies, the
// moon moth, the old owl, the night-market visitors, the shop and the medals.
// No drawing and no browser here: pure rules over a seeded random stream.
import {
  BEDS, CAN_BIG_CAP, CAN_CAP, COMPOST_FERTILITY, DEW_BONUS, FERTILITY_DECAY,
  METEOR_FERTILITY, MOISTURE_DECAY, NIGHTS, OWL_GUARD_BEDS, PHASE_LEN,
  PHASES, SEED, START_COINS, WATER_POUR,
} from './config.js';
import { PLANTS, PLANT_BY_ID, STARTERS, growthNeeded, stageOf } from './plants.js';
import { createRandom, pick, shuffle } from './random.js';

export const WEATHER = { clear: 'clear', cloudy: 'cloudy', meteor: 'meteor shower' };

export const VISITORS = [
  { id: 'mira', name: 'Mira', job: 'lantern seller', fav: 'fireflyorchid' },
  { id: 'bram', name: 'Bram', job: 'beekeeper', fav: 'nightjasmine' },
  { id: 'sari', name: 'Sari', job: 'tea maker', fav: 'lunarMint' },
  { id: 'odo', name: 'Odo', job: 'stargazer', fav: 'starroot' },
  { id: 'lia', name: 'Lia', job: 'weaver', fav: 'twilightrose' },
  { id: 'koko', name: 'Koko', job: 'cook', fav: 'mistberry' },
];

export const SHOP = [
  { id: 'bigcan', name: 'Big watering can', desc: '+5 pours in the can', price: 25, once: true },
  { id: 'lantern', name: 'Brass lantern', desc: 'moth ward on one terrace, 3 nights', price: 30, once: false },
  { id: 'compost', name: 'Moon compost', desc: '+30 fertility to one bed', price: 12, once: false },
  { id: 'fireflyjar', name: 'Firefly jar', desc: 'fireflies visit one extra bed nightly', price: 20, once: true },
  { id: 'net', name: 'Terrace net', desc: 'moth-proof one bed for 5 nights', price: 35, once: false },
];

export const MEDALS = [
  { id: 'first', name: 'First Bloom', desc: 'harvest your first flower' },
  { id: 'coins100', name: 'Silver Purse', desc: 'hold 100 coins at once' },
  { id: 'fullmoon5', name: 'Full Moon Hands', desc: 'harvest 5 blooms under a Full Moon' },
  { id: 'all14', name: 'Full Terrace', desc: 'plant all 14 blooms at least once' },
  { id: 'coins500', name: 'Moon Merchant', desc: 'hold 500 coins at once' },
  { id: 'festival', name: 'Moon Festival', desc: 'reach Night 28, the Moon Festival' },
  { id: 'norot', name: 'Clean Hands', desc: 'finish a season with no rot' },
];

export function phaseOf(night) {
  return PHASES[Math.min(3, Math.floor((night - 1) / PHASE_LEN))];
}

export function isFestivalNight(night) {
  return night === NIGHTS;
}

function freshBed() {
  return {
    plant: null, points: 0, moisture: 55, fertility: 50,
    rotten: false, lantern: 0, net: 0, firefly: false,
  };
}

export function createWorld(seed = SEED) {
  const random = createRandom(seed);
  // The whole season's weather is drawn up front from the seed, so the
  // 3-night forecast on screen is honest and replayable.
  const weather = [];
  for (let n = 0; n < NIGHTS; n += 1) {
    const r = random();
    weather.push(r < 0.55 ? 'clear' : r < 0.85 ? 'cloudy' : 'meteor');
  }
  const state = {
    night: 1,
    coins: START_COINS,
    water: CAN_CAP,
    canCap: CAN_CAP,
    beds: Array.from({ length: BEDS }, freshBed),
    seeds: Object.fromEntries(STARTERS.map((id) => [id, 3])),
    harvest: {},
    prices: {},
    visitors: VISITORS.map((v) => ({ ...v, wanted: v.fav })),
    shopOwned: { bigcan: false, fireflyjar: false },
    selected: { kind: 'seed', id: 'moonpetal' },
    mouse: { x: 640, y: 400, inside: false },
    log: ['Welcome to Moonpetal Terrace. Plant a seed, water it, sleep.'],
    report: null,
    shopOpen: false,
    over: false,
    festivalDone: false,
    medals: Object.fromEntries(MEDALS.map((m) => [m.id, false])),
    stats: { harvested: 0, harvestedFullMoon: 0, plantedKinds: [], rotted: false, earned: 0, sold: 0 },
    fireworks: [],
    weather,
    random,
  };
  refreshPrices(state);
  refreshWanted(state);

  function log(message) {
    state.log.push(message);
    if (state.log.length > 5) state.log.shift();
  }

  function refreshPrices(s) {
    for (const p of PLANTS) {
      const jitter = 0.8 + s.random() * 0.5;
      s.prices[p.id] = Math.max(1, Math.round(p.price * jitter));
    }
  }

  function refreshWanted(s) {
    for (const v of s.visitors) {
      v.wanted = s.random() < 0.6 ? v.fav : pick(s.random, PLANTS).id;
    }
  }

  function checkMedals() {
    const m = state.medals;
    const st = state.stats;
    if (st.harvested >= 1) m.first = true;
    if (state.coins >= 100) m.coins100 = true;
    if (st.harvestedFullMoon >= 5) m.fullmoon5 = true;
    if (st.plantedKinds.length >= 14) m.all14 = true;
    if (state.coins >= 500) m.coins500 = true;
    if (state.night === NIGHTS) m.festival = true;
    if (state.over && !st.rotted) m.norot = true;
  }

  function sellPriceOf(plantId) {
    const plant = PLANT_BY_ID[plantId];
    let price = state.prices[plantId];
    if (state.visitors.some((v) => v.wanted === plantId)) price = Math.round(price * 1.5);
    if (phaseOf(state.night) === 'Full' && plant.family === 'moonpetal') price = Math.round(price * 1.5);
    if (isFestivalNight(state.night)) price *= 2;
    return price;
  }

  function plantBed(index) {
    const bed = state.beds[index];
    const sel = state.selected;
    if (sel.kind !== 'seed') return 'Pick a seed first.';
    if (bed.plant) return 'That bed is already planted.';
    if (bed.rotten) return 'Uproot the wilted plant first.';
    if ((state.seeds[sel.id] ?? 0) <= 0) return `No ${PLANT_BY_ID[sel.id].name} seeds left. Buy more in the shop.`;
    state.seeds[sel.id] -= 1;
    bed.plant = sel.id;
    bed.points = 0;
    bed.rotten = false;
    if (!state.stats.plantedKinds.includes(sel.id)) state.stats.plantedKinds.push(sel.id);
    checkMedals();
    return `${PLANT_BY_ID[sel.id].name} planted. Water it before you sleep.`;
  }

  function waterBed(index) {
    const bed = state.beds[index];
    if (state.water <= 0) return 'The can is empty. Press R at the well.';
    if (bed.moisture >= 100) {
      if (bed.plant && !bed.rotten) {
        bed.rotten = true;
        state.stats.rotted = true;
        state.water -= 1;
        return 'Too much water! The plant rotted. Click it to uproot.';
      }
      return 'That soil is already soaked.';
    }
    bed.moisture = Math.min(100, bed.moisture + WATER_POUR);
    state.water -= 1;
    return bed.plant ? `Watered the ${PLANT_BY_ID[bed.plant].name}.` : 'Watered bare soil.';
  }

  function harvestBed(index, quiet) {
    const bed = state.beds[index];
    if (!bed.plant || bed.rotten) return null;
    const plant = PLANT_BY_ID[bed.plant];
    if (stageOf(plant, bed.points) < 4) return null;
    state.harvest[bed.plant] = (state.harvest[bed.plant] ?? 0) + 1;
    state.stats.harvested += 1;
    if (phaseOf(state.night) === 'Full') state.stats.harvestedFullMoon += 1;
    const name = plant.name;
    bed.plant = null;
    bed.points = 0;
    checkMedals();
    if (!quiet) log(`Harvested a ${name}.`);
    return name;
  }

  function clickBed(index) {
    const bed = state.beds[index];
    const sel = state.selected;
    if (bed.rotten) {
      bed.plant = null;
      bed.points = 0;
      bed.rotten = false;
      return 'Uprooted the wilted plant. The bed is clear.';
    }
    if (sel.kind === 'can') return waterBed(index);
    if (sel.kind === 'compost') {
      bed.fertility = Math.min(100, bed.fertility + COMPOST_FERTILITY);
      state.selected = { kind: 'can', id: null };
      return 'Moon compost worked into the soil (+30 fertility).';
    }
    if (sel.kind === 'lantern') {
      const row = Math.floor(index / 5);
      for (let i = row * 5; i < row * 5 + 5; i += 1) state.beds[i].lantern = 3;
      state.selected = { kind: 'can', id: null };
      return `Brass lantern lit on terrace ${row + 1} for 3 nights. Moths keep away.`;
    }
    if (sel.kind === 'net') {
      bed.net = 5;
      state.selected = { kind: 'can', id: null };
      return 'Terrace net hung over this bed for 5 nights.';
    }
    if (sel.kind === 'seed') return plantBed(index);
    if (sel.kind === 'hand') {
      const got = harvestBed(index);
      return got ? `Harvested a ${got}.` : 'Nothing ripe here yet.';
    }
    return '';
  }

  function harvestAll() {
    let count = 0;
    for (let i = 0; i < BEDS; i += 1) if (harvestBed(i, true)) count += 1;
    return count === 0 ? 'Nothing is ripe yet.' : `Harvested ${count} bloom${count > 1 ? 's' : ''}.`;
  }

  function sellAll() {
    let gained = 0;
    let count = 0;
    for (const [id, n] of Object.entries(state.harvest)) {
      if (n <= 0) continue;
      gained += sellPriceOf(id) * n;
      count += n;
      state.harvest[id] = 0;
    }
    if (count === 0) return 'Nothing to sell. Harvest a full bloom first.';
    state.coins += gained;
    state.stats.earned += gained;
    state.stats.sold += count;
    checkMedals();
    return `Sold ${count} bloom${count > 1 ? 's' : ''} for ${gained} coins.`;
  }

  function sellOne(id) {
    if ((state.harvest[id] ?? 0) <= 0) return 'None of those to sell.';
    const price = sellPriceOf(id);
    state.harvest[id] -= 1;
    state.coins += price;
    state.stats.earned += price;
    state.stats.sold += 1;
    checkMedals();
    return `Sold one ${PLANT_BY_ID[id].name} for ${price} coins.`;
  }

  function buyShop(id) {
    if (id === 'bigcan') {
      if (state.shopOwned.bigcan) return 'You already own the big can.';
      if (state.coins < 25) return 'Not enough coins for the big can.';
      state.coins -= 25;
      state.shopOwned.bigcan = true;
      state.canCap = CAN_BIG_CAP;
      return 'Big watering can fitted: 15 pours now.';
    }
    if (id === 'fireflyjar') {
      if (state.shopOwned.fireflyjar) return 'You already own the firefly jar.';
      if (state.coins < 20) return 'Not enough coins for the firefly jar.';
      state.coins -= 20;
      state.shopOwned.fireflyjar = true;
      return 'Firefly jar hung by the gate. Extra visitors nightly.';
    }
    if (id === 'lantern' || id === 'compost' || id === 'net') {
      const item = SHOP.find((s) => s.id === id);
      if (state.coins < item.price) return `Not enough coins for the ${item.name}.`;
      state.coins -= item.price;
      state.selected = { kind: id, id: null };
      return `${item.name} bought. Click a bed to place it.`;
    }
    return 'Unknown shop item.';
  }

  function buySeed(id) {
    const plant = PLANT_BY_ID[id];
    if (!plant) return 'Unknown seed.';
    if (state.coins < plant.seedPrice) return `Not enough coins for ${plant.name} seeds.`;
    state.coins -= plant.seedPrice;
    state.seeds[id] = (state.seeds[id] ?? 0) + 1;
    return `Bought a ${plant.name} seed bag.`;
  }

  function refill() {
    if (state.water === state.canCap) return 'The can is already full.';
    state.water = state.canCap;
    return 'Can refilled at the old stone well.';
  }

  function endNight() {
    if (state.over) return;
    const lines = [];
    const tonight = state.weather[state.night - 1];
    const phase = phaseOf(state.night);
    // Morning dew on clear nights, before growth is counted.
    if (tonight === 'clear') {
      for (const bed of state.beds) bed.moisture = Math.min(100, bed.moisture + DEW_BONUS);
      lines.push('Morning dew: +20 moisture on every open bed.');
    }
    if (tonight === 'meteor') {
      for (const bed of state.beds) bed.fertility = Math.min(100, bed.fertility + METEOR_FERTILITY);
      lines.push('A meteor shower! +10 fertility on every bed.');
    }
    // Fireflies visit 1-2 beds (3 with the jar) and hurry one stage along.
    const visits = state.shopOwned.fireflyjar ? 3 : 1 + Math.floor(state.random() * 2);
    const order = shuffle(state.random, state.beds.map((_, i) => i));
    const visited = [];
    for (const i of order.slice(0, visits)) {
      const bed = state.beds[i];
      bed.firefly = true;
      if (bed.plant && !bed.rotten) {
        const plant = PLANT_BY_ID[bed.plant];
        bed.points = Math.min(growthNeeded(plant), bed.points + 1);
        visited.push(PLANT_BY_ID[bed.plant].name);
      }
    }
    if (visited.length > 0) lines.push(`Fireflies danced over: ${visited.join(', ')}.`);
    // Growth for every planted bed that is not dry.
    let grown = 0;
    for (const bed of state.beds) {
      bed.firefly = false;
      if (!bed.plant || bed.rotten) continue;
      const plant = PLANT_BY_ID[bed.plant];
      if (bed.moisture <= 0) continue;
      let gain = 1;
      if (plant.family === 'moonpetal' && phase === 'Full') gain += 1;
      if (plant.family === 'dewcap' && bed.moisture >= 60) gain += 1;
      if (plant.family === 'starroot' && tonight === 'clear') gain += 1;
      if (plant.family === 'shadowherb' && phase === 'New') gain += 1;
      if (bed.fertility >= 50) gain += 1;
      bed.points = Math.min(growthNeeded(plant), bed.points + gain);
      grown += 1;
    }
    if (grown > 0) lines.push(`${grown} plant${grown > 1 ? 's' : ''} grew under the ${phase} Moon.`);
    // The moon moth eats one ripe plant unless warded.
    const ripe = state.beds.map((b, i) => ({ b, i })).filter(({ b }) => {
      if (!b.plant || b.rotten) return false;
      return stageOf(PLANT_BY_ID[b.plant], b.points) >= 4;
    });
    if (ripe.length > 0) {
      const target = pick(state.random, ripe);
      const row = Math.floor(target.i / 5);
      const lanternLit = state.beds.slice(row * 5, row * 5 + 5).some((b) => b.lantern > 0);
      const owlNear = OWL_GUARD_BEDS.includes(target.i);
      if (target.b.net > 0) lines.push('A moon moth bounced off the terrace net.');
      else if (lanternLit) lines.push('A moon moth circled the lantern light and left hungry.');
      else if (owlNear) lines.push('The old owl hooted. The moon moth fled.');
      else {
        const name = PLANT_BY_ID[target.b.plant].name;
        target.b.plant = null;
        target.b.points = 0;
        lines.push(`A moon moth ate the ripe ${name} on bed ${target.i + 1}.`);
      }
    }
    // Nightly decay and timers.
    for (const bed of state.beds) {
      bed.moisture = Math.max(0, bed.moisture - MOISTURE_DECAY);
      bed.fertility = Math.max(0, bed.fertility - FERTILITY_DECAY);
      if (bed.lantern > 0) bed.lantern -= 1;
      if (bed.net > 0) bed.net -= 1;
    }
    refreshPrices(state);
    refreshWanted(state);
    if (state.night >= NIGHTS) {
      state.over = true;
      state.festivalDone = true;
      checkMedals();
      lines.push('The season ends. The terrace sleeps until next spring.');
      state.report = { title: `Season complete`, lines };
      return;
    }
    state.night += 1;
    if (isFestivalNight(state.night)) {
      lines.push('Tonight is the Moon Festival! Every bloom glows, prices x2.');
      state.fireworks = Array.from({ length: 40 }, (_, i) => ({
        x: 240 + state.random() * 800,
        y: 120 + state.random() * 240,
        r: 3 + state.random() * 6,
        hue: pick(state.random, ['#ffd34d', '#ff8fa3', '#9fd8ff', '#c9b8ff']),
        t: state.random(),
      }));
    }
    checkMedals();
    state.report = { title: `Night ${state.night - 1} ends - ${phase} Moon, ${WEATHER[tonight]}`, lines };
  }

  return {
    state,
    log,
    plantBed,
    waterBed,
    harvestBed,
    clickBed,
    harvestAll,
    sellAll,
    sellOne,
    buyShop,
    buySeed,
    refill,
    endNight,
    checkMedals,
    sellPriceOf,
    phaseOf: () => phaseOf(state.night),
  };
}
