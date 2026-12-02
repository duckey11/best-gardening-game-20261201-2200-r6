// The 14 night blooms of Moonpetal Terrace. Each has a family (which moon phase
// or weather it loves), a growth time in nights, a base sell price, a petal
// colour, a glow colour and a drawn shape, so every plant is recognisable at
// every one of its 5 growth stages: seed, sprout, bud, bloom, full glow bloom.
export const STAGES = ['seed', 'sprout', 'bud', 'bloom', 'full bloom'];

export const FAMILIES = {
  moonpetal: { label: 'Moonpetal', bonus: 'grows 2x under a Full Moon' },
  dewcap: { label: 'Dewcap', bonus: 'grows faster in damp soil + morning dew' },
  starroot: { label: 'Starroot', bonus: 'grows faster on clear nights' },
  shadowherb: { label: 'Shadowherb', bonus: 'grows faster under a New Moon' },
};

export const PLANTS = [
  { id: 'moonpetal', name: 'Moonpetal', family: 'moonpetal', nights: 3, price: 12, color: '#f4f6ff', glow: '#cdd8ff', shape: 'petal5', seedPrice: 4 },
  { id: 'silverbell', name: 'Silver Bell', family: 'moonpetal', nights: 4, price: 16, color: '#dfe6f5', glow: '#aebfe8', shape: 'bell', seedPrice: 5 },
  { id: 'dewcap', name: 'Dewcap', family: 'dewcap', nights: 2, price: 9, color: '#9fe8d8', glow: '#5fd6c0', shape: 'cap', seedPrice: 3 },
  { id: 'starroot', name: 'Starroot', family: 'starroot', nights: 5, price: 20, color: '#ffe9a8', glow: '#ffd34d', shape: 'star', seedPrice: 6 },
  { id: 'nightjasmine', name: 'Night Jasmine', family: 'dewcap', nights: 4, price: 18, color: '#fdfdf2', glow: '#fff3b0', shape: 'petal5', seedPrice: 6 },
  { id: 'glowtulip', name: 'Glow Tulip', family: 'starroot', nights: 3, price: 14, color: '#ff9ecf', glow: '#ff5fae', shape: 'cup', seedPrice: 5 },
  { id: 'shadowherb', name: 'Shadowherb', family: 'shadowherb', nights: 6, price: 26, color: '#b9a7e8', glow: '#8f6fe0', shape: 'spike', seedPrice: 8 },
  { id: 'lunarMint', name: 'Lunar Mint', family: 'moonpetal', nights: 2, price: 8, color: '#a8e6a1', glow: '#6fce62', shape: 'leaf', seedPrice: 3 },
  { id: 'cometdaisy', name: 'Comet Daisy', family: 'starroot', nights: 3, price: 13, color: '#fff3c4', glow: '#ffe066', shape: 'daisy', seedPrice: 4 },
  { id: 'fireflyorchid', name: 'Firefly Orchid', family: 'dewcap', nights: 8, price: 40, color: '#ffb347', glow: '#ff8c1a', shape: 'orchid', seedPrice: 12 },
  { id: 'mistberry', name: 'Mist Berry', family: 'dewcap', nights: 5, price: 22, color: '#c9b8ff', glow: '#9d7bff', shape: 'berry', seedPrice: 7 },
  { id: 'twilightrose', name: 'Twilight Rose', family: 'shadowherb', nights: 7, price: 34, color: '#ff8fa3', glow: '#ff4d6d', shape: 'rose', seedPrice: 10 },
  { id: 'palelotus', name: 'Pale Lotus', family: 'moonpetal', nights: 6, price: 30, color: '#eaf6ff', glow: '#9fd8ff', shape: 'lotus', seedPrice: 9 },
  { id: 'emberfern', name: 'Ember Fern', family: 'shadowherb', nights: 4, price: 17, color: '#ff9d5c', glow: '#ff6b1a', shape: 'fern', seedPrice: 5 },
];

export const PLANT_BY_ID = Object.fromEntries(PLANTS.map((p) => [p.id, p]));

export const STARTERS = ['moonpetal', 'dewcap', 'starroot'];

/** Growth points needed to reach full bloom: 2 points per night of growth time. */
export function growthNeeded(plant) {
  return plant.nights * 2;
}

/** Stage 0..4 from growth points. */
export function stageOf(plant, points) {
  const need = growthNeeded(plant);
  if (points >= need) return 4;
  return Math.min(4, Math.floor((points / need) * 5));
}
