// Island Survival — tuning constants. One place for every number the
// other modules share, so balancing is a single-file edit.
export const STEP = 1 / 60;
export const BEST_KEY = 'island-survival-best-days';

// The island the player walks on (world units, px). The camera follows
// the player; the sea fills the canvas outside the island.
export const WORLD = { width: 2200, height: 1500 };

// One full day (dawn -> day -> dusk -> night) in seconds of play.
export const DAY_LENGTH = 96;
export const NIGHT_START = 0.62; // fraction of the day when night falls
export const NIGHT_END = 0.96; // fraction when dawn breaks

export const PLAYER = {
  radius: 16,
  speed: 205,
  gatherRange: 64,
  gatherTime: 0.55, // seconds of holding the action to finish a gather
};

// Survival needs: drain per second at rest, faster while moving/working.
export const NEEDS = {
  hungerDrain: 0.55,
  thirstDrain: 0.75,
  energyDrain: 0.35,
  workDrain: 0.9, // extra hunger+thirst drain while gathering/chopping
  heatThirst: 1.6, // extra thirst drain during a heat wave
  rainWater: 6, // water gained per second while it rains (collecting)
  starveHealth: 2.2, // health lost per second while hunger or thirst is 0
  nightEnergy: 0.5, // extra energy drain at night
};

// How much each action restores.
export const EAT_FOOD = 26; // hunger restored by one food
export const DRINK_WATER = 30; // thirst restored by one water
export const SLEEP_ENERGY = 100; // energy restored by sleeping at a shelter

// Crafting recipes: what each build costs and what it gives.
export const RECIPES = {
  campfire: { wood: 5, stone: 2, label: 'Campfire', key: '1' },
  shelter: { wood: 10, label: 'Shelter', key: '2' },
  spear: { wood: 3, stone: 2, label: 'Spear', key: '3' },
  torch: { wood: 2, label: 'Torch', key: '4' },
};

// The wild boar: the island's threat. It hunts at night, fears firelight.
export const BOAR = {
  radius: 20,
  speed: 150,
  nightSpeed: 185,
  damage: 14,
  hitCooldown: 1.2,
  fearRadius: 170, // keeps this far from a lit campfire
  health: 3, // spear hits to drive it off
};

// Island dressing counts, seeded at world creation.
export const COUNTS = { palms: 26, rocks: 16, bushes: 14, coconuts: 8, flowers: 40 };
