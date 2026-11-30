// Island Survival — the world: one state object and the fixed-step rules
// that move it forward. Both the live game loop (main.js) and the
// screenshot stager (shots.js) drive the game through stepWorld, so a
// screenshot is always a real game state, never a painting.
import { NEEDS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createIsland } from './island.js';
import { createWeather, isNight, stepWeather, WEATHER_RAIN } from './weather.js';
import { createCreatures, spearHit, stepCreatures } from './creatures.js';
import { createInventory, atSpring, tryBuild } from './crafting.js';
import { createNeeds, createPlayer, drainNeeds, drinkWater, eatFood, gatherStep, movePlayer, sleepAtShelter } from './player.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;

/** A fresh run of the game for a seed. */
export function createState(seed) {
  const random = createRandom(seed);
  const state = {
    random,
    seed,
    island: createIsland(random),
    weather: createWeather(random),
    creatures: null,
    player: createPlayer(),
    needs: createNeeds(),
    inventory: createInventory(),
    structures: [],
    hasSpear: false,
    hasTorch: false,
    gathered: 0,
    springTimer: 0,
    log: '',
    logLeft: 0,
    over: false,
  };
  state.creatures = createCreatures(random);
  return state;
}

/** Put a state back to a fresh run (same seed). */
export function resetState(state) {
  const fresh = createState(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

function setLog(state, message) {
  if (!message) return;
  state.log = message;
  state.logLeft = 4;
}

/**
 * One fixed step of the world. `move` is {x, y} (-1..1), `gathering` is
 * whether the gather key is held. With `demo` true (the title screen's
 * living backdrop) needs never drain and nothing can die. Returns
 * EVENT_HIT when a boar gored the player and EVENT_OVER when the player died.
 */
export function stepWorld(state, move, gathering, dt = STEP, demo = false) {
  if (state.over) return EVENT_OVER;
  const weather = state.weather;
  const night = isNight(weather);
  const heat = weather.weather === 'heat';
  let events = 0;

  stepWeather(weather, dt);
  movePlayer(state, move.x, move.y, dt);
  const gained = gatherStep(state, gathering, dt);
  setLog(state, gained);
  if (state.logLeft > 0) state.logLeft -= dt;

  // Rain tops the thirst up a little while it falls.
  if (weather.weather === WEATHER_RAIN) {
    state.needs.thirst = Math.min(100, state.needs.thirst + NEEDS.rainWater * dt);
  }

  const working = gathering && state.player.gatherTarget !== null;
  if (!demo && drainNeeds(state, dt, night, heat, working)) {
    state.over = true;
    return EVENT_OVER;
  }

  const damage = stepCreatures(state.creatures, state, dt, night);
  if (damage > 0 && !demo) {
    state.needs.health = Math.max(0, state.needs.health - damage);
    setLog(state, `A boar gored you! -${damage} health`);
    events |= EVENT_HIT;
    if (state.needs.health <= 0) {
      state.over = true;
      return events | EVENT_OVER;
    }
  }

  // Standing in the spring slowly fills the water flask, one sip a second.
  state.springTimer -= dt;
  if (atSpring(state) && state.springTimer <= 0 && state.inventory.water < 10) {
    state.springTimer = 1;
    state.inventory.water = Math.min(10, state.inventory.water + 1);
    setLog(state, 'Drank from the spring. +1 Water');
  }

  if (state.player.swing > 0) state.player.swing -= dt;
  return events;
}

/**
 * A one-shot action (build, eat, drink, sleep, spear swing). Returns the
 * message to show, or null.
 */
export function doAction(state, action) {
  // Actions are bit flags; handle one per call, highest priority first.
  if (action & 32) return tryBuild(state, 'campfire');
  if (action & 64) return tryBuild(state, 'shelter');
  if (action & 128) return tryBuild(state, 'spear');
  if (action & 256) return tryBuild(state, 'torch');
  if (action & 4) return eatFood(state);
  if (action & 8) return drinkWater(state);
  if (action & 16) return sleepAtShelter(state);
  if (action & 1) {
    // Confirm / spear swing.
    if (state.hasSpear) {
      state.player.swing = 0.35;
      const hits = spearHit(state.creatures, state);
      return hits > 0 ? 'You drove the boar back with your spear!' : null;
    }
    return null;
  }
  return null;
}
