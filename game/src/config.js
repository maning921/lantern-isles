// Lantern Isles: the numbers that shape the island, the courier and the horse.
// One place for every tuned value, so the world, the renderer and the
// screenshot scenes all agree on the same island.
export const WORLD = {
  width: 3200,
  height: 2400,
  // The island is an ellipse with a wobbled edge, centred on the map.
  centreX: 1600,
  centreY: 1200,
  radiusX: 1420,
  radiusY: 1020,
  // How far the shoreline wobbles away from a perfect ellipse.
  shoreWobble: 90,
  // The sand ring hugs the shoreline from the inside.
  sandWidth: 70,
};

export const VIEW = {
  width: 1280,
  height: 800,
};

// The mountain ridge in the north-east: an ellipse no one can cross on foot.
export const MOUNTAIN = { x: 2350, y: 480, radiusX: 420, radiusY: 260 };

// Forest clusters: each is a disc of trees, planted by the seeded world.
export const FORESTS = [
  { x: 950, y: 620, radius: 260, trees: 46 },
  { x: 2350, y: 1650, radius: 240, trees: 40 },
  { x: 700, y: 1750, radius: 200, trees: 32 },
  { x: 2650, y: 500, radius: 150, trees: 18 },
];

export const LANDMARKS = {
  village: { name: 'Lantern Village', x: 1600, y: 1380, label: 'Village' },
  lighthouse: { name: 'North Lighthouse', x: 1500, y: 330, label: 'Lighthouse' },
  windmill: { name: 'West Windmill', x: 640, y: 1080, label: 'Windmill' },
  ruins: { name: 'Old Ruins', x: 2560, y: 980, label: 'Ruins' },
  harbor: { name: 'South Harbor', x: 1600, y: 2080, label: 'Harbor' },
  stable: { name: 'Horse Stable', x: 1780, y: 1520, label: 'Stable' },
};

// Dirt roads join the landmarks to the village, drawn on the ground.
export const ROADS = [
  ['village', 'lighthouse'],
  ['village', 'windmill'],
  ['village', 'ruins'],
  ['village', 'harbor'],
];

export const PLAYER = {
  radius: 16,
  walkSpeed: 175,
  runSpeed: 265,
  // Stamina: seconds of running on a full bar, and seconds to refill it.
  staminaMax: 100,
  staminaDrain: 26,
  staminaRegen: 16,
};

export const HORSE = {
  radius: 20,
  speed: 350,
};

export const QUESTS = [
  {
    id: 1,
    title: 'Letter for the Lighthouse Keeper',
    pickup: 'village',
    pickupLabel: 'Post board',
    deliver: 'lighthouse',
    giver: 'Elder Sana',
    receiver: 'Keeper Bram',
    hint: 'Take the north road. The keeper waits at the light.',
  },
  {
    id: 2,
    title: 'Letter for the Miller',
    pickup: 'lighthouse',
    pickupLabel: 'Keeper Bram',
    deliver: 'windmill',
    giver: 'Keeper Bram',
    receiver: 'Miller Odo',
    hint: 'Cross the island west, past the pine forest.',
  },
  {
    id: 3,
    title: 'Letter for the Ruin Scholar',
    pickup: 'windmill',
    pickupLabel: 'Miller Odo',
    deliver: 'ruins',
    giver: 'Miller Odo',
    receiver: 'Scholar Ilya',
    hint: 'East, over the ridge road, to the broken stones.',
  },
];

// The in-game clock: one real second is one game minute, starting at 08:00.
export const CLOCK = { startHour: 8, startMinute: 0, minutesPerSecond: 1 };

export const COLORS = {
  seaDeep: '#1d5f8a',
  seaShallow: '#2f7fae',
  sand: '#e8d29a',
  grass: '#7fb069',
  grassDark: '#6a9a58',
  grassLight: '#93c47d',
  forestFloor: '#5d8a4c',
  mountain: '#8d8578',
  mountainSnow: '#e8e4da',
  road: '#c9a86a',
  roadEdge: '#a8874f',
};
