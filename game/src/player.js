// Island Survival — the castaway: movement, gathering, eating, drinking
// and sleeping, plus the needs (health, hunger, thirst, energy) that drain
// while they live. Everything the player does spends something; gathering
// and crafting are how they earn it back.
import { DRINK_WATER, EAT_FOOD, NEEDS, PLAYER, SLEEP_ENERGY } from './config.js';
import { gatherYield } from './crafting.js';
import { onIsland, solidRadius } from './island.js';

export function createPlayer() {
  return {
    x: 1100,
    y: 750,
    facing: 0, // radians, for drawing + spear direction
    moving: false,
    walkPhase: 0,
    gatherTarget: null, // feature being gathered, or null
    gatherProgress: 0,
    swing: 0, // spear swing animation timer
  };
}

export function createNeeds() {
  return { health: 100, hunger: 85, thirst: 80, energy: 90 };
}

/** The closest gatherable feature within reach, or null. */
export function nearestGatherable(state) {
  return nearestFeature(state, PLAYER.gatherRange);
}

/** The closest gatherable feature within `maxDist`, or null (any range). */
export function nearestFeature(state, maxDist = Infinity) {
  let best = null;
  let bestDist = maxDist;
  for (const feature of state.island.features) {
    if (feature.amount <= 0) continue;
    if (feature.kind === 'flower') continue;
    const d = Math.hypot(feature.x - state.player.x, feature.y - state.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = feature;
    }
  }
  return best;
}

/** Move the player, pushing out of solids and off the island's edge. */
export function movePlayer(state, dx, dy, dt) {
  const player = state.player;
  if (dx === 0 && dy === 0) {
    player.moving = false;
    return;
  }
  const len = Math.hypot(dx, dy);
  const nx = player.x + (dx / len) * PLAYER.speed * dt;
  const ny = player.y + (dy / len) * PLAYER.speed * dt;
  player.facing = Math.atan2(dy, dx);
  player.moving = true;
  player.walkPhase += dt * 9;

  // Stay on the island (the sea is not walkable).
  if (onIsland(nx, player.y)) player.x = nx;
  if (onIsland(player.x, ny)) player.y = ny;
  // Push out of solid features.
  for (const feature of state.island.features) {
    const r = solidRadius(feature);
    if (r === 0) continue;
    const ddx = player.x - feature.x;
    const ddy = player.y - feature.y;
    const d = Math.hypot(ddx, ddy);
    const min = r + PLAYER.radius * 0.7;
    if (d < min && d > 0.01) {
      player.x = feature.x + (ddx / d) * min;
      player.y = feature.y + (ddy / d) * min;
    }
  }
}

/**
 * Hold-to-gather: while the action key is held near a feature, progress
 * fills; when it completes the yield lands in the inventory and the
 * feature loses one amount. Returns the log message, or null.
 */
export function gatherStep(state, holding, dt) {
  const player = state.player;
  if (!holding) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return null;
  }
  const target = nearestGatherable(state);
  if (!target) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return null;
  }
  player.gatherTarget = target;
  player.gatherProgress += dt / PLAYER.gatherTime;
  if (player.gatherProgress < 1) return null;
  player.gatherProgress = 0;
  target.amount -= 1;
  const gain = gatherYield(target.kind);
  for (const [item, count] of Object.entries(gain)) {
    if (item === 'label') continue;
    state.inventory[item] = Math.min(99, (state.inventory[item] ?? 0) + count);
  }
  state.gathered += 1;
  return gain.label;
}

/** Eat one food from the inventory. Returns a message or null. */
export function eatFood(state) {
  if (state.inventory.food <= 0) return 'No food — gather berries or coconuts!';
  state.inventory.food -= 1;
  state.needs.hunger = Math.min(100, state.needs.hunger + EAT_FOOD);
  state.needs.energy = Math.min(100, state.needs.energy + 4);
  return 'Ate some food. Hunger restored.';
}

/** Drink one water from the inventory. Returns a message or null. */
export function drinkWater(state) {
  if (state.inventory.water <= 0) return 'No water — drink at the spring!';
  state.inventory.water -= 1;
  state.needs.thirst = Math.min(100, state.needs.thirst + DRINK_WATER);
  return 'Drank fresh water. Thirst restored.';
}

/** Sleep beside the shelter until dawn. Returns a message or null. */
export function sleepAtShelter(state) {
  const near = state.structures.some(
    (s) => s.kind === 'shelter' && Math.hypot(s.x - state.player.x, s.y - state.player.y) < 110,
  );
  if (!near) return 'No shelter nearby — build one (key 2) to sleep.';
  state.needs.energy = Math.min(100, state.needs.energy + SLEEP_ENERGY);
  state.needs.hunger = Math.max(5, state.needs.hunger - 12);
  state.needs.thirst = Math.max(5, state.needs.thirst - 12);
  // Fast-forward the clock to just after dawn.
  state.weather.time = 0.06;
  state.weather.day += 1;
  state.weather.weather = 'clear';
  state.weather.weatherLeft = 0;
  state.creatures.boars.length = 0;
  return `Slept until dawn — Day ${state.weather.day}. Energy restored!`;
}

/** Drain the needs one step; returns true when the player starves to death. */
export function drainNeeds(state, dt, night, heat, working) {
  const n = state.needs;
  const work = working ? NEEDS.workDrain : 0;
  n.hunger = Math.max(0, n.hunger - (NEEDS.hungerDrain + work) * dt);
  n.thirst = Math.max(0, n.thirst - (NEEDS.thirstDrain + work + (heat ? NEEDS.heatThirst : 0)) * dt);
  n.energy = Math.max(0, n.energy - (NEEDS.energyDrain + (night ? NEEDS.nightEnergy : 0)) * dt);
  if (n.hunger <= 0 || n.thirst <= 0) {
    n.health = Math.max(0, n.health - NEEDS.starveHealth * dt);
  }
  return n.health <= 0;
}
